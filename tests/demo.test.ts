/** The built-in demo rigs are valid, animated projects with the bundled template images. */
import { describe, expect, it } from 'vitest';
import { applyAnimation } from '../src/core/animate';
import { compileSkeleton, createSkeleton, meshWorldVertices, regionWorldVertices } from '../src/core/skeleton';
import { validateProject } from '../src/core/validate';
import { uid } from '../src/core/ids';
import type { ImageRef } from '../src/core/model';
import { DEMO_IMAGES, buildAdventurerProject } from '../src/store/demo/adventurer';
import { STICK_PACK_IMAGE_DATA, STICK_PACK_IMAGES, buildStickPackProject } from '../src/store/demo/stickPack';
import { exportAndLoad } from './official';

function project() {
  const images: Record<string, ImageRef> = {};
  for (const image of DEMO_IMAGES) images[image.name] = { id: uid(), name: image.name, width: image.width, height: image.height };
  return buildAdventurerProject(images);
}

describe('cartoon adventurer demo', () => {
  it('loads the template project with its expected bones, images and animations', () => {
    const p = project();
    expect(validateProject(p)).toEqual([]);
    expect(p.name).toBe('Cartoon Adventurer');
    expect(p.skeleton.bones.map((bone) => bone.name)).toEqual([
      'root',
      'leg-left',
      'leg-right',
      'body',
      'arm-left',
      'arm-right',
      'head',
      'leg-left lower',
      'leg-right lower',
      'arm-left lower',
      'arm-right lower',
    ]);
    expect(p.skeleton.animations.map((animation) => animation.name)).toEqual(['idle', 'walk']);
    expect(p.skeleton.skins.map((skin) => skin.name)).toEqual(['default']);
    expect(p.images.map((image) => image.name)).toEqual(['leg', 'body_front', 'hand', 'arm', 'head']);
    const imageNames = new Set(p.images.map((image) => image.name));
    for (const slot of Object.values(p.skeleton.skins[0].attachments))
      for (const attachment of Object.values(slot)) {
        if ('path' in attachment) expect(imageNames.has(attachment.path)).toBe(true);
      }
  });

  it('exports and plays both animations without non-finite transforms', () => {
    const p = project();
    const { skeletonData } = exportAndLoad(p);
    expect(skeletonData.bones.length).toBe(11);
    expect(skeletonData.animations.map((animation: { name: string }) => animation.name)).toEqual(['idle', 'walk']);
    expect(skeletonData.skins).toHaveLength(1);

    const skeleton = createSkeleton(compileSkeleton(structuredClone(p.skeleton)));
    for (const animation of p.skeleton.animations) {
      for (let time = 0; time <= animation.duration + 1e-9; time += 1 / 30) {
        applyAnimation(skeleton, animation, time);
        skeleton.updateWorldTransform('update');
        for (const bone of skeleton.bones) {
          for (const value of [bone.a, bone.b, bone.c, bone.d, bone.worldX, bone.worldY]) expect(Number.isFinite(value)).toBe(true);
        }
      }
    }
  });

  it('bends the arm mesh and moves the hand when its elbow rotates', () => {
    const p = project();
    const skeleton = createSkeleton(compileSkeleton(structuredClone(p.skeleton)));
    const arm = skeleton.slotById('slot-arm-left')!;
    const attachment = skeleton.slotAttachment(arm);
    if (!attachment || attachment.kind !== 'mesh') throw new Error('Expected the left arm mesh');
    const hand = skeleton.slotById('slot-hand-left')!;
    const handAttachment = skeleton.slotAttachment(hand);
    if (!handAttachment || handAttachment.kind !== 'region') throw new Error('Expected the left hand region');
    const elbow = skeleton.boneById('arm-left-lower')!;
    const points = new Float32Array(attachment.vertexCount * 2);
    const handPoints = new Float32Array(8);
    skeleton.updateWorldTransform();
    meshWorldVertices(skeleton, arm, attachment, null, points);
    regionWorldVertices(handAttachment, hand.bone, handPoints);
    const before = [...points];
    const handBefore = [...handPoints];
    elbow.rotation += 25;
    skeleton.updateWorldTransform();
    meshWorldVertices(skeleton, arm, attachment, null, points);
    regionWorldVertices(handAttachment, hand.bone, handPoints);
    expect(Math.hypot(points[0] - before[0], points[1] - before[1])).toBeLessThan(1e-4);
    expect(
      Math.max(
        ...Array.from({ length: attachment.vertexCount }, (_, i) =>
          Math.hypot(points[i * 2] - before[i * 2], points[i * 2 + 1] - before[i * 2 + 1]),
        ),
      ),
    ).toBeGreaterThan(5);
    expect(hand.bone).toBe(elbow);
    expect(Math.hypot(handPoints[0] - handBefore[0], handPoints[1] - handBefore[1])).toBeGreaterThan(5);
  });
});

describe('cartoon character motion pack demo', () => {
  function pack() {
    const images: Record<string, ImageRef> = {};
    for (const image of STICK_PACK_IMAGES) images[image.name] = { id: uid(), name: image.name, width: image.width, height: image.height };
    return buildStickPackProject(images);
  }

  it('loads the template project with its expected bones, images and animations', () => {
    const p = pack();
    expect(validateProject(p)).toEqual([]);
    expect(p.name).toBe('Cartoon Character Motion Pack');
    expect(p.skeleton.bones.map((bone) => bone.name)).toEqual([
      'root',
      'hip',
      'torso',
      'head',
      'leg L',
      'leg R',
      'arm L',
      'arm R',
      'leg L lower',
      'leg R lower',
      'arm L lower',
      'arm R lower',
    ]);
    expect(p.skeleton.animations.map((animation) => animation.name)).toEqual(['walk', 'run', 'jump', 'idle']);
    expect(p.images.map((image) => image.name)).toEqual(['head', 'torso', 'arm', 'leg']);
    for (const name of p.images.map((image) => image.name)) expect(STICK_PACK_IMAGE_DATA[name]).toMatch(/^data:image\/png;base64,/);
    const imageNames = new Set(p.images.map((image) => image.name));
    for (const slot of Object.values(p.skeleton.skins[0].attachments))
      for (const attachment of Object.values(slot)) {
        if ('path' in attachment) expect(imageNames.has(attachment.path)).toBe(true);
      }
  });

  it('exports and plays every animation without non-finite transforms', () => {
    const p = pack();
    const { skeletonData } = exportAndLoad(p);
    expect(skeletonData.bones.length).toBe(12);
    expect(skeletonData.animations.map((animation: { name: string }) => animation.name)).toEqual(['walk', 'run', 'jump', 'idle']);
    const skeleton = createSkeleton(compileSkeleton(structuredClone(p.skeleton)));
    for (const animation of p.skeleton.animations) {
      for (let time = 0; time <= animation.duration + 1e-9; time += 1 / 30) {
        applyAnimation(skeleton, animation, time);
        skeleton.updateWorldTransform('update');
        for (const bone of skeleton.bones) {
          for (const value of [bone.a, bone.b, bone.c, bone.d, bone.worldX, bone.worldY]) expect(Number.isFinite(value)).toBe(true);
        }
      }
    }
  });
});
