/**
 * Spine 4.2 JSON and binary export (`src/core/export/spine42.ts`, `src/core/export/spineBinary42.ts`), the 4.2 export settings,
 * the engine needs and the CLI. A 4.2 file written from a project is read back with `importSpineJson` (our 4.2 importer,
 * `src/core/import/legacy.ts`): the imported rig must pose, colour and draw like the project. What 4.2 cannot hold is reported in
 * `warnings`.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { run } from '../cli/bone2d';
import { applyAnimation } from '../src/core/animate';
import { packAtlas, writeAtlas } from '../src/core/export/atlas';
import { engineNeeds } from '../src/core/export/engineNeeds';
import { readExportSettings } from '../src/core/export/settings';
import { SPINE42_VERSION, exportSpine42Json, spine43To42 } from '../src/core/export/spine42';
import { json42ToBinary } from '../src/core/export/spineBinary42';
import { binary4xToJson } from '../src/core/import/spineBinary4x';
import { importSpineJson } from '../src/core/import/spineJson';
import { parseAtlas } from '../src/core/import/atlas';
import { emptyProject, newAnimation, newBone, newSlot } from '../src/core/model';
import { encodePng } from '../cli/png';
import type { ImageRef, Project } from '../src/core/model';
import { compileSkeleton, createSkeleton } from '../src/core/skeleton';
import { DEMO_IMAGES, buildAdventurerProject } from '../src/store/demo/adventurer';
import { uid } from '../src/core/ids';

const loadJson = (name: string): any => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));
const loadBinary = (name: string): Uint8Array => new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));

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

function expectPoseClose(a: Pose, b: Pose, label: string, tolerance = 2e-4) {
  expect(
    a.bones.map((x) => x.name),
    `${label} bones`,
  ).toEqual(b.bones.map((x) => x.name));
  for (const [i, bone] of a.bones.entries())
    for (const [j, v] of bone.m.entries()) expect(Math.abs(v - b.bones[i].m[j]), `${label} ${bone.name}`).toBeLessThan(tolerance);
  expect(a.drawOrder, `${label} draw order`).toEqual(b.drawOrder);
  expect(
    a.slots.map((s) => s.name),
    label,
  ).toEqual(b.slots.map((s) => s.name));
  for (const [i, slot] of a.slots.entries()) {
    expect(slot.attachment, `${label} ${slot.name} attachment`).toBe(b.slots[i].attachment);
    slot.color.forEach((v, k) => expect(Math.abs(v - b.slots[i].color[k]), `${label} ${slot.name} color`).toBeLessThan(2e-2));
    if (slot.dark && b.slots[i].dark)
      slot.dark.forEach((v, k) => expect(Math.abs(v - b.slots[i].dark![k]), `${label} ${slot.name} dark`).toBeLessThan(2e-2));
    else expect(!!slot.dark, `${label} ${slot.name} dark`).toBe(!!b.slots[i].dark);
  }
}

function demoProject(): Project {
  const images: Record<string, ImageRef> = {};
  for (const image of DEMO_IMAGES) images[image.name] = { id: uid(), name: image.name, width: image.width, height: image.height };
  return buildAdventurerProject(images);
}

/** A small 4.3 document with every shape the 4.2 converter handles (and plenty it cannot). */
function synthetic43(): any {
  return {
    skeleton: { hash: 'h', spine: '4.3.13', x: 1, y: 2, width: 3, height: 4, referenceScale: 100, fps: 30, images: './img/' },
    bones: [{ name: 'root' }, { name: 'b', parent: 'root', inherit: 'noScale', x: 5 }],
    slots: [
      { name: 's1', bone: 'b', color: 'ff0000ff', dark: '112233' },
      { name: 's2', bone: 'b' },
      { name: 's3', bone: 'b' },
    ],
    constraints: [
      {
        type: 'ik',
        name: 'ik1',
        bones: ['b'],
        target: 'root',
        mix: 0.5,
        softness: 2,
        bendPositive: false,
        compress: true,
        stretch: true,
        scaleY: 'uniform',
      },
      { type: 'physics', name: 'ph', bone: 'b' },
      {
        type: 'transform',
        name: 'tc',
        bones: ['b'],
        source: 'root',
        localSource: true,
        localTarget: true,
        additive: true,
        clamp: true,
        properties: {
          rotate: { to: { rotate: {} } },
          x: { to: { x: {} } },
          y: { to: { y: {} } },
          scaleX: { to: { scaleX: {} } },
          scaleY: { to: { scaleY: {} } },
          shearY: { to: { shearY: {} } },
        },
        rotation: 5,
        x: 6,
        y: 7,
        scaleX: 0.1,
        scaleY: 0.2,
        shearY: 3,
        mixRotate: 0.4,
        mixX: 0.5,
        mixY: 0.5,
        mixScaleX: 0.6,
        mixScaleY: 0.6,
        mixShearY: 0.7,
      },
      {
        type: 'path',
        name: 'p',
        bones: ['b'],
        slot: 's1',
        positionMode: 'fixed',
        spacingMode: 'percent',
        rotateMode: 'chain',
        rotation: 10,
        position: 20,
        spacing: 0.3,
        mixRotate: 0.2,
        mixX: 0.4,
        mixY: 0.4,
      },
      { type: 'slider', name: 'sl', animation: 'run' },
    ],
    skins: [
      {
        name: 'default',
        attachments: {
          s1: {
            r: { type: 'region', path: 'r', width: 10, height: 20, sequence: { count: 2, start: 1, digits: 0, setup: 0 } },
            clip: { type: 'clipping', end: 's2', vertexCount: 3, vertices: [0, 0, 1, 0, 0, 1], convex: true, inverse: true },
            m: {
              type: 'mesh',
              uvs: [0, 0, 1, 0, 1, 1, 0, 1],
              triangles: [0, 1, 2, 0, 2, 3],
              vertices: [0, 0, 10, 0, 10, 10, 0, 10],
              hull: 4,
            },
          },
          s2: {
            m2: { type: 'mesh', uvs: [0, 0, 1, 0, 1, 1, 0, 1], triangles: [0, 1, 2, 0, 2, 3], vertices: [0, 0, 8, 0, 8, 8, 0, 8], hull: 4 },
            lm: { type: 'linkedmesh', path: 'm2', source: 'm2', timelines: false, width: 8, height: 8 },
            cross: { type: 'linkedmesh', path: 'm', source: 'm', slot: 's1', skin: 'default', width: 10, height: 10 },
          },
        },
      },
      {
        name: 'alt',
        ik: ['ik1'],
        slider: ['sl'],
        attachments: {
          s2: {
            orphan: { type: 'linkedmesh', path: 'gone', source: 'gone', slot: 's1', width: 1, height: 1 },
          },
        },
      },
    ],
    events: { ev: { int: 1, float: 2.5, string: 'x', audio: 'a.wav', volume: 0.8, balance: 0.1 } },
    animations: {
      run: {
        bones: {
          b: {
            rotate: [
              { time: 0, value: 0, curve: [0.25, 0, 0.75, 90] },
              { time: 1, value: 90 },
            ],
            translate: [
              { time: 0, x: 0, y: 0 },
              { time: 1, x: 10, y: 20 },
            ],
            inherit: [
              { time: 0, inherit: 'normal' },
              { time: 1, inherit: 'noScale' },
            ],
          },
        },
        slots: {
          s1: {
            rgba: [
              { time: 0, color: 'ff0000ff' },
              { time: 1, color: '00ff0080' },
            ],
            rgba2: [
              { time: 0, light: 'ffffffff', dark: '000000' },
              { time: 1, light: 'ff0000ff', dark: 'ff0000' },
            ],
          },
        },
        ik: {
          ik1: [
            { time: 0, mix: 1, softness: 0 },
            { time: 1, mix: 0.5, softness: 3, bendPositive: false },
          ],
        },
        transform: { tc: [{ time: 0, mixRotate: 1, mixX: 1, mixY: 1, mixScaleX: 1, mixScaleY: 1, mixShearY: 1 }] },
        path: {
          p: { position: [{ time: 0, value: 10 }], spacing: [{ time: 0, value: 0 }], mix: [{ time: 0, mixRotate: 1, mixX: 1, mixY: 1 }] },
        },
        physics: { ph: { inertia: [{ time: 0, value: 1 }] }, '': { reset: [{ time: 0.5 }] } },
        slider: { sl: { mix: [{ time: 0, value: 1 }] } },
        attachments: {
          default: {
            s2: {
              m2: {
                deform: [
                  { time: 0 },
                  { time: 0.5, offset: 2, vertices: [1, 2], curve: [0.65, 0.25, 0.85, 0.75] },
                  { time: 1, vertices: [3] },
                ],
                sequence: [{ time: 0, mode: 'loop', index: 1, delay: 0.1 }],
              },
            },
          },
        },
        drawOrder: [{ time: 0.2, offsets: [{ slot: 's1', offset: 1 }] }],
        drawOrderFolder: [{ slots: ['s1'], keys: [{ time: 0.3 }] }],
        events: [{ time: 0.5, name: 'ev', int: 2, float: 1.5, string: 'y' }],
      },
      idle: {},
    },
  };
}

describe('4.3 to 4.2 conversion', () => {
  const { json: out, warnings } = spine43To42(synthetic43());

  it('writes the 4.2 header and splits the constraints into the four arrays with one order counter', () => {
    expect(out.skeleton).toEqual({
      hash: 'h',
      spine: SPINE42_VERSION,
      x: 1,
      y: 2,
      width: 3,
      height: 4,
      referenceScale: 100,
      fps: 30,
      images: './img/',
    });
    expect(out.bones[1]).toMatchObject({ name: 'b', inherit: 'noScale' });
    expect(out.constraints).toBeUndefined();

    expect(out.ik).toEqual([
      {
        name: 'ik1',
        order: 0,
        bones: ['b'],
        target: 'root',
        mix: 0.5,
        softness: 2,
        bendPositive: false,
        compress: true,
        stretch: true,
        uniform: true,
      },
    ]);
    expect(out.physics).toEqual([{ name: 'ph', order: 1, bone: 'b', inertia: 0.5, damping: 0.85 }]);
    expect(out.transform).toEqual([
      {
        name: 'tc',
        order: 2,
        bones: ['b'],
        target: 'root',
        local: true,
        relative: true,
        rotation: 5,
        x: 6,
        y: 7,
        scaleX: 0.1,
        scaleY: 0.2,
        shearY: 3,
        mixRotate: 0.4,
        mixX: 0.5,
        mixY: 0.5,
        mixScaleX: 0.6,
        mixScaleY: 0.6,
        mixShearY: 0.7,
      },
    ]);
    expect(out.path).toEqual([
      {
        name: 'p',
        order: 3,
        bones: ['b'],
        target: 's1',
        positionMode: 'fixed',
        spacingMode: 'percent',
        rotateMode: 'chain',
        rotation: 10,
        position: 20,
        spacing: 0.3,
        mixRotate: 0.2,
        mixX: 0.4,
        mixY: 0.4,
      },
    ]);
  });

  it('converts skins, attachments, linked meshes and keeps what 4.2 supports', () => {
    const def = out.skins[0];
    expect(def.attachments.s1.r.sequence).toEqual({ count: 2, start: 1, digits: 0, setup: 0 });
    expect(def.attachments.s1.clip.inverse).toBeUndefined();
    expect(def.attachments.s1.clip.convex).toBeUndefined();
    expect(def.attachments.s2.lm).toMatchObject({ type: 'linkedmesh', path: 'm2', parent: 'm2', timelines: false });
    expect(def.attachments.s2.lm.source).toBeUndefined();
    expect(def.attachments.s2.cross.type).toBe('mesh');
    expect(def.attachments.s2.cross.uvs).toHaveLength(8);
    expect(def.attachments.s2.cross.source).toBeUndefined();
    expect(out.skins[1]).toMatchObject({ name: 'alt', ik: ['ik1'] });
    expect(out.skins[1].slider).toBeUndefined();
    expect(out.skins[1].attachments.s2).toEqual({});
    expect(out.events.ev).toEqual({ int: 1, float: 2.5, string: 'x', audio: 'a.wav', volume: 0.8, balance: 0.1 });
  });

  it('keeps the 4.2 animation groups and drops the 4.3-only ones', () => {
    const run = out.animations.run;
    expect(run.bones.b.inherit).toEqual([
      { time: 0, inherit: 'normal' },
      { time: 1, inherit: 'noScale' },
    ]);
    expect(run.bones.b.rotate[0]).toEqual({ time: 0, value: 0, curve: [0.25, 0, 0.75, 90] });
    expect(run.physics.ph.inertia).toHaveLength(1);
    expect(run.physics[''].reset).toEqual([{ time: 0.5 }]);
    expect(run.attachments.default.s2.m2.deform).toHaveLength(3);
    expect(run.attachments.default.s2.m2.sequence).toHaveLength(1);
    expect(run.drawOrder).toEqual([{ time: 0.2, offsets: [{ slot: 's1', offset: 1 }] }]);
    expect(run.events).toEqual([{ time: 0.5, name: 'ev', int: 2, float: 1.5, string: 'y' }]);
    expect(run.slider).toBeUndefined();
    expect(run.drawOrderFolder).toBeUndefined();
  });

  it('reports everything it could not carry over', () => {
    expect(warnings).toEqual(
      expect.arrayContaining([
        'transform constraint "tc" clamps its values; Spine 4.2 cannot clamp and the clamp was dropped',
        'slider constraint "sl" is not supported in Spine 4.2 and was skipped',
        'clipping "clip": convex and inverse are not supported in Spine 4.2 and were dropped',
        'linked mesh "cross" was written as a mesh copy: Spine 4.2 cannot link a mesh in another slot',
        'linked mesh "orphan" was skipped: its source mesh "gone" does not exist',
        'skin "alt": slider constraints are not supported in Spine 4.2 and were skipped',
        'animation "run": slider timelines are not supported in Spine 4.2 and were skipped',
        'animation "run": draw order folders are not supported in Spine 4.2 and were skipped',
      ]),
    );
  });

  it('folds simple transform constraint offsets and reports mappings 4.2 cannot express', () => {
    const doc = (properties: any, extra: any = {}) => ({
      bones: [{ name: 'root' }, { name: 'a', parent: 'root' }, { name: 't', parent: 'root' }],
      constraints: [{ type: 'transform', name: 'tc', bones: ['a'], source: 't', properties, x: 4, ...extra }],
    });
    const simple = spine43To42(doc({ x: { offset: 1, to: { x: { offset: 2 } } }, rotate: { to: { rotate: { scale: 1 } } } }));
    expect(simple.warnings).toEqual([]);
    expect(simple.json.transform[0]).toMatchObject({ x: 5, mixRotate: 1, mixX: 1, mixY: 0, mixScaleX: 0, mixScaleY: 0, mixShearY: 0 });
    const mapped = spine43To42(doc({ rotate: { to: { x: { scale: 2 } } } }, { localSource: true, localTarget: false }));
    expect(mapped.json.transform[0]).toMatchObject({ x: 4, mixRotate: 0, mixX: 1, mixY: 0, mixScaleX: 0, mixScaleY: 0, mixShearY: 0 });
    expect(mapped.warnings).toContain(
      'transform constraint "tc" has different local source and target settings; Spine 4.2 has one local setting',
    );
    expect(mapped.warnings).toContain(
      'transform constraint "tc" maps properties in a way Spine 4.2 cannot express; only matching offsets and mixes were kept',
    );
  });

  it('reports IK volume and physics scale Y modes, and keeps 4.2 defaults for physics', () => {
    const doc = {
      bones: [{ name: 'root' }, { name: 'a', parent: 'root' }],
      constraints: [
        { type: 'ik', name: 'i', bones: ['a'], target: 'root', scaleY: 'volume' },
        { type: 'physics', name: 'p', bone: 'a', scaleY: 'uniform', inertia: 0.5, damping: 0.85 },
      ],
    };
    const { json, warnings } = spine43To42(doc);
    expect(json.ik[0].uniform).toBeUndefined();
    expect(json.physics[0]).toMatchObject({ inertia: 0.5, damping: 0.85 });
    expect(json.physics[0].scaleY).toBeUndefined();
    expect(warnings).toContain('IK constraint "i": preserve volume is not supported in Spine 4.2 and only the X axis is scaled');
    expect(warnings).toContain('physics constraint "p": scale Y mode is not supported in Spine 4.2 and was dropped');
  });
});

describe('4.2 round trip', () => {
  it('a 4.2 rig (legacy42.json) exports back to the same constraints and poses with no warnings', () => {
    const original = importSpineJson(loadJson('legacy42.json'), 'x');
    const exported = exportSpine42Json(original.project.skeleton, { nonessential: true });
    expect(exported.warnings).toEqual([]);
    expect(exported.json.skeleton.spine).toBe(SPINE42_VERSION);
    expect(exported.json.constraints).toBeUndefined();
    expect(exported.json.ik.map((c: any) => c.name)).toEqual(['arm ik', 'leg ik', 'hand ik']);
    expect(exported.json.transform.map((c: any) => c.name)).toEqual(['tcA', 'tcB', 'tcC', 'tcD']);
    expect(exported.json.path.map((c: any) => c.name)).toEqual(['path tangent', 'path chain', 'path scale']);
    expect([...exported.json.ik, ...exported.json.transform, ...exported.json.path].map((c: any) => c.order)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
    ]);
    expect(exported.json.path[0].target).toBe('pathSlot');
    expect(exported.json.path[0].slot).toBeUndefined();
    expect(exported.json.transform[0]).toMatchObject({
      target: 'tcSrc',
      rotation: 10,
      x: 5,
      y: -5,
      mixRotate: 0.7,
      mixX: 0.8,
      mixY: 0.6,
      mixScaleX: 0.5,
      mixScaleY: 0.4,
      mixShearY: 0.3,
    });
    const back = importSpineJson(exported.json, 'x');
    expect(back.project.skeleton.constraints.map((c) => `${c.type}:${c.name}`)).toEqual(
      original.project.skeleton.constraints.map((c) => `${c.type}:${c.name}`),
    );
    for (const skin of [null, 'alt'] as const) {
      for (const [animation, times] of [
        [null, [0]],
        ['still', [0]],
        ['idle', [0, 0.13, 0.37, 0.7, 1.13]],
      ] as const) {
        for (const time of times) {
          const label = `${skin ?? 'default'}/${animation ?? 'setup'}@${time}`;
          expectPoseClose(poseOf(original.project, skin, animation, time), poseOf(back.project, skin, animation, time), label);
        }
      }
    }
  });

  it('keeps physics, sequences and audio of spine42-extra.json', () => {
    const original = importSpineJson(loadJson('spine42-extra.json'), 'x');
    const exported = exportSpine42Json(original.project.skeleton, { nonessential: true });
    expect(exported.json.physics.map((c: any) => c.name)).toEqual(['ph1', 'ph2']);
    expect(exported.json.physics[0]).toMatchObject({ order: 0, bone: 'phBone', inertia: 0.8, damping: 0.9 });
    expect(exported.json.physics[1]).toMatchObject({ order: 1, bone: 'b2', inertia: 1, damping: 1 });
    expect(exported.json.animations.run.physics.ph1.reset).toHaveLength(2);
    expect(exported.json.animations.run.attachments.default.s3.seqRegion.sequence).toHaveLength(3);
    const back = importSpineJson(exported.json, 'x');
    for (const time of [0, 0.25, 0.5, 0.9]) {
      expectPoseClose(poseOf(original.project, null, 'run', time), poseOf(back.project, null, 'run', time), `run@${time}`, 2e-3);
    }
  });

  it('round-trips the adventurer demo, with and without nonessential data', () => {
    const project = demoProject();
    for (const nonessential of [true, false]) {
      const exported = exportSpine42Json(project.skeleton, { nonessential });
      expect(exported.warnings).toEqual([]);
      const back = importSpineJson(exported.json, 'x').project;
      for (const animation of ['idle', 'walk'] as const) {
        for (let time = 0; time <= 1.0001; time += 0.07) {
          expectPoseClose(
            poseOf(project, null, animation, time),
            poseOf(back, null, animation, time),
            `${animation}@${time.toFixed(2)}/${nonessential}`,
            2e-3,
          );
        }
      }
    }
  });
});

describe('3.8 import to 4.2 export', () => {
  it('imports a Spine 3.8 JSON file and exports it as 4.2 that poses the same', () => {
    const original = importSpineJson(loadJson('spine38.json'), 'x');
    const exported = exportSpine42Json(original.project.skeleton, { nonessential: true });
    expect(exported.warnings).toEqual([]);
    expect(exported.json.skeleton.spine).toBe(SPINE42_VERSION);
    expect(exported.json.constraints).toBeUndefined();
    expect(exported.json.ik.map((c: any) => c.name)).toEqual(['arm ik', 'leg ik', 'hand ik']);
    expect(exported.json.transform.map((c: any) => c.name)).toEqual(['tcA', 'tcB', 'tcC', 'tcD']);
    expect(exported.json.path.map((c: any) => c.name)).toEqual(['path tangent', 'path chain', 'path scale']);
    const back = importSpineJson(exported.json, 'x');
    for (const skin of [null, 'alt'] as const) {
      for (const [animation, times] of [
        [null, [0]],
        ['still', [0]],
        ['idle', [0, 0.13, 0.37, 0.7, 1.13]],
      ] as const) {
        for (const time of times) {
          expectPoseClose(
            poseOf(original.project, skin, animation, time),
            poseOf(back.project, skin, animation, time),
            `${skin ?? 'default'}/${animation ?? 'setup'}@${time}`,
          );
        }
      }
    }
  });
});

describe('4.2 binary export', () => {
  it('writes the converted synthetic 4.3 document as 4.2 binary that reads back and poses like the JSON', () => {
    const converted = spine43To42(synthetic43()).json;
    const bytes = json42ToBinary(converted);
    const back = binary4xToJson(bytes);
    expect(back.skeleton.spine).toBe(SPINE42_VERSION);
    expect(back.skeleton.fps).toBe(30);
    expect(back.ik.map((c: any) => c.name)).toEqual(['ik1']);
    expect(back.transform.map((c: any) => c.name)).toEqual(['tc']);
    expect(back.path.map((c: any) => c.name)).toEqual(['p']);
    expect(back.physics.map((c: any) => c.name)).toEqual(['ph']);
    expect(back.ik[0]).toMatchObject({ bones: ['b'], target: 'root', mix: 0.5, softness: 2, compress: true, stretch: true, uniform: true });
    expect(back.ik[0].bendPositive).toBe(false);
    expect(back.transform[0]).toMatchObject({ target: 'root', local: true, relative: true, rotation: 5, x: 6, y: 7, shearY: 3 });
    expect(back.path[0]).toMatchObject({ target: 's1', positionMode: 'fixed', spacingMode: 'percent', rotateMode: 'chain', rotation: 10 });
    expect(back.skins.map((s: any) => s.name)).toEqual(['default', 'alt']);
    expect(back.skins[0].attachments.s1.r.sequence).toEqual({ count: 2, start: 1, digits: 0, setup: 0 });
    expect(back.skins[0].attachments.s2.lm).toMatchObject({ type: 'linkedmesh', parent: 'm2', timelines: false });
    expect(back.skins[0].attachments.s2.cross.type).toBe('mesh');
    expect(back.events.ev).toEqual({ int: 1, float: 2.5, string: 'x', audio: 'a.wav', volume: 0.8, balance: 0.1 });
    expect(back.animations.run.bones.b.inherit).toEqual([{ inherit: 'normal' }, { time: 1, inherit: 'noScale' }]);
    expect(back.animations.run.physics[''].reset).toEqual([{ time: 0.5 }]);
    expect(back.animations.run.attachments.default.s2.m2.sequence).toHaveLength(1);
    expect(back.animations.run.drawOrder).toEqual([{ time: 0.2, offsets: [{ slot: 's1', offset: 1 }] }]);
    const fromJson = importSpineJson(converted, 'json').project;
    const fromBinary = importSpineJson(back, 'binary').project;
    expectPoseClose(poseOf(fromJson, null, 'run', 0.6), poseOf(fromBinary, null, 'run', 0.6), 'synthetic run');
    expectPoseClose(poseOf(fromJson, 'alt', 'run', 0.6), poseOf(fromBinary, 'alt', 'run', 0.6), 'synthetic alt run');
  });

  it('writes legacy42.json as 4.2 binary and poses like the original file', () => {
    const original = importSpineJson(loadJson('legacy42.json'), 'x');
    const exported = exportSpine42Json(original.project.skeleton, { nonessential: true });
    const bytes = json42ToBinary(exported.json);
    expect(bytes.length).toBeLessThan(JSON.stringify(exported.json).length);
    const back = importSpineJson(binary4xToJson(bytes), 'x');
    for (const skin of [null, 'alt'] as const) {
      for (const [animation, times] of [
        [null, [0]],
        ['still', [0]],
        ['idle', [0, 0.13, 0.37, 0.7, 1.13]],
      ] as const) {
        for (const time of times) {
          expectPoseClose(
            poseOf(original.project, skin, animation, time),
            poseOf(back.project, skin, animation, time),
            `${skin ?? 'default'}/${animation ?? 'setup'}@${time}`,
          );
        }
      }
    }
  });

  it('round-trips the official spine42.skel fixture through import, export and binary with the same poses', () => {
    const original = importSpineJson(binary4xToJson(loadBinary('spine42.skel')), 'x');
    const exported = exportSpine42Json(original.project.skeleton, { nonessential: true });
    const back = importSpineJson(binary4xToJson(json42ToBinary(exported.json)), 'x');
    for (const [animation, times] of [
      [null, [0]],
      ['still', [0]],
      ['idle', [0, 0.13, 0.37, 0.7, 1.13]],
    ] as const) {
      for (const time of times) {
        expectPoseClose(
          poseOf(original.project, null, animation, time),
          poseOf(back.project, null, animation, time),
          `spine42.skel/${animation ?? 'setup'}@${time}`,
        );
      }
    }
  });

  it('keeps physics, sequences and audio of spine42-extra through 4.2 binary', () => {
    const original = importSpineJson(loadJson('spine42-extra.json'), 'x');
    const exported = exportSpine42Json(original.project.skeleton, { nonessential: true });
    const bytes = json42ToBinary(exported.json);
    const back = importSpineJson(binary4xToJson(bytes), 'x');
    for (const time of [0, 0.25, 0.5, 0.9]) {
      expectPoseClose(poseOf(original.project, null, 'run', time), poseOf(back.project, null, 'run', time), `binary run@${time}`, 2e-3);
    }
  });

  it('round-trips the adventurer demo through 4.2 binary, with and without nonessential data', () => {
    const project = demoProject();
    for (const nonessential of [true, false]) {
      const exported = exportSpine42Json(project.skeleton, { nonessential });
      const bytes = json42ToBinary(exported.json);
      expect(bytes.length).toBeLessThan(JSON.stringify(exported.json).length);
      const back = importSpineJson(binary4xToJson(bytes), 'x').project;
      for (const animation of ['idle', 'walk'] as const) {
        for (let time = 0; time <= 1.0001; time += 0.09) {
          expectPoseClose(
            poseOf(project, null, animation, time),
            poseOf(back, null, animation, time),
            `${animation}@${time.toFixed(2)}/${nonessential}`,
            2e-3,
          );
        }
      }
    }
  });

  it('imports Spine 3.8 data, exports 4.2 binary and poses the same', () => {
    const original = importSpineJson(loadJson('spine38.json'), 'x');
    const exported = exportSpine42Json(original.project.skeleton, { nonessential: true });
    const back = importSpineJson(binary4xToJson(json42ToBinary(exported.json)), 'x');
    for (const time of [0, 0.13, 0.37, 0.7, 1.13]) {
      expectPoseClose(poseOf(original.project, null, 'idle', time), poseOf(back.project, null, 'idle', time), `3.8 to 4.2 binary@${time}`);
    }
  });
});

describe('4.2 settings, atlas and engine needs', () => {
  it('the export settings remember 4.2 and its file format and default to 4.3', () => {
    expect(readExportSettings(undefined).spineVersion).toBe('4.3');
    expect(readExportSettings({ spineVersion: '4.2' }).spineVersion).toBe('4.2');
    expect(readExportSettings({ spineVersion: '4.2', format: 'binary' })).toMatchObject({ spineVersion: '4.2', format: 'binary' });
    expect(readExportSettings({ spineVersion: '2.1' }).spineVersion).toBe('4.3');
  });

  it('writes the 4.x atlas text for 4.2 (bounds / offsets / rotate:90), which the atlas parser reads back', () => {
    const pages = packAtlas(
      [
        { name: 'head', width: 20, height: 12, offsetX: 3, offsetY: 2, originalWidth: 28, originalHeight: 18 },
        { name: 'hand', width: 9, height: 30 },
      ],
      { maxSize: 128, padding: 1, rotate: true },
    );
    const text = writeAtlas(pages, (i) => `page${i}.png`, { filter: 'Nearest', version: '4.2' });
    expect(text).toContain('bounds:');
    expect(text).not.toContain('xy:');
    expect(text).toContain('pma:false');
    const parsed = parseAtlas(text);
    const modern = parseAtlas(writeAtlas(pages, (i) => `page${i}.png`, { filter: 'Nearest' }));
    expect(parsed[0].regions).toEqual(modern[0].regions);
  });

  it('the engine needs talk about the 4.2 runtimes, require physics and sequences, and leave out what 4.2 does not have', () => {
    const rig = importSpineJson(loadJson('spine42-extra.json'), 'x').project;
    const modern = engineNeeds(rig.skeleton, {});
    expect(modern.some((n) => n.id === 'version' && n.text.includes('Spine 4.3'))).toBe(true);
    const v42 = engineNeeds(rig.skeleton, { spineVersion: '4.2' });
    expect(v42.some((n) => n.id === 'version42' && n.text.includes('Spine 4.2'))).toBe(true);
    expect(v42.some((n) => n.id === 'physics')).toBe(true);
    expect(v42.some((n) => n.id === 'sequence')).toBe(true);
    expect(v42.some((n) => n.id === 'version' || n.id === 'version38')).toBe(false);
    const binary42 = engineNeeds(rig.skeleton, { spineVersion: '4.2', format: 'binary' });
    expect(binary42.some((n) => n.id === 'binary' && n.text.includes('.skel'))).toBe(true);
    const doc = structuredClone(rig.skeleton);
    doc.constraints.push({ id: 's1', type: 'slider', name: 's' } as never);
    doc.animations[0].drawOrderFolder = { f1: [{ time: 0, order: [] }] };
    const with43 = engineNeeds(doc, {});
    expect(with43.map((n) => n.id)).toEqual(expect.arrayContaining(['slider', 'folder']));
    const with42 = engineNeeds(doc, { spineVersion: '4.2' });
    expect(with42.map((n) => n.id)).not.toContain('slider');
    expect(with42.map((n) => n.id)).not.toContain('folder');
  });
});

describe('CLI 4.2 export', () => {
  function tempProject() {
    const dir = mkdtempSync(join(tmpdir(), 'bone2d-cli42-'));
    const p = emptyProject('hero');
    p.skeleton.bones = [];
    const root = newBone({ name: 'root', length: 40 });
    const child = newBone({ name: 'child', parent: root.id, x: 40, length: 20 });
    p.skeleton.bones.push(root, child);
    const anim = newAnimation('idle', 1);
    anim.bones[child.id] = {
      rotate: [
        { time: 0, value: [0], curve: [0.25, 0, 0.75, 1] },
        { time: 1, value: [45] },
      ],
    };
    p.skeleton.animations.push(anim);
    const path = join(dir, 'hero.bone2d');
    writeFileSync(path, JSON.stringify({ bone2d: 1, project: p, images: {} }));
    return { dir, path };
  }
  const io = () => {
    const o: string[] = [];
    const e: string[] = [];
    return { out: (s: string) => void o.push(s), err: (s: string) => void e.push(s), o, e };
  };

  it('writes a Spine 4.2 JSON file that imports again', () => {
    const { dir, path } = tempProject();
    const out = join(dir, 'out');
    const r = io();
    expect(run(['export', path, out, '--version', '4.2', '--no-images'], r)).toBe(0);
    const json = JSON.parse(readFileSync(join(out, 'hero.json'), 'utf8'));
    expect(json.skeleton.spine).toBe(SPINE42_VERSION);
    expect(json.constraints).toBeUndefined();
    expect(json.animations.idle.bones.child.rotate[0]).toEqual({ value: 0, curve: [0.25, 0, 0.75, 45] });
    expect(r.o.join('')).toContain(`Spine ${SPINE42_VERSION}`);
    const imported = importSpineJson(json, 'back');
    expect(imported.warnings.some((w) => w.includes(SPINE42_VERSION) && w.includes('converted'))).toBe(true);
    expect(imported.project.skeleton.animations[0].name).toBe('idle');
    rmSync(dir, { recursive: true, force: true });
  });

  it('writes a Spine 4.2 binary .skel that imports again', () => {
    const { dir, path } = tempProject();
    const out = join(dir, 'out');
    const r = io();
    expect(run(['export', path, out, '--version', '4.2', '--format', 'binary', '--no-images'], r)).toBe(0);
    const bytes = new Uint8Array(readFileSync(join(out, 'hero.skel')));
    const json = binary4xToJson(bytes);
    expect(json.skeleton.spine).toBe(SPINE42_VERSION);
    expect(json.constraints).toBeUndefined();
    expect(json.animations.idle.bones.child.rotate[0]).toEqual({ value: 0, curve: [0.25, 0, 0.75, 45] });
    expect(r.o.join('')).toContain(`Spine ${SPINE42_VERSION}, binary`);
    const imported = importSpineJson(json, 'back');
    expect(imported.project.skeleton.animations[0].name).toBe('idle');
    rmSync(dir, { recursive: true, force: true });
  });

  it('writes a 4.2 binary skeleton together with its atlas and WeChat guide', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bone2d-cli42-'));
    const p = emptyProject('hero');
    p.skeleton.bones = [];
    const root = newBone({ name: 'root', length: 40 });
    p.skeleton.bones.push(root);
    const slot = newSlot({ name: 's', bone: root.id });
    p.skeleton.slots.push(slot);
    p.skeleton.skins[0].attachments = {};
    p.skeleton.skins[0].attachments[slot.id] = {
      img: {
        type: 'region',
        name: 'img',
        path: 'img',
        x: 0,
        y: 0,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        width: 8,
        height: 8,
        color: [1, 1, 1, 1],
      },
    };
    const data = new Uint8Array(8 * 8 * 4).fill(255);
    const url = `data:image/png;base64,${encodePng(8, 8, data).toString('base64')}`;
    const path = join(dir, 'hero.bone2d');
    writeFileSync(path, JSON.stringify({ bone2d: 1, project: p, images: { img: url } }));
    const out = join(dir, 'out');
    const r = io();
    expect(run(['export', path, out, '--version', '4.2', '--format', 'binary', '--atlas', '--wechat'], r)).toBe(0);
    const bytes = new Uint8Array(readFileSync(join(out, 'hero.skel')));
    expect(binary4xToJson(bytes).skeleton.spine).toBe(SPINE42_VERSION);
    expect(readFileSync(join(out, 'hero.atlas'), 'utf8')).toContain('bounds:');
    const guide = readFileSync(join(out, 'README.wechat.md'), 'utf8');
    expect(guide).toContain('Spine 4.2 数据（`hero.skel`）');
    expect(guide).toContain('new spine.SkeletonBinary(atlas)');
    expect(guide).toContain('请使用与数据版本对应的 Spine 4.2 运行时');
    expect(guide).not.toContain('hero.json');
    rmSync(dir, { recursive: true, force: true });
  });
});
