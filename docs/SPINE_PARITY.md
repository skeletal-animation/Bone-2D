# Spine and Skeletal Animation Cloud: feature by feature

The list of Spine features comes from its documentation (esotericsoftware.com/spine-user-guide and the view pages, read 2026-11-19), not from memory. Our column is checked against the code.
Marks: ✅ present · 🟡 partly · ❌ absent · ⛔ not planned (the reason is in the row). The gaps from this table were closed in versions 0.53, 0.54 and 0.55 (see "What remains" at the bottom).

The editor and the data are compared. We ship no runtimes for game engines: the export is loaded by the official Spine runtimes.

## Rigging

| Spine feature | Here | Note |
|---|---|---|
| Bones: create, hierarchy, inherit modes | ✅ | |
| Bone length with a tool, Alt moves the children | ✅ | |
| Bone colour, bone name always on screen | ✅ | "Name on screen" in the bone inspector, editor only |
| Compensation (children / pictures stay in place when a bone is edited in Setup) | ✅ | two switches in the bone's Transform; a picture does not follow a non-uniform scale (it has no shear), and animation deforms are not recomputed |
| Local / Parent / World axes | ✅ | |
| Numeric input with signs (+, −, ×, ÷) in fields | ✅ | also `+=`, `*=`, brackets and `v` (the current value) |
| Pixel snap | ✅ | "Snap to whole pixels" in the View menu; the grid wins while snapping is on |
| Copy / Paste of bone and vertex transforms | ✅ | pose, keys, weights |
| Split a bone (nested, Fibonacci) | ✅ | |
| Separate X and Y | ✅ | |
| Hide bones, Ctrl+H | ✅ | |
| Slots: order, colour, dark colour, blend modes | ✅ | |
| Separate colour and alpha (rgb + alpha keys) | ✅ | in the editor a colour key is one (rgba); on export the "Separate colour keys" setting writes `alpha` or `rgb` when only that part changes (JSON and binary, checked against the official runtime); import reads `rgb` and `alpha` together with their curves |
| Slot folders, animation folders, event folders | ✅ | |
| Skeletons: several, order, Export on/off, Reference scale | ✅ | |
| Hide skeleton (the eye) | ⛔ | one skeleton is shown in the window, the others are not drawn, so there is nothing to hide |

## Attachments

| Feature | Here | Note |
|---|---|---|
| Region, Mesh, Clipping, Bounding box, Point, Path | ✅ | |
| Linked mesh, Sequence (7 modes) | ✅ | |
| Mesh Tools: soft selection, size, feather | ✅ | |
| Hull vertices (show the outline only) | ✅ | "Outline only" in Mesh: only the outline vertices are drawn and selectable |
| Weights: bind, pies, overlay, selected, brushes, lock, prune, weld, swap, update bindings, copy / paste | ✅ | |
| Weights Direct (typing a weight) | ✅ | |
| Triangle order | ✅ | in Mesh: pick a triangle with a click, then first / earlier / later / last; the export keeps the order; any retriangulation resets it |
| PSD import, update from PSD | ✅ | |
| Photoshop / Illustrator / Inkscape / GIMP / After Effects scripts | ⛔ | external programs, not our part |

## Constraints

| Feature | Here | Note |
|---|---|---|
| IK, one and two bones: mix, softness, bend, compress, stretch, uniform | ✅ | |
| Transform: any property, local, relative, offsets, clamp | ✅ | |
| Transform: the Match button (fit the offset to the current pose) | ✅ | from the first bone of the constraint, in Setup mode |
| Path: all modes | ✅ | |
| Physics (inertia, strength, damping, mass, wind, gravity, mix, limit, fps, Reset) | ✅ | |
| Physics: warm up on export | ✅ | |
| Sliders | ✅ | |
| Skin bones and skin constraints | ✅ | |
| Reorder constraints by dragging | ✅ | |

## Animation

| Feature | Here | Note |
|---|---|---|
| Keys: bone, slot, attachment, colour, draw order, events, deform, IK, transform, path, physics, slider, sequence | ✅ | |
| Key Edited (K), Key all (Ctrl+Shift+L), Auto key | ✅ | |
| Dopesheet: select, marquee, drag, copy / cut / paste, Shift, Alt-drag, Clean Up | ✅ | |
| Dopesheet: time scaling of the selected keys (Edge scaling) | ✅ | Ctrl+Shift and drag a selected key, or a number in "Animation tools" |
| Dopesheet: Loop Start / End | ✅ | the range in Playback |
| Dopesheet: filters, the current tool | ✅ | the funnel button: track kinds, name (words, `*` `?`, `/regex/`), selected bones and slots only |
| Graph: curves, Bezier handles, box select, axis, snap | ✅ | |
| Graph: Bezier presets (Flat, Ease in / out, Bounce, Automatic) | ✅ | in the interpolation menu: Automatic (smooth, no overshoot), Flat, Ease in / out / in-out, Overshoot |
| Graph: Favor (pull the values of the selected keys towards their neighbours or Setup) | ✅ | "Animation tools": to the previous / next / average / Setup, and as a block (Shift: the selected keys move together until the outermost one meets its neighbour) |
| Graph: Store / Swap | ✅ | "Remember" and "Swap" in "Animation tools", one undo step |
| Playback: FPS, speed, loop, ping-pong | ✅ | |
| Playback: Stepped / Interpolated | ✅ | "By frames" |
| Ghosting: frames before and after, step | ✅ | Onion skin |
| Ghosting: by keyframes, X / Y offset, Silhouette / Xray modes, colours, on top | ✅ | Settings → Viewport: ghosts on frames or on keys (of the selected bones), pictures / silhouette / x-ray, an X and Y shift per step, colours before and after, over the pose |
| Ghosting: motion vectors | ✅ | "Onion skin: motion arrows" in the settings: the path of the selected bones' tips through the ghosts; motion trails exist as well |
| Preview: animations, mix, speed, repeat, events with sound | ✅ | |
| Preview: several tracks, Alpha, Additive, Hold previous | ✅ | layers in Preview (alpha, additive, repeat: only keyed properties move) and "Hold previous" for the transition between animations; events only on the main track |
| Audio view: waveform, volume, mute | ✅ | |
| Outline view (a minimap of the pose) | ✅ | "Overview map" in the View menu: the whole skeleton in a corner, a frame around the visible part, a click or a drag moves the view |
| Markers on the timeline | ✅ | Spine has none, ours |
| Fractional keyframes | ✅ | "Key time step" in the settings: whole frames, halves, quarters, tenths; keys and the playhead snap to that step, the file stores seconds |

## Skins

| Feature | Here | Note |
|---|---|---|
| Skins, the active skin, showing several skins | ✅ | |
| Duplicate a skin (with deforms and sequences) | ✅ | |
| Duplicate a skin: options (linked meshes, inherit deform, rename attachments) | ✅ | name, bones and constraints, animation keys, linked meshes and picture swapping (the text in picture names is replaced where such a picture exists); the names of the attachments themselves do not change: a slot looks an attachment up by name across all skins |
| Skin pins | ✅ | the pin in the skin list: the skin stays on screen while another one is chosen |
| Skin placeholder | ✅ | |

## Tree and search

| Feature | Here | Note |
|---|---|---|
| Drag, rename, duplicate, delete, the eyes | ✅ | |
| Search by name | ✅ | |
| Search with wildcards (* ?) and regular expressions | ✅ | |
| Find and replace (case, regular expression) | ✅ | bones, slots, skins, events, constraints, animations and pictures (attachments follow); scope: everywhere, the selection only, the current skin only |
| Selection history (PgUp / PgDn) | ✅ | what no longer exists is skipped |
| Selection groups Ctrl+0..9 | ✅ | selection sets |

## Export and import

| Feature | Here | Note |
|---|---|---|
| Data: JSON, binary, pretty, nonessential, version, Export all | ✅ | |
| Data: Spine 3.8 JSON or binary `.skel` and 3.8 atlas format | ✅ | physics, sliders, sequences, draw order folders, inherit timelines and custom transform-constraint mappings are not part of 3.8 and are left out or approximated, with a note in the export window and on the command line |
| Data: Spine 4.2 JSON or binary `.skel` | ✅ | sliders, draw order folders, inverse clipping and transform-constraint mappings that 4.2 cannot express are left out or approximated, with a note in the export window and on the command line |
| Data: Minimal / JavaScript formats | ⛔ | obsolete |
| Strip animations on export | ✅ | |
| GIF, WebM, PNG sequence | ✅ | |
| APNG, JPEG sequence | ✅ | |
| PSD, AVI, MOV | ⛔ | native codecs needed |
| Size, scale, cropping, margins, Warm Up, range | ✅ | size, margins, the frame range ("Frames" from / to) and "Warm up" (seconds of run-up before the first frame, for physics); cropping to the bounds of the whole animation |
| Atlas: MaxRects, rotation, strip whitespace, padding, power of two, filter | ✅ | |
| Atlas: premultiplied alpha, square, multiple of 4, alias | ✅ | on the command line too; "ignore blank" is not done: a picture without a region breaks the attachment |
| Atlas: polygons, JPG pages, ninepatch | ⛔ | rare, needs its own runtime |
| Texture Unpacker (an atlas into pictures) | ✅ | in the File menu and on the command line |
| Saving and loading export settings | ✅ | |
| Import data: JSON and binary 3.8 – 4.3 | ✅ | 3.8.75 files are accepted with a note about their known export defects (fixed in 3.8.76); 4.0–4.2 binaries are decoded to their 4.x JSON shape and converted like the JSON files |
| Import into an existing project as a new skeleton | ✅ | pictures that the project already has stay as they are |
| Import a `.spine` project | ⛔ | a closed format |
| CLI: export, info | ✅ | |
| CLI: import, clean, unpack | ✅ | pack is `export --atlas` |

## View and settings

| Feature | Here | Note |
|---|---|---|
| Zoom, pan, Frame, rulers, guides | ✅ | |
| Metrics: bones, slots, attachments, vertices, triangles, timelines | ✅ | |
| Metrics: area, clipping polygons, timelines | ✅ | texture area; "This pose": draw calls (by atlas page, blend mode and clipping), pictures and triangles, culled triangles; there is no CPU time |
| Settings: language, autosave, background, smoothing, zoom to mouse, hotkeys | ✅ | |
| Settings: Pixel grid, Show FPS | ✅ | Settings → Viewport |
| Settings: Backface culling, MSAA | ⛔ | backface culling is only needed in 3D; edge smoothing is always on |

## What Spine lacks that we have

Breadcrumbs, tween, mirrored pose, rotation around a point, layers, smooth picture switching, a player page, markers, Wiggle, physics chains, constraint presets, a reference video, live pose comparison, slicing sprite sheets and GIFs.

## What remains

A second pass over the Spine 4.3 changelog (2026-11-19) found new gaps. Closed in version 0.56: "Key constrained" (Key Constrained; physics in it is computed only on playback), the "New keys take the last chosen interpolation" setting (Last chosen default curve), merging a skin into another ("Merge into" in the skin panel; Spine: drag a skin onto a skin) and "Package project (ZIP)" (Package Project). Closed in version 0.57: duplicating and mirroring bones keeps constraints, "Reset shape" on clipping and bounding boxes, mirroring the X / Y scale and moving a bone up / down among its neighbours (palette commands). Not done:

- Done in v0.65: an atlas per skin (an export option; the file names and the contents of the atlases are our choice, details in docs/IDEAS.md v0.65).
- Done in v0.65: Paste Keys - Hold (Ctrl+Shift+V) and Flip Viewport (Ctrl+Shift+F).
- Done in v0.62: selection breadcrumbs (above the window, the number of parents in the settings), Reset on path, the bone icon size as a slider and turning the bone icon without a length (in Spine the icon turns by dragging a button; ours is a slider in the settings, and editor-only).
- Done in v0.63: copying keys from several bones onto other bones (matched by document order) and the Dopesheet → Graph sync mode (the "Graph shows" setting).
- Done in v0.64: weights and tracing for several meshes at once (Ctrl+click on slots in the tree); what is not done is described in docs/IDEAS.md (v0.64).
- Problems window: done in v0.61 as the list of Metrics warnings with a "Fix" button (file integrity problems are repaired on open and are not shown in the window).

Import of older Spine files:

- Spine 3.8 (JSON and binary, including 3.8.75) is read: converted to the 4.3 structure on the way in (`src/core/import/spine38.ts`, `src/core/import/spineBinary38.ts`, `tests/spine38.test.ts`).
- Spine 4.0–4.2 binary files (`.skel`) are read too: decoded to the JSON shape of their version and converted like the JSON files (`src/core/import/spineBinary4x.ts`, `tests/spine4x.test.ts`).

What was not fully closed in version 0.55 (described in the table rows): the triangle order resets on retriangulation; "draw calls" count atlas pages with the default settings; the track filter works in the Dopesheet, not in the Graph; importing separate `rgb` and `alpha` keys at different times glues them to the times of both and reports that the curves between them were approximated.

Not planned: polygon atlas packing, ninepatch, JPG pages, PSD / AVI / MOV formats, `.spine` import, external editor scripts, Minimal / JavaScript JSON, MSAA and backface culling.
