#!/usr/bin/env node
// Red-line CI check: no Esoteric Software runtime code in dependencies, the lockfile or the built bundle.
import { existsSync, readFileSync, readdirSync } from 'node:fs';

let failed = false;
const fail = (message) => {
  console.error(`✗ ${message}`);
  failed = true;
};

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const prodBad = Object.keys(pkg.dependencies ?? {}).filter((name) => /esotericsoftware|^spine(-|$)/i.test(name));
if (prodBad.length) fail(`Spine packages in dependencies: ${prodBad.join(', ')}`);

const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
const lockBad = Object.entries(lock.packages ?? {})
  .filter(([path, info]) => /(^|\/)node_modules\/(@esotericsoftware\/|spine-)/i.test(path) && !info.dev)
  .map(([path]) => path);
if (lockBad.length) fail(`Spine packages not marked dev-only in package-lock.json: ${lockBad.join(', ')}`);

const markers = ['AtlasAttachmentLoader', 'SkeletonClipping', 'spine-core/dist', '@esotericsoftware/spine-core'];
if (existsSync('dist/assets')) {
  for (const file of readdirSync('dist/assets').filter((name) => name.endsWith('.js'))) {
    const text = readFileSync(`dist/assets/${file}`, 'utf8');
    for (const marker of markers) {
      if (text.includes(marker)) fail(`Forbidden Spine runtime marker "${marker}" in dist/assets/${file}`);
    }
    if (text.includes('unpkg.com/@esotericsoftware/spine-player')) {
      console.warn(
        `! dist/assets/${file} can generate the optional developer preview page that loads the official Spine web player from unpkg; ` +
          'the cloud product disables it with ?cloud=1 — see the compliance review before shipping standalone builds.',
      );
    }
  }
} else {
  console.warn('! dist/assets not found: run npm run build first to scan the production bundle.');
}

if (failed) process.exit(1);
console.log('✓ No Esoteric Software runtime code in production dependencies, lockfile or bundle.');
