import { migrateProject } from '@/core/model';
import type { ImageRef, Project } from '@/core/model';
import { repairProject } from '@/core/validate';
import template from './stick-walk.json';

/** Source art: Kenney Platformer Characters, CC0 1.0 (https://opengameart.org/content/platformer-characters-1-5-characters). */
export const STICK_PACK_IMAGES = template.project.images;
export const STICK_PACK_IMAGE_DATA: Record<string, string> = template.images;
export const STICK_PACK_CAMERA = template.ui.camera;

export function buildStickPackProject(images: Record<string, ImageRef>): Project {
  // Opened the way a project file is: the template carries a few curves the editor repairs (its translate curves have one lane instead of two).
  const project = migrateProject(JSON.parse(JSON.stringify(template.project)) as Project);
  repairProject(project);
  project.name = 'Cartoon Character Motion Pack';
  project.skeleton.name = 'Cartoon Character Motion Pack';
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
