/**
 * Spine 4.2 binary (`.skel`) exporter. Turns the 4.2 JSON that `spine43To42` makes into the layout the official 4.2
 * `SkeletonBinary` reads: its own header (hash, version and referenceScale), separate `ik` / `transform` / `path` / `physics`
 * constraint arrays, flag-packed constraints and attachments, the 4.2 mesh vertex and deform curve layout and the 4.2 timeline
 * order (inherit keys, physics keys including reset, deform and sequence timelines under one attachment entry).
 * Every choice mirrors `src/core/import/spineBinary4x.ts` and the 4.2 runtime.
 */
import { Out } from './spineBinary';
import { SPINE42_VERSION } from './spine42';

type J = any;

const INHERIT = ['normal', 'onlyTranslation', 'noRotationOrReflection', 'noScale', 'noScaleOrReflection'];
const BLEND = ['normal', 'additive', 'multiply', 'screen'];
const POSITION_MODE = ['fixed', 'percent'];
const SPACING_MODE = ['length', 'fixed', 'percent', 'proportional'];
const ROTATE_MODE = ['tangent', 'chain', 'chainScale'];
const SEQUENCE_MODE = ['hold', 'once', 'loop', 'pingpong', 'onceReverse', 'loopReverse', 'pingpongReverse'];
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
  if (!hex) return fallback;
  const out = [0, 0, 0, 255];
  for (let i = 0; i < 4; i++) {
    const part = hex.slice(i * 2, i * 2 + 2);
    if (part.length === 2) out[i] = parseInt(part, 16) || 0;
  }
  return out;
}
const rgba8888 = ([r, g, b, a]: number[]) => (r << 24) | (g << 16) | (b << 8) | a | 0;
const rgb888 = ([r, g, b]: number[]) => (r << 16) | (g << 8) | b;

const num = (v: unknown, def: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : def);
const isBezier = (curve: unknown): curve is number[] => Array.isArray(curve);

/** How many bezier segments a key list has, counted per channel (the reader preallocates for them). */
function bezierCount(keys: J[], channels: number): number {
  let n = 0;
  for (let i = 0; i < keys.length - 1; i++) if (isBezier(keys[i].curve)) n += channels;
  return n;
}

/** The curve byte of a key and its bezier control points for every channel. */
function writeCurve(out: Out, key: J, channels: number) {
  const c = key.curve;
  if (c === 'stepped') return out.byte(1);
  if (!isBezier(c)) return out.byte(0);
  out.byte(2);
  for (let i = 0; i < channels * 4; i++) out.float(num(c[i], 0));
}

/** The two 32-bit halves of the hash written into the header (base64 of 8 bytes); zero when there is none. */
function decodeHash(hash: unknown): { low: number; high: number } {
  if (typeof hash !== 'string' || !hash) return { low: 0, high: 0 };
  try {
    const b64 = hash.replace(/-/g, '+').replace(/_/g, '/');
    const raw =
      typeof atob === 'function' ? atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)) : Buffer.from(b64, 'base64').toString('binary');
    const bytes = Array.from(raw, (c) => c.charCodeAt(0));
    while (bytes.length < 8) bytes.push(0);
    const int = (o: number) => (bytes[o] << 24) | (bytes[o + 1] << 16) | (bytes[o + 2] << 8) | bytes[o + 3] | 0;
    return { low: int(0), high: int(4) };
  } catch {
    return { low: 0, high: 0 };
  }
}

/** Converts a Spine 4.2 JSON document (as `spine43To42` writes it) to the 4.2 binary `.skel` layout. */
export function json42ToBinary(json: J): Uint8Array {
  const skeleton = json.skeleton ?? {};
  const nonessential = skeleton.fps !== undefined || skeleton.images !== undefined || skeleton.audio !== undefined;
  const bones: J[] = json.bones ?? [];
  const slots: J[] = json.slots ?? [];
  const ik: J[] = json.ik ?? [];
  const transform: J[] = json.transform ?? [];
  const path: J[] = json.path ?? [];
  const physics: J[] = json.physics ?? [];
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
  const physicsIndex = (name: unknown) => indexOf(physics, name, 'physics constraint');
  const eventIndex = (name: unknown) => {
    const i = eventNames.indexOf(String(name));
    if (i < 0) throw new Error(`Binary export: unknown event "${String(name)}"`);
    return i;
  };

  // The 4.2 format stores the default skin first (without a name); the other skins follow. Deform timelines and linked meshes
  // refer to skins by this index.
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
    body.byte(Math.max(0, INHERIT.indexOf(b.inherit ?? 'normal')));
    body.bool(!!b.skin);
    if (nonessential) {
      body.int32(rgba8888(hexBytes(b.color, [0x98, 0x98, 0x98, 255])));
      body.string(b.icon ?? null);
      body.bool(b.visible !== false);
    }
  });

  body.varint(slots.length, true);
  for (const s of slots) {
    body.string(s.name ?? '');
    body.varint(bone(s.bone), true);
    body.int32(rgba8888(hexBytes(s.color, [255, 255, 255, 255])));
    body.int32(s.dark ? rgb888(hexBytes(s.dark, [0, 0, 0, 255])) : -1);
    ref(body, s.attachment ?? null);
    body.varint(Math.max(0, BLEND.indexOf(s.blend ?? 'normal')), true);
    if (nonessential) body.bool(s.visible !== false);
  }

  body.varint(ik.length, true);
  for (const c of ik) {
    body.string(c.name ?? '');
    body.varint(num(c.order, 0), true);
    const list: string[] = c.bones ?? [];
    body.varint(list.length, true);
    for (const name of list) body.varint(bone(name), true);
    body.varint(bone(c.target), true);
    const mix = num(c.mix, 1);
    const softness = num(c.softness, 0);
    let flags = 0;
    if (c.skin) flags |= 1;
    if (c.bendPositive !== false) flags |= 2;
    if (c.compress) flags |= 4;
    if (c.stretch) flags |= 8;
    if (c.uniform) flags |= 16;
    if (mix !== 0) {
      flags |= 32;
      if (mix !== 1) flags |= 64;
    }
    if (softness !== 0) flags |= 128;
    body.byte(flags);
    if (flags & 64) body.float(mix);
    if (flags & 128) body.float(softness);
  }

  body.varint(transform.length, true);
  for (const c of transform) {
    body.string(c.name ?? '');
    body.varint(num(c.order, 0), true);
    const list: string[] = c.bones ?? [];
    body.varint(list.length, true);
    for (const name of list) body.varint(bone(name), true);
    body.varint(bone(c.target), true);
    const rotation = num(c.rotation, 0);
    const x = num(c.x, 0);
    const y = num(c.y, 0);
    const scaleX = num(c.scaleX, 0);
    const scaleY = num(c.scaleY, 0);
    const shearY = num(c.shearY, 0);
    let flags = 0;
    if (c.skin) flags |= 1;
    if (c.local) flags |= 2;
    if (c.relative) flags |= 4;
    if (rotation !== 0) flags |= 8;
    if (x !== 0) flags |= 16;
    if (y !== 0) flags |= 32;
    if (scaleX !== 0) flags |= 64;
    if (scaleY !== 0) flags |= 128;
    body.byte(flags);
    if (flags & 8) body.float(rotation);
    if (flags & 16) body.float(x);
    if (flags & 32) body.float(y);
    if (flags & 64) body.float(scaleX);
    if (flags & 128) body.float(scaleY);
    const mixX = num(c.mixX, 1);
    const mixScaleX = num(c.mixScaleX, 1);
    const mixes = [num(c.mixRotate, 1), mixX, num(c.mixY, mixX), mixScaleX, num(c.mixScaleY, mixScaleX), num(c.mixShearY, 1)];
    // The binary reader's default for an unwritten mix is 0, the JSON loader's is 1 (mixY / mixScaleY default to their X mix):
    // write every mix so both loaders read the same values.
    let flags2 = 0b0111_1110;
    if (shearY !== 0) flags2 |= 1;
    body.byte(flags2);
    if (flags2 & 1) body.float(shearY);
    for (const m of mixes) body.float(m);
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
    const positionMode = Math.max(0, POSITION_MODE.indexOf(c.positionMode ?? 'percent'));
    const spacingMode = Math.max(0, SPACING_MODE.indexOf(c.spacingMode ?? 'length'));
    const rotateMode = Math.max(0, ROTATE_MODE.indexOf(c.rotateMode ?? 'tangent'));
    const rotation = num(c.rotation, 0);
    let flags = 0;
    flags |= positionMode & 1;
    flags |= (spacingMode & 3) << 1;
    flags |= (rotateMode & 3) << 3;
    if (rotation !== 0) flags |= 128;
    body.byte(flags);
    if (flags & 128) body.float(rotation);
    body.float(num(c.position, 0));
    body.float(num(c.spacing, 0));
    const mixX = num(c.mixX, 1);
    body.float(num(c.mixRotate, 1));
    body.float(mixX);
    body.float(num(c.mixY, mixX));
  }

  body.varint(physics.length, true);
  for (const c of physics) {
    body.string(c.name ?? '');
    body.varint(num(c.order, 0), true);
    body.varint(bone(c.bone), true);
    const x = num(c.x, 0);
    const y = num(c.y, 0);
    const rotate = num(c.rotate, 0);
    const scaleX = num(c.scaleX, 0);
    const shearX = num(c.shearX, 0);
    const limit = num(c.limit, 5000);
    const mass = num(c.mass, 1);
    let flags = 0;
    if (c.skin) flags |= 1;
    if (x !== 0) flags |= 2;
    if (y !== 0) flags |= 4;
    if (rotate !== 0) flags |= 8;
    if (scaleX !== 0) flags |= 16;
    if (shearX !== 0) flags |= 32;
    if (limit !== 5000) flags |= 64;
    if (mass !== 1) flags |= 128;
    body.byte(flags);
    if (flags & 2) body.float(x);
    if (flags & 4) body.float(y);
    if (flags & 8) body.float(rotate);
    if (flags & 16) body.float(scaleX);
    if (flags & 32) body.float(shearX);
    if (flags & 64) body.float(limit);
    body.byte(Math.max(0, Math.min(255, Math.round(num(c.fps, 60)))));
    // 4.2 defaults: inertia 1, strength 100, damping 1 (4.3 has inertia 0.5 and damping 0.85)
    body.float(num(c.inertia, 1));
    body.float(num(c.strength, 100));
    body.float(num(c.damping, 1));
    if (flags & 128) body.float(1 / mass);
    body.float(num(c.wind, 0));
    body.float(num(c.gravity, 0));
    const mix = num(c.mix, 1);
    let flags2 = 0;
    if (c.inertiaGlobal) flags2 |= 1;
    if (c.strengthGlobal) flags2 |= 2;
    if (c.dampingGlobal) flags2 |= 4;
    if (c.massGlobal) flags2 |= 8;
    if (c.windGlobal) flags2 |= 16;
    if (c.gravityGlobal) flags2 |= 32;
    if (c.mixGlobal) flags2 |= 64;
    if (mix !== 1) flags2 |= 128;
    body.byte(flags2);
    if (mix !== 1) body.float(mix);
  }

  const writeVertices = (vertexCount: number, vertices: number[], weighted: boolean) => {
    body.varint(vertexCount, true);
    if (!weighted) {
      for (let i = 0; i < vertexCount * 2; i++) body.float(num(vertices[i], 0));
      return;
    }
    // [count, (bone, x, y, weight) * count] per vertex
    let index = 0;
    for (let i = 0; i < vertexCount && index < vertices.length; i++) {
      const n = num(vertices[index++], 0);
      body.varint(n, true);
      for (let k = 0; k < n; k++, index += 4) {
        body.varint(num(vertices[index], 0), true);
        body.float(num(vertices[index + 1], 0));
        body.float(num(vertices[index + 2], 0));
        body.float(num(vertices[index + 3], 0));
      }
    }
  };
  const isWeighted = (vertices: number[], vertexCount: number) => vertices.length !== vertexCount * 2;

  const writeSequence = (s: J) => {
    body.varint(num(s.count, 1), true);
    body.varint(num(s.start, 1), true);
    body.varint(num(s.digits, 0), true);
    body.varint(num(s.setup, 0), true);
  };

  const writeAttachment = (att: J, placeholder: string) => {
    const name: string = att.name ?? placeholder;
    const type: string = att.type ?? 'region';
    if (!(type in ATTACHMENT_TYPE)) throw new Error(`Binary export: unknown attachment type "${type}"`);
    const hasName = name !== placeholder ? 8 : 0;
    const colorValue = att.color !== undefined ? rgba8888(hexBytes(att.color, [255, 255, 255, 255])) : null;
    const whiteColor = 0xffffffff | 0;
    const hasColor = colorValue !== null && colorValue !== whiteColor;
    switch (type) {
      case 'region': {
        const attachmentPath: string = att.path ?? name;
        const rotation = num(att.rotation, 0);
        let flags = 0 | hasName;
        if (attachmentPath !== name) flags |= 16;
        if (hasColor) flags |= 32;
        if (att.sequence) flags |= 64;
        if (rotation !== 0) flags |= 128;
        body.byte(flags);
        if (flags & 8) ref(body, name);
        if (flags & 16) ref(body, attachmentPath);
        if (flags & 32) body.int32(colorValue!);
        if (flags & 64) writeSequence(att.sequence);
        if (flags & 128) body.float(rotation);
        body.float(num(att.x, 0));
        body.float(num(att.y, 0));
        body.float(num(att.scaleX, 1));
        body.float(num(att.scaleY, 1));
        body.float(num(att.width, 0));
        body.float(num(att.height, 0));
        return;
      }
      case 'mesh': {
        const attachmentPath: string = att.path ?? name;
        const uvs: number[] = att.uvs ?? [];
        const vertexCount = uvs.length >> 1;
        const vertices: number[] = att.vertices ?? [];
        const weighted = isWeighted(vertices, vertexCount);
        const triangles: number[] = att.triangles ?? [];
        let flags = 2 | hasName;
        if (attachmentPath !== name) flags |= 16;
        if (hasColor) flags |= 32;
        if (att.sequence) flags |= 64;
        if (weighted) flags |= 128;
        body.byte(flags);
        if (flags & 8) ref(body, name);
        if (flags & 16) ref(body, attachmentPath);
        if (flags & 32) body.int32(colorValue!);
        if (flags & 64) writeSequence(att.sequence);
        // The reader derives the triangle count from the hull: (2 * vertices - hull - 2) triangles.
        let hull = num(att.hull, 0);
        const expected = 2 * vertexCount - hull - 2;
        if (triangles.length / 3 !== expected) hull = Math.max(0, 2 * vertexCount - 2 - triangles.length / 3);
        body.varint(hull, true);
        writeVertices(vertexCount, vertices, weighted);
        for (let i = 0; i < vertexCount * 2; i++) body.float(num(uvs[i], 0));
        const triCount = Math.max(0, (2 * vertexCount - hull - 2) * 3);
        for (let i = 0; i < triCount; i++) body.varint(num(triangles[i], 0), true);
        if (nonessential) {
          const edges: number[] = att.edges ?? [];
          body.varint(edges.length, true);
          for (const e of edges) body.varint(e, true);
          body.float(num(att.width, 0));
          body.float(num(att.height, 0));
        }
        return;
      }
      case 'linkedmesh': {
        const attachmentPath: string = att.path ?? name;
        let flags = 3 | hasName;
        if (attachmentPath !== name) flags |= 16;
        if (hasColor) flags |= 32;
        if (att.sequence) flags |= 64;
        if (att.timelines !== false) flags |= 128;
        body.byte(flags);
        if (flags & 8) ref(body, name);
        if (flags & 16) ref(body, attachmentPath);
        if (flags & 32) body.int32(colorValue!);
        if (flags & 64) writeSequence(att.sequence);
        const parent = att.parent ?? att.source;
        if (typeof parent !== 'string' || !parent) throw new Error(`Binary export: linked mesh "${placeholder}" has no source mesh`);
        const parentSkin = att.skin ?? (defaultSkin ? 'default' : undefined);
        if (parentSkin === undefined) throw new Error(`Binary export: linked mesh "${placeholder}" has no skin`);
        body.varint(skinIndex(parentSkin), true);
        ref(body, parent);
        if (nonessential) {
          body.float(num(att.width, 0));
          body.float(num(att.height, 0));
        }
        return;
      }
      case 'boundingbox':
      case 'clipping': {
        const vertexCount = num(att.vertexCount, 0);
        const vertices: number[] = att.vertices ?? [];
        const weighted = isWeighted(vertices, vertexCount);
        let flags = (type === 'boundingbox' ? 1 : 6) | hasName;
        if (weighted) flags |= 16;
        body.byte(flags);
        if (flags & 8) ref(body, name);
        if (type === 'clipping') {
          // Without an end slot the clip runs to the end of the draw order; the format has no "none", so it ends at the last slot.
          body.varint(att.end !== undefined ? slot(att.end) : Math.max(0, slots.length - 1), true);
        }
        writeVertices(vertexCount, vertices, weighted);
        if (nonessential) {
          const fallback = type === 'clipping' ? [0xce, 0x3a, 0x3a, 255] : [0x61, 0xf0, 0, 255];
          body.int32(colorValue ?? rgba8888(fallback));
        }
        return;
      }
      case 'path': {
        const vertexCount = num(att.vertexCount, 0);
        const vertices: number[] = att.vertices ?? [];
        const weighted = isWeighted(vertices, vertexCount);
        let flags = 4 | hasName;
        if (att.closed) flags |= 16;
        if (att.constantSpeed !== false) flags |= 32;
        if (weighted) flags |= 64;
        body.byte(flags);
        if (flags & 8) ref(body, name);
        writeVertices(vertexCount, vertices, weighted);
        const lengths: number[] = att.lengths ?? [];
        for (let i = 0; i < Math.floor(vertexCount / 3); i++) body.float(num(lengths[i], 0));
        if (nonessential) body.int32(colorValue ?? rgba8888([255, 128, 0, 255]));
        return;
      }
      case 'point': {
        body.byte(5 | hasName);
        if (hasName) ref(body, name);
        body.float(num(att.rotation, 0));
        body.float(num(att.x, 0));
        body.float(num(att.y, 0));
        if (nonessential) body.int32(colorValue ?? rgba8888([0xf1, 0xf1, 0, 255]));
        return;
      }
    }
  };

  const skinWriter = (skin: J, isDefault: boolean) => {
    const attachments: [string, Record<string, J>][] = Object.entries(skin.attachments ?? {});
    if (isDefault) {
      body.varint(attachments.length, true);
    } else {
      body.string(skin.name ?? '');
      if (nonessential) body.int32(rgba8888(hexBytes(skin.color, [0xfe, 0x9e, 0x4f, 255])));
      const skinBones: string[] = skin.bones ?? [];
      body.varint(skinBones.length, true);
      for (const name of skinBones) body.varint(bone(name), true);
      const lists: [string, J[]][] = [
        ['ik', ik],
        ['transform', transform],
        ['path', path],
        ['physics', physics],
      ];
      for (const [key, list] of lists) {
        const names: string[] = skin[key] ?? [];
        body.varint(names.length, true);
        for (const name of names) body.varint(indexOf(list, name, `${key} constraint`), true);
      }
      body.varint(attachments.length, true);
    }
    for (const [slotName, perSlot] of attachments) {
      body.varint(slot(slotName), true);
      const entries = Object.entries(perSlot ?? {});
      body.varint(entries.length, true);
      for (const [placeholder, att] of entries) {
        ref(body, placeholder);
        writeAttachment(att, placeholder);
      }
    }
  };

  if (defaultSkin) skinWriter(defaultSkin, true);
  else body.varint(0, true);
  body.varint(extraSkins.length, true);
  for (const skin of extraSkins) skinWriter(skin, false);

  body.varint(eventNames.length, true);
  for (const name of eventNames) {
    const e = eventsDef[name] ?? {};
    body.string(name);
    body.varint(num(e.int, 0), false);
    body.float(num(e.float, 0));
    body.string(e.string ?? '');
    body.string(e.audio ?? null);
    if (e.audio) {
      body.float(num(e.volume, 1));
      body.float(num(e.balance, 0));
    }
  }

  body.varint(animations.length, true);
  for (const [name, a] of animations) {
    body.string(name);
    writeAnimation(body, a ?? {});
  }

  function writeAnimation(out: Out, a: J) {
    const tl = new Out();
    let count = 0;
    const entries = (obj: unknown): [string, J][] => Object.entries((obj && typeof obj === 'object' ? obj : {}) as Record<string, J>);

    const valueTimeline = (keys: J[], channels: number, values: (k: J) => number[]) => {
      const first = keys[0] ?? {};
      tl.float(num(first.time, 0));
      for (const v of values(first)) tl.float(v);
      for (let i = 1; i < keys.length; i++) {
        const k = keys[i];
        tl.float(num(k.time, 0));
        for (const v of values(k)) tl.float(v);
        writeCurve(tl, keys[i - 1], channels);
      }
    };
    const channelValues =
      (fields: string[], defaults: number[]) =>
      (k: J): number[] =>
        fields.map((f, i) => num(k[f], defaults[i] ?? 0));

    const colorTimeline = (keys: J[], channels: number, bytesOf: (k: J) => number[]) => {
      tl.float(num(keys[0]?.time, 0));
      for (const b of bytesOf(keys[0] ?? {})) tl.byte(b);
      for (let i = 1; i < keys.length; i++) {
        tl.float(num(keys[i].time, 0));
        for (const b of bytesOf(keys[i])) tl.byte(b);
        writeCurve(tl, keys[i - 1], channels);
      }
    };

    // Slot timelines.
    const slotAnims = entries(a.slots).filter(([, v]) => v && typeof v === 'object');
    tl.varint(slotAnims.length, true);
    for (const [slotName, s] of slotAnims) {
      tl.varint(slot(slotName), true);
      const kinds: [string, number, number][] = [
        ['attachment', 0, 0],
        ['rgba', 1, 4],
        ['rgb', 2, 3],
        ['rgba2', 3, 7],
        ['rgb2', 4, 6],
        ['alpha', 5, 1],
      ];
      const present = kinds.filter(([k]) => Array.isArray(s[k]) && s[k].length);
      tl.varint(present.length, true);
      for (const [kind, type, channels] of present) {
        const keys: J[] = s[kind];
        count++;
        tl.byte(type);
        tl.varint(keys.length, true);
        if (kind === 'attachment') {
          for (const k of keys) {
            tl.float(num(k.time, 0));
            ref(tl, k.name ?? null);
          }
          continue;
        }
        tl.varint(bezierCount(keys, channels), true);
        if (kind === 'rgba') colorTimeline(keys, 4, (k) => hexBytes(k.color, [255, 255, 255, 255]));
        else if (kind === 'rgb') colorTimeline(keys, 3, (k) => hexBytes(k.color, [255, 255, 255, 255]).slice(0, 3));
        else if (kind === 'rgba2')
          colorTimeline(keys, 7, (k) => [...hexBytes(k.light, [255, 255, 255, 255]), ...hexBytes(k.dark, [0, 0, 0, 255]).slice(0, 3)]);
        else if (kind === 'rgb2')
          colorTimeline(keys, 6, (k) => [
            ...hexBytes(k.light, [255, 255, 255, 255]).slice(0, 3),
            ...hexBytes(k.dark, [0, 0, 0, 255]).slice(0, 3),
          ]);
        else colorTimeline(keys, 1, (k) => [Math.max(0, Math.min(255, Math.round(num(k.value, 0) * 255)))]);
      }
    }

    // Bone timelines.
    const boneAnims = entries(a.bones).filter(([, v]) => v && typeof v === 'object');
    tl.varint(boneAnims.length, true);
    for (const [boneName, b] of boneAnims) {
      tl.varint(bone(boneName), true);
      const kinds: [string, number, number, string[], number[]][] = [
        ['rotate', 0, 1, ['value'], [0]],
        ['translate', 1, 2, ['x', 'y'], [0, 0]],
        ['translatex', 2, 1, ['value'], [0]],
        ['translatey', 3, 1, ['value'], [0]],
        ['scale', 4, 2, ['x', 'y'], [1, 1]],
        ['scalex', 5, 1, ['value'], [1]],
        ['scaley', 6, 1, ['value'], [1]],
        ['shear', 7, 2, ['x', 'y'], [0, 0]],
        ['shearx', 8, 1, ['value'], [0]],
        ['sheary', 9, 1, ['value'], [0]],
      ];
      const present = kinds.filter(([k]) => Array.isArray(b[k]) && b[k].length);
      const inheritKeys: J[] = Array.isArray(b.inherit) && b.inherit.length ? b.inherit : [];
      tl.varint(present.length + (inheritKeys.length ? 1 : 0), true);
      for (const [kind, type, channels, fields, defaults] of present) {
        const keys: J[] = b[kind];
        count++;
        tl.byte(type);
        tl.varint(keys.length, true);
        tl.varint(bezierCount(keys, channels), true);
        valueTimeline(keys, channels, channelValues(fields, defaults));
      }
      if (inheritKeys.length) {
        count++;
        tl.byte(10);
        tl.varint(inheritKeys.length, true);
        for (const k of inheritKeys) {
          tl.float(num(k.time, 0));
          tl.byte(Math.max(0, INHERIT.indexOf(k.inherit ?? 'normal')));
        }
      }
    }

    // IK constraint timelines.
    const ikAnims = entries(a.ik).filter(([, keys]) => Array.isArray(keys) && keys.length);
    tl.varint(ikAnims.length, true);
    for (const [cname, keys] of ikAnims as [string, J[]][]) {
      count++;
      tl.varint(ikIndex(cname), true);
      tl.varint(keys.length, true);
      tl.varint(bezierCount(keys, 2), true);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const mix = num(k.mix, 1);
        const softness = num(k.softness, 0);
        const prevCurve = i > 0 ? keys[i - 1].curve : undefined;
        let flags = 0;
        if (mix !== 0) {
          flags |= 1;
          if (mix !== 1) flags |= 2;
        }
        if (softness !== 0) flags |= 4;
        if (k.bendPositive !== false) flags |= 8;
        if (k.compress) flags |= 16;
        if (k.stretch) flags |= 32;
        if (prevCurve === 'stepped') flags |= 64;
        else if (isBezier(prevCurve)) flags |= 128;
        tl.byte(flags);
        tl.float(num(k.time, 0));
        if (flags & 2) tl.float(mix);
        if (flags & 4) tl.float(softness);
        if (flags & 128) {
          const curve = prevCurve as number[];
          for (let j = 0; j < 8; j++) tl.float(num(curve[j], 0));
        }
      }
    }

    // Transform constraint timelines.
    const transformAnims = entries(a.transform).filter(([, keys]) => Array.isArray(keys) && keys.length);
    tl.varint(transformAnims.length, true);
    for (const [cname, keys] of transformAnims as [string, J[]][]) {
      count++;
      tl.varint(transformIndex(cname), true);
      tl.varint(keys.length, true);
      tl.varint(bezierCount(keys, 6), true);
      valueTimeline(keys, 6, (k) => {
        const mixX = num(k.mixX, 1);
        const mixScaleX = num(k.mixScaleX, 1);
        return [num(k.mixRotate, 1), mixX, num(k.mixY, mixX), mixScaleX, num(k.mixScaleY, mixScaleX), num(k.mixShearY, 1)];
      });
    }

    // Path constraint timelines.
    const pathAnims = entries(a.path).filter(([, v]) => v && typeof v === 'object');
    tl.varint(pathAnims.length, true);
    for (const [cname, p] of pathAnims) {
      tl.varint(pathIndex(cname), true);
      const kinds: [string, number, number, (k: J) => number[]][] = [
        ['position', 0, 1, (k) => [num(k.value, 0)]],
        ['spacing', 1, 1, (k) => [num(k.value, 0)]],
        [
          'mix',
          2,
          3,
          (k) => {
            const mixX = num(k.mixX, 1);
            return [num(k.mixRotate, 1), mixX, num(k.mixY, mixX)];
          },
        ],
      ];
      const present = kinds.filter(([k]) => Array.isArray(p[k]) && p[k].length);
      tl.varint(present.length, true);
      for (const [kind, type, channels, values] of present) {
        const keys: J[] = p[kind];
        count++;
        tl.byte(type);
        tl.varint(keys.length, true);
        tl.varint(bezierCount(keys, channels), true);
        valueTimeline(keys, channels, values);
      }
    }

    // Physics timelines (constraint index is shifted by one: 0 means every constraint).
    const physicsAnims = entries(a.physics).filter(([, v]) => v && typeof v === 'object');
    tl.varint(physicsAnims.length, true);
    for (const [cname, p] of physicsAnims) {
      tl.varint(cname === '' ? 0 : physicsIndex(cname) + 1, true);
      const kinds: [string, number][] = [
        ['inertia', 0],
        ['strength', 1],
        ['damping', 2],
        ['mass', 4],
        ['wind', 5],
        ['gravity', 6],
        ['mix', 7],
        ['reset', 8],
      ];
      const present = kinds.filter(([k]) => Array.isArray(p[k]) && p[k].length);
      tl.varint(present.length, true);
      for (const [field, type] of present) {
        const keys: J[] = p[field];
        count++;
        tl.byte(type);
        tl.varint(keys.length, true);
        if (type === 8) {
          for (const k of keys) tl.float(num(k.time, 0));
        } else {
          tl.varint(bezierCount(keys, 1), true);
          valueTimeline(keys, 1, (k) => [num(k.value, 0)]);
        }
      }
    }

    // Deform and sequence timelines: skin -> slot -> attachment.
    const deformSkins = entries(a.attachments).filter(([, v]) => v && typeof v === 'object');
    tl.varint(deformSkins.length, true);
    for (const [skinName, perSlot] of deformSkins) {
      tl.varint(skinIndex(skinName), true);
      const slotsList = entries(perSlot);
      tl.varint(slotsList.length, true);
      for (const [slotName, perAtt] of slotsList) {
        tl.varint(slot(slotName), true);
        const atts: [string, 'deform' | 'sequence', J[]][] = [];
        for (const [attName, t] of entries(perAtt)) {
          if (Array.isArray(t?.deform) && t.deform.length) atts.push([attName, 'deform', t.deform]);
          if (Array.isArray(t?.sequence) && t.sequence.length) atts.push([attName, 'sequence', t.sequence]);
        }
        tl.varint(atts.length, true);
        for (const [attName, kind, keys] of atts) {
          ref(tl, attName);
          count++;
          if (kind === 'sequence') {
            tl.byte(1);
            tl.varint(keys.length, true);
            for (const k of keys) {
              tl.float(num(k.time, 0));
              tl.int32(Math.max(0, SEQUENCE_MODE.indexOf(k.mode ?? 'hold')) | (num(k.index, 0) << 4));
              tl.float(num(k.delay, 0));
            }
            continue;
          }
          tl.byte(0);
          tl.varint(keys.length, true);
          tl.varint(bezierCount(keys, 1), true);
          tl.float(num(keys[0].time, 0));
          for (let i = 0; i < keys.length; i++) {
            const verts: number[] = keys[i].vertices ?? [];
            tl.varint(verts.length, true);
            if (verts.length > 0) {
              tl.varint(num(keys[i].offset, 0), true);
              for (const v of verts) tl.float(num(v, 0));
            }
            if (i === keys.length - 1) break;
            tl.float(num(keys[i + 1].time, 0));
            writeCurve(tl, keys[i], 1);
          }
        }
      }
    }

    // Draw order timeline.
    const draw: J[] = Array.isArray(a.drawOrder) ? a.drawOrder : [];
    tl.varint(draw.length, true);
    if (draw.length > 0) count++;
    for (const k of draw) {
      tl.float(num(k.time, 0));
      const offsets: J[] = (Array.isArray(k.offsets) ? k.offsets : [])
        .map((o: J) => ({ index: slot(o.slot), offset: num(o.offset, 0) }))
        .sort((x: J, y: J) => x.index - y.index);
      tl.varint(offsets.length, true);
      for (const o of offsets) {
        tl.varint(o.index, true);
        tl.varint(o.offset, true);
      }
    }

    // Event timeline.
    const events: J[] = Array.isArray(a.events) ? a.events : [];
    tl.varint(events.length, true);
    if (events.length > 0) count++;
    for (const k of events) {
      const di = eventIndex(k.name);
      const def = eventsDef[k.name] ?? {};
      tl.float(num(k.time, 0));
      tl.varint(di, true);
      tl.varint(num(k.int, num(def.int, 0)), false);
      tl.float(num(k.float, num(def.float, 0)));
      tl.string(k.string === undefined || k.string === null ? null : String(k.string));
      if (def.audio) {
        tl.float(num(k.volume, 1));
        tl.float(num(k.balance, 0));
      }
    }

    out.varint(count, true);
    out.raw(tl);
  }

  const head = new Out();
  const hash = decodeHash(skeleton.hash);
  head.int32(hash.low);
  head.int32(hash.high);
  head.string(skeleton.spine ?? SPINE42_VERSION);
  head.float(num(skeleton.x, 0));
  head.float(num(skeleton.y, 0));
  head.float(num(skeleton.width, 0));
  head.float(num(skeleton.height, 0));
  head.float(num(skeleton.referenceScale, 100));
  head.bool(nonessential);
  if (nonessential) {
    head.float(num(skeleton.fps, 30));
    head.string(skeleton.images ?? null);
    head.string(skeleton.audio ?? null);
  }
  head.varint(table.length, true);
  for (const s of table) head.string(s);
  head.raw(body);
  return head.bytes();
}
