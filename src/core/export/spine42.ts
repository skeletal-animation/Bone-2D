/**
 * Spine 4.3 JSON -> Spine 4.2 JSON.
 *
 * Spine 4.2 is the version of the runtimes of many games (Cocos2d-HTML5, Cocos Creator 3.8, ...): separate top-level
 * `ik` / `transform` / `path` / `physics` arrays ordered by one `order` counter, transform constraints with six mix channels
 * and one `local` / `relative` flag, 4.2 physics defaults (inertia 1, damping 1) and the older linked mesh fields (`parent`).
 * The structure is the one `src/core/import/legacy.ts` converts to the 4.3 structure.
 *
 * What 4.3 has and 4.2 has not is left out or approximated and reported in `warnings`: sliders, draw order folders, inverse /
 * convex clipping, linked meshes in another slot (written as a mesh copy), transform constraint property mappings that are not
 * the plain one-to-one ones (their offsets are folded in when they are), clamping, different local source and target flags and
 * the scale Y modes 4.2 cannot express.
 */
import type { SkeletonDoc } from '../model';
import { exportSpineJson } from './spineJson';
import type { SpineExportOptions } from './spineJson';

type J = Record<string, any>;

/** The version written into the header. 4.2.121 is the last release of the 4.2 runtimes. */
export const SPINE42_VERSION = '4.2.121';

export interface Spine42Export {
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

const OFFSET_KEYS = ['rotation', 'x', 'y', 'scaleX', 'scaleY', 'shearY'] as const;

interface OffsetFields {
  rotation: number;
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  shearY: number;
}

const PROP_OFFSET_KEY: Record<string, keyof OffsetFields> = {
  rotate: 'rotation',
  x: 'x',
  y: 'y',
  scaleX: 'scaleX',
  scaleY: 'scaleY',
  shearY: 'shearY',
};

function convertConstraints(
  input: J,
  warn: (m: string) => void,
): {
  ik: J[];
  transform: J[];
  path: J[];
  physics: J[];
  names: Record<'ik' | 'transform' | 'path' | 'physics', Set<string>>;
} {
  const ik: J[] = [];
  const transform: J[] = [];
  const path: J[] = [];
  const physics: J[] = [];
  const names = { ik: new Set<string>(), transform: new Set<string>(), path: new Set<string>(), physics: new Set<string>() };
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
        warn(`IK constraint "${name}": preserve volume is not supported in Spine 4.2 and only the X axis is scaled`);
      ik.push(o);
      names.ik.add(name);
    } else if (c.type === 'transform') {
      const o: J = { name, order: order++, bones: arr(c.bones), target: str(c.source) };
      if (c.skin) o.skin = true;
      if (c.localSource !== c.localTarget)
        warn(`transform constraint "${name}" has different local source and target settings; Spine 4.2 has one local setting`);
      if (c.localSource || c.localTarget) o.local = true;
      if (c.additive) o.relative = true;
      if (c.clamp) warn(`transform constraint "${name}" clamps its values; Spine 4.2 cannot clamp and the clamp was dropped`);
      const base: OffsetFields = {
        rotation: num(c.rotation, 0),
        x: num(c.x, 0),
        y: num(c.y, 0),
        scaleX: num(c.scaleX, 0),
        scaleY: num(c.scaleY, 0),
        shearY: num(c.shearY, 0),
      };
      const offsets: OffsetFields = { ...base };
      const mappings: { fromProp: string; toProp: string; fromOffset: number; toOffset: number; scale: number }[] = [];
      for (const [fromProp, rawFrom] of Object.entries(obj(c.properties))) {
        const from = obj(rawFrom);
        for (const [toProp, rawTo] of Object.entries(obj(from.to))) {
          const to = obj(rawTo);
          mappings.push({
            fromProp,
            toProp,
            fromOffset: num(from.offset, 0),
            toOffset: num(to.offset, 0),
            scale: num(to.scale, 1),
          });
        }
      }
      const used = new Set(mappings.map((m) => m.toProp));
      if (mappings.length) {
        const simple =
          mappings.every((m) => m.fromProp === m.toProp && m.scale === 1) &&
          new Set(mappings.map((m) => m.fromProp)).size === mappings.length;
        if (simple) {
          for (const m of mappings) {
            const key = PROP_OFFSET_KEY[m.toProp];
            if (key) offsets[key] = base[key] - m.fromOffset + m.toOffset;
          }
        } else {
          warn(
            `transform constraint "${name}" maps properties in a way Spine 4.2 cannot express; only matching offsets and mixes were kept`,
          );
        }
      }
      for (const key of OFFSET_KEYS) if (offsets[key] !== 0) o[key] = r5(offsets[key]);
      const mixX = num(c.mixX, 1);
      const mixScaleX = num(c.mixScaleX, 1);
      const mix: Record<string, number> = {
        rotate: num(c.mixRotate, 1),
        x: mixX,
        y: num(c.mixY, mixX),
        scaleX: mixScaleX,
        scaleY: num(c.mixScaleY, mixScaleX),
        shearY: num(c.mixShearY, 1),
      };
      o.mixRotate = r5(used.has('rotate') ? mix.rotate : 0);
      o.mixX = r5(used.has('x') ? mix.x : 0);
      o.mixY = r5(used.has('y') ? mix.y : 0);
      o.mixScaleX = r5(used.has('scaleX') ? mix.scaleX : 0);
      o.mixScaleY = r5(used.has('scaleY') ? mix.scaleY : 0);
      o.mixShearY = r5(used.has('shearY') ? mix.shearY : 0);
      transform.push(o);
      names.transform.add(name);
    } else if (c.type === 'path') {
      const o: J = { name, order: order++, bones: arr(c.bones), target: str(c.slot) };
      if (c.skin) o.skin = true;
      for (const field of ['positionMode', 'spacingMode', 'rotateMode'] as const) if (c[field] !== undefined) o[field] = c[field];
      for (const field of ['rotation', 'position', 'spacing'] as const) {
        if (num(c[field], 0) !== 0) o[field] = r5(num(c[field], 0));
      }
      for (const field of ['mixRotate', 'mixX', 'mixY'] as const) {
        if (c[field] !== undefined) o[field] = r5(num(c[field], 1));
      }
      path.push(o);
      names.path.add(name);
    } else if (c.type === 'physics') {
      const o: J = { name, order: order++, bone: str(c.bone) };
      if (c.skin) o.skin = true;
      for (const field of ['x', 'y', 'rotate', 'scaleX', 'shearX', 'limit', 'fps', 'strength', 'mass', 'wind', 'gravity', 'mix'] as const) {
        if (c[field] !== undefined) o[field] = r5(num(c[field], 0));
      }
      // 4.3's defaults are not 4.2's (inertia 0.5 / damping 0.85 become 1 / 1 when left out): write the effective values explicitly
      o.inertia = r5(num(c.inertia, 0.5));
      o.damping = r5(num(c.damping, 0.85));
      if (c.scaleY !== undefined && c.scaleY !== 'none')
        warn(`physics constraint "${name}": scale Y mode is not supported in Spine 4.2 and was dropped`);
      for (const field of [
        'inertiaGlobal',
        'strengthGlobal',
        'dampingGlobal',
        'massGlobal',
        'windGlobal',
        'gravityGlobal',
        'mixGlobal',
      ] as const) {
        if (c[field]) o[field] = true;
      }
      physics.push(o);
      names.physics.add(name);
    } else if (c.type === 'slider') {
      warn(`slider constraint "${name}" is not supported in Spine 4.2 and was skipped`);
    }
  }
  return { ik, transform, path, physics, names };
}

/** A 4.3 linked mesh in another slot becomes a copy of its source mesh; a same-slot linked mesh uses 4.2's `parent` field. */
function convertAttachment(raw: unknown, key: string, skins: J[], warn: (m: string) => void): J | null {
  const att = obj(raw);
  const out: J = { ...att };
  if (out.type === 'linkedmesh' || (out.type === 'mesh' && typeof out.source === 'string')) {
    if (typeof out.slot === 'string' && out.slot) {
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
        warn(`linked mesh "${key}" was written as a mesh copy: Spine 4.2 cannot link a mesh in another slot`);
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
  }
  if (out.type === 'clipping' && (out.convex !== undefined || out.inverse !== undefined)) {
    delete out.convex;
    delete out.inverse;
    warn(`clipping "${key}": convex and inverse are not supported in Spine 4.2 and were dropped`);
  }
  return out;
}

function convertAnimation(raw: unknown, animName: string, warn: (m: string) => void): J {
  const am = obj(raw);
  const out: J = { ...am };
  if (Object.keys(obj(am.slider)).length) {
    delete out.slider;
    warn(`animation "${animName}": slider timelines are not supported in Spine 4.2 and were skipped`);
  }
  if (arr(am.drawOrderFolder).length) {
    delete out.drawOrderFolder;
    warn(`animation "${animName}": draw order folders are not supported in Spine 4.2 and were skipped`);
  }
  return out;
}

/** Converts a 4.3 JSON document (as `exportSpineJson` writes it) into a Spine 4.2 JSON document and reports what was lost. */
export function spine43To42(inputRaw: unknown): Spine42Export {
  const input = obj(inputRaw);
  const warnings: string[] = [];
  const warn = (m: string) => {
    if (!warnings.includes(m)) warnings.push(m);
  };
  const sk = obj(input.skeleton);
  const skeleton: J = {
    hash: str(sk.hash),
    spine: SPINE42_VERSION,
    x: num(sk.x, 0),
    y: num(sk.y, 0),
    width: num(sk.width, 0),
    height: num(sk.height, 0),
  };
  if (sk.referenceScale !== undefined) skeleton.referenceScale = sk.referenceScale;
  if (sk.fps !== undefined) skeleton.fps = sk.fps;
  if (sk.images !== undefined) skeleton.images = sk.images;
  if (sk.audio !== undefined) skeleton.audio = sk.audio;

  const bones: J[] = arr(input.bones).map((raw) => ({ ...obj(raw) }));
  const slots: J[] = arr(input.slots).map((raw) => ({ ...obj(raw) }));

  const { ik, transform, path, physics, names } = convertConstraints(input, warn);

  const skins: J[] = [];
  const rawSkins = arr(input.skins).map(obj);
  for (const rawSkin of rawSkins) {
    const skin: J = { name: str(rawSkin.name) };
    if (arr(rawSkin.bones).length) skin.bones = [...arr(rawSkin.bones)];
    for (const type of ['ik', 'transform', 'path', 'physics'] as const) {
      const list = arr(rawSkin[type]).filter((n: unknown) => names[type].has(str(n)));
      if (list.length) skin[type] = list;
    }
    if (arr(rawSkin.slider).length) warn(`skin "${skin.name}": slider constraints are not supported in Spine 4.2 and were skipped`);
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
    animations[animName] = convertAnimation(rawAnimation, animName, warn);
  }

  const out: J = { skeleton, bones };
  if (slots.length) out.slots = slots;
  if (ik.length) out.ik = ik;
  if (transform.length) out.transform = transform;
  if (path.length) out.path = path;
  if (physics.length) out.physics = physics;
  if (skins.length) out.skins = skins;
  const events = obj(input.events);
  if (Object.keys(events).length) out.events = events;
  if (Object.keys(animations).length) out.animations = animations;
  return { json: out, warnings };
}

/** Exports a project's skeleton as Spine 4.2 JSON. `options` are the 4.3 export options (4.2 supports split colours). */
export function exportSpine42Json(source: SkeletonDoc, options: SpineExportOptions = {}): Spine42Export {
  return spine43To42(exportSpineJson(source, options));
}
