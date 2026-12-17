/**
 * Spine 3.8 JSON -> the 4.3 structure that `importSpineJson` reads.
 *
 * What changed between the versions (read from the official runtimes' `SkeletonJson` of each version):
 *   3.8  separate top-level arrays `ik` / `transform` / `path`; transform and path constraints have four / two mix channels
 *        (`rotateMix`, `translateMix`, `scaleMix`, `shearMix`); bone rotation keys are `angle`; slot colour timelines are `color`
 *        and `twoColor`; path constraint position / spacing keys are named after their timeline; deform timelines live in
 *        `animations.<n>.deform`; linked meshes say `deform` for inheriting deform; a key frame has one shared normalized curve
 *        (`curve` = cx1, `c2` = cy1, `c3` = cx2, `c4` = cy2) or "stepped"
 *   4.0  transform constraints have six mix channels (`mixRotate`, `mixX`, `mixY`, `mixScaleX`, `mixScaleY`, `mixShearY`);
 *        path constraints have three (`mixRotate`, `mixX`, `mixY`); bone rotation keys are `value`; slot colour timelines are
 *        `rgba` and `rgba2`; path position / spacing keys are `value`; curves are per-channel absolute control points
 *   4.3  one ordered `constraints` array with a `type` per entry; transform constraints are a table of
 *        "source property -> constrained property" (`properties`) instead of fixed channels; path constraints name their
 *        slot under `slot` instead of `target`
 *
 * A 3.8 transform constraint maps onto the 4.3 one exactly except for one corner 4.3 computes differently: a LOCAL constraint
 * that applies scale in absolute mode divides by the bone's scale in 3.8 (as in 4.2), 4.3 does not. It is reported when a
 * constrained bone's setup scale is not 1 and the constraint mixes scale.
 */

type J = Record<string, any>;

const obj = (v: unknown): J => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d: string): string => (typeof v === 'string' ? v : d);

export interface Spine38Upgrade {
  /** The document in the 4.3 structure (the input is not modified). */
  root: J;
  /** The version the file came from, e.g. "3.8.75". */
  version: string;
  /** Things the conversion could not carry over exactly. */
  warnings: string[];
}

/** Whether the document is a Spine 3.8 file (the version in its header says 3.8.x). */
export function isSpine38Json(root: J): boolean {
  const version = str(obj(obj(root).skeleton).spine, '').trim();
  const m = /^(\d+)\.(\d+)/.exec(version);
  return !!m && Number(m[1]) === 3 && Number(m[2]) === 8;
}

function copyDefined(from: J, to: J, keys: readonly string[]) {
  for (const k of keys) if (from[k] !== undefined) to[k] = from[k];
}

function hexByte(h: string, i: number): number {
  const v = parseInt(h.substr(i * 2, 2), 16);
  return Number.isFinite(v) ? v / 255 : 1;
}
function rgba(hex: unknown, def: [number, number, number, number]): [number, number, number, number] {
  if (typeof hex !== 'string' || hex.length < 6) return [...def] as [number, number, number, number];
  return [hexByte(hex, 0), hexByte(hex, 1), hexByte(hex, 2), hex.length >= 8 ? hexByte(hex, 3) : 1];
}
function rgb(hex: unknown, def: [number, number, number]): [number, number, number] {
  if (typeof hex !== 'string' || hex.length < 6) return [...def] as [number, number, number];
  return [hexByte(hex, 0), hexByte(hex, 1), hexByte(hex, 2)];
}

const TRANSFORM_OFFSETS = ['rotation', 'x', 'y', 'scaleX', 'scaleY', 'shearY'] as const;
const TRANSFORM_PROPS = ['rotate', 'x', 'y', 'scaleX', 'scaleY', 'shearY'] as const;

function convertIk(map: J): J {
  const o: J = { type: 'ik', name: map.name, bones: map.bones, target: map.target };
  copyDefined(map, o, ['skin', 'mix', 'softness', 'bendPositive', 'compress', 'stretch']);
  if (map.uniform === true) o.scaleY = 'uniform'; // 3.8: the thickness follows the stretch
  return o;
}

/** `scales(name)` = the setup scale of a bone; the constraint only differs from 4.3 where a constrained bone is not at scale 1. */
function convertTransform(map: J, warn: (m: string) => void, scales: (bone: string) => [number, number]): J {
  const local = map.local === true;
  const relative = map.relative === true;
  const properties: J = {};
  for (const p of TRANSFORM_PROPS) properties[p] = { to: { [p]: {} } };
  const o: J = { type: 'transform', name: map.name, bones: map.bones, source: map.target, properties };
  if (map.skin !== undefined) o.skin = map.skin;
  if (local) {
    o.localSource = true;
    o.localTarget = true;
  }
  if (relative) o.additive = true;
  copyDefined(map, o, TRANSFORM_OFFSETS);
  // 3.8 has one translate mix and one scale mix for both axes; 4.3 has one channel per axis
  const rotateMix = num(map.rotateMix, 1);
  const translateMix = num(map.translateMix, 1);
  const scaleMix = num(map.scaleMix, 1);
  const shearMix = num(map.shearMix, 1);
  o.mixRotate = rotateMix;
  o.mixX = translateMix;
  o.mixY = translateMix;
  o.mixScaleX = scaleMix;
  o.mixScaleY = scaleMix;
  o.mixShearY = shearMix;
  // 3.8 computes the scale of a local, absolute constraint as `(scale + (target - scale + offset) * mix) / scale`, which is the
  // intended value only for a bone at scale 1; 4.3 uses the value itself
  if (local && !relative && scaleMix !== 0) {
    const odd = arr(map.bones).some((b) => {
      const [sx, sy] = scales(String(b));
      return sx !== 1 || sy !== 1;
    });
    if (odd)
      warn(
        `transform constraint "${String(map.name)}": the scale of a local, absolute constraint on a bone whose scale is not 1 is computed differently in 4.3`,
      );
  }
  return o;
}

function convertPath(map: J): J {
  const o: J = { type: 'path', name: map.name, bones: map.bones, slot: map.target };
  copyDefined(map, o, ['skin', 'positionMode', 'spacingMode', 'rotateMode', 'rotation', 'position', 'spacing']);
  const rotateMix = num(map.rotateMix, 1);
  const translateMix = num(map.translateMix, 1);
  o.mixRotate = rotateMix;
  o.mixX = translateMix;
  o.mixY = translateMix;
  return o;
}

function convertAttachment(raw: unknown): J {
  const m = obj(raw);
  const type = str(m.type, 'region');
  const o: J = { ...m };
  if (type === 'linkedmesh' || (type === 'mesh' && typeof m.parent === 'string')) {
    o.type = 'linkedmesh';
    // 3.8 says `deform` (default true) for inheriting the source mesh's deform keys; 4.3 says `timelines`
    if ('deform' in o) {
      o.timelines = o.deform !== false;
      delete o.deform;
    }
  }
  return o;
}

function convertSkins(raw: unknown): J[] {
  return arr(raw).map((skinRaw) => {
    const sm = obj(skinRaw);
    const attachments: J = {};
    for (const [slotName, perSlot] of Object.entries(obj(sm.attachments))) {
      const slotOut: J = (attachments[slotName] = {});
      for (const [key, att] of Object.entries(obj(perSlot))) slotOut[key] = convertAttachment(att);
    }
    return { ...sm, attachments };
  });
}

/**
 * Converts a 3.8 timeline: builds each key in the 4.3 shape and expands the shared 3.8 curve into 4.3 per-channel absolute
 * control points. `valuesOf(key)` gives the interpolated channel values of a key (with the 3.8 defaults).
 */
function convertTimeline(
  rawKeys: unknown,
  channels: number,
  valuesOf: (k: J) => number[],
  mapKey: (k: J, values: number[]) => J,
  progress = false,
): J[] {
  const list = arr(rawKeys).map(obj);
  return list.map((k, i) => {
    const values = valuesOf(k);
    const out = mapKey(k, values);
    const next = i + 1 < list.length ? list[i + 1] : undefined;
    const c = k.curve;
    if (!next || c === undefined || c === null) return out;
    if (c === 'stepped') {
      out.curve = 'stepped';
      return out;
    }
    if (typeof c !== 'number' || !Number.isFinite(c)) return out;
    const t1 = num(k.time, 0);
    const t2 = num(next.time, 0);
    const dt = t2 - t1;
    const cx1 = c;
    const cy1 = num(k.c2, 0);
    const cx2 = num(k.c3, 1);
    const cy2 = num(k.c4, 1);
    if (progress) {
      // deform curves are in progress space: only the time axis is absolute, the values stay 0..1
      out.curve = [t1 + cx1 * dt, cy1, t1 + cx2 * dt, cy2];
      return out;
    }
    const v1 = values;
    const v2 = valuesOf(next);
    const curve: number[] = [];
    for (let ch = 0; ch < channels; ch++) {
      const dv = (v2[ch] ?? 0) - (v1[ch] ?? 0);
      curve.push(t1 + cx1 * dt, (v1[ch] ?? 0) + cy1 * dv, t1 + cx2 * dt, (v1[ch] ?? 0) + cy2 * dv);
    }
    out.curve = curve;
    return out;
  });
}

const keepKey = (k: J, _values: number[]): J => ({ ...k, time: num(k.time, 0) });

function convertSlots(raw: unknown): J {
  const out: J = {};
  for (const [slotName, rawTimelines] of Object.entries(obj(raw))) {
    const t = obj(rawTimelines);
    const tl: J = {};
    if (t.attachment !== undefined) tl.attachment = arr(t.attachment).map((k) => ({ ...obj(k) }));
    if (t.color !== undefined) tl.rgba = convertTimeline(t.color, 4, (k) => rgba(k.color, [1, 1, 1, 1]), keepKey);
    if (t.twoColor !== undefined)
      tl.rgba2 = convertTimeline(t.twoColor, 7, (k) => [...rgba(k.light, [1, 1, 1, 1]), ...rgb(k.dark, [0, 0, 0])], keepKey);
    out[slotName] = tl;
  }
  return out;
}

function convertBones(raw: unknown): J {
  const out: J = {};
  for (const [boneName, rawTimelines] of Object.entries(obj(raw))) {
    const t = obj(rawTimelines);
    const tl: J = {};
    if (t.rotate !== undefined)
      tl.rotate = convertTimeline(
        t.rotate,
        1,
        (k) => [num(k.angle ?? k.value, 0)],
        (k, v) => ({ time: num(k.time, 0), value: v[0] }),
      );
    if (t.translate !== undefined)
      tl.translate = convertTimeline(
        t.translate,
        2,
        (k) => [num(k.x, 0), num(k.y, 0)],
        (k, v) => ({ time: num(k.time, 0), x: v[0], y: v[1] }),
      );
    if (t.scale !== undefined)
      tl.scale = convertTimeline(
        t.scale,
        2,
        (k) => [num(k.x, 1), num(k.y, 1)],
        (k, v) => ({ time: num(k.time, 0), x: v[0], y: v[1] }),
      );
    if (t.shear !== undefined)
      tl.shear = convertTimeline(
        t.shear,
        2,
        (k) => [num(k.x, 0), num(k.y, 0)],
        (k, v) => ({ time: num(k.time, 0), x: v[0], y: v[1] }),
      );
    out[boneName] = tl;
  }
  return out;
}

function convertIkTimelines(raw: unknown): J {
  const out: J = {};
  for (const [name, keys] of Object.entries(obj(raw)))
    out[name] = convertTimeline(keys, 2, (k) => [num(k.mix, 1), num(k.softness, 0)], keepKey);
  return out;
}

function convertTransformTimelines(raw: unknown): J {
  const out: J = {};
  for (const [name, keys] of Object.entries(obj(raw)))
    out[name] = convertTimeline(
      keys,
      6,
      (k) => {
        const rotateMix = num(k.rotateMix, 1);
        const translateMix = num(k.translateMix, 1);
        const scaleMix = num(k.scaleMix, 1);
        const shearMix = num(k.shearMix, 1);
        return [rotateMix, translateMix, translateMix, scaleMix, scaleMix, shearMix];
      },
      (k, v) => ({
        time: num(k.time, 0),
        mixRotate: v[0],
        mixX: v[1],
        mixY: v[2],
        mixScaleX: v[3],
        mixScaleY: v[4],
        mixShearY: v[5],
      }),
    );
  return out;
}

function convertPathTimelines(raw: unknown): J {
  const out: J = {};
  for (const [name, rawTimelines] of Object.entries(obj(raw))) {
    const t = obj(rawTimelines);
    const tl: J = {};
    for (const key of ['position', 'spacing'] as const) {
      if (t[key] === undefined) continue;
      tl[key] = convertTimeline(
        t[key],
        1,
        (k) => [num(k[key], 0)],
        (k, v) => ({ time: num(k.time, 0), value: v[0] }),
      );
    }
    if (t.mix !== undefined)
      tl.mix = convertTimeline(
        t.mix,
        3,
        (k) => {
          const rotateMix = num(k.rotateMix, 1);
          const translateMix = num(k.translateMix, 1);
          return [rotateMix, translateMix, translateMix];
        },
        (k, v) => ({ time: num(k.time, 0), mixRotate: v[0], mixX: v[1], mixY: v[2] }),
      );
    out[name] = tl;
  }
  return out;
}

function convertDeform(raw: unknown, existing: unknown): J {
  const attachments: J = {};
  for (const [skinName, perSkin] of Object.entries(obj(existing))) {
    const skinOut: J = (attachments[skinName] = {});
    for (const [slotName, perSlot] of Object.entries(obj(perSkin))) {
      const slotOut: J = (skinOut[slotName] = {});
      for (const [attName, entry] of Object.entries(obj(perSlot))) slotOut[attName] = { ...obj(entry) };
    }
  }
  for (const [skinName, perSkin] of Object.entries(obj(raw))) {
    const skinOut: J = (attachments[skinName] ??= {});
    for (const [slotName, perSlot] of Object.entries(obj(perSkin))) {
      const slotOut: J = (skinOut[slotName] ??= {});
      for (const [attName, keys] of Object.entries(obj(perSlot))) {
        slotOut[attName] = {
          ...obj(slotOut[attName]),
          deform: convertTimeline(keys, 1, () => [0], keepKey, true),
        };
      }
    }
  }
  return attachments;
}

function convertAnimation(raw: unknown): J {
  const am = obj(raw);
  const a: J = {};
  if (am.slots !== undefined) a.slots = convertSlots(am.slots);
  if (am.bones !== undefined) a.bones = convertBones(am.bones);
  if (am.ik !== undefined) a.ik = convertIkTimelines(am.ik);
  if (am.transform !== undefined) a.transform = convertTransformTimelines(am.transform);
  if (am.path !== undefined) a.path = convertPathTimelines(am.path);
  if (am.deform !== undefined || am.attachments !== undefined) a.attachments = convertDeform(am.deform, am.attachments);
  const drawOrder = am.drawOrder ?? am.draworder; // 3.8 also reads the older lower-case key
  if (drawOrder !== undefined) a.drawOrder = drawOrder;
  if (am.events !== undefined) a.events = am.events;
  return a;
}

/** Converts a 3.8 document. Call only for documents `isSpine38Json` accepts. */
export function upgradeSpine38Json(input: J): Spine38Upgrade {
  const warnings: string[] = [];
  const warn = (m: string) => {
    if (!warnings.includes(m)) warnings.push(m);
  };
  const version = str(obj(input.skeleton).spine, '');
  const m = /^(\d+)\.(\d+)(?:\.(\d+))?/.exec(version.trim());
  if (m && Number(m[1]) === 3 && Number(m[2]) === 8 && m[3] !== undefined && Number(m[3]) < 20)
    warn(`Spine ${version} files were exported before 3.8.20; some data may be missing`);
  if (version.trim() === '3.8.75')
    warn(
      'Spine 3.8.75 exports are known to be faulty in places (fixed in 3.8.76); if an animation looks wrong, export again with Spine 3.8.76 or newer',
    );

  const root: J = { ...input };

  interface Entry {
    kind: 'ik' | 'transform' | 'path';
    order: number;
    seq: number;
    map: J;
  }
  const entries: Entry[] = [];
  let seq = 0;
  for (const kind of ['ik', 'transform', 'path'] as const) {
    for (const raw of arr(input[kind])) entries.push({ kind, order: num(obj(raw).order, 0), seq: seq++, map: obj(raw) });
  }
  // the runtime visits the constraints by their `order`; files from the editor number them 0..n-1 across all kinds
  entries.sort((a, b) => a.order - b.order || a.seq - b.seq);
  const boneScale = new Map<string, [number, number]>();
  for (const raw of arr(input.bones)) {
    const b = obj(raw);
    boneScale.set(String(b.name), [num(b.scaleX, 1), num(b.scaleY, 1)]);
  }
  const scales = (name: string): [number, number] => boneScale.get(name) ?? [1, 1];
  root.constraints = entries.map(({ kind, map }) => {
    if (kind === 'ik') return convertIk(map);
    if (kind === 'transform') return convertTransform(map, warn, scales);
    return convertPath(map);
  });
  for (const kind of ['ik', 'transform', 'path']) delete root[kind];

  if (input.skins !== undefined) root.skins = convertSkins(input.skins);
  if (input.animations !== undefined) {
    const animations: J = {};
    for (const [name, am] of Object.entries(obj(input.animations))) animations[name] = convertAnimation(am);
    root.animations = animations;
  }

  return { root, version, warnings };
}
