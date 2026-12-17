/**
 * Spine 4.3 JSON -> Spine 3.8 JSON.
 *
 * Spine 3.8 is the last format of many games engines in the Chinese ecosystem (Cocos, Egret, Laya, ...). Its structure is the
 * one `src/core/import/spine38.ts` reads: separate `ik` / `transform` / `path` arrays, four / two mix channels, `angle` on bone
 * rotation keys, `color` / `twoColor` slot timelines, `deform` at the top of an animation, linked meshes with `deform` and one
 * shared normalized curve per key (`curve`, `c2`, `c3`, `c4` or "stepped").
 *
 * What 4.3 has and 3.8 has not is left out or approximated and reported in `warnings`:
 * physics constraints and timelines, sliders, sequences, draw order folders, inherit timelines, per-channel curves, six-channel
 * transform mixes, three-channel path mixes and property mappings that are not the plain one-to-one ones.
 */
import { curveFromAbsolute, findKeyIndex, segmentProgress } from '../curve';
import type { SkeletonDoc } from '../model';
import { exportSpineJson } from './spineJson';
import type { SpineExportOptions } from './spineJson';

type J = Record<string, any>;

/** The version written into the header. 3.8.75 is known to be faulty in the official runtime and 3.8.99 is the last 3.8 release. */
export const SPINE38_VERSION = '3.8.99';

export interface Spine38Export {
  json: J;
  warnings: string[];
}

const obj = (v: unknown): J => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);

const r5 = (v: number): number => {
  if (!Number.isFinite(v)) return 0;
  const x = Math.round(v * 1e5) / 1e5;
  return Object.is(x, -0) ? 0 : x;
};

const EPS = 1e-6;

function hexParts(hex: unknown, fallback = 'ffffffff'): [number, number, number, number] {
  const s = typeof hex === 'string' && hex.length >= 6 ? hex : fallback;
  const full = s.length >= 8 ? s.slice(0, 8) : s.slice(0, 6) + 'ff';
  const out: [number, number, number, number] = [1, 1, 1, 1];
  for (let i = 0; i < 4; i++) {
    const v = parseInt(full.slice(i * 2, i * 2 + 2), 16);
    out[i] = Number.isFinite(v) ? v / 255 : 1;
  }
  return out;
}

function hexDark(hex: unknown): [number, number, number] {
  const p = hexParts(hex, '000000ff');
  return [p[0], p[1], p[2]];
}

function byteHex(v: number): string {
  const n = Math.max(0, Math.min(255, Math.round((Number.isFinite(v) ? v : 1) * 255)));
  return (n < 16 ? '0' : '') + n.toString(16);
}

const color8 = (hex: unknown, fallback = 'ffffffff'): string => {
  const s = typeof hex === 'string' ? hex : '';
  if (s.length >= 8) return s.slice(0, 8);
  if (s.length >= 6) return s.slice(0, 6) + fallback.slice(6, 8);
  return fallback;
};

const color6 = (hex: unknown, fallback = '000000'): string => {
  const s = typeof hex === 'string' ? hex : '';
  return s.length >= 6 ? s.slice(0, 6) : fallback;
};

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

/**
 * Normalizes a 4.3 curve of one segment into the one normalized curve 3.8 stores on the key. `values1`/`values2` and
 * `curveChannels` line up: channel k of the result uses `curveChannels[k]` of the 4.3 absolute curve. A channel whose value
 * does not change has no curve of its own and is ignored for the choice. When the moving channels have different curves one is
 * chosen (the one whose value changes most) and `warn` is told. For deform keys `progress` is true: the curve is in 0..1 value
 * space already.
 */
function sharedCurve(
  curve: unknown,
  t1: number,
  t2: number,
  values1: number[],
  values2: number[],
  curveChannels: number[],
  animName: string,
  label: string,
  warn: (m: string) => void,
  progress = false,
): J | undefined {
  if (curve === undefined || curve === null) return undefined;
  if (curve === 'stepped') return { curve: 'stepped' };
  if (!Array.isArray(curve)) return undefined;
  const dt = t2 - t1;
  const parts: (number[] | null)[] = values1.map((v1, k) => {
    const ch = curveChannels[k] ?? k;
    const slice = curve.slice(ch * 4, ch * 4 + 4);
    if (slice.length < 4 || !slice.every((x: unknown) => typeof x === 'number')) return null;
    if (progress) return [dt !== 0 ? (slice[0] - t1) / dt : 0, slice[1], dt !== 0 ? (slice[2] - t1) / dt : 1, slice[3]];
    return curveFromAbsolute(slice, t1, v1, t2, values2[k]);
  });
  let ref = -1;
  let best = -1;
  if (progress) ref = parts.findIndex((p) => !!p);
  else {
    for (let k = 0; k < parts.length; k++) {
      if (!parts[k]) continue;
      const dv = Math.abs(values2[k] - values1[k]);
      if (dv > 1e-9 && dv > best) {
        best = dv;
        ref = k;
      }
    }
    if (ref < 0) ref = parts.findIndex((p) => !!p);
  }
  const base = ref >= 0 ? parts[ref] : null;
  if (!base) return undefined;
  if (!progress) {
    for (let k = 0; k < parts.length; k++) {
      if (k === ref || !parts[k]) continue;
      if (Math.abs(values2[k] - values1[k]) <= 1e-9) continue;
      if (parts[k]!.some((v, i) => Math.abs(v - base[i]) > 1e-3)) {
        warn(`animation "${animName}": the curves of "${label}" differ; one shared curve was written`);
        break;
      }
    }
  }
  return { curve: r5(base[0]), c2: r5(base[1]), c3: r5(base[2]), c4: r5(base[3]) };
}

interface TimelineSpec {
  channels: number;
  valueOf: (k: J) => number[];
  /** Values the 4.3 curve channels refer to when they are not the values written to the file (mixes averaged). */
  curveValuesOf?: (k: J) => number[];
  curveChannels?: number[];
  build: (k: J, values: number[]) => J;
  label: string;
}

function convertTimeline(keysRaw: unknown, animName: string, warn: (m: string) => void, spec: TimelineSpec): J[] {
  const keys = arr(keysRaw).map(obj);
  return keys.map((k, i) => {
    const t = num(k.time, 0);
    const values = spec.valueOf(k);
    const out: J = {};
    if (t !== 0) out.time = r5(t);
    Object.assign(out, spec.build(k, values));
    const next = keys[i + 1];
    if (next) {
      const curveVals = spec.curveValuesOf ?? spec.valueOf;
      const cv = sharedCurve(
        k.curve,
        t,
        num(next.time, 0),
        curveVals(k),
        curveVals(next),
        spec.curveChannels ?? range(spec.channels),
        animName,
        spec.label,
        warn,
      );
      if (cv) Object.assign(out, cv);
    }
    return out;
  });
}

/** Samples a 4.3 timeline (absolute per-channel curves) at `time`; null before its first key. */
function sample43(keys: J[], valueOf: (k: J) => number[], channels: number, time: number): number[] | null {
  const idx = findKeyIndex(
    keys.map((k) => ({ time: num(k.time, 0) })),
    time,
  );
  if (idx < 0) return null;
  const k = keys[idx];
  const v = valueOf(k);
  const next = keys[idx + 1];
  if (!next || k.curve === 'stepped') return v.slice();
  const t1 = num(k.time, 0);
  const t2 = num(next.time, 0);
  const dt = t2 - t1;
  if (dt <= 0) return v.slice();
  const u = (time - t1) / dt;
  const v2 = valueOf(next);
  const out: number[] = [];
  for (let ch = 0; ch < channels; ch++) {
    let p = u;
    if (Array.isArray(k.curve)) {
      const part = k.curve.slice(ch * 4, ch * 4 + 4);
      if (part.length === 4) p = segmentProgress(curveFromAbsolute(part, t1, v[ch], t2, v2[ch]), 0, u);
    }
    out.push(v[ch] + (v2[ch] - v[ch]) * p);
  }
  return out;
}

/**
 * 3.8 has one timeline for both axes of a bone (translate / scale / shear) while 4.3 may hold the X and Y axes in timelines
 * of their own. A single timeline is written as it is; split timelines are sampled at the union of their key times.
 */
function mergeBoneFamily(
  mainRaw: unknown,
  xRaw: unknown,
  yRaw: unknown,
  def: [number, number],
  animName: string,
  label: string,
  warn: (m: string) => void,
): J[] | undefined {
  const main = arr(mainRaw).map(obj);
  const xs = arr(xRaw).map(obj);
  const ys = arr(yRaw).map(obj);
  if (!main.length && !xs.length && !ys.length) return undefined;
  const mainVals = (k: J) => [num(k.x, def[0]), num(k.y, def[1])];
  const xVals = (k: J) => [num(k.value, def[0])];
  const yVals = (k: J) => [num(k.value, def[1])];
  if (!xs.length && !ys.length) {
    return convertTimeline(main, animName, warn, {
      channels: 2,
      valueOf: mainVals,
      build: (_k, v) => ({ x: r5(v[0]), y: r5(v[1]) }),
      label,
    });
  }
  interface Src {
    keys: J[];
    valueOf: (k: J) => number[];
    channels: number;
  }
  const sources: Src[] = [];
  if (main.length) sources.push({ keys: main, valueOf: mainVals, channels: 2 });
  if (xs.length) sources.push({ keys: xs, valueOf: xVals, channels: 1 });
  if (ys.length) sources.push({ keys: ys, valueOf: yVals, channels: 1 });
  const times = [...new Set(sources.flatMap((s) => s.keys.map((k) => num(k.time, 0))))].sort((a, b) => a - b);
  const aligned = sources.every(
    (s, i) =>
      i === 0 || (s.keys.length === sources[0].keys.length && s.keys.every((k, j) => num(k.time, 0) === num(sources[0].keys[j].time, 0))),
  );
  if (!aligned) warn(`animation "${animName}": split timelines of "${label}" have different key times; they were merged approximately`);
  const sampleAxis = (axis: 0 | 1, t: number): number => {
    const own = axis === 0 ? xs : ys;
    if (own.length) {
      const v = sample43(own, axis === 0 ? xVals : yVals, 1, t);
      if (v) return v[0];
    }
    if (main.length) {
      const v = sample43(main, mainVals, 2, t);
      if (v) return v[axis];
    }
    return def[axis];
  };
  const curveFor = (t: number, t2: number): J | undefined => {
    let chosen: J | undefined;
    let differs = false;
    for (const s of sources) {
      const i = s.keys.findIndex((k) => num(k.time, 0) === t);
      if (i < 0) continue;
      const next = s.keys[i + 1];
      if (!next || num(next.time, 0) !== t2) continue;
      const cv = sharedCurve(s.keys[i].curve, t, t2, s.valueOf(s.keys[i]), s.valueOf(next), range(s.channels), animName, label, warn);
      if (!cv) continue;
      if (!chosen) chosen = cv;
      else if ((cv.curve === 'stepped') !== (chosen.curve === 'stepped') || ['curve', 'c2', 'c3', 'c4'].some((f) => cv[f] !== chosen![f]))
        differs = true;
    }
    if (differs) warn(`animation "${animName}": the curves of "${label}" differ; one shared curve was written`);
    return chosen;
  };
  return times.map((t, i) => {
    const out: J = {};
    if (t !== 0) out.time = r5(t);
    out.x = r5(sampleAxis(0, t));
    out.y = r5(sampleAxis(1, t));
    if (i + 1 < times.length) {
      const cv = curveFor(t, times[i + 1]);
      if (cv) Object.assign(out, cv);
    }
    return out;
  });
}

const axisMix = (a: number, b: number): number => (Math.abs(a - b) <= EPS ? a : (a + b) / 2);

function convertAnimation(raw: unknown, animName: string, warn: (m: string) => void, slotColors: Map<string, string>): J {
  const am = obj(raw);
  const out: J = {};

  // bones
  const bonesOut: J = {};
  for (const [boneName, rawTl] of Object.entries(obj(am.bones))) {
    const tl = obj(rawTl);
    const o: J = {};
    if (arr(tl.rotate).length) {
      o.rotate = convertTimeline(tl.rotate, animName, warn, {
        channels: 1,
        valueOf: (k) => [num(k.value, 0)],
        build: (_k, v) => ({ angle: r5(v[0]) }),
        label: `${boneName}.rotate`,
      });
    }
    const families: [string, [number, number]][] = [
      ['translate', [0, 0]],
      ['scale', [1, 1]],
      ['shear', [0, 0]],
    ];
    for (const [family, def] of families) {
      const merged = mergeBoneFamily(tl[family], tl[`${family}x`], tl[`${family}y`], def, animName, `${boneName}.${family}`, warn);
      if (merged) o[family] = merged;
    }
    if (tl.inherit) warn(`animation "${animName}": inherit timelines are not supported and were skipped`);
    if (Object.keys(o).length) bonesOut[boneName] = o;
  }
  if (Object.keys(bonesOut).length) out.bones = bonesOut;

  // slots
  const slotsOut: J = {};
  for (const [slotName, rawTl] of Object.entries(obj(am.slots))) {
    const tl = obj(rawTl);
    const o: J = {};
    if (arr(tl.attachment).length) {
      o.attachment = arr(tl.attachment).map((rawKey) => {
        const k = obj(rawKey);
        const e: J = {};
        const t = num(k.time, 0);
        if (t !== 0) e.time = r5(t);
        e.name = k.name ?? null;
        return e;
      });
    }
    const setup = slotColors.get(slotName) ?? 'ffffffff';
    const setupAlpha = setup.slice(6, 8) || 'ff';
    const setupRgb = setup.slice(0, 6) || 'ffffff';
    if (arr(tl.rgba).length) {
      o.color = convertTimeline(tl.rgba, animName, warn, {
        channels: 4,
        valueOf: (k) => [...hexParts(k.color)],
        build: (k) => ({ color: color8(k.color) }),
        label: `${slotName}.color`,
      });
    } else if (arr(tl.rgb).length) {
      o.color = convertTimeline(tl.rgb, animName, warn, {
        channels: 3,
        valueOf: (k) => hexParts(color8(k.color, setup)).slice(0, 3),
        build: (k) => ({ color: color6(k.color, 'ffffff') + setupAlpha }),
        label: `${slotName}.color`,
      });
    } else if (arr(tl.alpha).length) {
      o.color = convertTimeline(tl.alpha, animName, warn, {
        channels: 1,
        valueOf: (k) => [num(k.value, 1)],
        build: (k) => ({ color: setupRgb + byteHex(num(k.value, 1)) }),
        label: `${slotName}.color`,
      });
    }
    if (arr(tl.rgba2).length) {
      o.twoColor = convertTimeline(tl.rgba2, animName, warn, {
        channels: 7,
        valueOf: (k) => [...hexParts(k.light), ...hexDark(k.dark)],
        build: (k) => ({ light: color8(k.light), dark: color6(k.dark, '000000') }),
        label: `${slotName}.twoColor`,
      });
    } else if (arr(tl.rgb2).length) {
      o.twoColor = convertTimeline(tl.rgb2, animName, warn, {
        channels: 6,
        valueOf: (k) => [...hexParts(color8(k.light, 'ffffff' + setupAlpha)).slice(0, 3), ...hexDark(k.dark)],
        build: (k) => ({ light: color6(k.light, 'ffffff') + setupAlpha, dark: color6(k.dark, '000000') }),
        label: `${slotName}.twoColor`,
      });
    }
    if (Object.keys(o).length) slotsOut[slotName] = o;
  }
  if (Object.keys(slotsOut).length) out.slots = slotsOut;

  // ik
  const ikOut: J = {};
  for (const [name, rawKeys] of Object.entries(obj(am.ik))) {
    const keys = arr(rawKeys).map(obj);
    if (!keys.length) continue;
    ikOut[name] = convertTimeline(keys, animName, warn, {
      channels: 2,
      valueOf: (k) => [num(k.mix, 1), num(k.softness, 0)],
      build: (k, v) => {
        const e: J = {};
        if (v[0] !== 1) e.mix = r5(v[0]);
        if (v[1] !== 0) e.softness = r5(v[1]);
        if (k.bendPositive === false) e.bendPositive = false;
        if (k.compress) e.compress = true;
        if (k.stretch) e.stretch = true;
        return e;
      },
      label: `${name}.ik`,
    });
  }
  if (Object.keys(ikOut).length) out.ik = ikOut;

  // transform constraint mixes
  const transformOut: J = {};
  for (const [name, rawKeys] of Object.entries(obj(am.transform))) {
    const keys = arr(rawKeys).map(obj);
    if (!keys.length) continue;
    const differs = keys.some((k) => {
      const x = num(k.mixX, 1);
      const sx = num(k.mixScaleX, 1);
      return Math.abs(x - num(k.mixY, x)) > EPS || Math.abs(sx - num(k.mixScaleY, sx)) > EPS;
    });
    if (differs)
      warn(
        `animation "${animName}": transform constraint "${name}" mixes X and Y differently; Spine 3.8 has one mix per property (the average is used)`,
      );
    transformOut[name] = convertTimeline(keys, animName, warn, {
      channels: 4,
      valueOf: (k) => {
        const mx = num(k.mixX, 1);
        const sx = num(k.mixScaleX, 1);
        return [num(k.mixRotate, 1), axisMix(mx, num(k.mixY, mx)), axisMix(sx, num(k.mixScaleY, sx)), num(k.mixShearY, 1)];
      },
      curveValuesOf: (k) => [num(k.mixRotate, 1), num(k.mixX, 1), num(k.mixScaleX, 1), num(k.mixShearY, 1)],
      curveChannels: [0, 1, 3, 5],
      build: (_k, v) => ({ rotateMix: r5(v[0]), translateMix: r5(v[1]), scaleMix: r5(v[2]), shearMix: r5(v[3]) }),
      label: `${name}.transform`,
    });
  }
  if (Object.keys(transformOut).length) out.transform = transformOut;

  // path constraint position / spacing / mix
  const pathOut: J = {};
  for (const [name, rawTl] of Object.entries(obj(am.path))) {
    const tl = obj(rawTl);
    const o: J = {};
    if (arr(tl.position).length) {
      o.position = convertTimeline(tl.position, animName, warn, {
        channels: 1,
        valueOf: (k) => [num(k.value, 0)],
        build: (_k, v) => ({ position: r5(v[0]) }),
        label: `${name}.position`,
      });
    }
    if (arr(tl.spacing).length) {
      o.spacing = convertTimeline(tl.spacing, animName, warn, {
        channels: 1,
        valueOf: (k) => [num(k.value, 0)],
        build: (_k, v) => ({ spacing: r5(v[0]) }),
        label: `${name}.spacing`,
      });
    }
    if (arr(tl.mix).length) {
      const keys = arr(tl.mix).map(obj);
      const differs = keys.some((k) => {
        const x = num(k.mixX, 1);
        return Math.abs(x - num(k.mixY, x)) > EPS;
      });
      if (differs)
        warn(
          `animation "${animName}": path constraint "${name}" mixes X and Y differently; Spine 3.8 has one translate mix (the average is used)`,
        );
      o.mix = convertTimeline(keys, animName, warn, {
        channels: 2,
        valueOf: (k) => {
          const mx = num(k.mixX, 1);
          return [num(k.mixRotate, 1), axisMix(mx, num(k.mixY, mx))];
        },
        curveValuesOf: (k) => [num(k.mixRotate, 1), num(k.mixX, 1)],
        curveChannels: [0, 1],
        build: (_k, v) => ({ rotateMix: r5(v[0]), translateMix: r5(v[1]) }),
        label: `${name}.mix`,
      });
    }
    if (Object.keys(o).length) pathOut[name] = o;
  }
  if (Object.keys(pathOut).length) out.path = pathOut;

  if (Object.keys(obj(am.physics)).length)
    warn(`animation "${animName}": physics timelines are not supported in Spine 3.8 and were skipped`);
  if (Object.keys(obj(am.slider)).length) warn(`animation "${animName}": slider timelines are not supported in Spine 3.8 and were skipped`);

  // deform timelines move from attachments[skin][slot][attachment].deform to deform[skin][slot][attachment]
  const deformOut: J = {};
  for (const [skinName, perSkinRaw] of Object.entries(obj(am.attachments))) {
    const perSkin = obj(perSkinRaw);
    for (const [slotName, perSlotRaw] of Object.entries(perSkin)) {
      const perSlot = obj(perSlotRaw);
      for (const [attName, entryRaw] of Object.entries(perSlot)) {
        const entry = obj(entryRaw);
        if (arr(entry.sequence).length) warn(`animation "${animName}": sequence timelines are not supported in Spine 3.8 and were skipped`);
        if (!arr(entry.deform).length) continue;
        const keys = arr(entry.deform).map(obj);
        const converted = keys.map((k, i) => {
          const t = num(k.time, 0);
          const o: J = {};
          if (t !== 0) o.time = r5(t);
          if (num(k.offset, 0) !== 0) o.offset = num(k.offset, 0);
          if (Array.isArray(k.vertices)) o.vertices = k.vertices.map((v: number) => r5(v));
          const next = keys[i + 1];
          if (next) {
            const t2 = num(next.time, 0);
            if (k.curve === 'stepped') o.curve = 'stepped';
            else if (Array.isArray(k.curve) && k.curve.length >= 4) {
              const dt = t2 - t;
              const c = k.curve;
              o.curve = r5(dt !== 0 ? (c[0] - t) / dt : 0);
              o.c2 = r5(c[1]);
              o.c3 = r5(dt !== 0 ? (c[2] - t) / dt : 1);
              o.c4 = r5(c[3]);
            }
          }
          return o;
        });
        ((deformOut[skinName] ??= {})[slotName] ??= {})[attName] = converted;
      }
    }
  }
  if (Object.keys(deformOut).length) out.deform = deformOut;

  // draw order
  if (arr(am.drawOrder).length || arr(am.draworder).length) {
    out.drawOrder = arr(am.drawOrder ?? am.draworder).map((rawKey) => {
      const k = obj(rawKey);
      const e: J = {};
      const t = num(k.time, 0);
      if (t !== 0) e.time = r5(t);
      const offsets = arr(k.offsets).map((rawOffset) => {
        const o = obj(rawOffset);
        return { slot: str(o.slot), offset: num(o.offset, 0) };
      });
      if (offsets.length) e.offsets = offsets;
      return e;
    });
  }
  if (arr(am.drawOrderFolder).length) warn(`animation "${animName}": draw order folders are not supported in Spine 3.8 and were skipped`);

  // events
  if (arr(am.events).length) {
    out.events = arr(am.events).map((rawKey) => {
      const k = obj(rawKey);
      const e: J = {};
      const t = num(k.time, 0);
      if (t !== 0) e.time = r5(t);
      e.name = k.name;
      if (k.int !== undefined) e.int = k.int;
      if (k.float !== undefined) e.float = k.float;
      if (k.string !== undefined) e.string = k.string;
      if (k.volume !== undefined) e.volume = k.volume;
      if (k.balance !== undefined) e.balance = k.balance;
      return e;
    });
  }

  return out;
}

/** A 3.8 linked mesh with `source` / `slot` / `timelines` becomes `parent` / `skin` / `deform`. */
function convertAttachment(raw: unknown, key: string, skins: J[], warn: (m: string) => void): J | null {
  const att = obj(raw);
  const out: J = { ...att };
  if (out.type === 'linkedmesh' || (out.type === 'mesh' && typeof out.source === 'string')) {
    if (typeof out.slot === 'string' && out.slot) {
      // 3.8 looks for the source mesh in the same slot only
      const skinName = typeof out.skin === 'string' ? out.skin : 'default';
      const skin = skins.find((s) => s.name === skinName) ?? skins[0];
      const sourceName = str(out.source, str(out.parent));
      const source = obj(obj(skin?.attachments)[out.slot])[sourceName];
      if (source && typeof source === 'object' && (source.type === 'mesh' || Array.isArray(source.uvs))) {
        const copy: J = structuredClone(source);
        copy.type = 'mesh';
        for (const field of ['path', 'color', 'width', 'height', 'name'] as const) {
          if (att[field] !== undefined) copy[field] = att[field];
          else if (field === 'name') delete copy.name;
        }
        delete copy.source;
        delete copy.slot;
        delete copy.skin;
        delete copy.timelines;
        delete copy.deform;
        if (copy.sequence !== undefined) {
          delete copy.sequence;
          warn(`sequence of attachment "${key}" is not supported in Spine 3.8 and was omitted`);
        }
        warn(`linked mesh "${key}" was written as a mesh copy: Spine 3.8 cannot link a mesh in another slot`);
        return copy;
      }
      warn(`linked mesh "${key}" was skipped: its source mesh "${sourceName}" does not exist`);
      return null;
    }
    if (typeof out.source === 'string') {
      out.parent = out.source;
      delete out.source;
    }
    delete out.slot;
    if (out.timelines === false) out.deform = false;
    delete out.timelines;
  }
  if (out.sequence !== undefined) {
    delete out.sequence;
    warn(`sequence of attachment "${key}" is not supported in Spine 3.8 and was omitted`);
  }
  if (out.type === 'clipping' && (out.convex !== undefined || out.inverse !== undefined)) {
    delete out.convex;
    delete out.inverse;
    warn(`clipping "${key}": convex and inverse are not supported in Spine 3.8 and were dropped`);
  }
  return out;
}

function convertConstraints(
  input: J,
  warn: (m: string) => void,
): { ik: J[]; transform: J[]; path: J[]; names: Record<'ik' | 'transform' | 'path', Set<string>> } {
  const ik: J[] = [];
  const transform: J[] = [];
  const path: J[] = [];
  const names = { ik: new Set<string>(), transform: new Set<string>(), path: new Set<string>() };
  let order = 0;
  for (const raw of arr(input.constraints)) {
    const c = obj(raw);
    const name = str(c.name);
    if (c.type === 'ik') {
      const o: J = { name, order: order++, bones: arr(c.bones), target: str(c.target) };
      if (c.skin) o.skin = true;
      if (c.mix !== undefined && c.mix !== 1) o.mix = r5(num(c.mix, 1));
      if (c.softness !== undefined && c.softness !== 0) o.softness = r5(num(c.softness, 0));
      if (c.bendPositive === false) o.bendPositive = false;
      if (c.compress) o.compress = true;
      if (c.stretch) o.stretch = true;
      if (c.scaleY === 'uniform') o.uniform = true;
      else if (c.scaleY === 'volume')
        warn(`IK constraint "${name}": preserve volume is not supported in Spine 3.8 and only the X axis is scaled`);
      ik.push(o);
      names.ik.add(name);
    } else if (c.type === 'transform') {
      const o: J = { name, order: order++, bones: arr(c.bones), target: str(c.source) };
      if (c.skin) o.skin = true;
      if (c.localSource !== c.localTarget)
        warn(`transform constraint "${name}" has different local source and target settings; Spine 3.8 has one local setting`);
      const local = !!c.localSource || !!c.localTarget;
      if (local) o.local = true;
      if (c.additive) o.relative = true;
      if (c.clamp) warn(`transform constraint "${name}" clamps its values; Spine 3.8 cannot clamp and the clamp was dropped`);
      for (const field of ['rotation', 'x', 'y', 'scaleX', 'scaleY', 'shearY'] as const) {
        const v = num(c[field], 0);
        if (v !== 0) o[field] = r5(v);
      }
      const used = new Set<string>();
      let badMapping = false;
      for (const [fromProp, rawFrom] of Object.entries(obj(c.properties))) {
        const from = obj(rawFrom);
        if (num(from.offset, 0) !== 0) badMapping = true;
        for (const [toProp, rawTo] of Object.entries(obj(from.to))) {
          const to = obj(rawTo);
          used.add(toProp);
          if (toProp !== fromProp || num(to.scale, 1) !== 1 || num(to.max, 1) !== 1 || num(to.offset, 0) !== 0) badMapping = true;
        }
      }
      if (badMapping)
        warn(`transform constraint "${name}" maps properties in a way Spine 3.8 cannot express; only matching offsets and mixes were kept`);
      const mixX = num(c.mixX, 1);
      const mixY = num(c.mixY, mixX);
      const mixSX = num(c.mixScaleX, 1);
      const mixSY = num(c.mixScaleY, mixSX);
      const xMix = used.has('x') ? mixX : 0;
      const yMix = used.has('y') ? mixY : 0;
      const sxMix = used.has('scaleX') ? mixSX : 0;
      const syMix = used.has('scaleY') ? mixSY : 0;
      if (Math.abs(xMix - yMix) > EPS || Math.abs(sxMix - syMix) > EPS)
        warn(`transform constraint "${name}" mixes X and Y differently; Spine 3.8 has one mix per property (the average is used)`);
      o.rotateMix = r5(used.has('rotate') ? num(c.mixRotate, 1) : 0);
      o.translateMix = r5(axisMix(xMix, yMix));
      o.scaleMix = r5(axisMix(sxMix, syMix));
      o.shearMix = r5(used.has('shearY') ? num(c.mixShearY, 1) : 0);
      transform.push(o);
      names.transform.add(name);
    } else if (c.type === 'path') {
      const o: J = { name, order: order++, bones: arr(c.bones), target: str(c.slot) };
      if (c.skin) o.skin = true;
      if (c.positionMode !== undefined && c.positionMode !== 'percent') o.positionMode = c.positionMode;
      if (c.spacingMode !== undefined && c.spacingMode !== 'length') o.spacingMode = c.spacingMode;
      if (c.rotateMode !== undefined && c.rotateMode !== 'tangent') o.rotateMode = c.rotateMode;
      if (num(c.rotation, 0) !== 0) o.rotation = r5(num(c.rotation, 0));
      if (num(c.position, 0) !== 0) o.position = r5(num(c.position, 0));
      if (num(c.spacing, 0) !== 0) o.spacing = r5(num(c.spacing, 0));
      const xMix = num(c.mixX, 1);
      const yMix = num(c.mixY, xMix);
      if (Math.abs(xMix - yMix) > EPS)
        warn(`path constraint "${name}" mixes X and Y differently; Spine 3.8 has one translate mix (the average is used)`);
      const rotateMix = num(c.mixRotate, 1);
      const translateMix = axisMix(xMix, yMix);
      if (rotateMix !== 1) o.rotateMix = r5(rotateMix);
      if (translateMix !== 1) o.translateMix = r5(translateMix);
      path.push(o);
      names.path.add(name);
    } else if (c.type === 'physics') {
      warn(`physics constraint "${name}" is not supported in Spine 3.8 and was skipped`);
    } else if (c.type === 'slider') {
      warn(`slider constraint "${name}" is not supported in Spine 3.8 and was skipped`);
    }
  }
  return { ik, transform, path, names };
}

/** Converts a 4.3 JSON document (as `exportSpineJson` writes it) into a Spine 3.8 JSON document and reports what was lost. */
export function spine43To38(inputRaw: unknown): Spine38Export {
  const input = obj(inputRaw);
  const warnings: string[] = [];
  const warn = (m: string) => {
    if (!warnings.includes(m)) warnings.push(m);
  };
  const sk = obj(input.skeleton);
  const skeleton: J = {
    hash: str(sk.hash),
    spine: SPINE38_VERSION,
    x: num(sk.x, 0),
    y: num(sk.y, 0),
    width: num(sk.width, 0),
    height: num(sk.height, 0),
  };
  if (sk.fps !== undefined) skeleton.fps = sk.fps;
  if (sk.images !== undefined) skeleton.images = sk.images;

  const bones: J[] = arr(input.bones).map((raw) => {
    const b: J = { ...obj(raw) };
    const inherit = str(b.inherit, 'normal');
    delete b.inherit;
    if (inherit !== 'normal') b.transform = inherit;
    return b;
  });

  const slots: J[] = arr(input.slots).map((raw) => ({ ...obj(raw) }));
  const slotColors = new Map<string, string>();
  for (const s of slots) slotColors.set(str(s.name), color8(s.color, 'ffffffff'));

  const { ik, transform, path, names } = convertConstraints(input, warn);

  const skins: J[] = [];
  const rawSkins = arr(input.skins).map(obj);
  for (const rawSkin of rawSkins) {
    const skin: J = { name: str(rawSkin.name) };
    if (arr(rawSkin.bones).length) skin.bones = [...arr(rawSkin.bones)];
    for (const type of ['ik', 'transform', 'path'] as const) {
      const list = arr(rawSkin[type]).filter((n: unknown) => names[type].has(str(n)));
      if (list.length) skin[type] = list;
    }
    const attachments: J = {};
    for (const [slotName, perSlotRaw] of Object.entries(obj(rawSkin.attachments))) {
      const perSlot: J = (attachments[slotName] = {});
      for (const [attKey, attRaw] of Object.entries(obj(perSlotRaw))) {
        const converted = convertAttachment(attRaw, attKey, rawSkins, warn);
        if (converted) perSlot[attKey] = converted;
      }
    }
    skin.attachments = attachments;
    skins.push(skin);
  }

  const animations: J = {};
  for (const [animName, rawAnimation] of Object.entries(obj(input.animations))) {
    animations[animName] = convertAnimation(rawAnimation, animName, warn, slotColors);
  }

  const out: J = { skeleton, bones };
  if (slots.length) out.slots = slots;
  if (ik.length) out.ik = ik;
  if (transform.length) out.transform = transform;
  if (path.length) out.path = path;
  if (skins.length) out.skins = skins;
  const events = obj(input.events);
  if (Object.keys(events).length) out.events = events;
  if (Object.keys(animations).length) out.animations = animations;
  return { json: out, warnings };
}

/** Exports a project's skeleton as Spine 3.8 JSON. `options` are the 4.3 export options; `splitColor` is always off. */
export function exportSpine38Json(source: SkeletonDoc, options: SpineExportOptions = {}): Spine38Export {
  return spine43To38(exportSpineJson(source, { ...options, splitColor: false }));
}
