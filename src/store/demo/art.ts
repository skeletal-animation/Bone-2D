import { DEMO_IMAGE_DATA, DEMO_IMAGES } from './adventurer';

/** Decodes the PNG data URLs of a bundled template for the editor's asset store. */
export async function decodeTemplateImages(
  images: readonly { name: string }[],
  data: Record<string, string>,
): Promise<{ name: string; blob: Blob }[]> {
  return Promise.all(
    images.map(async ({ name }) => {
      const url = data[name];
      if (!url) throw new Error(`Missing demo image data: ${name}`);
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Could not decode demo image: ${name}`);
      return { name, blob: await response.blob() };
    }),
  );
}

/** The adventurer template PNGs for the editor's asset store. */
export function drawDemoImages(): Promise<{ name: string; blob: Blob }[]> {
  return decodeTemplateImages(DEMO_IMAGES, DEMO_IMAGE_DATA);
}
