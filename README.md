# Skeletal Animation Cloud

**English** · [简体中文](README.zh-CN.md)

<p align="center"><img src="public/adventurer.gif" alt="The cartoon adventurer demo walking" width="154"></p>

![License: MIT](https://img.shields.io/badge/license-MIT-blue) ![CI](https://github.com/skeletal-animation/editor/actions/workflows/ci.yml/badge.svg)

**A free 2D skeletal animation editor that runs in your browser.** Open a link, rig, animate, export. Nothing to install, and your files never leave your machine.
An open-source (MIT) Spine alternative. It writes the **Spine 4.3**, **Spine 4.2** and **Spine 3.8** formats (`.json` or binary `.skel`, `.atlas`, `.png`); the results are checked against the official `spine-core` runtimes.

**[Open the editor →](https://editor.skeletal.cloud/)** The cartoon adventurer demo is one click away.
Direct links: [`?demo`](https://editor.skeletal.cloud/?demo) opens the demo, [`?demo=walk`](https://editor.skeletal.cloud/?demo=walk) opens it playing its walk cycle, and [`?demo=stick-walk`](https://editor.skeletal.cloud/?demo=stick-walk) opens the cartoon character pack playing its walk (run, jump and idle are in the animation list). The interface is in English and Simplified Chinese.
The first time you open a demo, a two-minute interactive lesson ("Bring the character to life") leads you through the main loop; Help brings it back, and the Learn menu holds seven lessons in all (rigging, meshes, IK, curves, skins and events, export).

## Features

- **Rigging:** bones, slots, weighted meshes (auto-trace, weight brush), skins, clipping, bounding boxes, paths, Photoshop and OpenRaster (Krita, GIMP) import, and an auto-rig that builds bones, meshes and IK for a character painted in layers.
- **Constraints:** IK, transform, path, physics and the Spine 4.3 sliders.
- **Animation:** dopesheet and graph editor with Bézier curves, onion skins, events, draw-order and sequence keys, a pose library, keying tools.
- **Export:** Spine 4.3, 4.2 or 3.8, each as JSON or binary `.skel`, plus the atlas for older engines, with an atlas packer; a GIF, a PNG sequence, a video or a packed sprite sheet with JSON for games that play frames; a single-file player page; a **web game** package with a free player (one JavaScript file, MIT) that plays your character in your own game. Import of Spine JSON and binary 3.8 – 4.3 (including 3.8.75 files, with a note about their known export defects), and of **DragonBones** projects (`*_ske.json` with its atlas, format 5), checked against the official DragonBones runtime.
- **Review:** send one HTML page with the animation; the reviewer clicks a bone and leaves a comment that you import back as a marker.
- **Safe to experiment:** 300 undo steps, checkpoints to compare with and take parts from, automatic backups.
- **No account, no server:** also usable from the command line (`npm run cli`).

Press `Ctrl+K` in the editor for the command palette. What Spine has and Skeletal Animation Cloud has, row by row: [docs/SPINE_PARITY.md](docs/SPINE_PARITY.md).

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5273
npm test           # unit tests and random editor sessions, including a comparison with the official spine-core
npm run build      # production build into dist/
npm run cli -- help   # Spine skeleton data without the editor: export, import, info, check, clean
```

A longer run of random editor sessions (`FUZZ_FROM` is the first seed):

```bash
FUZZ_SEEDS=300 FUZZ_STEPS=100 npx vitest run tests/fuzz.test.ts
```

## Why the export can be trusted

- **Differential tests.** `tests/spine-parity.test.ts` exports a deliberately nasty rig (every inherit mode, shear, IK, transform, path and physics constraints, weighted meshes, deformation, skins, random draw orders), loads it with the official `@esotericsoftware/spine-core@4.3` and compares the world matrices of every bone, mesh vertices, colors, attachments and draw order with our own solver at dozens of points in time. Mutant tests confirm that any deviation is caught.
- **Random sessions.** `tests/fuzz.test.ts` plays hundreds of sequences of real editor actions. After every step the document must be valid and the export must load in the official runtime; at the end the solvers are compared, "undo everything" must give the initial document and "redo everything" the final one.

## Project layout

```
src/core      pure logic, no DOM: model, curves, solver (pose, IK, constraints, skinning), animation, meshes, validation, export / import
src/store     the document on immer patches (undo / redo), the UI store, the actions the UI calls
src/render    WebGL2 renderer (batches, blend modes, two-color tint, stencil clipping)
src/editor    React panels, the viewport, the dopesheet and the graph editor, hotkeys
src/player    the page a reviewer opens
tests, e2e    vitest (unit, differential, random sessions) and Playwright smoke tests
docs          architecture, the Spine comparison
```

Stack: TypeScript (strict), Vite, React 19, immer, delaunator, an own WebGL2 renderer. The map for contributors is [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Hotkeys

`V` select · `B` bone · `T` `R` `S` translate / rotate / scale · `M` mesh · `W` weights · `I` IK · `C` clipping · `Tab` Setup ⇄ Animate · `Space` play · `K` key · `Ctrl+Z` / `Ctrl+Y` undo / redo · `Ctrl+S` / `Ctrl+O` / `Ctrl+E` save / open / export · `F12` settings.
They work on non-Latin keyboard layouts too, and every one can be changed in Settings.

## Not done yet

- Weights and deformation for clipping and bounding boxes (only moving their vertices works).
- Real-time collaboration (sharing is by project file and the review page).
- Not planned: polygon atlas packing, ninepatch, JPG atlas pages, `.spine` import, plugins for external editors.

## Contributing

Issues and pull requests are welcome; a bug report with a project file is the most useful thing you can send. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## Notes

Skeletal Animation Cloud is an independent project. It is not affiliated with Esoteric Software; "Spine" is their product and trademark, named here only to say which file format Skeletal Animation Cloud reads and writes. Using the official Spine runtimes in a game is covered by their own license.

## Name

The code is MIT, but **the name "Bone 2D", its logo and the fox "Kit" are reserved by this project.** A fork or a service built on the code must use its own name and branding and must not be presented as the official Bone 2D. Saying "based on Bone 2D" with a link is welcome. See [TRADEMARK.md](TRADEMARK.md) and [NOTICE](NOTICE).

## License

[MIT](LICENSE) for the code; the name and branding are covered by [TRADEMARK.md](TRADEMARK.md).
