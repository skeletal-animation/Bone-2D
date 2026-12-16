/** The built-in cartoon adventurer is a valid, animated project with the bundled template images. */
import { describe, expect, it } from 'vitest';
import { applyAnimation } from '../src/core/animate';
import { compileSkeleton, createSkeleton } from '../src/core/skeleton';
import { validateProject } from '../src/core/validate';
import { uid } from '../src/core/ids';
import type { ImageRef } from '../src/core/model';
import { DEMO_IMAGES, buildAdventurerProject } from '../src/store/demo/adventurer';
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
    expect(p.skeleton.bones.map((bone) => bone.name)).toEqual(['root', 'leg-left', 'leg-right', 'body', 'arm-left', 'arm-right', 'head']);
    expect(p.skeleton.animations.map((animation) => animation.name)).toEqual(['idle', 'walk']);
    expect(p.skeleton.skins.map((skin) => skin.name)).toEqual(['default']);
    expect(p.images.map((image) => image.name)).toEqual(['leg', 'body_front', 'hand', 'arm', 'head']);
    const imageNames = new Set(p.images.map((image) => image.name));
    for (const slot of Object.values(p.skeleton.skins[0].attachments))
      for (const attachment of Object.values(slot)) {
        expect(attachment.type).toBe('region');
        if ('path' in attachment) expect(imageNames.has(attachment.path)).toBe(true);
      }
  });

  it('exports and plays both animations without non-finite transforms', () => {
    const p = project();
    const { skeletonData } = exportAndLoad(p);
    expect(skeletonData.bones.length).toBe(7);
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
});
