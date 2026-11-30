import type {
  AttachmentKey,
  RgbaKey,
  RotateKey,
  SpineAnimation,
  SpineCurve,
  SpineRegionAttachment,
  SpineSkeletonJson,
  Vec2Key,
} from './SpineJson';

/** Local bone pose (Spine space: y up, degrees CCW). */
export interface BonePose {
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
}

/** World transform of a bone: 2×2 matrix (a b / c d) + translation. */
export interface BoneWorld {
  a: number;
  b: number;
  c: number;
  d: number;
  x: number;
  y: number;
}

export interface SlotState {
  attachment: string | null;
  r: number;
  g: number;
  b: number;
  a: number;
}

const DEG = Math.PI / 180;

/**
 * Pure skeleton math (no Phaser): setup pose, animation sampling with weights, world transforms.
 * Same rules as the Spine runtimes for the subset in SpineJson.ts, so a rig behaves the same here
 * and in the Spine Editor.
 */
export class Skeleton {
  readonly boneNames: string[];
  readonly parents: Int16Array;
  readonly setup: BonePose[];
  readonly pose: BonePose[];
  readonly world: BoneWorld[];
  readonly slotNames: string[];
  readonly slotBone: Int16Array;
  readonly slotSetup: SlotState[];
  readonly slots: SlotState[];
  /** slot index → attachment name → attachment (default skin) */
  readonly attachments: Map<string, SpineRegionAttachment>[];
  private readonly boneIndex = new Map<string, number>();
  private readonly slotIndex = new Map<string, number>();

  constructor(readonly data: SpineSkeletonJson) {
    this.boneNames = data.bones.map((b) => b.name);
    data.bones.forEach((b, i) => this.boneIndex.set(b.name, i));
    this.parents = Int16Array.from(data.bones, (b) => (b.parent ? (this.boneIndex.get(b.parent) ?? -1) : -1));
    this.setup = data.bones.map((b) => ({ x: b.x ?? 0, y: b.y ?? 0, rotation: b.rotation ?? 0, scaleX: b.scaleX ?? 1, scaleY: b.scaleY ?? 1 }));
    this.pose = this.setup.map((p) => ({ ...p }));
    this.world = data.bones.map(() => ({ a: 1, b: 0, c: 0, d: 1, x: 0, y: 0 }));
    this.slotNames = data.slots.map((s) => s.name);
    data.slots.forEach((s, i) => this.slotIndex.set(s.name, i));
    this.slotBone = Int16Array.from(data.slots, (s) => this.boneIndex.get(s.bone) ?? 0);
    this.slotSetup = data.slots.map((s) => ({ attachment: s.attachment ?? null, ...parseColor(s.color ?? 'ffffffff') }));
    this.slots = this.slotSetup.map((s) => ({ ...s }));
    const skin = data.skins.find((s) => s.name === 'default');
    this.attachments = data.slots.map((s) => new Map(Object.entries(skin?.attachments[s.name] ?? {})));
  }

  bone(name: string): number {
    return this.boneIndex.get(name) ?? -1;
  }

  slot(name: string): number {
    return this.slotIndex.get(name) ?? -1;
  }

  /** Back to the setup pose (bones and slots). */
  reset(): void {
    for (let i = 0; i < this.pose.length; i++) Object.assign(this.pose[i] as BonePose, this.setup[i]);
    for (let i = 0; i < this.slots.length; i++) Object.assign(this.slots[i] as SlotState, this.slotSetup[i]);
  }

  /**
   * Applies `anim` at `time` on top of the current pose with weight `alpha` (0..1):
   * values are relative to the setup pose (Spine 4 rules), blended toward the current pose.
   */
  apply(anim: SpineAnimation, time: number, alpha: number): void {
    if (alpha <= 0) return;
    for (const [name, tl] of Object.entries(anim.bones ?? {})) {
      const i = this.bone(name);
      const p = this.pose[i];
      const s = this.setup[i];
      if (!p || !s) continue;
      if (tl.rotate) {
        const v = s.rotation + sampleRotate(tl.rotate, time);
        p.rotation += wrapDeg(v - p.rotation) * alpha;
      }
      if (tl.translate) {
        const [x, y] = sampleVec(tl.translate, time, 0);
        p.x += (s.x + x - p.x) * alpha;
        p.y += (s.y + y - p.y) * alpha;
      }
      if (tl.scale) {
        const [x, y] = sampleVec(tl.scale, time, 1);
        p.scaleX += (s.scaleX * x - p.scaleX) * alpha;
        p.scaleY += (s.scaleY * y - p.scaleY) * alpha;
      }
    }
    for (const [name, tl] of Object.entries(anim.slots ?? {})) {
      const st = this.slots[this.slot(name)];
      if (!st) continue;
      if (tl.attachment && alpha >= 0.5) st.attachment = sampleAttachment(tl.attachment, time);
      if (tl.rgba) {
        const c = sampleRgba(tl.rgba, time);
        st.r += (c.r - st.r) * alpha;
        st.g += (c.g - st.g) * alpha;
        st.b += (c.b - st.b) * alpha;
        st.a += (c.a - st.a) * alpha;
      }
    }
  }

  /** World transforms from the current local pose (parents come before children in the bone list). */
  updateWorld(): void {
    for (let i = 0; i < this.pose.length; i++) {
      const p = this.pose[i] as BonePose;
      const w = this.world[i] as BoneWorld;
      const r = p.rotation * DEG;
      const cos = Math.cos(r);
      const sin = Math.sin(r);
      const la = cos * p.scaleX;
      const lb = -sin * p.scaleY;
      const lc = sin * p.scaleX;
      const ld = cos * p.scaleY;
      const pi = this.parents[i] ?? -1;
      if (pi < 0) {
        w.a = la;
        w.b = lb;
        w.c = lc;
        w.d = ld;
        w.x = p.x;
        w.y = p.y;
        continue;
      }
      const pw = this.world[pi] as BoneWorld;
      w.x = pw.a * p.x + pw.b * p.y + pw.x;
      w.y = pw.c * p.x + pw.d * p.y + pw.y;
      w.a = pw.a * la + pw.b * lc;
      w.b = pw.a * lb + pw.b * ld;
      w.c = pw.c * la + pw.d * lc;
      w.d = pw.c * lb + pw.d * ld;
    }
  }
}

/** Length of an animation = its last key time. */
export function animationDuration(anim: SpineAnimation): number {
  let d = 0;
  const keys = (list?: readonly { time?: number }[]): void => {
    for (const k of list ?? []) d = Math.max(d, k.time ?? 0);
  };
  for (const tl of Object.values(anim.bones ?? {})) {
    keys(tl.rotate);
    keys(tl.translate);
    keys(tl.scale);
  }
  for (const tl of Object.values(anim.slots ?? {})) {
    keys(tl.attachment);
    keys(tl.rgba);
  }
  keys(anim.events);
  return d;
}

function wrapDeg(d: number): number {
  return d - 360 * Math.round(d / 360);
}

/** Index of the key at or before `time` (keys sorted by time). */
function keyBefore(keys: readonly { time?: number }[], time: number): number {
  let i = 0;
  while (i + 1 < keys.length && (keys[i + 1]?.time ?? 0) <= time) i++;
  return i;
}

/** Spine bezier: find the curve parameter for `time`, return the value. Channel `ch` picks the 4 numbers. */
function bezier(curve: readonly number[], ch: number, t0: number, v0: number, t1: number, v1: number, time: number): number {
  const cx1 = curve[ch * 4] ?? t0 + (t1 - t0) / 3;
  const cy1 = curve[ch * 4 + 1] ?? v0;
  const cx2 = curve[ch * 4 + 2] ?? t0 + ((t1 - t0) * 2) / 3;
  const cy2 = curve[ch * 4 + 3] ?? v1;
  let lo = 0;
  let hi = 1;
  let u = 0.5;
  for (let n = 0; n < 20; n++) {
    u = (lo + hi) / 2;
    const m = 1 - u;
    const x = m * m * m * t0 + 3 * m * m * u * cx1 + 3 * m * u * u * cx2 + u * u * u * t1;
    if (x < time) lo = u;
    else hi = u;
  }
  const m = 1 - u;
  return m * m * m * v0 + 3 * m * m * u * cy1 + 3 * m * u * u * cy2 + u * u * u * v1;
}

function interp(curve: SpineCurve | undefined, ch: number, t0: number, v0: number, t1: number, v1: number, time: number): number {
  if (curve === 'stepped') return v0;
  if (t1 <= t0) return v1;
  if (Array.isArray(curve)) return bezier(curve, ch, t0, v0, t1, v1, time);
  return v0 + (v1 - v0) * ((time - t0) / (t1 - t0));
}

function sampleRotate(keys: readonly RotateKey[], time: number): number {
  if (keys.length === 0) return 0;
  const i = keyBefore(keys, time);
  const k = keys[i] as RotateKey;
  const n = keys[i + 1];
  if (!n || time < (k.time ?? 0)) return k.value ?? 0;
  return interp(k.curve, 0, k.time ?? 0, k.value ?? 0, n.time ?? 0, n.value ?? 0, time);
}

function sampleVec(keys: readonly Vec2Key[], time: number, def: number): [number, number] {
  if (keys.length === 0) return [def, def];
  const i = keyBefore(keys, time);
  const k = keys[i] as Vec2Key;
  const n = keys[i + 1];
  const kx = k.x ?? def;
  const ky = k.y ?? def;
  if (!n || time < (k.time ?? 0)) return [kx, ky];
  const t0 = k.time ?? 0;
  const t1 = n.time ?? 0;
  return [interp(k.curve, 0, t0, kx, t1, n.x ?? def, time), interp(k.curve, 1, t0, ky, t1, n.y ?? def, time)];
}

function sampleAttachment(keys: readonly AttachmentKey[], time: number): string | null {
  return (keys[keyBefore(keys, time)] as AttachmentKey).name;
}

function sampleRgba(keys: readonly RgbaKey[], time: number): { r: number; g: number; b: number; a: number } {
  const i = keyBefore(keys, time);
  const k = keys[i] as RgbaKey;
  const n = keys[i + 1];
  const c0 = parseColor(k.color);
  if (!n || time < (k.time ?? 0)) return c0;
  const c1 = parseColor(n.color);
  const t0 = k.time ?? 0;
  const t1 = n.time ?? 0;
  return {
    r: interp(k.curve, 0, t0, c0.r, t1, c1.r, time),
    g: interp(k.curve, 1, t0, c0.g, t1, c1.g, time),
    b: interp(k.curve, 2, t0, c0.b, t1, c1.b, time),
    a: interp(k.curve, 3, t0, c0.a, t1, c1.a, time),
  };
}

export function parseColor(hex: string): { r: number; g: number; b: number; a: number } {
  const v = (i: number): number => parseInt(hex.slice(i, i + 2), 16) / 255;
  return { r: v(0), g: v(2), b: v(4), a: hex.length >= 8 ? v(6) : 1 };
}
