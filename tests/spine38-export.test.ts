/**
 * Spine 3.8 JSON export (`src/core/export/spine38.ts`), the 3.8 atlas format, the export settings that select it and the CLI.
 * A 3.8 file written from a project is read back with `importSpineJson` (our 3.8 importer, `src/core/import/spine38.ts`):
 * the imported rig must pose, colour and draw like the project. What 3.8 cannot hold is reported in `warnings`.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { run } from '../cli/bone2d';
import { applyAnimation } from '../src/core/animate';
import { parseAtlas } from '../src/core/import/atlas';
import { packAtlas, writeAtlas } from '../src/core/export/atlas';
import { engineNeeds } from '../src/core/export/engineNeeds';
import { readExportSettings } from '../src/core/export/settings';
import { SPINE38_VERSION, exportSpine38Json, spine43To38 } from '../src/core/export/spine38';
import { json38ToBinary } from '../src/core/export/spineBinary38';
import { binary38ToJson } from '../src/core/import/spineBinary38';
import { importSpineJson } from '../src/core/import/spineJson';
import { emptyProject, newAnimation, newBone, newSlot } from '../src/core/model';
import type { ImageRef, Project } from '../src/core/model';
import { compileSkeleton, createSkeleton } from '../src/core/skeleton';
import { decodePng, encodePng } from '../cli/png';
import { DEMO_IMAGES, buildAdventurerProject } from '../src/store/demo/adventurer';
import { uid } from '../src/core/ids';

const loadJson = (name: string): any => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));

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

function maxBoneDiff(a: Pose, b: Pose): number {
  expect(a.bones.map((x) => x.name)).toEqual(b.bones.map((x) => x.name));
  let max = 0;
  for (const [i, bone] of a.bones.entries()) for (const [j, v] of bone.m.entries()) max = Math.max(max, Math.abs(v - b.bones[i].m[j]));
  return max;
}

function expectPoseClose(a: Pose, b: Pose, label: string, tolerance = 2e-4) {
  expect(maxBoneDiff(a, b), label).toBeLessThan(tolerance);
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

/** A small 4.3 document with every shape the 3.8 converter handles (and a few it cannot). */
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
            lm: { type: 'linkedmesh', path: 'm2', parent: 'm2', source: 'm2', timelines: false, width: 8, height: 8 },
            cross: { type: 'linkedmesh', path: 'm', source: 'm', slot: 's1', skin: 'default', width: 10, height: 10 },
          },
        },
      },
      {
        name: 'alt',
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
            translatex: [
              { time: 0, value: 0 },
              { time: 0.5, value: 5, curve: [0.65, 5, 0.85, 0] },
              { time: 1, value: 0 },
            ],
            scalex: [
              { time: 0, value: 1, curve: [0.2, 1.2, 0.8, 1.8] },
              { time: 1, value: 2 },
            ],
            shear: [
              { time: 0, x: 0, y: 0 },
              { time: 1, x: 0, y: 30 },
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
              { time: 0, color: 'ff0000ff', curve: [0.2, 1, 0.8, 0, 0.2, 0, 0.8, 1, 0.2, 0, 0.8, 1, 0.2, 1, 0.8, 0.501961] },
              { time: 1, color: '00ff0080' },
            ],
            attachment: [
              { time: 0, name: null },
              { time: 0.5, name: 'r' },
            ],
          },
          s2: {
            rgba2: [
              { time: 0, light: 'ffffffff', dark: '000000', curve: 'stepped' },
              { time: 1, light: 'ff0000ff', dark: 'ff0000' },
            ],
          },
          s3: {
            rgb: [
              { time: 0, color: 'ffffff' },
              { time: 1, color: 'ff0000' },
            ],
          },
        },
        ik: {
          ik1: [
            { time: 0, mix: 1, softness: 0, curve: [0.1, 1, 0.9, 0.5, 0.1, 0, 0.9, 3] },
            { time: 1, mix: 0.5, softness: 3, bendPositive: false },
          ],
        },
        transform: {
          tc: [
            { time: 0, mixRotate: 1, mixX: 1, mixY: 1, mixScaleX: 1, mixScaleY: 1, mixShearY: 1 },
            { time: 1, mixRotate: 0.2, mixX: 0.3, mixY: 0.3, mixScaleX: 0.4, mixScaleY: 0.4, mixShearY: 0.5 },
          ],
        },
        path: {
          p: {
            position: [
              { time: 0, value: 10 },
              { time: 1, value: 20 },
            ],
            spacing: [
              { time: 0, value: 0 },
              { time: 1, value: 5 },
            ],
            mix: [
              { time: 0, mixRotate: 1, mixX: 1, mixY: 1 },
              { time: 1, mixRotate: 0.5, mixX: 0.6, mixY: 0.6 },
            ],
          },
        },
        physics: { ph: { inertia: [{ time: 0, value: 1 }] } },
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
        events: [
          { time: 0.5, name: 'ev', int: 2, float: 1.5, string: 'y' },
          { time: 0.7, name: 'ev' },
        ],
      },
      idle: {},
    },
  };
}

describe('4.3 to 3.8 conversion', () => {
  const { json: out, warnings } = spine43To38(synthetic43());

  it('writes the 3.8 header, bones (transform instead of inherit) and constraint arrays with order numbers', () => {
    expect(out.skeleton).toEqual({ hash: 'h', spine: SPINE38_VERSION, x: 1, y: 2, width: 3, height: 4, fps: 30, images: './img/' });
    expect(out.skeleton.referenceScale).toBeUndefined();
    expect(out.bones[1]).toMatchObject({ name: 'b', transform: 'noScale' });
    expect(out.bones[1].inherit).toBeUndefined();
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
    expect(out.transform).toEqual([
      {
        name: 'tc',
        order: 1,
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
        rotateMix: 0.4,
        translateMix: 0.5,
        scaleMix: 0.6,
        shearMix: 0.7,
      },
    ]);
    expect(out.path).toEqual([
      {
        name: 'p',
        order: 2,
        bones: ['b'],
        target: 's1',
        positionMode: 'fixed',
        spacingMode: 'percent',
        rotateMode: 'chain',
        rotation: 10,
        position: 20,
        spacing: 0.3,
        rotateMix: 0.2,
        translateMix: 0.4,
      },
    ]);
  });

  it('reports what it could not carry over', () => {
    const expected = [
      'physics constraint "ph" is not supported in Spine 3.8 and was skipped',
      'slider constraint "sl" is not supported in Spine 3.8 and was skipped',
      'sequence of attachment "r" is not supported in Spine 3.8 and was omitted',
      'clipping "clip": convex and inverse are not supported in Spine 3.8 and were dropped',
      'linked mesh "cross" was written as a mesh copy: Spine 3.8 cannot link a mesh in another slot',
      'linked mesh "orphan" was skipped: its source mesh "gone" does not exist',
      'transform constraint "tc" clamps its values; Spine 3.8 cannot clamp and the clamp was dropped',
      'animation "run": split timelines of "b.translate" have different key times; they were merged approximately',
      'animation "run": inherit timelines are not supported and were skipped',
      'animation "run": physics timelines are not supported in Spine 3.8 and were skipped',
      'animation "run": slider timelines are not supported in Spine 3.8 and were skipped',
      'animation "run": sequence timelines are not supported in Spine 3.8 and were skipped',
      'animation "run": draw order folders are not supported in Spine 3.8 and were skipped',
    ];
    for (const w of expected) expect(warnings, w).toContain(w);
    expect(warnings.filter((w) => /mixes X and Y|different local|maps properties|curves of/.test(w))).toEqual([]);
  });

  it('converts skins and attachments: links become parent/deform, cross-slot links become mesh copies', () => {
    const def = out.skins[0];
    expect(def.name).toBe('default');
    const s1 = def.attachments.s1;
    expect(s1.r).toMatchObject({ type: 'region', path: 'r', width: 10, height: 20 });
    expect(s1.r.sequence).toBeUndefined();
    expect(s1.clip).toMatchObject({ type: 'clipping', end: 's2', vertexCount: 3 });
    expect(s1.clip.convex).toBeUndefined();
    expect(s1.clip.inverse).toBeUndefined();
    const s2 = def.attachments.s2;
    expect(s2.lm).toMatchObject({ type: 'linkedmesh', path: 'm2', parent: 'm2', deform: false, width: 8, height: 8 });
    expect(s2.lm.source).toBeUndefined();
    expect(s2.lm.timelines).toBeUndefined();
    // the copy of the mesh in s1 keeps its shape and takes the linked mesh's own name, path and size
    expect(s2.cross).toMatchObject({
      type: 'mesh',
      path: 'm',
      width: 10,
      height: 10,
      uvs: [0, 0, 1, 0, 1, 1, 0, 1],
      triangles: [0, 1, 2, 0, 2, 3],
      vertices: [0, 0, 10, 0, 10, 10, 0, 10],
      hull: 4,
    });
    expect(s2.cross.source).toBeUndefined();
    expect(s2.cross.slot).toBeUndefined();
    // the linked mesh whose source does not exist is left out
    expect(out.skins[1].attachments.s2.orphan).toBeUndefined();
  });

  it('converts bone timelines: angle, split axes merged, shared normalized curves', () => {
    const b = out.animations.run.bones.b;
    expect(b.inherit).toBeUndefined();
    expect(b.rotate[0]).toEqual({ angle: 0, curve: 0.25, c2: 0, c3: 0.75, c4: 1 });
    expect(b.rotate[1]).toEqual({ time: 1, angle: 90 });
    // translate got a key at 0.5 from translatex; the split axis wins over the paired one where it has keys
    expect(b.translate.map((k: any) => k.time ?? 0)).toEqual([0, 0.5, 1]);
    expect(b.translate[0]).toEqual({ x: 0, y: 0 });
    expect(b.translate[1].x).toBeCloseTo(5, 4);
    expect(b.translate[1].y).toBeCloseTo(10, 4);
    expect(b.translate[2].x).toBe(0);
    expect(b.translate[2].y).toBe(20);
    expect(b.translate[1]).toMatchObject({ curve: 0.3, c2: 0, c3: 0.7, c4: 1 });
    // scale from scalex only: the Y axis stays at the default 1, the curve is the one of the axis
    expect(b.scale).toEqual([
      { x: 1, y: 1, curve: 0.2, c2: 0.2, c3: 0.8, c4: 0.8 },
      { time: 1, x: 2, y: 1 },
    ]);
    expect(b.shear).toEqual([
      { x: 0, y: 0 },
      { time: 1, x: 0, y: 30 },
    ]);
  });

  it('converts slot colour timelines to color / twoColor and attachment keys', () => {
    const slots = out.animations.run.slots;
    expect(slots.s1.color).toEqual([
      { color: 'ff0000ff', curve: 0.2, c2: 0, c3: 0.8, c4: 1 },
      { time: 1, color: '00ff0080' },
    ]);
    expect(slots.s1.attachment).toEqual([{ name: null }, { time: 0.5, name: 'r' }]);
    expect(slots.s2.twoColor).toEqual([
      { light: 'ffffffff', dark: '000000', curve: 'stepped' },
      { time: 1, light: 'ff0000ff', dark: 'ff0000' },
    ]);
    // rgb takes the setup alpha of the slot (s3 has no colour of its own: ffffffff)
    expect(slots.s3.color).toEqual([{ color: 'ffffffff' }, { time: 1, color: 'ff0000ff' }]);
  });

  it('converts IK, transform and path constraint timelines', () => {
    const run = out.animations.run;
    expect(run.ik.ik1).toEqual([
      { curve: 0.1, c2: 0, c3: 0.9, c4: 1 },
      { time: 1, mix: 0.5, softness: 3, bendPositive: false },
    ]);
    expect(run.transform.tc).toEqual([
      { rotateMix: 1, translateMix: 1, scaleMix: 1, shearMix: 1 },
      { time: 1, rotateMix: 0.2, translateMix: 0.3, scaleMix: 0.4, shearMix: 0.5 },
    ]);
    expect(run.path.p).toEqual({
      position: [{ position: 10 }, { time: 1, position: 20 }],
      spacing: [{ spacing: 0 }, { time: 1, spacing: 5 }],
      mix: [
        { rotateMix: 1, translateMix: 1 },
        { time: 1, rotateMix: 0.5, translateMix: 0.6 },
      ],
    });
  });

  it('moves deform timelines to deform[skin][slot][attachment], keeps draw order and events', () => {
    const run = out.animations.run;
    expect(run.attachments).toBeUndefined();
    expect(run.physics).toBeUndefined();
    expect(run.slider).toBeUndefined();
    expect(run.drawOrderFolder).toBeUndefined();
    expect(run.drawOrder).toEqual([{ time: 0.2, offsets: [{ slot: 's1', offset: 1 }] }]);
    expect(run.events).toEqual([
      { time: 0.5, name: 'ev', int: 2, float: 1.5, string: 'y' },
      { time: 0.7, name: 'ev' },
    ]);
    expect(run.deform.default.s2.m2).toEqual([
      {},
      { time: 0.5, offset: 2, vertices: [1, 2], curve: 0.3, c2: 0.25, c3: 0.7, c4: 0.75 },
      { time: 1, vertices: [3] },
    ]);
  });

  it('warns about different channel curves and different X / Y mixes', () => {
    const doc = synthetic43();
    const shear = doc.animations.run.bones.b.shear;
    shear[1].x = 20;
    shear[0].curve = [0.2, 0, 0.8, 20, 0.4, 0, 0.6, 30];
    doc.animations.run.transform.tc[1].mixY = 0.9;
    doc.animations.run.path.p.mix[1].mixY = 0.2;
    doc.constraints[2].mixY = 0.1;
    doc.constraints[3].mixY = 0.8;
    doc.constraints[2].localTarget = false;
    doc.constraints[2].properties.rotate.to.rotate.scale = 2;
    const res = spine43To38(doc);
    expect(res.warnings).toContain(
      'transform constraint "tc" has different local source and target settings; Spine 3.8 has one local setting',
    );
    expect(res.warnings).toContain(
      'transform constraint "tc" maps properties in a way Spine 3.8 cannot express; only matching offsets and mixes were kept',
    );
    expect(res.warnings).toContain(
      'transform constraint "tc" mixes X and Y differently; Spine 3.8 has one mix per property (the average is used)',
    );
    expect(res.warnings).toContain('path constraint "p" mixes X and Y differently; Spine 3.8 has one translate mix (the average is used)');
    expect(res.warnings).toContain('animation "run": the curves of "b.shear" differ; one shared curve was written');
    expect(res.warnings).toContain(
      'animation "run": transform constraint "tc" mixes X and Y differently; Spine 3.8 has one mix per property (the average is used)',
    );
    expect(res.warnings).toContain(
      'animation "run": path constraint "p" mixes X and Y differently; Spine 3.8 has one translate mix (the average is used)',
    );
    // averaged mixes in the setup and the timelines
    expect(res.json.transform[0]).toMatchObject({ translateMix: 0.3, scaleMix: 0.6, local: true });
    expect(res.json.transform[0].rotateMix).toBe(0.4);
    expect(res.json.path[0].translateMix).toBeCloseTo(0.6, 4);
    expect(res.json.animations.run.transform.tc[1]).toMatchObject({ translateMix: 0.6 });
    expect(res.json.animations.run.path.p.mix[1]).toMatchObject({ translateMix: 0.4 });
  });

  it('turns the rgb / alpha timelines into full color keys and handles IK preserve volume', () => {
    const doc = synthetic43();
    doc.slots[2].color = '33669980'; // setup alpha 0x80 for the rgb timeline, setup rgb for the alpha timeline
    doc.slots[2].bone = 'b';
    doc.animations.run.slots.s3 = {
      alpha: [
        { time: 0, value: 1, curve: [0.1, 0.95, 0.9, 0.55] },
        { time: 1, value: 0.5 },
      ],
    };
    doc.constraints[0].scaleY = 'volume';
    const res = spine43To38(doc);
    expect(res.json.animations.run.slots.s3.color).toEqual([
      { color: '336699ff', curve: 0.1, c2: 0.1, c3: 0.9, c4: 0.9 },
      { time: 1, color: '33669980' },
    ]);
    expect(res.json.ik[0].uniform).toBeUndefined();
    expect(res.warnings).toContain('IK constraint "ik1": preserve volume is not supported in Spine 3.8 and only the X axis is scaled');
  });

  it('keeps the 4.3 document untouched', () => {
    const doc = synthetic43();
    const before = JSON.stringify(doc);
    spine43To38(doc);
    expect(JSON.stringify(doc)).toBe(before);
  });
});

describe('3.8 export of real rigs', () => {
  it('a 3.8 file exported and imported again poses, colours and draws the same', () => {
    const raw = loadJson('spine38.json');
    const original = importSpineJson(raw, 'x');
    const exported = exportSpine38Json(original.project.skeleton, { nonessential: true });
    expect(exported.warnings).toEqual([]);
    expect(exported.json.skeleton.spine).toBe(SPINE38_VERSION);
    expect(exported.json.skeleton.referenceScale).toBeUndefined();
    expect(exported.json.ik.map((c: any) => c.name)).toEqual(['arm ik', 'leg ik', 'hand ik']);
    expect(exported.json.transform.map((c: any) => c.name)).toEqual(['tcA', 'tcB', 'tcC', 'tcD']);
    expect(exported.json.path.map((c: any) => c.name)).toEqual(['path tangent', 'path chain', 'path scale']);
    const back = importSpineJson(exported.json, 'x');
    expect(back.warnings.some((w) => w.includes('3.8.99') && w.includes('converted'))).toBe(true);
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

  it('the adventurer demo with its meshes and animations round-trips without warnings', () => {
    const project = demoProject();
    const exported = exportSpine38Json(project.skeleton, { nonessential: true });
    expect(exported.warnings).toEqual([]);
    const back = importSpineJson(exported.json, 'x');
    for (const animation of ['idle', 'walk'] as const) {
      for (let time = 0; time <= 1.0001; time += 0.07) {
        expectPoseClose(
          poseOf(project, null, animation, time),
          poseOf(back.project, null, animation, time),
          `${animation}@${time.toFixed(2)}`,
          2e-3,
        );
      }
    }
  });

  it('a 4.2 rig keeps its constraints, skins and key values at key times; lossy parts are reported', () => {
    const original = importSpineJson(loadJson('legacy42.json'), 'x');
    const exported = exportSpine38Json(original.project.skeleton, { nonessential: true });
    expect(exported.warnings.some((w) => w.includes('transform constraint "tcA"') && w.includes('mixes X and Y differently'))).toBe(true);
    expect(exported.warnings.some((w) => w.includes('the curves of') && w.includes('differ'))).toBe(true);
    expect(exported.json.skeleton.spine).toBe(SPINE38_VERSION);
    expect(exported.json.constraints).toBeUndefined();
    expect(exported.json.ik).toHaveLength(3);
    expect(exported.json.transform).toHaveLength(4);
    expect(exported.json.path).toHaveLength(3);
    const back = importSpineJson(exported.json, 'x');
    expect(back.project.skeleton.bones.map((b) => b.name)).toEqual(original.project.skeleton.bones.map((b) => b.name));
    expect(back.project.skeleton.constraints.map((c) => `${c.type}:${c.name}`)).toEqual(
      original.project.skeleton.constraints.map((c) => `${c.type}:${c.name}`),
    );
    expect(back.project.skeleton.skins.map((s) => s.name)).toEqual(original.project.skeleton.skins.map((s) => s.name));
    // key times are exact: curves were the only approximation
    for (const skin of [null, 'alt'] as const) {
      for (const time of [0, 0.6, 1.2]) {
        const a = poseOf(original.project, skin, 'idle', time);
        const b = poseOf(back.project, skin, 'idle', time);
        expect(b.drawOrder).toEqual(a.drawOrder);
        expect(b.slots.map((s) => s.attachment)).toEqual(a.slots.map((s) => s.attachment));
        expect(b.bones.map((x) => x.name)).toEqual(a.bones.map((x) => x.name));
        // the legs and torso follow no lossy constraint: their transforms match exactly
        for (const name of ['legU', 'legL', 'foot', 'torso', 'head']) {
          const i = a.bones.findIndex((x) => x.name === name);
          if (i < 0) continue;
          for (const [j, v] of a.bones[i].m.entries()) expect(Math.abs(v - b.bones[i].m[j]), `${skin}/${name}@${time}`).toBeLessThan(2e-3);
        }
      }
    }
  });

  it('reports physics, sliders, sequences and folders of a 4.2 rig', () => {
    const rig = importSpineJson(loadJson('spine42-extra.json'), 'x');
    const exported = exportSpine38Json(rig.project.skeleton, { nonessential: true });
    expect(exported.warnings).toContain('physics constraint "ph1" is not supported in Spine 3.8 and was skipped');
    expect(exported.warnings).toContain('physics constraint "ph2" is not supported in Spine 3.8 and was skipped');
    expect(exported.warnings).toContain('sequence of attachment "r2" is not supported in Spine 3.8 and was omitted');
    expect(exported.warnings).toContain('sequence of attachment "seqRegion" is not supported in Spine 3.8 and was omitted');
    expect(exported.warnings).toContain('animation "run": physics timelines are not supported in Spine 3.8 and were skipped');
    expect(exported.warnings).toContain('animation "run": sequence timelines are not supported in Spine 3.8 and were skipped');
    expect(exported.json.physics).toBeUndefined();
    expect(exported.json.animations.run.physics).toBeUndefined();
    expect(exported.json.animations.run.attachments).toBeUndefined();
    expect(exported.json.animations.run.deform.default.s6.mesh1).toHaveLength(3);
  });
});

describe('3.8 binary export', () => {
  it('writes the 3.8 fixture as binary and poses like the original file', () => {
    const raw = loadJson('spine38.json');
    raw.skeleton.spine = SPINE38_VERSION;
    const back = importSpineJson(binary38ToJson(json38ToBinary(raw)), 'x');
    const original = importSpineJson(loadJson('spine38.json'), 'x');
    expect(back.project.skeleton.bones.map((b) => b.name)).toEqual(original.project.skeleton.bones.map((b) => b.name));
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
          expectPoseClose(
            poseOf(original.project, skin, animation, time),
            poseOf(back.project, skin, animation, time),
            `${skin ?? 'default'}/${animation ?? 'setup'}@${time}`,
          );
        }
      }
    }
  });

  it('round-trips the converted synthetic 4.3 document through 3.8 binary', () => {
    const converted = spine43To38(synthetic43());
    const jsonBack = binary38ToJson(json38ToBinary(converted.json));
    const a = importSpineJson(converted.json, 'x').project;
    const b = importSpineJson(jsonBack, 'x').project;
    for (const skin of [null, 'alt'] as const) {
      for (const [animation, times] of [
        [null, [0]],
        ['idle', [0]],
        ['run', [0, 0.5, 0.7, 1]],
      ] as const) {
        for (const time of times) {
          expectPoseClose(poseOf(a, skin, animation, time), poseOf(b, skin, animation, time), `${skin ?? 'default'}/${animation}@${time}`);
        }
      }
    }
  });

  it('round-trips the adventurer demo, with and without nonessential data', () => {
    const project = demoProject();
    for (const nonessential of [true, false]) {
      const exported = exportSpine38Json(project.skeleton, { nonessential });
      const bytes = json38ToBinary(exported.json);
      const back = importSpineJson(binary38ToJson(bytes), 'x').project;
      expect(json38ToBinary(exported.json).length).toBeLessThan(JSON.stringify(exported.json).length);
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

describe('3.8 atlas, settings and engine needs', () => {
  it('writes the 3.8 atlas text (xy / size / orig / offset / index) that the atlas parser reads back', () => {
    const pages = packAtlas(
      [
        { name: 'head', width: 20, height: 12, offsetX: 3, offsetY: 2, originalWidth: 28, originalHeight: 18 },
        { name: 'hand', width: 9, height: 30 },
      ],
      { maxSize: 128, padding: 1, rotate: true },
    );
    const text = writeAtlas(pages, (i) => `page${i}.png`, { filter: 'Nearest', version: '3.8' });
    expect(text).toContain('format:RGBA8888');
    expect(text).toContain('repeat:none');
    expect(text).toContain('rotate:');
    expect(text).toContain('xy:');
    expect(text).toContain('orig:');
    expect(text).toContain('offset:');
    expect(text).toContain('index:-1');
    expect(text).not.toContain('bounds:');
    expect(text).not.toContain('offsets:');
    expect(text).not.toContain('pma:');
    const parsed = parseAtlas(text);
    const modern = parseAtlas(writeAtlas(pages, (i) => `page${i}.png`, { filter: 'Nearest' }));
    expect(parsed.map((p) => p.file)).toEqual(['page0.png']);
    expect(parsed[0].width).toBe(pages[0].width);
    expect(parsed[0].regions).toEqual(modern[0].regions);
  });

  it('the export settings remember the Spine version and default to 4.3', () => {
    expect(readExportSettings(undefined).spineVersion).toBe('4.3');
    expect(readExportSettings({ spineVersion: '3.8' }).spineVersion).toBe('3.8');
    expect(readExportSettings({ spineVersion: '3.9' }).spineVersion).toBe('4.3');
  });

  it('the engine needs talk about the 3.8 runtimes and leave out what 3.8 does not have', () => {
    const rig = importSpineJson(loadJson('spine42-extra.json'), 'x').project;
    const modern = engineNeeds(rig.skeleton, { format: 'binary' });
    expect(modern.some((n) => n.id === 'version' && n.text.includes('Spine 4.3'))).toBe(true);
    expect(modern.some((n) => n.id === 'physics')).toBe(true);
    const old = engineNeeds(rig.skeleton, { format: 'binary', spineVersion: '3.8' });
    expect(old.some((n) => n.id === 'version38' && n.text.includes('Spine 3.8'))).toBe(true);
    expect(old.some((n) => n.id === 'binary' && n.text.includes('Binary data'))).toBe(true);
    expect(old.some((n) => n.id === 'version' || n.id === 'physics' || n.id === 'sequence')).toBe(false);
  });
});

describe('CLI 3.8 export', () => {
  function tempProject(extra: Partial<ReturnType<typeof emptyProject>> = {}) {
    const dir = mkdtempSync(join(tmpdir(), 'bone2d-cli38-'));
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
    Object.assign(p, extra);
    const path = join(dir, 'hero.bone2d');
    writeFileSync(path, JSON.stringify({ bone2d: 1, project: p, images: {} }));
    return { dir, path, p };
  }
  const io = () => {
    const o: string[] = [];
    const e: string[] = [];
    return { out: (s: string) => void o.push(s), err: (s: string) => void e.push(s), o, e };
  };

  it('writes a Spine 3.8.99 JSON file that imports again', () => {
    const { dir, path } = tempProject();
    const out = join(dir, 'out');
    const r = io();
    expect(run(['export', path, out, '--version', '3.8', '--no-images'], r)).toBe(0);
    const text = readFileSync(join(out, 'hero.json'), 'utf8');
    const json = JSON.parse(text);
    expect(json.skeleton.spine).toBe('3.8.99');
    expect(json.constraints).toBeUndefined();
    expect(json.animations.idle.bones.child.rotate[0]).toEqual({ angle: 0, curve: 0.25, c2: 0, c3: 0.75, c4: 1 });
    expect(r.o.join('')).toContain('Spine 3.8.99');
    const imported = importSpineJson(json, 'back');
    expect(imported.warnings.some((w) => w.includes('3.8.99') && w.includes('converted'))).toBe(true);
    expect(imported.project.skeleton.animations[0].name).toBe('idle');
    rmSync(dir, { recursive: true, force: true });
  });

  it('writes a Spine 3.8.99 binary .skel that imports again, and refuses unknown versions', () => {
    const { dir, path } = tempProject();
    const out = join(dir, 'o1');
    const r = io();
    expect(run(['export', path, out, '--version', '3.8', '--format', 'binary', '--no-images'], r)).toBe(0);
    const bytes = new Uint8Array(readFileSync(join(out, 'hero.skel')));
    const json = binary38ToJson(bytes);
    expect(json.skeleton.spine).toBe('3.8.99');
    expect(r.o.join('')).toContain('Spine 3.8.99, binary');
    const imported = importSpineJson(json, 'back');
    expect(imported.project.skeleton.bones.map((b) => b.name)).toEqual(['root', 'child']);
    expect(imported.project.skeleton.animations[0].name).toBe('idle');
    const r2 = io();
    expect(run(['export', path, join(dir, 'o2'), '--version', '2.0'], r2)).toBe(2);
    expect(r2.e.join('')).toContain('--version is 4.3, 4.2 or 3.8');
    rmSync(dir, { recursive: true, force: true });
  });

  it('writes a binary 3.8 skeleton together with its atlas and WeChat guide', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bone2d-cli38-'));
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
    expect(run(['export', path, out, '--version', '3.8', '--format', 'binary', '--atlas', '--wechat'], r)).toBe(0);
    const bytes = new Uint8Array(readFileSync(join(out, 'hero.skel')));
    expect(binary38ToJson(bytes).skeleton.spine).toBe('3.8.99');
    expect(readFileSync(join(out, 'hero.atlas'), 'utf8')).toContain('format:RGBA8888');
    const guide = readFileSync(join(out, 'README.wechat.md'), 'utf8');
    expect(guide).toContain('Spine 3.8 数据（`hero.skel`）');
    expect(guide).toContain('new spine.SkeletonBinary(atlas)');
    expect(guide).toContain("new Uint8Array(wx.getFileSystemManager().readFileSync('assets/hero.skel'))");
    expect(guide).not.toContain('hero.json');
    rmSync(dir, { recursive: true, force: true });
  });

  it('writes the 3.8 atlas format with --atlas', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bone2d-cli38-'));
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
    expect(run(['export', path, out, '--version', '3.8', '--atlas'], r)).toBe(0);
    const atlas = readFileSync(join(out, 'hero.atlas'), 'utf8');
    expect(atlas).toContain('format:RGBA8888');
    expect(atlas).toContain('xy:');
    expect(atlas).toContain('index:-1');
    expect(atlas).not.toContain('bounds:');
    expect(parseAtlas(atlas)[0].regions[0].name).toBe('img');
    expect(decodePng(readFileSync(join(out, 'hero.png')))).not.toBeNull();
    rmSync(dir, { recursive: true, force: true });
  });
});
