# Third-party notices

This project is a fork of [Bone 2D](https://github.com/iamgatz/Bone-2D) (MIT). The editor's own source
code is licensed under the MIT License (see `LICENSE` and `NOTICE`). The name, logo and mascot rules are
in `TRADEMARK.md`.

## Runtime dependencies bundled in the web application

| Component | License | Source |
| --- | --- | --- |
| React, React DOM | MIT | https://github.com/facebook/react |
| immer | MIT | https://github.com/immerjs/immer |
| ag-psd | MIT | https://github.com/Agamnentzar/ag-psd |
| delaunator | ISC | https://github.com/mapbox/delaunator |
| lucide-react | ISC | https://github.com/lucide-icons/lucide |
| @fontsource-variable/inter | SIL Open Font License 1.1 | https://github.com/fontsource/font-files |

## Development / testing only (not distributed)

| Component | License | Notes |
| --- | --- | --- |
| @esotericsoftware/spine-core 4.3.13 | Spine Runtimes License | Used only in tests (`tests/spine-parity.test.ts`) as a black-box reference for compatibility checks. No Esoteric Software code is bundled in production builds. |
| Vite, TypeScript, Vitest, Playwright, ESLint, Prettier and other build/test tools | MIT / Apache-2.0 / ISC | Not part of the runtime bundle. |

## Artwork and demo content

Artwork, demo characters and media in this repository keep their own licenses and attribution (see
`TRADEMARK.md`, `NOTICE` and any license files next to the assets). Nothing in this repository grants
rights to the Bone 2D name, logo or mascot, or to third-party trademarks such as "Spine" (Esoteric
Software LLC).
