/** Loads the CC0 demo projects included with the editor: the cartoon adventurer by default, or the cartoon character motion pack. */
import { uid } from '@/core/ids';
import type { ImageRef } from '@/core/model';
import { assets } from './assets';
import { docStore } from './doc';
import { decodeTemplateImages, drawDemoImages } from './demo/art';
import { buildAdventurerProject } from './demo/adventurer';
import { STICK_PACK_CAMERA, STICK_PACK_IMAGE_DATA, STICK_PACK_IMAGES, buildStickPackProject } from './demo/stickPack';
import { emptySelection, toast, uiStore } from './ui';

/** The built-in demo rigs: the cartoon adventurer (the default) and the cartoon character motion pack. */
export type DemoRig = 'adventurer' | 'stick-walk';

export function isDemoRig(value: string): value is DemoRig {
  return value === 'adventurer' || value === 'stick-walk';
}

export async function loadSample(rig: DemoRig = 'adventurer') {
  // The pictures are made and decoded first and swapped in together with the rig. Clearing them up front left the rig that was open
  // on screen without its pictures (white shapes) for as long as the new ones took to draw.
  const images = rig === 'stick-walk' ? decodeTemplateImages(STICK_PACK_IMAGES, STICK_PACK_IMAGE_DATA) : drawDemoImages();
  const decoded = await Promise.all((await images).map(({ name, blob }) => assets.decode(name, blob)));
  const refs: Record<string, ImageRef> = {};
  for (const a of decoded) refs[a.name] = { id: uid(), name: a.name, width: a.width, height: a.height };
  const project = rig === 'stick-walk' ? buildStickPackProject(refs) : buildAdventurerProject(refs);
  const walk = project.skeleton.animations.find((a) => a.name === 'walk');
  if (!walk) throw new Error('The demo project has no walk animation');
  assets.replaceAll(decoded);
  docStore.replace(project);
  uiStore.patch({
    mode: 'setup',
    selection: emptySelection,
    animationId: walk.id,
    skinId: null,
    time: 0,
    playing: false,
    overrides: {},
    selectedKeys: [],
    camera: rig === 'stick-walk' ? STICK_PACK_CAMERA : { x: 20, y: 150, zoom: 1.5 },
  });
  window.dispatchEvent(new Event('bone2d:frame'));
  toast(
    rig === 'stick-walk'
      ? 'Loaded the cartoon character pack — switch to Animate and press Space'
      : 'Loaded the cartoon adventurer demo — switch to Animate and press Space',
    'ok',
  );
}
