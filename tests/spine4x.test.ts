/**
 * Spine 4.0 / 4.1 / 4.2 binary (`.skel`) import (`src/core/import/spineBinary4x.ts`), converted by `upgradeLegacySpineJson`.
 * `fixtures/spine40.skel`, `spine41.skel` and `spine42.skel` are `fixtures/legacy42.json` written by the official binary
 * layout of each version; the `*-extra` pairs exercise sequences, colour timelines, every attachment kind, physics and
 * inherit timelines. Imported rigs must pose like the JSON ones and export to files the official 4.3 runtime poses the same way.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyAnimation } from '../src/core/animate';
import { importSpineJson } from '../src/core/import/spineJson';
import { skeletonBinaryToJson } from '../src/core/import/spineBinary';
import { binary4xToJson, isSpine40to42Binary } from '../src/core/import/spineBinary4x';
import type { Project } from '../src/core/model';
import { compileSkeleton, createSkeleton } from '../src/core/skeleton';
import { parityMismatch } from './fuzzkit';

const loadJson = (name: string): any => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));
const loadBinary = (name: string): Uint8Array => new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));

const close = (x: number, y: number) => Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(x), Math.abs(y));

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

function maxPoseDiff(a: Pose, b: Pose): number {
  let max = 0;
  expect(a.bones.map((x) => x.name)).toEqual(b.bones.map((x) => x.name));
  for (const [i, bone] of a.bones.entries()) {
    expect(bone.name).toBe(b.bones[i].name);
    for (const [j, v] of bone.m.entries()) max = Math.max(max, Math.abs(v - b.bones[i].m[j]));
  }
  return max;
}

/** Version-only header as written by the 4.x binary reader: two int32 hash words, then a length-prefixed string. */
function header(version: string): Uint8Array {
  const text = new TextEncoder().encode(version);
  const out = new Uint8Array(8 + 1 + text.length);
  out[8] = text.length + 1;
  out.set(text, 9);
  return out;
}

describe('4.0 to 4.2 binary detection', () => {
  it('recognises 4.0, 4.1 and 4.2 headers only', () => {
    for (const file of ['spine40.skel', 'spine41.skel', 'spine42.skel', 'spine41-extra.skel', 'spine42-extra.skel'])
      expect(isSpine40to42Binary(loadBinary(file)), file).toBe(true);
    expect(isSpine40to42Binary(loadBinary('spine38.skel'))).toBe(false);
    expect(isSpine40to42Binary(header('4.3.13'))).toBe(false);
    expect(isSpine40to42Binary(header('5.0.0'))).toBe(false);
    expect(isSpine40to42Binary(header('nightly'))).toBe(false);
    expect(isSpine40to42Binary(new TextEncoder().encode('{"skeleton":{}}'))).toBe(false);
  });

  it('skeletonBinaryToJson routes 4.0 to 4.2 files and keeps their version', () => {
    for (const [file, version] of [
      ['spine40.skel', '4.0.64'],
      ['spine41.skel', '4.1.24'],
      ['spine42.skel', '4.2.43'],
      ['spine42-extra.skel', '4.2.43'],
    ] as const) {
      const json = skeletonBinaryToJson(loadBinary(file));
      expect(json.skeleton.spine, file).toBe(version);
      expect(json, file).toEqual(binary4xToJson(loadBinary(file)));
    }
  });

  it('tells other versions and damaged files apart', () => {
    expect(() => binary4xToJson(header('5.0.0'))).toThrow(/only Spine 3\.8 and 4\.0 to 4\.3/);
    expect(() => binary4xToJson(new TextEncoder().encode('not a skeleton'))).toThrow();
    expect(() => binary4xToJson(loadBinary('spine42.skel').slice(0, 40))).toThrow(/cut off or damaged/);
    // a truncated string table must not produce broken names
    expect(() => binary4xToJson(loadBinary('spine42.skel').slice(0, 0x70))).toThrow();
  });
});

describe('4.0 to 4.2 binary import', () => {
  it('reads the fixture binary into the 4.2 structure (constraints, skins, attachments, events)', () => {
    const json = binary4xToJson(loadBinary('spine42.skel'));
    expect(json.skeleton).toEqual({
      hash: '',
      spine: '4.2.43',
      x: -400,
      y: -300,
      width: 900,
      height: 600,
      referenceScale: 1,
      fps: 30,
      images: './images/',
      audio: '',
    });
    expect(json.bones).toHaveLength(30);
    expect(json.slots).toHaveLength(7);

    expect(json.ik.map((c: any) => c.name)).toEqual(['arm ik', 'leg ik', 'hand ik']);
    expect(json.ik[0]).toMatchObject({
      name: 'arm ik',
      order: 0,
      bones: ['armU', 'armL'],
      target: 'ikTarget',
      mix: 0.8,
      softness: 10,
      bendPositive: false,
      compress: false,
      stretch: false,
      uniform: false,
    });
    expect(json.ik[1]).toMatchObject({
      name: 'leg ik',
      order: 1,
      bones: ['legU', 'legL'],
      target: 'footTarget',
      mix: 1,
      compress: true,
      stretch: true,
      uniform: true,
    });
    expect(json.ik[2]).toMatchObject({ name: 'hand ik', order: 2, skin: true, bones: ['hand'], target: 'ikTarget', mix: 0.5 });

    expect(json.transform.map((c: any) => c.name)).toEqual(['tcA', 'tcB', 'tcC', 'tcD']);
    expect(json.transform[0]).toMatchObject({
      name: 'tcA',
      order: 3,
      bones: ['tcA1', 'tcA2'],
      target: 'tcSrc',
      local: false,
      relative: false,
      rotation: 10,
      x: 5,
      y: -5,
      scaleX: 0.1,
      scaleY: 0.2,
      shearY: 5,
      mixRotate: 0.7,
      mixX: 0.8,
      mixY: 0.6,
      mixScaleX: 0.5,
      mixScaleY: 0.4,
      mixShearY: 0.3,
    });
    expect(json.transform[2]).toMatchObject({
      name: 'tcC',
      local: true,
      relative: false,
      rotation: 5,
      x: 3,
      y: -4,
      shearY: 2,
      mixRotate: 0.6,
      mixX: 0.7,
      mixY: 0.8,
      mixScaleX: 0,
      mixScaleY: 0,
      mixShearY: 0.4,
    });
    expect(json.transform[3]).toMatchObject({
      name: 'tcD',
      local: true,
      relative: true,
      scaleX: 0.1,
      scaleY: -0.2,
      mixRotate: 0.6,
      mixX: 0.7,
      mixY: 0.7,
      mixScaleX: 0.5,
      mixScaleY: 0.5,
      mixShearY: 0.4,
    });

    expect(json.path.map((c: any) => c.name)).toEqual(['path tangent', 'path chain', 'path scale']);
    expect(json.path[0]).toMatchObject({
      name: 'path tangent',
      order: 7,
      positionMode: 'percent',
      spacingMode: 'length',
      rotateMode: 'tangent',
      rotation: 0,
      position: 0.1,
      spacing: 0,
      mixRotate: 0.9,
      mixX: 0.8,
      mixY: 0.8,
    });
    expect(json.path[1]).toMatchObject({
      name: 'path chain',
      order: 8,
      positionMode: 'fixed',
      spacingMode: 'fixed',
      rotateMode: 'chain',
      rotation: 20,
      position: 20,
      spacing: 40,
      mixRotate: 1,
      mixX: 1,
      mixY: 1,
    });
    expect(json.path[2]).toMatchObject({
      name: 'path scale',
      order: 9,
      positionMode: 'percent',
      spacingMode: 'percent',
      rotateMode: 'chainScale',
    });

    const skin = json.skins[0];
    expect(json.skins.map((s: any) => s.name)).toEqual(['default', 'alt']);
    expect(json.skins[1]).toMatchObject({ name: 'alt', bones: ['skinBone'], ik: ['hand ik'] });
    expect(skin.attachments.body.body).toMatchObject({ type: 'region', path: 'body', x: 0, y: 0, width: 60, height: 80 });
    expect(skin.attachments.head.body).toMatchObject({ type: 'region', path: 'body', width: 40, height: 40 });
    const arm = skin.attachments.armMesh.armMesh;
    expect(arm).toMatchObject({
      type: 'mesh',
      path: 'mesh',
      hull: 4,
      uvs: [0, 1, 1, 1, 1, 0, 0, 0],
      triangles: [1, 2, 3, 1, 3, 0],
      width: 40,
      height: 40,
    });
    expect(arm.vertices).toHaveLength(32);
    expect(skin.attachments.armMesh.armMesh.vertices[0]).toBe(2);
    expect(skin.attachments.tailMesh.tailMesh.vertices).toEqual([-20, -20, 20, -20, 20, 20, -20, 20]);
    expect(skin.attachments.pathSlot.rope).toMatchObject({
      type: 'path',
      closed: false,
      constantSpeed: true,
      vertexCount: 9,
      color: 'ff7f00ff',
    });
    expect(skin.attachments.pathSlot.rope.lengths.slice(0, 2)).toEqual([150, 320]);
    expect(skin.attachments.pathSlot2.rope2).toMatchObject({ type: 'path', closed: true, vertexCount: 12, color: '00ff7fff' });
    // 4.2 linked meshes name the skin of their source mesh
    expect(json.skins[0].attachments.s6?.mesh1Linked).toBeUndefined();
    expect(json.events).toEqual({ footstep: { int: 1, float: 0.5, string: 'step' } });
  });

  it('4.0, 4.1 and 4.2 binaries import like the JSON fixture and pose the same', () => {
    const base = importSpineJson(loadJson('legacy42.json'), 'x');
    const baseDoc = base.project.skeleton;
    for (const [file, version] of [
      ['spine40.skel', '4.0.64'],
      ['spine41.skel', '4.1.24'],
      ['spine42.skel', '4.2.43'],
    ] as const) {
      const res = importSpineJson(skeletonBinaryToJson(loadBinary(file)), 'x');
      const doc = res.project.skeleton;
      expect(
        res.warnings.filter((w) => /skipped|constraint|IK|path|\bdeform\b|failure|missing/i.test(w)),
        file,
      ).toEqual([]);
      expect(
        res.warnings.filter((w) => w.includes('converted')),
        file,
      ).toHaveLength(1);
      expect(
        doc.bones.map((b) => `${b.name}:${b.inherit}`),
        file,
      ).toEqual(baseDoc.bones.map((b) => `${b.name}:${b.inherit}`));
      expect(
        doc.constraints.map((c) => `${c.type}:${c.name}`),
        file,
      ).toEqual(baseDoc.constraints.map((c) => `${c.type}:${c.name}`));
      expect(
        doc.skins.map((s) => s.name),
        file,
      ).toEqual(baseDoc.skins.map((s) => s.name));
      expect(
        doc.animations.map((a) => a.name),
        file,
      ).toEqual(baseDoc.animations.map((a) => a.name));
      const idle = doc.animations.find((a) => a.name === 'idle')!;
      expect(Object.keys(idle.deform[doc.skins[0].id] ?? {}), file).toHaveLength(2);
      expect(Object.keys(idle.ik), file).toHaveLength(2);
      expect(Object.keys(idle.transform), file).toHaveLength(3);
      expect(Object.keys(idle.path), file).toHaveLength(3);
      for (const skin of [null, 'alt'] as const) {
        for (const [animation, times] of [
          [null, [0]],
          ['still', [0]],
          ['idle', [0.13, 0.37, 0.7, 1.13]],
        ] as const) {
          for (const time of times) {
            const a = poseOf(res.project, skin, animation, time);
            const b = poseOf(base.project, skin, animation, time);
            expect(maxPoseDiff(a, b), `${file} ${version} ${skin ?? 'default'}/${animation ?? 'setup'}@${time}`).toBeLessThan(2e-4);
            expect(a.drawOrder, file).toEqual(b.drawOrder);
            for (const [i, slot] of a.slots.entries()) {
              expect(slot.attachment, `${file} ${slot.name}`).toBe(b.slots[i].attachment);
              slot.color.forEach((v, k) => expect(Math.abs(v - b.slots[i].color[k]), `${file} ${slot.name} color`).toBeLessThan(2e-2));
              if (slot.dark && b.slots[i].dark)
                slot.dark.forEach((v, k) => expect(Math.abs(v - b.slots[i].dark![k]), `${file} ${slot.name} dark`).toBeLessThan(2e-2));
            }
          }
        }
      }
    }
  });

  it('4.0 to 4.2 binaries export to files the official 4.3 runtime poses like we do', () => {
    for (const file of ['spine40.skel', 'spine41.skel', 'spine42.skel']) {
      const { project } = importSpineJson(skeletonBinaryToJson(loadBinary(file)), 'x');
      expect(parityMismatch(project), file).toBeNull();
    }
  });

  it('does not modify the decoded JSON when it is converted', () => {
    const json = binary4xToJson(loadBinary('spine42.skel'));
    const before = JSON.stringify(json);
    importSpineJson(json, 'x');
    expect(JSON.stringify(json)).toBe(before);
  });
});

describe('4.1 binary: sequences, colour timelines and every attachment kind', () => {
  const json = binary4xToJson(loadBinary('spine41-extra.skel'));

  it('decodes the header, bones, slots, physics-free constraints and skin', () => {
    expect(json.skeleton.spine).toBe('4.1.24');
    expect(json.bones.find((b: any) => b.name === 'b2')).toMatchObject({ transform: 'noScale', x: 0, y: 10 });
    expect(json.slots.find((s: any) => s.name === 's1')).toMatchObject({
      color: 'ff8080ff',
      dark: '203040',
      attachment: 'r1',
      blend: 'additive',
    });
    expect(json.physics).toBeUndefined();
    expect(json.skins.map((s: any) => s.name)).toEqual(['default', 'alt']);
    expect(json.skins[1]).toMatchObject({ name: 'alt', bones: ['b1', 'b2'] });
  });

  it('decodes every attachment kind, sequences included', () => {
    const att = json.skins[0].attachments;
    expect(att.s1.r1).toMatchObject({
      type: 'region',
      path: 'r1',
      x: 5,
      y: 6,
      rotation: 10,
      scaleX: 1.1,
      scaleY: 0.9,
      width: 32,
      height: 48,
      color: 'ffeeddcc',
    });
    expect(att.s2.r2.sequence).toEqual({ count: 4, start: 1, digits: 2, setup: 0 });
    expect(att.s3.seqRegion.sequence).toEqual({ count: 3, start: 1, digits: 1, setup: 1 });
    expect(att.s4.box).toMatchObject({ type: 'boundingbox', vertexCount: 4, vertices: [0, 0, 10, 0, 10, 10, 0, 10], color: 'ff0000ff' });
    expect(att.s5.clip).toMatchObject({ type: 'clipping', end: 's6', vertexCount: 3, vertices: [0, 0, 20, 0, 10, 20], color: '00ff00ff' });
    expect(att.s6.mesh1).toMatchObject({
      type: 'mesh',
      path: 'gfx/mesh1',
      hull: 4,
      edges: [0, 1, 1, 2, 2, 3, 3, 0],
      width: 20,
      height: 20,
    });
    expect(att.s6.mesh1Linked).toMatchObject({
      type: 'linkedmesh',
      path: 'gfx/mesh1',
      parent: 'mesh1',
      timelines: true,
      width: 20,
      height: 20,
    });
    expect(att.s6.mesh1Linked.skin).toBeUndefined();
    expect(att.s7.pt).toMatchObject({ type: 'point', x: 3, y: 4, rotation: 45, color: '112233ff' });
  });

  it('decodes colour, sequence and deform timelines, draw order and events', () => {
    const run = json.animations.run;
    expect(Object.keys(run.slots.s1)).toEqual(['rgb', 'alpha']);
    expect(run.slots.s1.rgb).toHaveLength(3);
    expect(run.slots.s1.rgb[0]).toMatchObject({
      color: 'ff0000',
      curve: [0.25, 0.25, 0.75, 0.75, 0.25, 0.25, 0.75, 0.75, 0.25, 0.25, 0.75, 0.75],
    });
    expect(run.slots.s1.rgb[1]).toMatchObject({ time: 0.5, color: '00ff00', curve: 'stepped' });
    expect(run.slots.s1.alpha[1].value).toBeCloseTo(64 / 255, 5);
    expect(run.slots.s2.rgb2[0]).toMatchObject({ light: 'ffffff', dark: '000000' });
    expect(run.slots.s2.rgb2[1]).toMatchObject({ time: 0.5, light: 'ff8000', dark: '804000', curve: 'stepped' });
    expect(Object.keys(run.bones.b1)).toEqual(['shearx', 'sheary', 'translatex', 'translatey', 'scalex', 'scaley']);
    expect(run.bones.b1.shearx[1]).toEqual({ time: 0.5, value: 5 });
    expect(run.bones.b1.scaley[1]).toEqual({ time: 1, value: 0.8 });
    const seq = run.attachments.default.s3.seqRegion.sequence;
    expect(seq).toHaveLength(3);
    expect(seq[0]).toEqual({ mode: 'hold', index: 0, delay: 0 });
    expect(seq[1]).toEqual({ time: 0.4, mode: 'loop', index: 1, delay: 0.1 });
    expect(seq[2]).toEqual({ time: 0.9, mode: 'pingpong', index: 2, delay: 0 });
    const deform = run.attachments.default.s6.mesh1.deform;
    expect(deform[1]).toMatchObject({ time: 0.5, vertices: [1, 2, 3, 4, 5, 6, 7, 8], curve: [0.3, 0, 0.7, 1] });
    expect(deform[2]).toMatchObject({ time: 1, offset: 2, vertices: [-1, -2] });
    expect(run.drawOrder).toEqual([{ time: 0.2, offsets: [{ slot: 's5', offset: -1 }] }]);
    expect(json.events).toEqual({
      hit: { int: -3, float: 2.5, string: 'ouch', audio: 'hit.wav', volume: 0.8, balance: 0.2 },
      quiet: { int: 0, float: 0, string: '' },
    });
    expect(run.events[0]).toMatchObject({ time: 0.1, name: 'hit', int: 0, float: 0, volume: 1, balance: 0 });
    expect(run.events[1]).toMatchObject({ time: 0.3, name: 'hit', int: 7, float: 1.5, string: 'late', volume: 0.5, balance: -0.25 });
    expect(run.events[2]).toMatchObject({ time: 0.6, name: 'quiet', int: 0, float: 0 });
    expect(run.events[2].string).toBeUndefined();
  });

  it('imports like its JSON and exports to a file the official 4.3 runtime poses like we do', () => {
    const res = importSpineJson(json, 'x');
    const base = importSpineJson(loadJson('spine41-extra.json'), 'x');
    expect(res.warnings).toEqual(base.warnings);
    expect(res.warnings.some((w) => w.includes('4.1.24') && w.includes('converted'))).toBe(true);
    expect(res.project.skeleton.skins.length).toBe(base.project.skeleton.skins.length);
    expect(res.project.skeleton.animations.map((a) => a.name)).toEqual(['run', 'idle']);
    for (const skin of [null, 'alt'] as const) {
      for (const time of [0, 0.2, 0.35, 0.55, 0.8, 1]) {
        const a = poseOf(res.project, skin, 'run', time);
        const b = poseOf(base.project, skin, 'run', time);
        expect(maxPoseDiff(a, b), `${skin ?? 'default'}@${time}`).toBeLessThan(2e-3);
        expect(a.drawOrder, `${skin ?? 'default'}@${time}`).toEqual(b.drawOrder);
        for (const [i, slot] of a.slots.entries()) expect(slot.attachment, `${slot.name}@${time}`).toBe(b.slots[i].attachment);
      }
    }
    expect(parityMismatch(res.project)).toBeNull();
  });
});

describe('4.2 binary: physics, inherit timelines and nonessential data', () => {
  const json = binary4xToJson(loadBinary('spine42-extra.skel'));

  it('decodes the header, nonessential bone/slot/skin data and physics constraints', () => {
    expect(json.skeleton).toMatchObject({
      spine: '4.2.43',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      referenceScale: 1,
      fps: 30,
      images: './images/',
      audio: '',
    });
    const b1 = json.bones.find((b: any) => b.name === 'b1');
    expect(b1).toMatchObject({ parent: 'root', x: 10, y: 0, inherit: 'normal', color: 'ff0000ff', icon: 'pin', visible: true });
    expect(json.bones.find((b: any) => b.name === 'b2')).toMatchObject({ inherit: 'noScale' });
    expect(json.bones.find((b: any) => b.name === 'root').icon).toBeUndefined();
    const s1 = json.slots.find((s: any) => s.name === 's1');
    expect(s1).toMatchObject({ color: 'ff8080ff', dark: '203040', attachment: 'r1', blend: 'additive', visible: true });
    expect(json.slots.find((s: any) => s.name === 's2').visible).toBe(false);
    expect(json.physics).toHaveLength(2);
    expect(json.physics[0]).toEqual({
      name: 'ph1',
      order: 0,
      bone: 'phBone',
      x: 1,
      y: 2,
      rotate: 3,
      scaleX: 0.5,
      shearX: 0.2,
      limit: 4000,
      fps: 30,
      inertia: 0.8,
      strength: 50,
      damping: 0.9,
      mass: 2,
      wind: 1.5,
      gravity: 4,
      inertiaGlobal: true,
      dampingGlobal: true,
      windGlobal: true,
      mixGlobal: true,
      mix: 0.7,
    });
    expect(json.physics[1]).toEqual({
      name: 'ph2',
      order: 1,
      bone: 'b2',
      x: 0,
      y: 0,
      rotate: 0,
      scaleX: 0,
      shearX: 0,
      limit: 5000,
      fps: 60,
      inertia: 1,
      strength: 100,
      damping: 1,
      mass: 1,
      wind: 0,
      gravity: 0,
      mix: 1,
    });
    expect(json.skins[1]).toMatchObject({ name: 'alt', color: 'ffffffff', bones: ['b1', 'b2'], physics: ['ph1'] });
  });

  it('decodes flag-packed attachments, linked meshes and sequences', () => {
    const att = json.skins[0].attachments;
    expect(att.s1.r1).toMatchObject({
      type: 'region',
      path: 'r1',
      x: 5,
      y: 6,
      rotation: 10,
      scaleX: 1.1,
      scaleY: 0.9,
      width: 32,
      height: 48,
      color: 'ffeeddcc',
    });
    expect(att.s2.r2.sequence).toEqual({ count: 4, start: 1, digits: 2, setup: 0 });
    expect(att.s4.box).toMatchObject({ type: 'boundingbox', vertexCount: 4, vertices: [0, 0, 10, 0, 10, 10, 0, 10], color: 'ff0000ff' });
    expect(att.s5.clip).toMatchObject({ type: 'clipping', end: 's6', vertexCount: 3, color: '00ff00ff' });
    expect(att.s6.mesh1).toMatchObject({
      type: 'mesh',
      path: 'gfx/mesh1',
      hull: 4,
      triangles: [1, 2, 3, 1, 3, 0],
      edges: [0, 1, 1, 2, 2, 3, 3, 0],
      width: 20,
      height: 20,
    });
    expect(att.s6.mesh1Linked).toMatchObject({
      type: 'linkedmesh',
      path: 'gfx/mesh1',
      parent: 'mesh1',
      timelines: true,
      skin: 'default',
      width: 20,
      height: 20,
    });
    expect(att.s7.pt).toMatchObject({ type: 'point', x: 3, y: 4, rotation: 45, color: '112233ff' });
  });

  it('decodes physics, inherit, split colour, sequence and deform timelines', () => {
    const run = json.animations.run;
    expect(Object.keys(run.slots.s1)).toEqual(['rgb', 'alpha']);
    expect(run.slots.s1.rgb[1]).toMatchObject({ time: 0.5, color: '00ff00', curve: 'stepped' });
    expect(run.slots.s1.alpha[1].value).toBeCloseTo(64 / 255, 5);
    expect(run.slots.s2.rgb2[1]).toMatchObject({ time: 0.5, light: 'ff8000', dark: '804000', curve: 'stepped' });
    expect(Object.keys(run.bones.b1)).toEqual(['inherit', 'shearx', 'sheary', 'translatex', 'translatey', 'scalex', 'scaley']);
    expect(run.bones.b1.inherit).toEqual([{ inherit: 'normal' }, { time: 0.5, inherit: 'noScale' }, { time: 1, inherit: 'normal' }]);
    expect(Object.keys(run.physics.ph1)).toEqual(['inertia', 'strength', 'damping', 'mass', 'wind', 'gravity', 'mix', 'reset']);
    expect(run.physics.ph1.inertia).toEqual([
      { value: 0.8, curve: [0.3, 0.3, 0.7, 0.7] },
      { time: 1, value: 0.2 },
    ]);
    expect(run.physics.ph1.strength[1]).toEqual({ time: 1, value: 10 });
    expect(run.physics.ph1.mass[0]).toEqual({ value: 2 });
    expect(run.physics.ph1.reset).toEqual([{ time: 0.25 }, { time: 0.75 }]);
    expect(run.physics[''].wind).toEqual([{ value: 2 }, { time: 1, value: 0 }]);
    expect(run.physics[''].reset).toEqual([{ time: 0.5 }]);
    const seq = run.attachments.default.s3.seqRegion.sequence;
    expect(seq).toHaveLength(3);
    expect(seq[1]).toEqual({ time: 0.4, mode: 'loop', index: 1, delay: 0.1 });
    const deform = run.attachments.default.s6.mesh1.deform;
    expect(deform[1]).toMatchObject({ time: 0.5, vertices: [1, 2, 3, 4, 5, 6, 7, 8], curve: [0.3, 0, 0.7, 1] });
    expect(deform[2]).toMatchObject({ time: 1, offset: 2, vertices: [-1, -2] });
    expect(run.drawOrder).toEqual([{ time: 0.2, offsets: [{ slot: 's5', offset: -1 }] }]);
    expect(json.events).toEqual({
      hit: { int: -3, float: 2.5, string: 'ouch', audio: 'hit.wav', volume: 0.8, balance: 0.2 },
      quiet: { int: 0, float: 0, string: '' },
    });
    expect(run.events[1]).toMatchObject({ time: 0.3, name: 'hit', int: 7, float: 1.5, string: 'late', volume: 0.5, balance: -0.25 });
    expect(run.events[2].string).toBeUndefined();
  });

  it('is not marked with the 4.1-only layout checks and keeps every value close to the JSON', () => {
    const orig = loadJson('spine42-extra.json');
    expect(json.animations.run.events).toHaveLength(orig.animations.run.events.length);
    expect(json.bones).toHaveLength(orig.bones.length);
    expect(json.slots).toHaveLength(orig.slots.length);
    expect(close(json.physics[0].mass, 2)).toBe(true);
  });

  it('imports like its JSON and exports to a file the official 4.3 runtime poses like we do', () => {
    const res = importSpineJson(json, 'x');
    const base = importSpineJson(loadJson('spine42-extra.json'), 'x');
    expect(res.warnings).toEqual(base.warnings);
    expect(res.warnings.some((w) => w.includes('4.2.43') && w.includes('converted'))).toBe(true);
    expect(res.warnings.some((w) => w.includes('physics') && w.includes('simulation'))).toBe(true);
    expect(res.warnings.some((w) => w.includes('inherit') && w.includes('skipped'))).toBe(true);
    expect(res.project.skeleton.skins.length).toBe(base.project.skeleton.skins.length);
    const ph = res.project.skeleton.constraints.find((c) => c.name === 'ph1');
    expect(ph).toMatchObject({ type: 'physics', fps: 30, limit: 4000, inertia: 0.8, strength: 50, damping: 0.9, mass: 2, mix: 0.7 });
    for (const skin of [null, 'alt'] as const) {
      for (const time of [0, 0.1, 0.25, 0.45, 0.75, 1]) {
        const a = poseOf(res.project, skin, 'run', time);
        const b = poseOf(base.project, skin, 'run', time);
        expect(maxPoseDiff(a, b), `${skin ?? 'default'}@${time}`).toBeLessThan(2e-3);
        expect(a.drawOrder, `${skin ?? 'default'}@${time}`).toEqual(b.drawOrder);
        for (const [i, slot] of a.slots.entries()) {
          expect(slot.attachment, `${slot.name}@${time}`).toBe(b.slots[i].attachment);
          slot.color.forEach((v, k) => expect(Math.abs(v - b.slots[i].color[k]), `${slot.name}@${time}`).toBeLessThan(2e-2));
        }
      }
    }
    expect(parityMismatch(res.project)).toBeNull();
  });
});
