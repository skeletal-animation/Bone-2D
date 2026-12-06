import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { build } from 'vite';
import type { Plugin, Rollup } from 'vite';
import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';

/**
 * plugin-react pre-bundles `${jsxImportSource}/jsx-runtime` like an npm package. Ours is a source module (src/i18n), and a pre-bundled
 * copy would keep an old dictionary until the dependency cache is cleared: take it out of the optimizer, so edits to ru.ts show up.
 */
const ownJsxRuntime: Plugin = {
  name: 'bone2d:own-jsx-runtime',
  config(config) {
    const include = config.optimizeDeps?.include;
    if (include) config.optimizeDeps!.include = include.filter((id) => !id.startsWith('@/i18n/'));
  },
};

/** One entry bundled by a nested vite build into one minified script. */
async function bundle(path: string, format: 'iife' | 'es'): Promise<string> {
  const entry = fileURLToPath(new URL(path, import.meta.url));
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    build: { write: false, minify: true, target: 'es2022', lib: { entry, formats: [format], name: 'Bone2DPlayer', fileName: 'player' } },
  });
  const outputs = (Array.isArray(result) ? result : [result as Rollup.RollupOutput]).flatMap((r) => r.output);
  const chunk = outputs.find((o): o is Rollup.OutputChunk => o.type === 'chunk');
  if (!chunk) throw new Error(`The bundle of ${path} came out empty`);
  return chunk.code;
}

/**
 * Scripts the editor puts into what it saves, as strings, so they need nothing from the network:
 * - `virtual:bone2d-player`: the player of the single-file page (src/player/main.ts);
 * - `virtual:bone2d-runtime`: the player module of the web game export (src/runtime/index.ts) and its type declarations.
 */
const scriptBundles: Plugin = {
  name: 'bone2d:bundles',
  resolveId(id) {
    return id === 'virtual:bone2d-player' || id === 'virtual:bone2d-runtime' ? '\0' + id : undefined;
  },
  async load(id) {
    if (id === '\0virtual:bone2d-player') return `export default ${JSON.stringify(await bundle('./src/player/main.ts', 'iife'))};`;
    if (id !== '\0virtual:bone2d-runtime') return undefined;
    const types = readFileSync(fileURLToPath(new URL('./src/runtime/bone2d.d.ts', import.meta.url)), 'utf8');
    return `export default ${JSON.stringify(await bundle('./src/runtime/index.ts', 'es'))};
export const types = ${JSON.stringify(types)};`;
  },
};

export default defineConfig({
  plugins: [react({ jsxImportSource: '@/i18n' }), ownJsxRuntime, scriptBundles],
  base: './', // relative asset URLs: the build works from any path (GitHub Pages serves it under /Bone-2D/)
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 5273, strictPort: true },
  test: { environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 20000 },
  build: {
    target: 'es2022',
    sourcemap: true,
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        player: fileURLToPath(new URL('./player.html', import.meta.url)),
      },
    },
  },
});
