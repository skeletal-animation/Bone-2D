/**
 * Spine 4.0 / 4.1 / 4.2 binary (`.skel`) reader. It turns the binary into the JSON shape of the version it came from, which
 * `upgradeLegacySpineJson` converts and `importSpineJson` reads. The three versions share most of the layout; 4.1 adds
 * sequences and 4.2 adds physics constraints, inherit timelines and flag-packed records. Field order follows the official
 * `SkeletonBinary` of each branch.
 */

type J = any;

const INHERIT = ['normal', 'onlyTranslation', 'noRotationOrReflection', 'noScale', 'noScaleOrReflection'];
const BLEND = ['normal', 'additive', 'multiply', 'screen'];
const POSITION_MODE = ['fixed', 'percent'];
const SPACING_MODE = ['length', 'fixed', 'percent', 'proportional'];
const ROTATE_MODE = ['tangent', 'chain', 'chainScale'];
const SEQUENCE_MODE = ['hold', 'once', 'loop', 'pingpong', 'onceReverse', 'loopReverse', 'pingpongReverse'];
const ATTACHMENT = ['region', 'boundingbox', 'mesh', 'linkedmesh', 'path', 'point', 'clipping'];
const PHYSICS_TIMELINE = ['inertia', 'strength', 'damping', '', 'mass', 'wind', 'gravity', 'mix'];

class In {
  private view: DataView;
  index = 0;
  strings: string[] = [];
  constructor(data: Uint8Array) {
    this.view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  }
  private check(n: number) {
    if (this.index + n > this.view.byteLength) throw new Error('The binary file is cut off or damaged');
  }
  byte(): number {
    this.check(1);
    return this.view.getInt8(this.index++);
  }
  ubyte(): number {
    this.check(1);
    return this.view.getUint8(this.index++);
  }
  short(): number {
    this.check(2);
    const v = this.view.getInt16(this.index);
    this.index += 2;
    return v;
  }
  int32(): number {
    this.check(4);
    const v = this.view.getInt32(this.index);
    this.index += 4;
    return v;
  }
  float(): number {
    this.check(4);
    const v = this.view.getFloat32(this.index);
    this.index += 4;
    return v;
  }
  bool(): boolean {
    return this.byte() !== 0;
  }
  varint(positive: boolean): number {
    let b = this.byte();
    let result = b & 0x7f;
    if (b & 0x80) {
      b = this.byte();
      result |= (b & 0x7f) << 7;
      if (b & 0x80) {
        b = this.byte();
        result |= (b & 0x7f) << 14;
        if (b & 0x80) {
          b = this.byte();
          result |= (b & 0x7f) << 21;
          if (b & 0x80) {
            b = this.byte();
            result |= (b & 0x7f) << 28;
          }
        }
      }
    }
    return positive ? result : (result >>> 1) ^ -(result & 1);
  }
  ref(): string | null {
    const i = this.varint(true);
    if (i === 0) return null;
    const s = this.strings[i - 1];
    if (s === undefined) throw new Error('The binary file refers to a string that is not in its table');
    return s;
  }
  string(): string | null {
    let count = this.varint(true);
    if (count === 0) return null;
    if (count === 1) return '';
    count--;
    let out = '';
    for (let i = 0; i < count;) {
      const b = this.ubyte();
      switch (b >> 4) {
        case 12:
        case 13:
          out += String.fromCharCode(((b & 0x1f) << 6) | (this.ubyte() & 0x3f));
          i += 2;
          break;
        case 14:
          out += String.fromCharCode(((b & 0x0f) << 12) | ((this.ubyte() & 0x3f) << 6) | (this.ubyte() & 0x3f));
          i += 3;
          break;
        default:
          out += String.fromCharCode(b);
          i++;
      }
    }
    return out;
  }
}

const f = (v: number): number => {
  if (!Number.isFinite(v)) return 0;
  for (let digits = 1; digits < 9; digits++) {
    const r = +v.toPrecision(digits);
    if (Math.fround(r) === v) return r;
  }
  return +v.toPrecision(9);
};

function hex(v: number, alpha: boolean): string {
  const u = v >>> 0;
  const s = u.toString(16).padStart(8, '0');
  return alpha ? s : s.slice(2);
}

const hexBytes = (b: number[]) => b.map((x) => x.toString(16).padStart(2, '0')).join('');

function nameOf(list: Array<{ name: string }>, i: number, what: string): string {
  const item = list[i];
  if (!item) throw new Error(`The binary file refers to a ${what} that does not exist (index ${i})`);
  return item.name;
}

function skinNameAt(list: string[], i: number): string {
  const name = list[i];
  if (name === undefined) throw new Error(`The binary file refers to a skin that does not exist (index ${i})`);
  return name;
}

const withTime = (o: J, time: number): J => {
  const t = f(time);
  if (t !== 0) o.time = t;
  return o;
};

/** The version string of a binary that starts the 4.x way (two int32 hash words, then the version), or null. */
function version4x(data: Uint8Array): string | null {
  try {
    const input = new In(data);
    input.int32();
    input.int32();
    return input.string();
  } catch {
    return null;
  }
}

/** Whether the file is a Spine 4.0, 4.1 or 4.2 binary. */
export function isSpine40to42Binary(data: Uint8Array): boolean {
  const v = version4x(data);
  return !!v && /^4\.[0-2](\.|$)/.test(v);
}

/** Reads a Spine 4.0, 4.1 or 4.2 binary into the JSON structure of that version. */
export function binary4xToJson(data: Uint8Array): J {
  const input = new In(data);
  const low = input.int32();
  const high = input.int32();
  const version = input.string() ?? '';
  const vm = /^4\.([0-2])(?:\.|$)/.exec(version);
  if (!vm) {
    throw new Error(
      `This binary file is Spine ${version || '(unknown version)'}; only Spine 3.8 and 4.0 to 4.3 binary files can be read. Export JSON from Spine, or save the file as 3.8 or 4.3.`,
    );
  }
  const minor = Number(vm[1]);
  const is42 = minor === 2;
  const hasSequences = minor >= 1;

  const skeleton: J = { hash: low === 0 && high === 0 ? '' : high.toString(16) + low.toString(16), spine: version };
  skeleton.x = f(input.float());
  skeleton.y = f(input.float());
  skeleton.width = f(input.float());
  skeleton.height = f(input.float());
  if (is42) skeleton.referenceScale = f(input.float());
  const nonessential = input.bool();
  if (nonessential) {
    skeleton.fps = f(input.float());
    skeleton.images = input.string() ?? '';
    skeleton.audio = input.string() ?? '';
  }
  const stringCount = input.varint(true);
  for (let i = 0; i < stringCount; i++) {
    const s = input.string();
    if (!s) throw new Error('A string in the string table must not be empty');
    input.strings.push(s);
  }

  const bones: J[] = [];
  for (let i = 0, n = input.varint(true); i < n; i++) {
    const name = input.string();
    if (!name) throw new Error('A bone has no name');
    const b: J = { name };
    if (i > 0) b.parent = nameOf(bones, input.varint(true), 'bone');
    b.rotation = f(input.float());
    b.x = f(input.float());
    b.y = f(input.float());
    b.scaleX = f(input.float());
    b.scaleY = f(input.float());
    b.shearX = f(input.float());
    b.shearY = f(input.float());
    b.length = f(input.float());
    if (is42) b.inherit = INHERIT[input.byte()] ?? 'normal';
    else b.transform = INHERIT[input.varint(true)] ?? 'normal';
    if (input.bool()) b.skin = true;
    if (nonessential) {
      b.color = hex(input.int32(), true);
      if (is42) {
        const icon = input.string();
        if (icon) b.icon = icon;
        b.visible = input.bool();
      }
    }
    bones.push(b);
  }

  const slots: J[] = [];
  for (let i = 0, n = input.varint(true); i < n; i++) {
    const name = input.string();
    if (!name) throw new Error('A slot has no name');
    const s: J = { name, bone: nameOf(bones, input.varint(true), 'bone') };
    s.color = hex(input.int32(), true);
    const dark = input.int32();
    if (dark !== -1) s.dark = hex(dark, false);
    const attachment = input.ref();
    if (attachment) s.attachment = attachment;
    s.blend = BLEND[input.varint(true)] ?? 'normal';
    if (is42 && nonessential) s.visible = input.bool();
    slots.push(s);
  }

  const ik: J[] = [];
  for (let i = 0, n = input.varint(true); i < n; i++) {
    const name = input.string();
    if (!name) throw new Error('A constraint has no name');
    const c: J = { name, order: input.varint(true) };
    if (!is42) {
      if (input.bool()) c.skin = true;
      c.bones = [];
      for (let k = input.varint(true); k > 0; k--) c.bones.push(nameOf(bones, input.varint(true), 'bone'));
      c.target = nameOf(bones, input.varint(true), 'bone');
      c.mix = f(input.float());
      c.softness = f(input.float());
      c.bendPositive = input.byte() > 0;
      c.compress = input.bool();
      c.stretch = input.bool();
      c.uniform = input.bool();
    } else {
      c.bones = [];
      for (let k = input.varint(true); k > 0; k--) c.bones.push(nameOf(bones, input.varint(true), 'bone'));
      c.target = nameOf(bones, input.varint(true), 'bone');
      const flags = input.ubyte();
      if (flags & 1) c.skin = true;
      c.mix = flags & 32 ? (flags & 64 ? f(input.float()) : 1) : 0;
      c.softness = flags & 128 ? f(input.float()) : 0;
      c.bendPositive = (flags & 2) !== 0;
      c.compress = (flags & 4) !== 0;
      c.stretch = (flags & 8) !== 0;
      c.uniform = (flags & 16) !== 0;
    }
    ik.push(c);
  }

  const transform: J[] = [];
  for (let i = 0, n = input.varint(true); i < n; i++) {
    const name = input.string();
    if (!name) throw new Error('A constraint has no name');
    const c: J = { name, order: input.varint(true) };
    if (!is42) {
      if (input.bool()) c.skin = true;
      c.bones = [];
      for (let k = input.varint(true); k > 0; k--) c.bones.push(nameOf(bones, input.varint(true), 'bone'));
      c.target = nameOf(bones, input.varint(true), 'bone');
      c.local = input.bool();
      c.relative = input.bool();
      c.rotation = f(input.float());
      c.x = f(input.float());
      c.y = f(input.float());
      c.scaleX = f(input.float());
      c.scaleY = f(input.float());
      c.shearY = f(input.float());
      c.mixRotate = f(input.float());
      c.mixX = f(input.float());
      c.mixY = f(input.float());
      c.mixScaleX = f(input.float());
      c.mixScaleY = f(input.float());
      c.mixShearY = f(input.float());
    } else {
      c.bones = [];
      for (let k = input.varint(true); k > 0; k--) c.bones.push(nameOf(bones, input.varint(true), 'bone'));
      c.target = nameOf(bones, input.varint(true), 'bone');
      let flags = input.ubyte();
      if (flags & 1) c.skin = true;
      c.local = (flags & 2) !== 0;
      c.relative = (flags & 4) !== 0;
      c.rotation = flags & 8 ? f(input.float()) : 0;
      c.x = flags & 16 ? f(input.float()) : 0;
      c.y = flags & 32 ? f(input.float()) : 0;
      c.scaleX = flags & 64 ? f(input.float()) : 0;
      c.scaleY = flags & 128 ? f(input.float()) : 0;
      flags = input.ubyte();
      c.shearY = flags & 1 ? f(input.float()) : 0;
      c.mixRotate = flags & 2 ? f(input.float()) : 0;
      c.mixX = flags & 4 ? f(input.float()) : 0;
      c.mixY = flags & 8 ? f(input.float()) : 0;
      c.mixScaleX = flags & 16 ? f(input.float()) : 0;
      c.mixScaleY = flags & 32 ? f(input.float()) : 0;
      c.mixShearY = flags & 64 ? f(input.float()) : 0;
    }
    transform.push(c);
  }

  const path: J[] = [];
  for (let i = 0, n = input.varint(true); i < n; i++) {
    const name = input.string();
    if (!name) throw new Error('A constraint has no name');
    const c: J = { name, order: input.varint(true) };
    if (input.bool()) c.skin = true;
    c.bones = [];
    for (let k = input.varint(true); k > 0; k--) c.bones.push(nameOf(bones, input.varint(true), 'bone'));
    c.target = nameOf(slots, input.varint(true), 'slot');
    if (!is42) {
      c.positionMode = POSITION_MODE[input.varint(true)] ?? 'percent';
      c.spacingMode = SPACING_MODE[input.varint(true)] ?? 'length';
      c.rotateMode = ROTATE_MODE[input.varint(true)] ?? 'tangent';
      c.rotation = f(input.float());
      c.position = f(input.float());
      c.spacing = f(input.float());
      c.mixRotate = f(input.float());
      c.mixX = f(input.float());
      c.mixY = f(input.float());
    } else {
      const flags = input.ubyte();
      c.positionMode = POSITION_MODE[flags & 1] ?? 'percent';
      c.spacingMode = SPACING_MODE[(flags >> 1) & 3] ?? 'length';
      c.rotateMode = ROTATE_MODE[(flags >> 3) & 3] ?? 'tangent';
      c.rotation = flags & 128 ? f(input.float()) : 0;
      c.position = f(input.float());
      c.spacing = f(input.float());
      c.mixRotate = f(input.float());
      c.mixX = f(input.float());
      c.mixY = f(input.float());
    }
    path.push(c);
  }

  const physics: J[] = [];
  if (is42) {
    for (let i = 0, n = input.varint(true); i < n; i++) {
      const name = input.string();
      if (!name) throw new Error('A constraint has no name');
      const c: J = { name, order: input.varint(true), bone: nameOf(bones, input.varint(true), 'bone') };
      let flags = input.ubyte();
      if (flags & 1) c.skin = true;
      c.x = flags & 2 ? f(input.float()) : 0;
      c.y = flags & 4 ? f(input.float()) : 0;
      c.rotate = flags & 8 ? f(input.float()) : 0;
      c.scaleX = flags & 16 ? f(input.float()) : 0;
      c.shearX = flags & 32 ? f(input.float()) : 0;
      c.limit = flags & 64 ? f(input.float()) : 5000;
      const fps = input.ubyte();
      c.fps = fps || 60;
      c.inertia = f(input.float());
      c.strength = f(input.float());
      c.damping = f(input.float());
      const massInverse = flags & 128 ? input.float() : 1;
      c.mass = massInverse !== 0 ? f(1 / massInverse) : 1;
      c.wind = f(input.float());
      c.gravity = f(input.float());
      flags = input.ubyte();
      if (flags & 1) c.inertiaGlobal = true;
      if (flags & 2) c.strengthGlobal = true;
      if (flags & 4) c.dampingGlobal = true;
      if (flags & 8) c.massGlobal = true;
      if (flags & 16) c.windGlobal = true;
      if (flags & 32) c.gravityGlobal = true;
      if (flags & 64) c.mixGlobal = true;
      c.mix = flags & 128 ? f(input.float()) : 1;
      physics.push(c);
    }
  }

  const readVerticesOld = (vertexCount: number): { vertexCount: number; vertices: number[] } => {
    if (!input.bool()) {
      const vertices: number[] = [];
      for (let i = 0; i < vertexCount * 2; i++) vertices.push(f(input.float()));
      return { vertexCount, vertices };
    }
    const vertices: number[] = [];
    for (let i = 0; i < vertexCount; i++) {
      const boneCount = input.varint(true);
      vertices.push(boneCount);
      for (let k = 0; k < boneCount; k++) {
        vertices.push(input.varint(true));
        vertices.push(f(input.float()), f(input.float()), f(input.float()));
      }
    }
    return { vertexCount, vertices };
  };

  const readVertices42 = (weighted: boolean): { vertexCount: number; vertices: number[] } => {
    const vertexCount = input.varint(true);
    const vertices: number[] = [];
    if (!weighted) {
      for (let i = 0; i < vertexCount * 2; i++) vertices.push(f(input.float()));
      return { vertexCount, vertices };
    }
    for (let i = 0; i < vertexCount; i++) {
      const boneCount = input.varint(true);
      vertices.push(boneCount);
      for (let k = 0; k < boneCount; k++) {
        vertices.push(input.varint(true));
        vertices.push(f(input.float()), f(input.float()), f(input.float()));
      }
    }
    return { vertexCount, vertices };
  };

  const readShortArray16 = (): number[] => {
    const n = input.varint(true);
    const out: number[] = [];
    for (let i = 0; i < n; i++) out.push(input.short());
    return out;
  };

  const readSequence41 = (): J | null => {
    if (!input.bool()) return null;
    const count = input.varint(true);
    const start = input.varint(true);
    const digits = input.varint(true);
    const setup = input.varint(true);
    return { count, start, digits, setup };
  };

  const readSequence42 = (): J => {
    const count = input.varint(true);
    const start = input.varint(true);
    const digits = input.varint(true);
    const setup = input.varint(true);
    return { count, start, digits, setup };
  };

  const pendingLinked: { att: J; skinIndex: number }[] = [];

  const readAttachmentOld = (attachmentName: string): J => {
    let name = input.ref();
    if (!name) name = attachmentName;
    const typeIndex = input.byte();
    const type = ATTACHMENT[typeIndex];
    if (!type) throw new Error(`Unknown attachment type ${typeIndex} in the binary file`);
    const out: J = { type };
    if (name !== attachmentName) out.name = name;
    switch (type) {
      case 'region': {
        const p = input.ref() ?? name;
        const rotation = f(input.float());
        const x = f(input.float());
        const y = f(input.float());
        const scaleX = f(input.float());
        const scaleY = f(input.float());
        const width = f(input.float());
        const height = f(input.float());
        const color = hex(input.int32(), true);
        const seq = hasSequences ? readSequence41() : null;
        Object.assign(out, { path: p, rotation, x, y, scaleX, scaleY, width, height, color });
        if (seq) out.sequence = seq;
        return out;
      }
      case 'boundingbox': {
        const vertexCount = input.varint(true);
        const v = readVerticesOld(vertexCount);
        const color = nonessential ? input.int32() : -1;
        Object.assign(out, { vertexCount, vertices: v.vertices });
        if (nonessential) out.color = hex(color, true);
        return out;
      }
      case 'mesh': {
        const p = input.ref() ?? name;
        const color = hex(input.int32(), true);
        const vertexCount = input.varint(true);
        const uvs: number[] = [];
        for (let i = 0; i < vertexCount * 2; i++) uvs.push(f(input.float()));
        const triangles = readShortArray16();
        const v = readVerticesOld(vertexCount);
        const hull = input.varint(true);
        const seq = hasSequences ? readSequence41() : null;
        let edges: number[] = [];
        let width = 0;
        let height = 0;
        if (nonessential) {
          edges = readShortArray16();
          width = f(input.float());
          height = f(input.float());
        }
        Object.assign(out, { path: p, color, uvs, triangles, vertices: v.vertices, hull });
        if (seq) out.sequence = seq;
        if (nonessential) Object.assign(out, { edges, width, height });
        return out;
      }
      case 'linkedmesh': {
        const p = input.ref() ?? name;
        const color = hex(input.int32(), true);
        const skin = input.ref();
        const parent = input.ref();
        const inheritTimelines = input.bool();
        const seq = hasSequences ? readSequence41() : null;
        let width = 0;
        let height = 0;
        if (nonessential) {
          width = f(input.float());
          height = f(input.float());
        }
        if (!parent) throw new Error('A linked mesh has no source');
        Object.assign(out, { path: p, color, parent, timelines: inheritTimelines });
        if (skin) out.skin = skin;
        if (seq) out.sequence = seq;
        if (nonessential) Object.assign(out, { width, height });
        return out;
      }
      case 'path': {
        const closed = input.bool();
        const constantSpeed = input.bool();
        const vertexCount = input.varint(true);
        const v = readVerticesOld(vertexCount);
        const lengths: number[] = [];
        for (let i = 0, n = Math.floor(vertexCount / 3); i < n; i++) lengths.push(f(input.float()));
        const color = nonessential ? input.int32() : -1;
        Object.assign(out, { closed, constantSpeed, vertexCount, vertices: v.vertices, lengths });
        if (nonessential) out.color = hex(color, true);
        return out;
      }
      case 'point': {
        const rotation = f(input.float());
        const x = f(input.float());
        const y = f(input.float());
        const color = nonessential ? input.int32() : -1;
        Object.assign(out, { rotation, x, y });
        if (nonessential) out.color = hex(color, true);
        return out;
      }
      case 'clipping': {
        const end = nameOf(slots, input.varint(true), 'slot');
        const vertexCount = input.varint(true);
        const v = readVerticesOld(vertexCount);
        const color = nonessential ? input.int32() : -1;
        Object.assign(out, { end, vertexCount, vertices: v.vertices });
        if (nonessential) out.color = hex(color, true);
        return out;
      }
      default:
        throw new Error(`Unknown attachment type ${typeIndex} in the binary file`);
    }
  };

  const readAttachment42 = (attachmentName: string): J => {
    const flags = input.ubyte();
    const name = flags & 8 ? input.ref() : attachmentName;
    if (!name) throw new Error('An attachment has no name');
    const typeIndex = flags & 7;
    const type = ATTACHMENT[typeIndex];
    if (!type) throw new Error(`Unknown attachment type ${typeIndex} in the binary file`);
    const out: J = { type };
    if (name !== attachmentName) out.name = name;
    switch (type) {
      case 'region': {
        const p = flags & 16 ? input.ref() : null;
        const color = flags & 32 ? input.int32() : -1;
        const seq = flags & 64 ? readSequence42() : null;
        const rotation = flags & 128 ? f(input.float()) : 0;
        const x = f(input.float());
        const y = f(input.float());
        const scaleX = f(input.float());
        const scaleY = f(input.float());
        const width = f(input.float());
        const height = f(input.float());
        Object.assign(out, { path: p ?? name, rotation, x, y, scaleX, scaleY, width, height, color: hex(color, true) });
        if (seq) out.sequence = seq;
        return out;
      }
      case 'boundingbox': {
        const v = readVertices42((flags & 16) !== 0);
        const color = nonessential ? input.int32() : -1;
        Object.assign(out, { vertexCount: v.vertexCount, vertices: v.vertices });
        if (nonessential) out.color = hex(color, true);
        return out;
      }
      case 'mesh': {
        const p = flags & 16 ? input.ref() : null;
        const color = flags & 32 ? input.int32() : -1;
        const seq = flags & 64 ? readSequence42() : null;
        const hull = input.varint(true);
        const v = readVertices42((flags & 128) !== 0);
        const uvs: number[] = [];
        for (let i = 0; i < v.vertexCount * 2; i++) uvs.push(f(input.float()));
        const triangleCount = (v.vertexCount * 2 - hull - 2) * 3;
        const triangles: number[] = [];
        for (let i = 0; i < triangleCount; i++) triangles.push(input.varint(true));
        const edges: number[] = [];
        let width = 0;
        let height = 0;
        if (nonessential) {
          const edgeCount = input.varint(true);
          for (let i = 0; i < edgeCount; i++) edges.push(input.varint(true));
          width = f(input.float());
          height = f(input.float());
        }
        Object.assign(out, { path: p ?? name, color: hex(color, true), uvs, triangles, vertices: v.vertices, hull });
        if (seq) out.sequence = seq;
        if (nonessential) Object.assign(out, { edges, width, height });
        return out;
      }
      case 'linkedmesh': {
        const p = flags & 16 ? input.ref() : name;
        if (p == null) throw new Error('A linked mesh has no source');
        const color = flags & 32 ? input.int32() : -1;
        const seq = flags & 64 ? readSequence42() : null;
        const inheritTimelines = (flags & 128) !== 0;
        const skinIndex = input.varint(true);
        const parent = input.ref();
        let width = 0;
        let height = 0;
        if (nonessential) {
          width = f(input.float());
          height = f(input.float());
        }
        if (!parent) throw new Error('A linked mesh has no source');
        Object.assign(out, { path: p, color: hex(color, true), parent, timelines: inheritTimelines });
        if (seq) out.sequence = seq;
        if (nonessential) Object.assign(out, { width, height });
        pendingLinked.push({ att: out, skinIndex });
        return out;
      }
      case 'path': {
        const closed = (flags & 16) !== 0;
        const constantSpeed = (flags & 32) !== 0;
        const v = readVertices42((flags & 64) !== 0);
        const lengths: number[] = [];
        for (let i = 0, n = Math.floor(v.vertexCount / 3); i < n; i++) lengths.push(f(input.float()));
        const color = nonessential ? input.int32() : -1;
        Object.assign(out, { closed, constantSpeed, vertexCount: v.vertexCount, vertices: v.vertices, lengths });
        if (nonessential) out.color = hex(color, true);
        return out;
      }
      case 'point': {
        const rotation = f(input.float());
        const x = f(input.float());
        const y = f(input.float());
        const color = nonessential ? input.int32() : -1;
        Object.assign(out, { rotation, x, y });
        if (nonessential) out.color = hex(color, true);
        return out;
      }
      case 'clipping': {
        const end = nameOf(slots, input.varint(true), 'slot');
        const v = readVertices42((flags & 16) !== 0);
        const color = nonessential ? input.int32() : -1;
        Object.assign(out, { end, vertexCount: v.vertexCount, vertices: v.vertices });
        if (nonessential) out.color = hex(color, true);
        return out;
      }
      default:
        throw new Error(`Unknown attachment type ${typeIndex} in the binary file`);
    }
  };

  const skins: J[] = [];
  const skinOrder: string[] = [];
  const readSkin = (isDefault: boolean): J | null => {
    const skin: J = {};
    let slotCount = 0;
    if (isDefault) {
      slotCount = input.varint(true);
      if (slotCount === 0) return null;
      skin.name = 'default';
    } else {
      const skinName = is42 ? input.string() : input.ref();
      if (!skinName) throw new Error('A skin has no name');
      skin.name = skinName;
      if (is42 && nonessential) skin.color = hex(input.int32(), true);
      const skinBones: string[] = [];
      for (let n = input.varint(true); n > 0; n--) skinBones.push(nameOf(bones, input.varint(true), 'bone'));
      if (skinBones.length) skin.bones = skinBones;
      const skinIk: string[] = [];
      for (let n = input.varint(true); n > 0; n--) skinIk.push(nameOf(ik, input.varint(true), 'constraint'));
      if (skinIk.length) skin.ik = skinIk;
      const skinTransform: string[] = [];
      for (let n = input.varint(true); n > 0; n--) skinTransform.push(nameOf(transform, input.varint(true), 'constraint'));
      if (skinTransform.length) skin.transform = skinTransform;
      const skinPath: string[] = [];
      for (let n = input.varint(true); n > 0; n--) skinPath.push(nameOf(path, input.varint(true), 'constraint'));
      if (skinPath.length) skin.path = skinPath;
      if (is42) {
        const skinPhysics: string[] = [];
        for (let n = input.varint(true); n > 0; n--) skinPhysics.push(nameOf(physics, input.varint(true), 'constraint'));
        if (skinPhysics.length) skin.physics = skinPhysics;
      }
      slotCount = input.varint(true);
    }
    skin.attachments = {};
    for (let i = 0; i < slotCount; i++) {
      const slotIndex = input.varint(true);
      const slotName = nameOf(slots, slotIndex, 'slot');
      const perSlot: J = (skin.attachments[slotName] ??= {});
      for (let n = input.varint(true); n > 0; n--) {
        const key = input.ref();
        if (!key) throw new Error('An attachment has no name');
        const att = is42 ? readAttachment42(key) : readAttachmentOld(key);
        if (att) perSlot[key] = att;
      }
    }
    return skin;
  };

  const defaultSkin = readSkin(true);
  if (defaultSkin) {
    skins.push(defaultSkin);
    skinOrder.push('default');
  }
  for (let i = 0, extra = input.varint(true); i < extra; i++) {
    const skin = readSkin(false);
    if (!skin) throw new Error('A skin could not be read');
    skins.push(skin);
    skinOrder.push(skin.name);
  }
  for (const { att, skinIndex } of pendingLinked) att.skin = skinNameAt(skinOrder, skinIndex);

  const events: J = {};
  const eventNames: string[] = [];
  const eventHasAudio: boolean[] = [];
  for (let i = 0, n = input.varint(true); i < n; i++) {
    const name = is42 ? input.string() : input.ref();
    if (!name) throw new Error('An event has no name');
    const e: J = { int: input.varint(false), float: f(input.float()), string: input.string() ?? '' };
    const audio = input.string();
    const hasAudio = !!audio;
    if (hasAudio) {
      e.audio = audio;
      e.volume = f(input.float());
      e.balance = f(input.float());
    }
    events[name] = e;
    eventNames.push(name);
    eventHasAudio.push(hasAudio);
  }

  const floats = (n: number) => (): number[] => {
    const v: number[] = [];
    for (let i = 0; i < n; i++) v.push(input.float());
    return v;
  };
  const bytes = (n: number) => (): number[] => {
    const v: number[] = [];
    for (let i = 0; i < n; i++) v.push(input.ubyte());
    return v;
  };
  /**
   * A timeline written as: first key (time, values), then for every following key: next time, next values, curve type and
   * its floats. The curve belongs to the key before the next one. `bezierCount` has been read by the caller.
   */
  const keyed = (frameCount: number, channels: number, readValues: () => number[], make: (time: number, values: number[]) => J): J[] => {
    const keys: J[] = [];
    let time = input.float();
    let values = readValues();
    for (let frame = 0; ; frame++) {
      keys.push(make(time, values));
      if (frame === frameCount - 1) break;
      const time2 = input.float();
      const values2 = readValues();
      const kind = input.byte();
      if (kind === 1) keys[frame].curve = 'stepped';
      else if (kind === 2) {
        const curve: number[] = [];
        for (let i = 0; i < channels * 4; i++) curve.push(f(input.float()));
        keys[frame].curve = curve;
      }
      time = time2;
      values = values2;
    }
    return keys;
  };

  const readAnimation = (): J => {
    const a: J = {};
    input.varint(true); // number of timelines

    // Slot timelines.
    const slotsOut: J = {};
    for (let i = 0, n = input.varint(true); i < n; i++) {
      const slotName = nameOf(slots, input.varint(true), 'slot');
      const tl: J = (slotsOut[slotName] ??= {});
      for (let ii = 0, nn = input.varint(true); ii < nn; ii++) {
        const timelineType = input.byte();
        const frameCount = input.varint(true);
        if (timelineType === 0) {
          const keys: J[] = [];
          for (let k = 0; k < frameCount; k++) {
            const time = input.float();
            const name = input.ref();
            const key: J = withTime({}, time);
            key.name = name;
            keys.push(key);
          }
          tl.attachment = keys;
        } else if (timelineType >= 1 && timelineType <= 5) {
          input.varint(true); // bezier count
          if (timelineType === 1) tl.rgba = keyed(frameCount, 4, bytes(4), (t, v) => withTime({ color: hexBytes(v) }, t));
          else if (timelineType === 2) tl.rgb = keyed(frameCount, 3, bytes(3), (t, v) => withTime({ color: hexBytes(v) }, t));
          else if (timelineType === 3)
            tl.rgba2 = keyed(frameCount, 7, bytes(7), (t, v) =>
              withTime({ light: hexBytes(v.slice(0, 4)), dark: hexBytes(v.slice(4, 7)) }, t),
            );
          else if (timelineType === 4)
            tl.rgb2 = keyed(frameCount, 6, bytes(6), (t, v) =>
              withTime({ light: hexBytes(v.slice(0, 3)), dark: hexBytes(v.slice(3, 6)) }, t),
            );
          else tl.alpha = keyed(frameCount, 1, bytes(1), (t, v) => withTime({ value: f(v[0] / 255) }, t));
        } else throw new Error(`Unknown slot timeline type ${timelineType} in the binary file`);
      }
    }
    if (Object.keys(slotsOut).length) a.slots = slotsOut;

    // Bone timelines.
    const bonesOut: J = {};
    for (let i = 0, n = input.varint(true); i < n; i++) {
      const boneName = nameOf(bones, input.varint(true), 'bone');
      const tl: J = (bonesOut[boneName] ??= {});
      for (let ii = 0, nn = input.varint(true); ii < nn; ii++) {
        const type = input.byte();
        const frameCount = input.varint(true);
        if (is42 && type === 10) {
          const keys: J[] = [];
          for (let k = 0; k < frameCount; k++) {
            const time = input.float();
            const inherit = INHERIT[input.byte()] ?? 'normal';
            keys.push(withTime({ inherit }, time));
          }
          tl.inherit = keys;
          continue;
        }
        input.varint(true); // bezier count
        if (type === 0) tl.rotate = keyed(frameCount, 1, floats(1), (t, v) => withTime({ value: f(v[0]) }, t));
        else if (type === 1) tl.translate = keyed(frameCount, 2, floats(2), (t, v) => withTime({ x: f(v[0]), y: f(v[1]) }, t));
        else if (type === 2) tl.translatex = keyed(frameCount, 1, floats(1), (t, v) => withTime({ value: f(v[0]) }, t));
        else if (type === 3) tl.translatey = keyed(frameCount, 1, floats(1), (t, v) => withTime({ value: f(v[0]) }, t));
        else if (type === 4) tl.scale = keyed(frameCount, 2, floats(2), (t, v) => withTime({ x: f(v[0]), y: f(v[1]) }, t));
        else if (type === 5) tl.scalex = keyed(frameCount, 1, floats(1), (t, v) => withTime({ value: f(v[0]) }, t));
        else if (type === 6) tl.scaley = keyed(frameCount, 1, floats(1), (t, v) => withTime({ value: f(v[0]) }, t));
        else if (type === 7) tl.shear = keyed(frameCount, 2, floats(2), (t, v) => withTime({ x: f(v[0]), y: f(v[1]) }, t));
        else if (type === 8) tl.shearx = keyed(frameCount, 1, floats(1), (t, v) => withTime({ value: f(v[0]) }, t));
        else if (type === 9) tl.sheary = keyed(frameCount, 1, floats(1), (t, v) => withTime({ value: f(v[0]) }, t));
        else throw new Error(`Unknown bone timeline type ${type} in the binary file`);
      }
    }
    if (Object.keys(bonesOut).length) a.bones = bonesOut;

    // IK constraint timelines.
    const ikOut: J = {};
    for (let i = 0, n = input.varint(true); i < n; i++) {
      const name = nameOf(ik, input.varint(true), 'constraint');
      const frameCount = input.varint(true);
      input.varint(true); // bezier count
      const keys: J[] = [];
      if (!is42) {
        let time = input.float();
        let mix = input.float();
        let softness = input.float();
        for (let frame = 0; ; frame++) {
          const bendDir = input.byte();
          const compress = input.bool();
          const stretch = input.bool();
          const key: J = withTime({ mix: f(mix), softness: f(softness), bendPositive: bendDir > 0, compress, stretch }, time);
          keys.push(key);
          if (frame === frameCount - 1) break;
          time = input.float();
          mix = input.float();
          softness = input.float();
          const kind = input.byte();
          if (kind === 1) key.curve = 'stepped';
          else if (kind === 2) {
            const curve: number[] = [];
            for (let q = 0; q < 8; q++) curve.push(f(input.float()));
            key.curve = curve;
          }
        }
      } else {
        let flags = input.ubyte();
        const state = () => {
          const time = input.float();
          const mix = flags & 1 ? (flags & 2 ? input.float() : 1) : 0;
          const softness = flags & 4 ? input.float() : 0;
          return {
            time,
            key: {
              mix: f(mix),
              softness: f(softness),
              bendPositive: (flags & 8) !== 0,
              compress: (flags & 16) !== 0,
              stretch: (flags & 32) !== 0,
            } as J,
          };
        };
        let cur = state();
        for (let frame = 0; ; frame++) {
          const key = withTime(cur.key, cur.time);
          keys.push(key);
          if (frame === frameCount - 1) break;
          flags = input.ubyte();
          cur = state();
          if (flags & 64) key.curve = 'stepped';
          else if (flags & 128) {
            const curve: number[] = [];
            for (let q = 0; q < 8; q++) curve.push(f(input.float()));
            key.curve = curve;
          }
        }
      }
      ikOut[name] = keys;
    }
    if (Object.keys(ikOut).length) a.ik = ikOut;

    // Transform constraint timelines.
    const transformOut: J = {};
    for (let i = 0, n = input.varint(true); i < n; i++) {
      const name = nameOf(transform, input.varint(true), 'constraint');
      const frameCount = input.varint(true);
      input.varint(true); // bezier count
      transformOut[name] = keyed(frameCount, 6, floats(6), (t, v) =>
        withTime(
          {
            mixRotate: f(v[0]),
            mixX: f(v[1]),
            mixY: f(v[2]),
            mixScaleX: f(v[3]),
            mixScaleY: f(v[4]),
            mixShearY: f(v[5]),
          },
          t,
        ),
      );
    }
    if (Object.keys(transformOut).length) a.transform = transformOut;

    // Path constraint timelines.
    const pathOut: J = {};
    for (let i = 0, n = input.varint(true); i < n; i++) {
      const name = nameOf(path, input.varint(true), 'constraint');
      const tl: J = (pathOut[name] ??= {});
      for (let ii = 0, nn = input.varint(true); ii < nn; ii++) {
        const type = input.byte();
        const frameCount = input.varint(true);
        input.varint(true); // bezier count
        if (type === 0) tl.position = keyed(frameCount, 1, floats(1), (t, v) => withTime({ value: f(v[0]) }, t));
        else if (type === 1) tl.spacing = keyed(frameCount, 1, floats(1), (t, v) => withTime({ value: f(v[0]) }, t));
        else if (type === 2)
          tl.mix = keyed(frameCount, 3, floats(3), (t, v) => withTime({ mixRotate: f(v[0]), mixX: f(v[1]), mixY: f(v[2]) }, t));
        else throw new Error(`Unknown path timeline type ${type} in the binary file`);
      }
    }
    if (Object.keys(pathOut).length) a.path = pathOut;

    // Physics timelines (4.2).
    const physicsOut: J = {};
    if (is42) {
      for (let i = 0, n = input.varint(true); i < n; i++) {
        const index = input.varint(true) - 1;
        const name = index < 0 ? '' : nameOf(physics, index, 'constraint');
        const tl: J = (physicsOut[name] ??= {});
        for (let ii = 0, nn = input.varint(true); ii < nn; ii++) {
          const type = input.byte();
          const frameCount = input.varint(true);
          if (type === 8) {
            const keys: J[] = [];
            for (let k = 0; k < frameCount; k++) keys.push(withTime({}, input.float()));
            tl.reset = keys;
            continue;
          }
          const field = PHYSICS_TIMELINE[type];
          if (!field) throw new Error(`Unknown physics timeline type ${type} in the binary file`);
          input.varint(true); // bezier count
          tl[field] = keyed(frameCount, 1, floats(1), (t, v) => withTime({ value: f(v[0]) }, t));
        }
      }
    }
    if (Object.keys(physicsOut).length) a.physics = physicsOut;

    // Deform and sequence timelines.
    const attachmentsOut: J = {};
    for (let i = 0, n = input.varint(true); i < n; i++) {
      const skinName = skinNameAt(skinOrder, input.varint(true));
      const perSkin: J = (attachmentsOut[skinName] ??= {});
      for (let ii = 0, nn = input.varint(true); ii < nn; ii++) {
        const slotName = nameOf(slots, input.varint(true), 'slot');
        const perSlot: J = (perSkin[slotName] ??= {});
        for (let iii = 0, nnn = input.varint(true); iii < nnn; iii++) {
          const attachmentName = input.ref();
          if (!attachmentName) throw new Error('A timeline refers to an attachment with no name');
          let frameCount: number;
          if (hasSequences) {
            const timelineType = input.byte();
            frameCount = input.varint(true);
            if (timelineType === 1) {
              const keys: J[] = [];
              for (let k = 0; k < frameCount; k++) {
                const time = input.float();
                const modeAndIndex = input.int32();
                const delay = input.float();
                keys.push(withTime({ mode: SEQUENCE_MODE[modeAndIndex & 0xf] ?? 'hold', index: modeAndIndex >> 4, delay: f(delay) }, time));
              }
              (perSlot[attachmentName] ??= {}).sequence = keys;
              continue;
            }
            if (timelineType !== 0) throw new Error(`Unknown attachment timeline type ${timelineType} in the binary file`);
            input.varint(true); // bezier count
          } else {
            frameCount = input.varint(true);
            input.varint(true); // bezier count
          }
          const keys: J[] = [];
          let time = input.float();
          for (let frame = 0; ; frame++) {
            const key: J = withTime({}, time);
            const end = input.varint(true);
            if (end !== 0) {
              const start = input.varint(true);
              const vertices: number[] = [];
              for (let v = 0; v < end; v++) vertices.push(f(input.float()));
              if (start !== 0) key.offset = start;
              key.vertices = vertices;
            }
            keys.push(key);
            if (frame === frameCount - 1) break;
            time = input.float();
            const kind = input.byte();
            if (kind === 1) key.curve = 'stepped';
            else if (kind === 2) {
              const curve: number[] = [];
              for (let q = 0; q < 4; q++) curve.push(f(input.float()));
              key.curve = curve;
            }
          }
          (perSlot[attachmentName] ??= {}).deform = keys;
        }
      }
    }
    if (Object.keys(attachmentsOut).length) a.attachments = attachmentsOut;

    // Draw order timeline.
    const drawOrderCount = input.varint(true);
    if (drawOrderCount > 0) {
      const keys: J[] = [];
      for (let i = 0; i < drawOrderCount; i++) {
        const time = input.float();
        const offsetCount = input.varint(true);
        const offsets: J[] = [];
        for (let ii = 0; ii < offsetCount; ii++) {
          const slotName = nameOf(slots, input.varint(true), 'slot');
          const offset = input.varint(true);
          offsets.push({ slot: slotName, offset });
        }
        const key = withTime({}, time);
        if (offsets.length) key.offsets = offsets;
        keys.push(key);
      }
      a.drawOrder = keys;
    }

    // Event timeline.
    const eventCount = input.varint(true);
    if (eventCount > 0) {
      const keys: J[] = [];
      for (let i = 0; i < eventCount; i++) {
        const time = input.float();
        const eventIndex = input.varint(true);
        const eventName = eventNames[eventIndex];
        if (eventName === undefined) throw new Error(`The binary file refers to an event that does not exist (index ${eventIndex})`);
        const key: J = { name: eventName, int: input.varint(false), float: f(input.float()) };
        if (is42) {
          const s = input.string();
          if (s !== null) key.string = s;
        } else if (input.bool()) {
          key.string = input.string() ?? '';
        }
        if (eventHasAudio[eventIndex]) {
          key.volume = f(input.float());
          key.balance = f(input.float());
        }
        withTime(key, time);
        keys.push(key);
      }
      a.events = keys;
    }

    return a;
  };

  const animations: J = {};
  for (let i = 0, n = input.varint(true); i < n; i++) {
    const name = input.string();
    if (!name) throw new Error('An animation has no name');
    animations[name] = readAnimation();
  }

  const root: J = { skeleton, bones };
  if (slots.length) root.slots = slots;
  if (ik.length) root.ik = ik;
  if (transform.length) root.transform = transform;
  if (path.length) root.path = path;
  if (physics.length) root.physics = physics;
  if (skins.length) root.skins = skins;
  if (Object.keys(events).length) root.events = events;
  if (Object.keys(animations).length) root.animations = animations;
  return root;
}
