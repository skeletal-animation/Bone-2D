/**
 * Spine 3.8 binary (`.skel`) exporter. Turns the 3.8 JSON that `spine43To38` makes into the layout the official 3.8
 * `SkeletonBinary` reads: its own header (hash and version strings), separate `ik` / `transform` / `path` constraint arrays,
 * short integers for triangles / edges and one shared curve per key. Every choice mirrors `src/core/import/spineBinary38.ts`.
 */
import { Out } from './spineBinary';
import { SPINE38_VERSION } from './spine38';

type J = any;

const TRANSFORM_MODE = ['normal', 'onlyTranslation', 'noRotationOrReflection', 'noScale', 'noScaleOrReflection'];
const BLEND = ['normal', 'additive', 'multiply', 'screen'];
const POSITION_MODE = ['fixed', 'percent'];
const SPACING_MODE = ['length', 'fixed', 'percent'];
const ROTATE_MODE = ['tangent', 'chain', 'chainScale'];
const ATTACHMENT_TYPE: Record<string, number> = {
  region: 0,
  boundingbox: 1,
  mesh: 2,
  linkedmesh: 3,
  path: 4,
  point: 5,
  clipping: 6,
};

/** "rrggbbaa" / "rrggbb" -> [r, g, b, a] bytes. */
function hexBytes(hex: string | undefined, fallback: number[]): number[] {
  if (typeof hex !== 'string' || hex.length < 6) return fallback;
  const out = [0, 0, 0, 255];
  const n = Math.min(4, Math.floor(hex.length / 2));
  for (let i = 0; i < n; i++) {
    const v = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    out[i] = Number.isFinite(v) ? v : out[i];
  }
  if (hex.length === 6) out[3] = 255;
  return out;
}
const rgba8888 = ([r, g, b, a]: number[]) => (r << 24) | (g << 16) | (b << 8) | a | 0;
const rgb888 = ([r, g, b]: number[]) => (r << 16) | (g << 8) | b;

const num = (v: unknown, def: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : def);

/** One shared 3.8 curve between two keys: linear (0), stepped (1) or bezier (2) with the four normalized numbers. */
function writeCurve(out: Out, key: J) {
  if (!Object.prototype.hasOwnProperty.call(key, 'curve') || key.curve === undefined || key.curve === null) {
    out.byte(0);
    return;
  }
  if (key.curve === 'stepped') {
    out.byte(1);
    return;
  }
  out.byte(2);
  out.float(num(key.curve, 0));
  out.float(num(key.c2, 0));
  out.float(num(key.c3, 1));
  out.float(num(key.c4, 1));
}

/** Converts a Spine 3.8 JSON document (as `spine43To38` writes it) to the 3.8 binary `.skel` layout. */
export function json38ToBinary(json: J): Uint8Array {
  const skeleton = json.skeleton ?? {};
  const nonessential = skeleton.fps !== undefined || skeleton.images !== undefined || skeleton.audio !== undefined;
  const bones: J[] = json.bones ?? [];
  const slots: J[] = json.slots ?? [];
  const ik: J[] = json.ik ?? [];
  const transform: J[] = json.transform ?? [];
  const path: J[] = json.path ?? [];
  const skins: J[] = json.skins ?? [];
  const eventsDef: J = json.events ?? {};
  const eventNames = Object.keys(eventsDef);
  const animations: [string, J][] = Object.entries(json.animations ?? {});

  const indexOf = (list: J[], name: unknown, what: string) => {
    const i = list.findIndex((item) => item.name === name);
    if (i < 0) throw new Error(`Binary export: unknown ${what} "${String(name)}"`);
    return i;
  };
  const bone = (name: unknown) => indexOf(bones, name, 'bone');
  const slot = (name: unknown) => indexOf(slots, name, 'slot');
  const ikIndex = (name: unknown) => indexOf(ik, name, 'IK constraint');
  const transformIndex = (name: unknown) => indexOf(transform, name, 'transform constraint');
  const pathIndex = (name: unknown) => indexOf(path, name, 'path constraint');
  const eventIndex = (name: unknown) => {
    const i = eventNames.indexOf(String(name));
    if (i < 0) throw new Error(`Binary export: unknown event "${String(name)}"`);
    return i;
  };

  // The default skin is written first (without a name) and the other skins follow; deform timelines refer to skins by this index.
  const defaultSkin = skins.find((s) => s.name === 'default');
  const extraSkins = skins.filter((s) => s !== defaultSkin);
  const skinOrder = [...(defaultSkin ? ['default'] : []), ...extraSkins.map((s) => String(s.name ?? ''))];
  const skinIndex = (name: unknown) => {
    const i = skinOrder.indexOf(String(name));
    if (i < 0) throw new Error(`Binary export: unknown skin "${String(name)}"`);
    return i;
  };

  // Names the file stores once in the string table and refers to by number.
  const table: string[] = [];
  const tableIndex = new Map<string, number>();
  const ref = (out: Out, s: unknown) => {
    if (typeof s !== 'string' || s === '') return out.varint(0, true);
    let i = tableIndex.get(s);
    if (i === undefined) {
      table.push(s);
      i = table.length;
      tableIndex.set(s, i);
    }
    out.varint(i, true);
  };

  const body = new Out();

  body.varint(bones.length, true);
  bones.forEach((b, i) => {
    body.string(b.name ?? '');
    if (i > 0) body.varint(bone(b.parent), true);
    body.float(num(b.rotation, 0));
    body.float(num(b.x, 0));
    body.float(num(b.y, 0));
    body.float(num(b.scaleX, 1));
    body.float(num(b.scaleY, 1));
    body.float(num(b.shearX, 0));
    body.float(num(b.shearY, 0));
    body.float(num(b.length, 0));
    body.varint(Math.max(0, TRANSFORM_MODE.indexOf(b.transform ?? 'normal')), true);
    body.bool(!!b.skin);
    if (nonessential) body.int32(rgba8888(hexBytes(b.color, [0x98, 0x98, 0x98, 255])));
  });

  body.varint(slots.length, true);
  for (const s of slots) {
    body.string(s.name ?? '');
    body.varint(bone(s.bone), true);
    body.int32(rgba8888(hexBytes(s.color, [255, 255, 255, 255])));
    body.int32(s.dark ? rgb888(hexBytes(s.dark, [0, 0, 0, 255])) : -1);
    ref(body, s.attachment ?? null);
    body.varint(Math.max(0, BLEND.indexOf(s.blend ?? 'normal')), true);
  }

  body.varint(ik.length, true);
  for (const c of ik) {
    body.string(c.name ?? '');
    body.varint(num(c.order, 0), true);
    body.bool(!!c.skin);
    const list: string[] = c.bones ?? [];
    body.varint(list.length, true);
    for (const name of list) body.varint(bone(name), true);
    body.varint(bone(c.target), true);
    body.float(num(c.mix, 1));
    body.float(num(c.softness, 0));
    body.byte(c.bendPositive === false ? -1 : 1);
    body.bool(!!c.compress);
    body.bool(!!c.stretch);
    body.bool(!!c.uniform);
  }

  body.varint(transform.length, true);
  for (const c of transform) {
    body.string(c.name ?? '');
    body.varint(num(c.order, 0), true);
    body.bool(!!c.skin);
    const list: string[] = c.bones ?? [];
    body.varint(list.length, true);
    for (const name of list) body.varint(bone(name), true);
    body.varint(bone(c.target), true);
    body.bool(!!c.local);
    body.bool(!!c.relative);
    body.float(num(c.rotation, 0));
    body.float(num(c.x, 0));
    body.float(num(c.y, 0));
    body.float(num(c.scaleX, 0));
    body.float(num(c.scaleY, 0));
    body.float(num(c.shearY, 0));
    body.float(num(c.rotateMix, 1));
    body.float(num(c.translateMix, 1));
    body.float(num(c.scaleMix, 1));
    body.float(num(c.shearMix, 1));
  }

  body.varint(path.length, true);
  for (const c of path) {
    body.string(c.name ?? '');
    body.varint(num(c.order, 0), true);
    body.bool(!!c.skin);
    const list: string[] = c.bones ?? [];
    body.varint(list.length, true);
    for (const name of list) body.varint(bone(name), true);
    body.varint(slot(c.target), true);
    body.varint(Math.max(0, POSITION_MODE.indexOf(c.positionMode ?? 'percent')), true);
    body.varint(Math.max(0, SPACING_MODE.indexOf(c.spacingMode ?? 'length')), true);
    body.varint(Math.max(0, ROTATE_MODE.indexOf(c.rotateMode ?? 'tangent')), true);
    body.float(num(c.rotation, 0));
    body.float(num(c.position, 0));
    body.float(num(c.spacing, 0));
    body.float(num(c.rotateMix, 1));
    body.float(num(c.translateMix, 1));
  }

  const writeShortArray = (values: unknown) => {
    const list: number[] = Array.isArray(values) ? values : [];
    body.varint(list.length, true);
    for (const v of list) body.short(num(v, 0));
  };

  const writeVertices = (vertexCount: number, vertices: unknown) => {
    const list: number[] = Array.isArray(vertices) ? vertices : [];
    const weighted = list.length !== vertexCount * 2;
    body.bool(weighted);
    if (!weighted) {
      for (let i = 0; i < vertexCount * 2; i++) body.float(num(list[i], 0));
      return;
    }
    // [boneCount, (bone, x, y, weight) * boneCount] per vertex
    for (let i = 0; i < list.length;) {
      const n = Math.max(0, Math.trunc(num(list[i++], 0)));
      body.varint(n, true);
      for (let k = 0; k < n; k++, i += 4) {
        body.varint(num(list[i], 0), true);
        body.float(num(list[i + 1], 0));
        body.float(num(list[i + 2], 0));
        body.float(num(list[i + 3], 0));
      }
    }
  };

  const writeAttachment = (att: J, placeholder: string) => {
    const type = String(att.type ?? 'region');
    const typeIndex = ATTACHMENT_TYPE[type];
    if (typeIndex === undefined) throw new Error(`Binary export: unknown attachment type "${type}"`);
    const name = typeof att.name === 'string' ? att.name : placeholder;
    ref(body, typeof att.name === 'string' && att.name !== placeholder ? att.name : null);
    body.byte(typeIndex);
    const pathValue = typeof att.path === 'string' && att.path !== name ? att.path : null;
    switch (type) {
      case 'region': {
        ref(body, pathValue);
        body.float(num(att.rotation, 0));
        body.float(num(att.x, 0));
        body.float(num(att.y, 0));
        body.float(num(att.scaleX, 1));
        body.float(num(att.scaleY, 1));
        body.float(num(att.width, 0));
        body.float(num(att.height, 0));
        body.int32(rgba8888(hexBytes(att.color, [255, 255, 255, 255])));
        break;
      }
      case 'boundingbox': {
        const vertexCount = num(att.vertexCount, 0);
        body.varint(vertexCount, true);
        writeVertices(vertexCount, att.vertices);
        if (nonessential) body.int32(rgba8888(hexBytes(att.color, [0x61, 0xf0, 0, 255])));
        break;
      }
      case 'mesh': {
        ref(body, pathValue);
        const uvs: number[] = Array.isArray(att.uvs) ? att.uvs : [];
        const vertexCount = num(att.vertexCount, Math.floor(uvs.length / 2));
        body.int32(rgba8888(hexBytes(att.color, [255, 255, 255, 255])));
        body.varint(vertexCount, true);
        for (let i = 0; i < vertexCount * 2; i++) body.float(num(uvs[i], 0));
        writeShortArray(att.triangles);
        writeVertices(vertexCount, att.vertices);
        body.varint(num(att.hull, 0), true);
        if (nonessential) {
          writeShortArray(att.edges);
          body.float(num(att.width, 0));
          body.float(num(att.height, 0));
        }
        break;
      }
      case 'linkedmesh': {
        ref(body, pathValue);
        body.int32(rgba8888(hexBytes(att.color, [255, 255, 255, 255])));
        ref(body, att.skin ?? null);
        ref(body, att.parent ?? null);
        body.bool(att.deform !== false);
        if (nonessential) {
          body.float(num(att.width, 0));
          body.float(num(att.height, 0));
        }
        break;
      }
      case 'path': {
        body.bool(!!att.closed);
        body.bool(att.constantSpeed !== false);
        const vertexCount = num(att.vertexCount, 0);
        body.varint(vertexCount, true);
        writeVertices(vertexCount, att.vertices);
        const lengths: number[] = Array.isArray(att.lengths) ? att.lengths : [];
        for (let i = 0; i < Math.floor(vertexCount / 3); i++) body.float(num(lengths[i], 0));
        if (nonessential) body.int32(rgba8888(hexBytes(att.color, [255, 128, 0, 255])));
        break;
      }
      case 'point': {
        body.float(num(att.rotation, 0));
        body.float(num(att.x, 0));
        body.float(num(att.y, 0));
        if (nonessential) body.int32(rgba8888(hexBytes(att.color, [0xf1, 0xf1, 0, 255])));
        break;
      }
      case 'clipping': {
        const end = typeof att.end === 'string' && att.end !== '' ? slot(att.end) : Math.max(0, slots.length - 1);
        body.varint(end, true);
        const vertexCount = num(att.vertexCount, 0);
        body.varint(vertexCount, true);
        writeVertices(vertexCount, att.vertices);
        if (nonessential) body.int32(rgba8888(hexBytes(att.color, [0xce, 0x3a, 0x3a, 255])));
        break;
      }
      default:
        throw new Error(`Binary export: unknown attachment type "${type}"`);
    }
  };

  const writeSkin = (skin: J, isDefault: boolean) => {
    const attachedSlots = Object.entries<J>(skin.attachments ?? {}).filter(([, perSlot]) => Object.keys(perSlot ?? {}).length > 0);
    if (isDefault) body.varint(attachedSlots.length, true);
    else {
      ref(body, skin.name);
      const skinBones: string[] = skin.bones ?? [];
      body.varint(skinBones.length, true);
      for (const name of skinBones) body.varint(bone(name), true);
      const skinIk: string[] = skin.ik ?? [];
      body.varint(skinIk.length, true);
      for (const name of skinIk) body.varint(ikIndex(name), true);
      const skinTransform: string[] = skin.transform ?? [];
      body.varint(skinTransform.length, true);
      for (const name of skinTransform) body.varint(transformIndex(name), true);
      const skinPath: string[] = skin.path ?? [];
      body.varint(skinPath.length, true);
      for (const name of skinPath) body.varint(pathIndex(name), true);
      body.varint(attachedSlots.length, true);
    }
    for (const [slotName, perSlot] of attachedSlots) {
      body.varint(slot(slotName), true);
      const entries = Object.entries<J>(perSlot ?? {});
      body.varint(entries.length, true);
      for (const [placeholder, att] of entries) {
        ref(body, placeholder);
        writeAttachment(att ?? {}, placeholder);
      }
    }
  };

  if (defaultSkin) writeSkin(defaultSkin, true);
  else body.varint(0, true);
  body.varint(extraSkins.length, true);
  for (const skin of extraSkins) writeSkin(skin, false);

  body.varint(eventNames.length, true);
  for (const name of eventNames) {
    ref(body, name);
    const e = eventsDef[name] ?? {};
    body.varint(num(e.int, 0), false);
    body.float(num(e.float, 0));
    body.string(typeof e.string === 'string' ? e.string : '');
    if (typeof e.audio === 'string') {
      body.string(e.audio);
      body.float(num(e.volume, 1));
      body.float(num(e.balance, 0));
    } else body.string(null);
  }

  const writeAnimation = (a: J) => {
    // Slot timelines: attachment (0), color (1), twoColor (2).
    const slotAnim = Object.entries<J>(a.slots ?? {});
    body.varint(slotAnim.length, true);
    for (const [slotName, tl] of slotAnim) {
      body.varint(slot(slotName), true);
      const present: [string, number][] = [];
      if (Array.isArray(tl.attachment) && tl.attachment.length) present.push(['attachment', 0]);
      if (Array.isArray(tl.color) && tl.color.length) present.push(['color', 1]);
      if (Array.isArray(tl.twoColor) && tl.twoColor.length) present.push(['twoColor', 2]);
      body.varint(present.length, true);
      for (const [kind, type] of present) {
        const keys: J[] = tl[kind];
        body.byte(type);
        body.varint(keys.length, true);
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i];
          body.float(num(k.time, 0));
          if (kind === 'attachment') {
            ref(body, k.name ?? null);
          } else if (kind === 'color') {
            body.int32(rgba8888(hexBytes(k.color, [255, 255, 255, 255])));
            if (i < keys.length - 1) writeCurve(body, k);
          } else {
            body.int32(rgba8888(hexBytes(k.light, [255, 255, 255, 255])));
            body.int32(rgb888(hexBytes(k.dark, [0, 0, 0, 255])));
            if (i < keys.length - 1) writeCurve(body, k);
          }
        }
      }
    }

    // Bone timelines: rotate (0), translate (1), scale (2), shear (3).
    const boneAnim = Object.entries<J>(a.bones ?? {});
    body.varint(boneAnim.length, true);
    for (const [boneName, tl] of boneAnim) {
      body.varint(bone(boneName), true);
      const present: [string, number][] = [];
      if (Array.isArray(tl.rotate) && tl.rotate.length) present.push(['rotate', 0]);
      if (Array.isArray(tl.translate) && tl.translate.length) present.push(['translate', 1]);
      if (Array.isArray(tl.scale) && tl.scale.length) present.push(['scale', 2]);
      if (Array.isArray(tl.shear) && tl.shear.length) present.push(['shear', 3]);
      body.varint(present.length, true);
      for (const [kind, type] of present) {
        const keys: J[] = tl[kind];
        body.byte(type);
        body.varint(keys.length, true);
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i];
          body.float(num(k.time, 0));
          if (kind === 'rotate') body.float(num(k.angle, 0));
          else {
            const def = kind === 'scale' ? 1 : 0;
            body.float(num(k.x, def));
            body.float(num(k.y, def));
          }
          if (i < keys.length - 1) writeCurve(body, k);
        }
      }
    }

    // IK constraint timelines.
    const ikAnim = Object.entries<J>(a.ik ?? {});
    body.varint(ikAnim.length, true);
    for (const [name, rawKeys] of ikAnim) {
      const keys: J[] = rawKeys ?? [];
      body.varint(ikIndex(name), true);
      body.varint(keys.length, true);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        body.float(num(k.time, 0));
        body.float(num(k.mix, 1));
        body.float(num(k.softness, 0));
        body.byte(k.bendPositive === false ? -1 : 1);
        body.bool(!!k.compress);
        body.bool(!!k.stretch);
        if (i < keys.length - 1) writeCurve(body, k);
      }
    }

    // Transform constraint timelines.
    const transformAnim = Object.entries<J>(a.transform ?? {});
    body.varint(transformAnim.length, true);
    for (const [name, rawKeys] of transformAnim) {
      const keys: J[] = rawKeys ?? [];
      body.varint(transformIndex(name), true);
      body.varint(keys.length, true);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        body.float(num(k.time, 0));
        body.float(num(k.rotateMix, 1));
        body.float(num(k.translateMix, 1));
        body.float(num(k.scaleMix, 1));
        body.float(num(k.shearMix, 1));
        if (i < keys.length - 1) writeCurve(body, k);
      }
    }

    // Path constraint timelines: position (0), spacing (1), mix (2).
    const pathAnim = Object.entries<J>(a.path ?? {});
    body.varint(pathAnim.length, true);
    for (const [name, tl] of pathAnim) {
      body.varint(pathIndex(name), true);
      const present: [string, number][] = [];
      if (Array.isArray(tl.position) && tl.position.length) present.push(['position', 0]);
      if (Array.isArray(tl.spacing) && tl.spacing.length) present.push(['spacing', 1]);
      if (Array.isArray(tl.mix) && tl.mix.length) present.push(['mix', 2]);
      body.varint(present.length, true);
      for (const [kind, type] of present) {
        const keys: J[] = tl[kind];
        body.byte(type);
        body.varint(keys.length, true);
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i];
          body.float(num(k.time, 0));
          if (kind === 'position') body.float(num(k.position, 0));
          else if (kind === 'spacing') body.float(num(k.spacing, 0));
          else {
            body.float(num(k.rotateMix, 1));
            body.float(num(k.translateMix, 1));
          }
          if (i < keys.length - 1) writeCurve(body, k);
        }
      }
    }

    // Deform timelines: skin -> slot -> attachment.
    const deformAnim = Object.entries<J>(a.deform ?? {});
    body.varint(deformAnim.length, true);
    for (const [skinName, perSlot] of deformAnim) {
      body.varint(skinIndex(skinName), true);
      const slotsList = Object.entries<J>(perSlot ?? {});
      body.varint(slotsList.length, true);
      for (const [slotName, perAtt] of slotsList) {
        body.varint(slot(slotName), true);
        const atts = Object.entries<J>(perAtt ?? {});
        body.varint(atts.length, true);
        for (const [attName, rawKeys] of atts) {
          const keys: J[] = rawKeys ?? [];
          ref(body, attName);
          body.varint(keys.length, true);
          for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            body.float(num(k.time, 0));
            const vertices: number[] = Array.isArray(k.vertices) ? k.vertices : [];
            body.varint(vertices.length, true);
            if (vertices.length > 0) {
              body.varint(num(k.offset, 0), true);
              for (const v of vertices) body.float(num(v, 0));
            }
            if (i < keys.length - 1) writeCurve(body, k);
          }
        }
      }
    }

    // Draw order timeline.
    const draw: J[] = a.drawOrder ?? [];
    body.varint(draw.length, true);
    for (const k of draw) {
      body.float(num(k.time, 0));
      const offsets = (k.offsets ?? [])
        .map((o: J) => ({ index: slot(o.slot), offset: num(o.offset, 0) }))
        .sort((x: J, y: J) => x.index - y.index);
      body.varint(offsets.length, true);
      for (const o of offsets) {
        body.varint(o.index, true);
        body.varint(o.offset, true);
      }
    }

    // Event timeline.
    const events: J[] = a.events ?? [];
    body.varint(events.length, true);
    for (const k of events) {
      const di = eventIndex(k.name);
      const def = eventsDef[k.name] ?? {};
      body.float(num(k.time, 0));
      body.varint(di, true);
      body.varint(num(k.int, num(def.int, 0)), false);
      body.float(num(k.float, num(def.float, 0)));
      if (k.string !== undefined) {
        body.bool(true);
        body.string(k.string);
      } else body.bool(false);
      if (typeof def.audio === 'string') {
        body.float(num(k.volume, 1));
        body.float(num(k.balance, 0));
      }
    }
  };

  body.varint(animations.length, true);
  for (const [name, a] of animations) {
    body.string(name);
    writeAnimation(a ?? {});
  }

  const head = new Out();
  head.string(typeof skeleton.hash === 'string' ? skeleton.hash : '');
  head.string(typeof skeleton.spine === 'string' && skeleton.spine ? skeleton.spine : SPINE38_VERSION);
  head.float(num(skeleton.x, 0));
  head.float(num(skeleton.y, 0));
  head.float(num(skeleton.width, 0));
  head.float(num(skeleton.height, 0));
  head.bool(nonessential);
  if (nonessential) {
    head.float(num(skeleton.fps, 30));
    head.string(typeof skeleton.images === 'string' ? skeleton.images : null);
    head.string(typeof skeleton.audio === 'string' ? skeleton.audio : null);
  }
  head.varint(table.length, true);
  for (const s of table) head.string(s);
  head.raw(body);
  return head.bytes();
}
