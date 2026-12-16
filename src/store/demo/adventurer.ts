import type { ImageRef, Project } from '@/core/model';
import template from './adventurer.json';

/** Source art: Kenney Platformer Characters, CC0 1.0. */
export const DEMO_IMAGES = template.project.images;
export const DEMO_IMAGE_DATA: Record<string, string> = template.images;

export function buildAdventurerProject(images: Record<string, ImageRef>): Project {
  const project = JSON.parse(JSON.stringify(template.project)) as Project;
  project.name = 'Cartoon Adventurer';
  project.skeleton.name = 'Cartoon Adventurer';
  for (const skin of project.skeleton.skins) {
    skin.bones ??= [];
    skin.constraints ??= [];
  }
  project.images = project.images.map(({ name }) => {
    const image = images[name];
    if (!image) throw new Error(`Missing demo image: ${name}`);
    return image;
  });
  return project;
}
