/**
 * Spine 3.8 JSON (including 3.8.75) -> the 4.3 structure (`src/core/import/spine38.ts`) and what comes out of the import.
 * `fixtures/spine38-43.json` is the same rig written by hand in the 4.3 structure: the projects imported from either file
 * must pose, colour and draw identically.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyAnimation } from '../src/core/animate';
import { importSpineJson } from '../src/core/import/spineJson';
import { skeletonBinaryToJson } from '../src/core/import/spineBinary';
import { binary38ToJson, looksLikeSpine38Binary } from '../src/core/import/spineBinary38';
import { isSpine38Json, upgradeSpine38Json } from '../src/core/import/spine38';
import { compileSkeleton, createSkeleton } from '../src/core/skeleton';
import type { Project } from '../src/core/model';
import { parityMismatch } from './fuzzkit';

const load = (): any => JSON.parse(readFileSync(new URL('./fixtures/spine38.json', import.meta.url), 'utf8'));
const load43 = (): any => JSON.parse(readFileSync(new URL('./fixtures/spine38-43.json', import.meta.url), 'utf8'));
const loadBinary = (name = 'spine38.skel'): Uint8Array => new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));

const close = (x: number, y: number) => Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(x), Math.abs(y));
const expectClose = (got: unknown, want: unknown, path = 'value'): void => {
  if (typeof want === 'number') {
    expect(typeof got, path).toBe('number');
    expect(close(got as number, want), `${path}: ${String(got)} != ${want}`).toBe(true);
  } else if (Array.isArray(want)) {
    expect(Array.isArray(got), path).toBe(true);
    expect((got as unknown[]).length, `${path}.length`).toBe(want.length);
    want.forEach((w, i) => expectClose((got as unknown[])[i], w, `${path}[${i}]`));
  } else if (want && typeof want === 'object') {
    expect(got && typeof got === 'object', path).toBe(true);
    for (const [k, w] of Object.entries(want)) expectClose((got as Record<string, unknown>)[k], w, `${path}.${k}`);
  } else {
    expect(got, path).toEqual(want);
  }
};

describe('version detection', () => {
  it('recognises 3.8 files by their header and not other versions', () => {
    expect(isSpine38Json(load())).toBe(true);
    const v = (spine: string) => ({ skeleton: { spine }, bones: [{ name: 'root' }] });
    expect(isSpine38Json(v('3.8.99'))).toBe(true);
    expect(isSpine38Json(v('3.8.20'))).toBe(true);
    expect(isSpine38Json(v('3.7.94'))).toBe(false);
    expect(isSpine38Json(v('4.0.64'))).toBe(false);
    expect(isSpine38Json(v('4.2.43'))).toBe(false);
    expect(isSpine38Json(v('4.3.13'))).toBe(false);
    expect(isSpine38Json(v('nightly'))).toBe(false);
    expect(isSpine38Json({ bones: [] })).toBe(false);
  });
});

describe('constraints', () => {
  const { root, warnings } = upgradeSpine38Json(load());

  it('are merged into one list in the order of their `order`, whatever their kind', () => {
    expect(root.constraints.map((c: any) => `${c.type}:${c.name}`)).toEqual([
      'ik:arm ik',
      'ik:leg ik',
      'ik:hand ik',
      'transform:tcA',
      'transform:tcB',
      'transform:tcC',
      'transform:tcD',
      'path:path tangent',
      'path:path chain',
      'path:path scale',
    ]);
    expect(root.ik).toBeUndefined();
    expect(root.transform).toBeUndefined();
    expect(root.path).toBeUndefined();
  });

  it('ik: `uniform` becomes the scaleY mode, the rest is kept', () => {
    const leg = root.constraints.find((c: any) => c.name === 'leg ik');
    expect(leg).toMatchObject({
      type: 'ik',
      bones: ['legU', 'legL'],
      target: 'footTarget',
      compress: true,
      stretch: true,
      scaleY: 'uniform',
    });
    expect(leg.uniform).toBeUndefined();
    const arm = root.constraints.find((c: any) => c.name === 'arm ik');
    expect(arm).toMatchObject({ mix: 0.8, softness: 10, bendPositive: false });
    expect(arm.scaleY).toBeUndefined();
    expect(root.constraints.find((c: any) => c.name === 'hand ik').skin).toBe(true);
  });

  it('transform: four 3.8 mix channels become six 4.3 channels and local / relative become the flags', () => {
    const byName = (n: string) => root.constraints.find((c: any) => c.name === n);
    const a = byName('tcA');
    expect(a.source).toBe('tcSrc');
    expect(Object.keys(a.properties)).toEqual(['rotate', 'x', 'y', 'scaleX', 'scaleY', 'shearY']);
    expect(a.properties.scaleX).toEqual({ to: { scaleX: {} } });
    expect(a).toMatchObject({
      rotation: 10,
      x: 5,
      y: -5,
      scaleX: 0.1,
      scaleY: 0.2,
      shearY: 5,
      mixRotate: 0.7,
      mixX: 0.8,
      mixY: 0.8,
      mixScaleX: 0.5,
      mixScaleY: 0.5,
      mixShearY: 0.3,
    });
    expect(a.rotateMix).toBeUndefined();
    expect(a.localSource).toBeUndefined();
    expect(a.additive).toBeUndefined();
    expect(byName('tcB')).toMatchObject({
      additive: true,
      mixRotate: 0.9,
      mixX: 0.5,
      mixY: 0.5,
      mixScaleX: 0.6,
      mixScaleY: 0.6,
      mixShearY: 0.5,
    });
    expect(byName('tcC')).toMatchObject({
      localSource: true,
      localTarget: true,
      mixRotate: 0.6,
      mixX: 0.7,
      mixY: 0.7,
      mixScaleX: 0,
      mixScaleY: 0,
      mixShearY: 0.4,
    });
    expect(byName('tcC').additive).toBeUndefined();
    expect(byName('tcD')).toMatchObject({ localSource: true, localTarget: true, additive: true, mixScaleX: 0.5, mixScaleY: 0.5 });
  });

  it('path: the slot moves from `target` to `slot` and two mix channels become three', () => {
    const p = root.constraints.find((c: any) => c.name === 'path tangent');
    expect(p).toMatchObject({ type: 'path', slot: 'pathSlot', mixRotate: 0.9, mixX: 0.8, mixY: 0.8 });
    expect(p.target).toBeUndefined();
    expect(p.rotateMix).toBeUndefined();
    const chain = root.constraints.find((c: any) => c.name === 'path chain');
    expect(chain).toMatchObject({
      type: 'path',
      slot: 'pathSlot',
      positionMode: 'fixed',
      spacingMode: 'fixed',
      rotateMode: 'chain',
      position: 20,
      spacing: 40,
      rotation: 20,
      mixRotate: 1,
      mixX: 1,
      mixY: 1,
    });
    expect(root.constraints.find((c: any) => c.name === 'path scale')).toMatchObject({
      skin: false,
      rotateMode: 'chainScale',
      spacingMode: 'percent',
      spacing: 0.2,
    });
  });

  it('linked mesh: `deform` becomes `timelines`', () => {
    const alt = root.skins.find((s: any) => s.name === 'alt');
    expect(alt.attachments.tailMesh.tailClone).toMatchObject({
      type: 'linkedmesh',
      skin: 'default',
      parent: 'tailMesh',
      timelines: false,
    });
    expect(alt.attachments.tailMesh.tailClone.deform).toBeUndefined();
  });

  it('reports 3.8.75 exports and files older than 3.8.20, but the fixture needs nothing else', () => {
    expect(warnings.some((w) => w.includes('3.8.75') && w.includes('3.8.76'))).toBe(true);
    expect(warnings.filter((w) => /transform constraint|local, absolute/.test(w))).toEqual([]);
    const newer = structuredClone(load());
    newer.skeleton.spine = '3.8.99';
    expect(upgradeSpine38Json(newer).warnings).toEqual([]);
    const older = structuredClone(load());
    older.skeleton.spine = '3.8.10';
    expect(upgradeSpine38Json(older).warnings.some((w) => w.includes('3.8.20'))).toBe(true);
  });

  it('reports a local, absolute transform scale on a bone whose scale is not 1', () => {
    const doc = load();
    const tcC = doc.transform.find((c: any) => c.name === 'tcC');
    tcC.scaleMix = 0.5;
    expect(upgradeSpine38Json(doc).warnings.some((w) => w.includes('local, absolute') && w.includes('tcC'))).toBe(true);
    tcC.scaleMix = 0;
    expect(upgradeSpine38Json(doc).warnings.some((w) => w.includes('local, absolute'))).toBe(false);
  });
});

describe('animations', () => {
  const { root } = upgradeSpine38Json(load());
  const idle = root.animations.idle;

  it('slot colour timelines become rgba and rgba2 with per-channel curves', () => {
    expect(idle.slots.body.rgba).toHaveLength(3);
    expect(idle.slots.body.color).toBeUndefined();
    expect(idle.slots.body.rgba[1].curve).toHaveLength(16);
    expectClose(idle.slots.body.rgba[1].curve, [
      0.78,
      1,
      1.02,
      1,
      0.78,
      128 / 255,
      1.02,
      1,
      0.78,
      64 / 255,
      1.02,
      1,
      0.78,
      192 / 255,
      1.02,
      1,
    ]);
    expect(idle.slots.head.rgba2).toHaveLength(3);
    expect(idle.slots.head.twoColor).toBeUndefined();
    expect(idle.slots.head.rgba2[1].curve).toBe('stepped');
    expect(idle.slots.head.rgba2[1]).toMatchObject({ light: 'c0ffe0ff', dark: '2010ff' });
  });

  it('bone rotate keys rename angle to value and translate / scale / shear curves are expanded per channel', () => {
    const torso = idle.bones.torso.rotate;
    expect(torso[0].value).toBe(0);
    expect(torso[0].angle).toBeUndefined();
    expectClose(torso[0].curve, [0.15, 0, 0.45, 8]);
    const tr = idle.bones.torso.translate;
    expect(tr[0]).toEqual({ time: 0, x: 0, y: 0 });
    expect(tr[2]).toEqual({ time: 1.2, x: 0, y: 0 });
    expectClose(tr[1].curve, [0.84, 4, 0.96, 0, 0.84, -6, 0.96, 0]);
    // a key that leaves y out uses the default 0, not the previous key's value
    expect(idle.bones.tcSrc.shear[0]).toEqual({ time: 0, x: 0, y: 0 });
    expect(idle.bones.tcSrc.shear[1]).toEqual({ time: 1.2, x: 0, y: 10 });
    expectClose(idle.bones.tcSrc.scale[1].curve, [0.72, 1.18, 1.08, 1.02, 0.72, 0.91, 1.08, 0.99]);
  });

  it('ik timelines keep their keys and get a two-channel curve', () => {
    const ik = idle.ik['arm ik'];
    expect(ik[1]).toMatchObject({ time: 0.6, mix: 0.3, softness: 0, bendPositive: true });
    expectClose(ik[1].curve, [0.78, 0.3, 1.02, 1, 0.78, 0, 1.02, 20]);
  });

  it('transform mix timelines expand four channels into six', () => {
    expect(idle.transform.tcA[0]).toEqual({
      time: 0,
      mixRotate: 0.7,
      mixX: 0.8,
      mixY: 0.8,
      mixScaleX: 0.5,
      mixScaleY: 0.5,
      mixShearY: 0.3,
    });
    expect(idle.transform.tcA[0].rotateMix).toBeUndefined();
    expect(idle.transform.tcB[1]).toEqual({
      time: 1.2,
      mixRotate: 0.4,
      mixX: 0.9,
      mixY: 0.9,
      mixScaleX: 0.2,
      mixScaleY: 0.2,
      mixShearY: 0.9,
    });
  });

  it('path position / spacing keys rename their field to value and mix expands two channels into three', () => {
    expect(idle.path['path tangent'].position).toEqual([
      { time: 0, value: 0.1 },
      { time: 1.2, value: 0.7 },
    ]);
    expect(idle.path['path tangent'].spacing).toEqual([
      { time: 0, value: 0 },
      { time: 1.2, value: 12 },
    ]);
    expect(idle.path['path tangent'].mix).toEqual([
      { time: 0, mixRotate: 0.9, mixX: 0.8, mixY: 0.8 },
      { time: 1.2, mixRotate: 0.4, mixX: 1, mixY: 1 },
    ]);
    expect(idle.path['path chain'].position[0]).toEqual({ time: 0, value: 20 });
    expect(idle.path['path chain'].spacing[0]).toEqual({ time: 0, value: 40 });
    expectClose(idle.path['path scale'].position[1].curve, [0.75, 0.3, 1.05, 0]);
  });

  it('deform timelines move under attachments with a progress curve', () => {
    expect(idle.deform).toBeUndefined();
    const tail = idle.attachments.default.tailMesh.tailMesh.deform;
    expect(tail).toHaveLength(3);
    expectClose(tail[1].curve, [0.71, 0, 0.99, 1]);
    expect(tail[2]).toMatchObject({ time: 1.2, offset: 2, vertices: [-6, 1, 2, 2] });
    const arm = idle.attachments.default.armMesh.armMesh.deform;
    expect(arm).toHaveLength(2);
    expect(arm[1].curve).toBeUndefined();
    expect(arm[1].vertices).toHaveLength(20);
  });

  it('keeps draw order, events and the still animation', () => {
    expect(idle.drawOrder).toHaveLength(2);
    expect(idle.events).toHaveLength(2);
    expect(root.animations.still.bones.torso.rotate[0]).toEqual({ time: 0, value: 12 });
  });

  it('reads the older lower-case draworder key too', () => {
    const doc = load();
    doc.animations.idle.draworder = doc.animations.idle.drawOrder;
    delete doc.animations.idle.drawOrder;
    expect(upgradeSpine38Json(doc).root.animations.idle.drawOrder).toHaveLength(2);
  });

  it('does not modify the input document', () => {
    const doc = load();
    const before = JSON.stringify(doc);
    upgradeSpine38Json(doc);
    expect(JSON.stringify(doc)).toBe(before);
    expect(doc.ik).toBeDefined();
    expect(doc.animations.idle.slots.body.color).toBeDefined();
  });
});

interface Pose {
  bones: { name: string; m: number[] }[];
  slots: { name: string; attachment: string | null; color: number[]; dark: number[] | null }[];
  drawOrder: string[];
}

function poseOf(project: Project, skinName: string | null, animationName: string | null, time: number): Pose {
  const d = project.skeleton;
  const skin = skinName ? d.skins.find((s) => s.name === skinName) : null;
  const sk = createSkeleton(compileSkeleton(d), skin?.id ?? null);
  applyAnimation(sk, animationName ? (d.animations.find((a) => a.name === animationName) ?? null) : null, time);
  sk.updateWorldTransform();
  return {
    bones: sk.bones.map((b) => ({ name: b.data.name, m: [b.a, b.b, b.c, b.d, b.worldX, b.worldY] })),
    slots: sk.slots.map((s) => ({
      name: s.data.name,
      attachment: s.attachmentName,
      color: Array.from(s.color),
      dark: s.dark ? Array.from(s.dark) : null,
    })),
    drawOrder: sk.drawOrder.map((s) => s.data.name),
  };
}

describe('import', () => {
  it('a 3.8.75 file opens with its constraints, timelines and skins', () => {
    const { project, warnings } = importSpineJson(load(), 'spine38');
    const doc = project.skeleton;
    expect(doc.constraints.map((c) => `${c.type}:${c.name}`)).toEqual([
      'ik:arm ik',
      'ik:leg ik',
      'ik:hand ik',
      'transform:tcA',
      'transform:tcB',
      'transform:tcC',
      'transform:tcD',
      'path:path tangent',
      'path:path chain',
      'path:path scale',
    ]);
    const leg = doc.constraints.find((c) => c.name === 'leg ik');
    expect(leg).toMatchObject({ type: 'ik', compress: true, stretch: true, scaleY: 'uniform' });
    const tcA = doc.constraints.find((c) => c.name === 'tcA');
    expect(tcA).toMatchObject({ type: 'transform', localSource: false, localTarget: false, additive: false });
    if (tcA?.type === 'transform') {
      expect(tcA.properties.map((p) => p.prop)).toEqual(['rotate', 'x', 'y', 'scaleX', 'scaleY', 'shearY']);
      expect(tcA.mix).toMatchObject({ rotate: 0.7, x: 0.8, y: 0.8, scaleX: 0.5, scaleY: 0.5, shearY: 0.3 });
    }
    const idle = doc.animations.find((a) => a.name === 'idle')!;
    expect(Object.keys(idle.ik)).toHaveLength(2);
    expect(Object.keys(idle.transform)).toHaveLength(3);
    expect(Object.keys(idle.path)).toHaveLength(3);
    expect(Object.keys(idle.deform[doc.skins[0].id] ?? {})).toHaveLength(2);
    const alt = doc.skins.find((s) => s.name === 'alt')!;
    expect(alt.bones).toHaveLength(1);
    expect(alt.constraints).toHaveLength(1);
    expect(warnings.some((w) => w.includes('3.8.75') && w.includes('converted'))).toBe(true);
    expect(warnings.some((w) => w.includes('3.8.76'))).toBe(true);
    expect(warnings.filter((w) => /constraint|IK|path|\bdeform\b/.test(w))).toEqual([]);
  });

  it('3.8.75, 3.8.99 and the hand-written 4.3 equivalent pose, colour and draw identically', () => {
    const from38 = importSpineJson(load(), 'x').project;
    const from43 = importSpineJson(load43(), 'x').project;
    for (const skin of [null, 'alt'] as const) {
      for (const [animation, times] of [
        [null, [0]],
        ['still', [0]],
        ['idle', [0, 0.13, 0.37, 0.7, 1.13]],
      ] as const) {
        for (const time of times) {
          const a = poseOf(from38, skin, animation, time);
          const b = poseOf(from43, skin, animation, time);
          expectClose(a, b, `${skin ?? 'default'}/${animation ?? 'setup'}@${time}`);
        }
      }
    }
    // 3.8.99 has the same layout and needs no 3.8.75 note
    const newer = load();
    newer.skeleton.spine = '3.8.99';
    const from99 = importSpineJson(newer, 'x');
    expect(from99.warnings.some((w) => w.includes('3.8.75'))).toBe(false);
    expect(poseOf(from99.project, null, 'idle', 0.37)).toEqual(poseOf(from38, null, 'idle', 0.37));
  });

  it('a 3.8 file converted to 4.3 exports to a file the official 4.3 runtime poses like we do', () => {
    const { project } = importSpineJson(load(), 'spine38');
    expect(parityMismatch(project)).toBeNull();
  });

  it('a 4.3 file is not touched by the 3.8 conversion', () => {
    const { warnings } = importSpineJson(structuredClone(load43()), 'x');
    expect(warnings).toEqual([]);
  });
});

describe('3.8 binary', () => {
  const maxPoseDiff = (a: Pose, b: Pose): number => {
    let max = 0;
    for (const [i, bone] of a.bones.entries()) for (const [j, v] of bone.m.entries()) max = Math.max(max, Math.abs(v - b.bones[i].m[j]));
    return max;
  };

  it('is recognised by its header (hash string, then version) and not by 4.3 binary or text', () => {
    expect(looksLikeSpine38Binary(loadBinary())).toBe(true);
    expect(looksLikeSpine38Binary(new TextEncoder().encode('{"skeleton":{}}'))).toBe(false);
    expect(() => binary38ToJson(new TextEncoder().encode('not a skeleton'))).toThrow();
    expect(() => binary38ToJson(loadBinary().slice(0, 40))).toThrow();
  });

  it('decodes to the same 3.8 JSON shape as the file it was written from', () => {
    const fromJson = upgradeSpine38Json(load()).root;
    const fromBinary = upgradeSpine38Json(binary38ToJson(loadBinary())).root;
    // The binary holds 32-bit floats; the JSON fixture holds decimals rounded for reading, so compare structure and poses.
    expect(fromBinary.constraints.map((c: any) => `${c.type}:${c.name}`)).toEqual(
      fromJson.constraints.map((c: any) => `${c.type}:${c.name}`),
    );
    expect(Object.keys(fromBinary.animations.idle)).toEqual([
      'slots',
      'bones',
      'ik',
      'transform',
      'path',
      'attachments',
      'drawOrder',
      'events',
    ]);
    const doc = importSpineJson(binary38ToJson(loadBinary()), 'from-binary').project;
    expect(doc.skeleton.bones.map((b) => b.name)).toEqual(fromJsonBoneNames());
  });

  it('imports a 3.8.75 .skel like its JSON, with and without nonessential data', () => {
    const fromJson = importSpineJson(load(), 'x').project;
    for (const file of ['spine38.skel', 'spine38-min.skel']) {
      const res = importSpineJson(binary38ToJson(loadBinary(file)), 'x');
      expect(res.warnings.some((w) => w.includes('3.8.75') && w.includes('converted'))).toBe(true);
      expect(res.warnings.some((w) => w.includes('3.8.76'))).toBe(true);
      expect(res.project.skeleton.bones.map((b) => b.name)).toEqual(fromJson.skeleton.bones.map((b) => b.name));
      expect(res.project.skeleton.animations.map((a) => a.name)).toEqual(fromJson.skeleton.animations.map((a) => a.name));
      for (const skin of [null, 'alt'] as const) {
        for (const [animation, times] of [
          [null, [0]],
          ['idle', [0.13, 0.37, 0.7, 1.13]],
        ] as const) {
          for (const time of times) {
            const a = poseOf(res.project, skin, animation, time);
            const b = poseOf(fromJson, skin, animation, time);
            expect(maxPoseDiff(a, b), `${file} ${skin}/${animation}@${time}`).toBeLessThan(2e-3);
            expect(a.drawOrder).toEqual(b.drawOrder);
          }
        }
      }
    }
  });

  it('skeletonBinaryToJson routes 3.8 files to the 3.8 reader', () => {
    expect(skeletonBinaryToJson(loadBinary())).toEqual(binary38ToJson(loadBinary()));
  });
});

function fromJsonBoneNames(): string[] {
  return importSpineJson(load(), 'x').project.skeleton.bones.map((b) => b.name);
}
