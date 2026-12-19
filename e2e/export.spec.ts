/** The Spine version and file format choices of the Export window: the real ZIPs download and hold the format picked. */
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Download, Page } from '@playwright/test';
import { SPINE42_VERSION } from '../src/core/export/spine42';
import { skeletonBinaryToJson } from '../src/core/import/spineBinary';
import { readZip } from '../src/core/import/zipRead';

type DocModule = typeof import('../src/store/doc');
const DOC = '/src/store/doc.ts';

interface SkeletonJson {
  skeleton: { spine: string };
  constraints?: unknown;
  animations: Record<string, unknown>;
}

async function openDemo(page: Page) {
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/');
  await page.locator('.overlay .choice.primary').click();
  await expect.poll(() => page.locator('.row .label').count()).toBeGreaterThan(5);
}

async function unzip(download: Download): Promise<Map<string, Buffer>> {
  const bytes = readFileSync(await download.path());
  const zip = readZip(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  const out = new Map<string, Buffer>();
  for (const [name, read] of zip) out.set(name, Buffer.from(await read()));
  return out;
}

test('the Export window writes Spine 4.2 JSON and binary, and Spine 3.8 binary, with the picked version', async ({ page }) => {
  test.slow(); // three full ZIP exports of the demo
  await openDemo(page);
  await expect
    .poll(() =>
      page.evaluate(async (url) => {
        const { docStore } = (await import(url)) as DocModule;
        return docStore.get().skeleton.animations.length;
      }, DOC),
    )
    .toBeGreaterThan(1);
  await page.waitForTimeout(800); // the demo settles: its pictures are decoded

  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const dialog = page.getByRole('dialog');
  const version = dialog.locator('select[aria-label="Spine version"]');
  const format = dialog.locator('select[aria-label="Skeleton file"]');
  const zipButton = dialog.getByRole('button', { name: 'Download ZIP', exact: true });

  // Spine 4.2 can be written as JSON or binary now.
  await version.selectOption('4.2');
  await expect(format.locator('option')).toHaveCount(2);
  await format.selectOption('binary');
  await expect(dialog.getByText(/load in the official Spine 4\.2 runtimes/)).toBeVisible();
  await expect(zipButton).toBeEnabled({ timeout: 20_000 });
  let waiting = page.waitForEvent('download');
  await zipButton.click();
  let download = await waiting;
  expect(download.suggestedFilename()).toMatch(/spine-4\.2\.zip$/);
  let files = await unzip(download);
  const skelName = [...files.keys()].find((n) => n.endsWith('.skel'))!;
  expect(skelName).toBeTruthy();
  expect(files.has(skelName.replace(/\.skel$/, '.json'))).toBe(false);
  expect(files.has(skelName.replace(/\.skel$/, '-preview.html'))).toBe(false);
  let skel = skeletonBinaryToJson(new Uint8Array(files.get(skelName)!)) as SkeletonJson;
  expect(skel.skeleton.spine).toBe(SPINE42_VERSION);
  expect(skel.constraints).toBeUndefined();
  expect(skel.animations.idle).toBeTruthy();
  expect(skel.animations.walk).toBeTruthy();

  // The same version as JSON.
  await format.selectOption('json');
  await expect(zipButton).toBeEnabled({ timeout: 20_000 });
  waiting = page.waitForEvent('download');
  await zipButton.click();
  download = await waiting;
  files = await unzip(download);
  const jsonName = [...files.keys()].find((n) => n.endsWith('.json') && !n.endsWith('.mixes.json'))!;
  const json = JSON.parse(files.get(jsonName)!.toString()) as {
    skeleton: { spine: string };
    constraints?: unknown;
    bones: unknown[];
    animations: Record<string, unknown>;
  };
  expect(json.skeleton.spine).toBe(SPINE42_VERSION);
  expect(json.constraints).toBeUndefined();
  expect(Array.isArray(json.bones)).toBe(true);
  expect(json.animations.idle).toBeTruthy();
  expect(json.animations.walk).toBeTruthy();

  // Spine 3.8 binary as well.
  await version.selectOption('3.8');
  await format.selectOption('binary');
  await expect(dialog.getByText(/load in the official Spine 3\.8 runtimes/)).toBeVisible();
  await expect(zipButton).toBeEnabled({ timeout: 20_000 });
  waiting = page.waitForEvent('download');
  await zipButton.click();
  download = await waiting;
  files = await unzip(download);
  const skel38Name = [...files.keys()].find((n) => n.endsWith('.skel'))!;
  skel = skeletonBinaryToJson(new Uint8Array(files.get(skel38Name)!)) as SkeletonJson;
  expect(skel.skeleton.spine).toMatch(/^3\.8\./);
  expect(skel.animations.walk).toBeTruthy();
});
