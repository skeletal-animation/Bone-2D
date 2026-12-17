/**
 * Spine 3.8 binary (`.skel`) reader. It does not build a skeleton itself: it turns the binary into the 3.8 JSON shape that
 * `upgradeSpine38Json` converts and `importSpineJson` reads. The layout follows the official 3.8 `SkeletonBinary` field by field
 * (the binary format changed in 4.0 and 4.3, so this is separate from `spineBinary.ts`).
 */

type J = any;

const TRANSFORM_MODE = ['normal', 'onlyTranslation', 'noRotationOrReflection', 'noScale', 'noScaleOrReflection'];
const BLEND = ['normal', 'additive', 'multiply', 'screen'];
const POSITION_MODE = ['fixed', 'percent'];
const SPACING_MODE = ['length', 'fixed', 'percent'];
const ROTATE_MODE = ['tangent', 'chain', 'chainScale'];
const ATTACHMENT_TYPE = ['region', 'boundingbox', 'mesh', 'linkedmesh', 'path', 'point', 'clipping'];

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

/** The shortest decimal that is the same 32-bit float, so a value read from the file is exactly the value the official reader gets. */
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

function nameOf<T extends { name: string }>(list: T[], i: number, what: string): string {
  const item = list[i];
  if (!item) throw new Error(`The binary file refers to a ${what} that does not exist (index ${i})`);
  return item.name;
}

/** Whether the file starts the 3.8 way: a hash string, then a version string such as "3.8.99". */
export function looksLikeSpine38Binary(data: Uint8Array): boolean {
  try {
    const input = new In(data);
    input.string(); // hash
    const version = input.string();
    return !!version && /^3\.8(\.|$)/.test(version);
  } catch {
    return false;
  }
}

/** Reads the binary data into the JSON structure Spine 3.8 exports (the input of `upgradeSpine38Json`). */
export function binary38ToJson(data: Uint8Array): J {
  const input = new In(data);
  const hash = input.string() ?? '';
  const version = input.string() ?? '';
  if (!/^3\.8(\.|$)/.test(version)) {
    throw new Error(
      `This binary file is Spine ${version || '(unknown version)'}; only Spine 3.8 and 4.0 to 4.3 binary files can be read. Export JSON from Spine, or save the file as 3.8 or 4.3.`,
    );
  }
  const skeleton: J = { hash, spine: version };
  skeleton.x = f(input.float());
  skeleton.y = f(input.float());
  skeleton.width = f(input.float());
  skeleton.height = f(input.float());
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
  const boneCount = input.varint(true);
  for (let i = 0; i < boneCount; i++) {
    const name = input.string();
    if (name === null) throw new Error('A bone has no name');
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
    b.transform = TRANSFORM_MODE[input.varint(true)] ?? 'normal';
    if (input.bool()) b.skin = true;
    if (nonessential) b.color = hex(input.int32(), true);
    bones.push(b);
  }

  const slots: J[] = [];
  const slotCount = input.varint(true);
  for (let i = 0; i < slotCount; i++) {
    const name = input.string();
    if (name === null) throw new Error('A slot has no name');
    const s: J = { name, bone: nameOf(bones, input.varint(true), 'bone') };
    s.color = hex(input.int32(), true);
    const dark = input.int32();
    if (dark !== -1) s.dark = hex(dark, false);
    const attachment = input.ref();
    if (attachment) s.attachment = attachment;
    s.blend = BLEND[input.varint(true)] ?? 'normal';
    slots.push(s);
  }

  const ik: J[] = [];
  const ikCount = input.varint(true);
  for (let i = 0; i < ikCount; i++) {
    const name = input.string();
    if (name === null) throw new Error('A constraint has no name');
    const c: J = { name, order: input.varint(true) };
    if (input.bool()) c.skin = true;
    c.bones = [];
    for (let n = input.varint(true); n > 0; n--) c.bones.push(nameOf(bones, input.varint(true), 'bone'));
    c.target = nameOf(bones, input.varint(true), 'bone');
    c.mix = f(input.float());
    c.softness = f(input.float());
    c.bendPositive = input.byte() > 0;
    c.compress = input.bool();
    c.stretch = input.bool();
    c.uniform = input.bool();
    ik.push(c);
  }

  const transform: J[] = [];
  const transformCount = input.varint(true);
  for (let i = 0; i < transformCount; i++) {
    const name = input.string();
    if (name === null) throw new Error('A constraint has no name');
    const c: J = { name, order: input.varint(true) };
    if (input.bool()) c.skin = true;
    c.bones = [];
    for (let n = input.varint(true); n > 0; n--) c.bones.push(nameOf(bones, input.varint(true), 'bone'));
    c.target = nameOf(bones, input.varint(true), 'bone');
    c.local = input.bool();
    c.relative = input.bool();
    c.rotation = f(input.float());
    c.x = f(input.float());
    c.y = f(input.float());
    c.scaleX = f(input.float());
    c.scaleY = f(input.float());
    c.shearY = f(input.float());
    c.rotateMix = f(input.float());
    c.translateMix = f(input.float());
    c.scaleMix = f(input.float());
    c.shearMix = f(input.float());
    transform.push(c);
  }

  const path: J[] = [];
  const pathCount = input.varint(true);
  for (let i = 0; i < pathCount; i++) {
    const name = input.string();
    if (name === null) throw new Error('A constraint has no name');
    const c: J = { name, order: input.varint(true) };
    if (input.bool()) c.skin = true;
    c.bones = [];
    for (let n = input.varint(true); n > 0; n--) c.bones.push(nameOf(bones, input.varint(true), 'bone'));
    c.target = nameOf(slots, input.varint(true), 'slot');
    c.positionMode = POSITION_MODE[input.varint(true)] ?? 'percent';
    c.spacingMode = SPACING_MODE[input.varint(true)] ?? 'length';
    c.rotateMode = ROTATE_MODE[input.varint(true)] ?? 'tangent';
    c.rotation = f(input.float());
    c.position = f(input.float());
    c.spacing = f(input.float());
    c.rotateMix = f(input.float());
    c.translateMix = f(input.float());
    path.push(c);
  }

  interface Weighted {
    weighted: boolean;
    vertices: number[];
  }
  const readVertices = (vertexCount: number): Weighted => {
    if (!input.bool()) {
      const vertices: number[] = [];
      for (let i = 0; i < vertexCount * 2; i++) vertices.push(f(input.float()));
      return { weighted: false, vertices };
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
    return { weighted: true, vertices };
  };

  const readShortArray = (): number[] => {
    const n = input.varint(true);
    const out: number[] = [];
    for (let i = 0; i < n; i++) out.push(input.short());
    return out;
  };

  const readAttachment = (slotIndex: number, attachmentName: string): J => {
    let name = input.ref();
    if (name === null) name = attachmentName;
    const typeIndex = input.byte();
    const type = ATTACHMENT_TYPE[typeIndex];
    const out: J = { type };
    if (name !== attachmentName) out.name = name;
    switch (type) {
      case 'region': {
        const p = input.ref() ?? name;
        out.path = p;
        out.rotation = f(input.float());
        out.x = f(input.float());
        out.y = f(input.float());
        out.scaleX = f(input.float());
        out.scaleY = f(input.float());
        out.width = f(input.float());
        out.height = f(input.float());
        out.color = hex(input.int32(), true);
        return out;
      }
      case 'boundingbox': {
        const vertexCount = input.varint(true);
        const v = readVertices(vertexCount);
        out.vertexCount = vertexCount;
        out.vertices = v.vertices;
        if (nonessential) out.color = hex(input.int32(), true);
        return out;
      }
      case 'mesh': {
        const p = input.ref() ?? name;
        const color = input.int32();
        const vertexCount = input.varint(true);
        const uvs: number[] = [];
        for (let i = 0; i < vertexCount * 2; i++) uvs.push(f(input.float()));
        const triangles = readShortArray();
        const v = readVertices(vertexCount);
        const hull = input.varint(true);
        out.path = p;
        out.color = hex(color, true);
        out.uvs = uvs;
        out.triangles = triangles;
        out.vertices = v.vertices;
        out.hull = hull;
        if (nonessential) {
          out.edges = readShortArray();
          out.width = f(input.float());
          out.height = f(input.float());
        }
        return out;
      }
      case 'linkedmesh': {
        const p = input.ref() ?? name;
        const color = input.int32();
        const skin = input.ref();
        const parent = input.ref();
        const inheritDeform = input.bool();
        out.path = p;
        out.color = hex(color, true);
        if (skin) out.skin = skin;
        if (!parent) throw new Error('A linked mesh has no source');
        out.parent = parent;
        out.deform = inheritDeform;
        if (nonessential) {
          out.width = f(input.float());
          out.height = f(input.float());
        }
        return out;
      }
      case 'path': {
        const closed = input.bool();
        const constantSpeed = input.bool();
        const vertexCount = input.varint(true);
        const v = readVertices(vertexCount);
        const lengths: number[] = [];
        for (let i = 0, n = Math.floor(vertexCount / 3); i < n; i++) lengths.push(f(input.float()));
        out.closed = closed;
        out.constantSpeed = constantSpeed;
        out.vertexCount = vertexCount;
        out.vertices = v.vertices;
        out.lengths = lengths;
        if (nonessential) out.color = hex(input.int32(), true);
        return out;
      }
      case 'point': {
        out.rotation = f(input.float());
        out.x = f(input.float());
        out.y = f(input.float());
        if (nonessential) out.color = hex(input.int32(), true);
        return out;
      }
      case 'clipping': {
        const end = nameOf(slots, input.varint(true), 'slot');
        const vertexCount = input.varint(true);
        const v = readVertices(vertexCount);
        out.end = end;
        out.vertexCount = vertexCount;
        out.vertices = v.vertices;
        if (nonessential) out.color = hex(input.int32(), true);
        return out;
      }
      default:
        throw new Error(`Unknown attachment type ${typeIndex} in the binary file`);
    }
  };

  const readSkin = (isDefault: boolean): J | null => {
    const skin: J = {};
    let slotsWithAttachments = 0;
    if (isDefault) {
      slotsWithAttachments = input.varint(true);
      if (slotsWithAttachments === 0) return null;
      skin.name = 'default';
    } else {
      skin.name = input.ref();
      if (!skin.name) throw new Error('A skin has no name');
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
      slotsWithAttachments = input.varint(true);
    }
    skin.attachments = {};
    for (let i = 0; i < slotsWithAttachments; i++) {
      const slotIndex = input.varint(true);
      const slotName = nameOf(slots, slotIndex, 'slot');
      const perSlot: J = (skin.attachments[slotName] ??= {});
      for (let n = input.varint(true); n > 0; n--) {
        const key = input.ref();
        if (!key) throw new Error('An attachment has no name');
        const att = readAttachment(slotIndex, key);
        if (att) perSlot[key] = att;
      }
    }
    return skin;
  };

  const skins: J[] = [];
  const skinOrder: string[] = [];
  const defaultSkin = readSkin(true);
  if (defaultSkin) {
    skins.push(defaultSkin);
    skinOrder.push('default');
  }
  const extraSkins = input.varint(true);
  for (let i = 0; i < extraSkins; i++) {
    const skin = readSkin(false);
    if (!skin) throw new Error('A skin could not be read');
    skins.push(skin);
    skinOrder.push(skin.name);
  }

  const events: J = {};
  const eventNames: string[] = [];
  const eventHasAudio: boolean[] = [];
  const eventCount = input.varint(true);
  for (let i = 0; i < eventCount; i++) {
    const name = input.ref();
    if (!name) throw new Error('An event has no name');
    const e: J = {
      int: input.varint(false),
      float: f(input.float()),
      string: input.string() ?? '',
    };
    const audio = input.string();
    if (audio !== null) {
      e.audio = audio;
      e.volume = f(input.float());
      e.balance = f(input.float());
    }
    events[name] = e;
    eventNames.push(name);
    eventHasAudio.push(audio !== null);
  }

  const readCurve = (): J | null => {
    const curveType = input.byte();
    if (curveType === 1) return { curve: 'stepped' };
    if (curveType === 2) return { curve: f(input.float()), c2: f(input.float()), c3: f(input.float()), c4: f(input.float()) };
    return null;
  };

  const readAnimation = (): J => {
    const a: J = {};
    const curveInto = (key: J, frameIndex: number, frameCount: number) => {
      if (frameIndex >= frameCount - 1) return;
      const c = readCurve();
      if (c) Object.assign(key, c);
    };

    // Slot timelines.
    const slotsOut: J = {};
    for (let i = 0, n = input.varint(true); i < n; i++) {
      const slotIndex = input.varint(true);
      const slotName = nameOf(slots, slotIndex, 'slot');
      const tl: J = {};
      for (let ii = 0, nn = input.varint(true); ii < nn; ii++) {
        const timelineType = input.byte();
        const frameCount = input.varint(true);
        const keys: J[] = [];
        if (timelineType === 0) {
          for (let k = 0; k < frameCount; k++) keys.push({ time: f(input.float()), name: input.ref() });
          tl.attachment = keys;
        } else if (timelineType === 1) {
          for (let k = 0; k < frameCount; k++) {
            const key: J = { time: f(input.float()), color: hex(input.int32(), true) };
            curveInto(key, k, frameCount);
            keys.push(key);
          }
          tl.color = keys;
        } else if (timelineType === 2) {
          for (let k = 0; k < frameCount; k++) {
            const key: J = {
              time: f(input.float()),
              light: hex(input.int32(), true),
              dark: hex(input.int32(), false),
            };
            curveInto(key, k, frameCount);
            keys.push(key);
          }
          tl.twoColor = keys;
        } else throw new Error(`Unknown slot timeline type ${timelineType} in the binary file`);
      }
      slotsOut[slotName] = tl;
    }
    if (Object.keys(slotsOut).length) a.slots = slotsOut;

    // Bone timelines.
    const bonesOut: J = {};
    for (let i = 0, n = input.varint(true); i < n; i++) {
      const boneIndex = input.varint(true);
      const boneName = nameOf(bones, boneIndex, 'bone');
      const tl: J = {};
      for (let ii = 0, nn = input.varint(true); ii < nn; ii++) {
        const timelineType = input.byte();
        const frameCount = input.varint(true);
        const keys: J[] = [];
        if (timelineType === 0) {
          for (let k = 0; k < frameCount; k++) {
            const key: J = { time: f(input.float()), angle: f(input.float()) };
            curveInto(key, k, frameCount);
            keys.push(key);
          }
          tl.rotate = keys;
        } else if (timelineType >= 1 && timelineType <= 3) {
          const name = ['', 'translate', 'scale', 'shear'][timelineType];
          for (let k = 0; k < frameCount; k++) {
            const key: J = { time: f(input.float()), x: f(input.float()), y: f(input.float()) };
            curveInto(key, k, frameCount);
            keys.push(key);
          }
          tl[name] = keys;
        } else throw new Error(`Unknown bone timeline type ${timelineType} in the binary file`);
      }
      bonesOut[boneName] = tl;
    }
    if (Object.keys(bonesOut).length) a.bones = bonesOut;

    // IK constraint timelines.
    const ikOut: J = {};
    for (let i = 0, n = input.varint(true); i < n; i++) {
      const name = nameOf(ik, input.varint(true), 'constraint');
      const frameCount = input.varint(true);
      const keys: J[] = [];
      for (let k = 0; k < frameCount; k++) {
        const key: J = {
          time: f(input.float()),
          mix: f(input.float()),
          softness: f(input.float()),
          bendPositive: input.byte() > 0,
          compress: input.bool(),
          stretch: input.bool(),
        };
        curveInto(key, k, frameCount);
        keys.push(key);
      }
      ikOut[name] = keys;
    }
    if (Object.keys(ikOut).length) a.ik = ikOut;

    // Transform constraint timelines.
    const transformOut: J = {};
    for (let i = 0, n = input.varint(true); i < n; i++) {
      const name = nameOf(transform, input.varint(true), 'constraint');
      const frameCount = input.varint(true);
      const keys: J[] = [];
      for (let k = 0; k < frameCount; k++) {
        const key: J = {
          time: f(input.float()),
          rotateMix: f(input.float()),
          translateMix: f(input.float()),
          scaleMix: f(input.float()),
          shearMix: f(input.float()),
        };
        curveInto(key, k, frameCount);
        keys.push(key);
      }
      transformOut[name] = keys;
    }
    if (Object.keys(transformOut).length) a.transform = transformOut;

    // Path constraint timelines.
    const pathOut: J = {};
    for (let i = 0, n = input.varint(true); i < n; i++) {
      const name = nameOf(path, input.varint(true), 'constraint');
      const tl: J = {};
      for (let ii = 0, nn = input.varint(true); ii < nn; ii++) {
        const timelineType = input.byte();
        const frameCount = input.varint(true);
        const keys: J[] = [];
        if (timelineType === 0 || timelineType === 1) {
          const field = timelineType === 0 ? 'position' : 'spacing';
          for (let k = 0; k < frameCount; k++) {
            const key: J = { time: f(input.float()), [field]: f(input.float()) };
            curveInto(key, k, frameCount);
            keys.push(key);
          }
          tl[field] = keys;
        } else if (timelineType === 2) {
          for (let k = 0; k < frameCount; k++) {
            const key: J = { time: f(input.float()), rotateMix: f(input.float()), translateMix: f(input.float()) };
            curveInto(key, k, frameCount);
            keys.push(key);
          }
          tl.mix = keys;
        } else throw new Error(`Unknown path timeline type ${timelineType} in the binary file`);
      }
      pathOut[name] = tl;
    }
    if (Object.keys(pathOut).length) a.path = pathOut;

    // Deform timelines.
    const deformOut: J = {};
    for (let i = 0, n = input.varint(true); i < n; i++) {
      const skinIndex = input.varint(true);
      const skinName = skinOrder[skinIndex];
      if (skinName === undefined) throw new Error(`The binary file refers to a skin that does not exist (index ${skinIndex})`);
      const perSkin: J = (deformOut[skinName] ??= {});
      for (let ii = 0, nn = input.varint(true); ii < nn; ii++) {
        const slotName = nameOf(slots, input.varint(true), 'slot');
        const perSlot: J = (perSkin[slotName] ??= {});
        for (let iii = 0, nnn = input.varint(true); iii < nnn; iii++) {
          const attachmentName = input.ref();
          if (!attachmentName) throw new Error('A timeline refers to an attachment with no name');
          const frameCount = input.varint(true);
          const keys: J[] = [];
          for (let k = 0; k < frameCount; k++) {
            const key: J = { time: f(input.float()) };
            const count = input.varint(true);
            if (count > 0) {
              const start = input.varint(true);
              const vertices: number[] = [];
              for (let v = 0; v < count; v++) vertices.push(f(input.float()));
              if (start !== 0) key.offset = start;
              key.vertices = vertices;
            }
            curveInto(key, k, frameCount);
            keys.push(key);
          }
          perSlot[attachmentName] = keys;
        }
      }
    }
    if (Object.keys(deformOut).length) a.deform = deformOut;

    // Draw order timeline.
    const drawOrderCount = input.varint(true);
    if (drawOrderCount > 0) {
      const keys: J[] = [];
      for (let i = 0; i < drawOrderCount; i++) {
        const key: J = { time: f(input.float()) };
        const offsetCount = input.varint(true);
        const offsets: J[] = [];
        for (let ii = 0; ii < offsetCount; ii++) {
          const slotName = nameOf(slots, input.varint(true), 'slot');
          offsets.push({ slot: slotName, offset: input.varint(true) });
        }
        if (offsets.length) key.offsets = offsets;
        keys.push(key);
      }
      a.drawOrder = keys;
    }

    // Event timeline.
    const timelineEventCount = input.varint(true);
    if (timelineEventCount > 0) {
      const keys: J[] = [];
      for (let i = 0; i < timelineEventCount; i++) {
        const time = f(input.float());
        const eventIndex = input.varint(true);
        const eventName = eventNames[eventIndex];
        if (eventName === undefined) throw new Error(`The binary file refers to an event that does not exist (index ${eventIndex})`);
        const key: J = {
          time,
          name: eventName,
          int: input.varint(false),
          float: f(input.float()),
        };
        if (input.bool()) key.string = input.string() ?? '';
        if (eventHasAudio[eventIndex]) {
          key.volume = f(input.float());
          key.balance = f(input.float());
        }
        keys.push(key);
      }
      a.events = keys;
    }

    return a;
  };

  const animations: J = {};
  const animationCount = input.varint(true);
  for (let i = 0; i < animationCount; i++) {
    const name = input.string();
    if (!name) throw new Error('An animation has no name');
    animations[name] = readAnimation();
  }

  const root: J = { skeleton, bones, slots, skins, events, animations };
  if (ik.length) root.ik = ik;
  if (transform.length) root.transform = transform;
  if (path.length) root.path = path;
  return root;
}
