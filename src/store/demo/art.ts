import { DEMO_IMAGE_DATA, DEMO_IMAGES } from './adventurer';

/** Decodes the template PNGs for the editor's asset store. */
export async function drawDemoImages(): Promise<{ name: string; blob: Blob }[]> {
  return Promise.all(
    DEMO_IMAGES.map(async ({ name }) => {
      const data = DEMO_IMAGE_DATA[name];
      if (!data) throw new Error(`Missing demo image data: ${name}`);
      const response = await fetch(data);
      if (!response.ok) throw new Error(`Could not decode demo image: ${name}`);
      return { name, blob: await response.blob() };
    }),
  );
}
