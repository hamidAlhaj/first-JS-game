import type { HdPainter } from './HdPainter';
import type {
  BoneTimelines,
  SlotTimelines,
  SpineAnimation,
  SpineBone,
  SpineCurve,
  SpineRegionAttachment,
  SpineSkeletonJson,
  SpineSlot,
} from './SpineJson';

/** Draws one temporary HD part in master-pixel coordinates (0..w, 0..h, y DOWN inside the image). */
export type PartPaint = (p: HdPainter, w: number, h: number) => void;

export interface PartImage {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly paint: PartPaint;
}

/** A rig ready for the runtime: Spine JSON + the temporary painters for every image. */
export interface RigDef {
  readonly name: string;
  readonly json: SpineSkeletonJson;
  readonly images: readonly PartImage[];
}

interface BoneSpec {
  name: string;
  parent?: string;
  /** Rest-pose position in skeleton space (absolute, y up). */
  ax: number;
  ay: number;
}

interface AttachmentSpec {
  name: string;
  /** Absolute centre of the image in the rest pose. */
  cx: number;
  cy: number;
  w: number;
  h: number;
  rot: number;
  paint: PartPaint;
}

interface SlotSpec {
  name: string;
  bone: string;
  shown: string | null;
  attachments: AttachmentSpec[];
}

/**
 * Authoring helper: rigs are written in ABSOLUTE rest-pose coordinates (master px, origin between
 * the feet, y up, facing right) — the same numbers as the pivot table in docs/ART_PIPELINE_2D.md —
 * and converted to Spine's parent-relative bones and attachments.
 */
export class RigBuilder {
  private readonly bones: BoneSpec[] = [{ name: 'root', ax: 0, ay: 0 }];
  private readonly slots: SlotSpec[] = [];
  private readonly animations: Record<string, SpineAnimation> = {};

  constructor(private readonly name: string) {}

  /** A bone whose origin (pivot) is at (x, y). */
  bone(name: string, parent: string, x: number, y: number): this {
    this.bones.push({ name, parent, ax: x, ay: y });
    return this;
  }

  /**
   * A slot (draw order = call order, back to front) on `bone`, showing image `name` (= slot name by
   * default) centred at (cx, cy) with size w×h. Extra images for the same slot: `alt()`.
   */
  part(name: string, bone: string, cx: number, cy: number, w: number, h: number, paint: PartPaint, opts: { rot?: number; hidden?: boolean; image?: string } = {}): this {
    const image = opts.image ?? name;
    this.slots.push({
      name,
      bone,
      shown: opts.hidden ? null : image,
      attachments: [{ name: image, cx, cy, w, h, rot: opts.rot ?? 0, paint }],
    });
    return this;
  }

  /** Another image for the last slot (swapped in by attachment timelines, e.g. mouth_open). */
  alt(image: string, cx: number, cy: number, w: number, h: number, paint: PartPaint, rot = 0): this {
    this.slots[this.slots.length - 1]?.attachments.push({ name: image, cx, cy, w, h, rot, paint });
    return this;
  }

  anim(name: string, a: SpineAnimation): this {
    this.animations[name] = a;
    return this;
  }

  build(): RigDef {
    const abs = new Map(this.bones.map((b) => [b.name, b]));
    const bones: SpineBone[] = this.bones.map((b) => {
      const p = b.parent ? abs.get(b.parent) : undefined;
      return { name: b.name, ...(b.parent ? { parent: b.parent } : {}), x: round(b.ax - (p?.ax ?? 0)), y: round(b.ay - (p?.ay ?? 0)) };
    });
    const slots: SpineSlot[] = this.slots.map((s) => ({ name: s.name, bone: s.bone, attachment: s.shown }));
    const skinAtt: Record<string, Record<string, SpineRegionAttachment>> = {};
    const images: PartImage[] = [];
    for (const s of this.slots) {
      const b = abs.get(s.bone) ?? { ax: 0, ay: 0 };
      skinAtt[s.name] = {};
      for (const a of s.attachments) {
        (skinAtt[s.name] as Record<string, SpineRegionAttachment>)[a.name] = {
          x: round(a.cx - b.ax),
          y: round(a.cy - b.ay),
          ...(a.rot ? { rotation: a.rot } : {}),
          width: a.w,
          height: a.h,
        };
        images.push({ name: a.name, width: a.w, height: a.h, paint: a.paint });
      }
    }
    const json: SpineSkeletonJson = {
      skeleton: { spine: '4.2.0', images: './images/', hash: this.name },
      bones,
      slots,
      skins: [{ name: 'default', attachments: skinAtt }],
      animations: this.animations,
    };
    return { name: this.name, json, images };
  }
}

function round(v: number): number {
  return Math.round(v * 100) / 100;
}

// ---------------------------------------------------------------- animation helpers

/** Smooth ease-in-out between two keys, as a Spine bezier (for 1 channel; `n` channels repeat it). */
function easeCurve(t0: number, t1: number, values0: number[], values1: number[]): number[] {
  const out: number[] = [];
  const dt = t1 - t0;
  for (let i = 0; i < values0.length; i++) out.push(t0 + dt * 0.42, values0[i] ?? 0, t1 - dt * 0.42, values1[i] ?? 0);
  return out;
}

type Ease = 'linear' | 'ease' | 'stepped';

/** rotate keys: [time, degrees] (relative to the setup pose). Default curve: ease in-out. */
export function rot(keys: readonly (readonly [number, number])[], ease: Ease = 'ease'): BoneTimelines['rotate'] {
  return keys.map(([time, value], i) => {
    const n = keys[i + 1];
    return { time, value, ...curveFor(ease, n ? easeCurve(time, n[0], [value], [n[1]]) : undefined) };
  });
}

/** translate keys: [time, x, y] (relative to the setup pose). */
export function move(keys: readonly (readonly [number, number, number])[], ease: Ease = 'ease'): BoneTimelines['translate'] {
  return keys.map(([time, x, y], i) => {
    const n = keys[i + 1];
    return { time, x, y, ...curveFor(ease, n ? easeCurve(time, n[0], [x, y], [n[1], n[2]]) : undefined) };
  });
}

/** scale keys: [time, sx, sy] (multiplies the setup scale). */
export function scale(keys: readonly (readonly [number, number, number])[], ease: Ease = 'ease'): BoneTimelines['scale'] {
  return keys.map(([time, x, y], i) => {
    const n = keys[i + 1];
    return { time, x, y, ...curveFor(ease, n ? easeCurve(time, n[0], [x, y], [n[1], n[2]]) : undefined) };
  });
}

/** attachment keys: [time, image name | null]. */
export function show(keys: readonly (readonly [number, string | null])[]): SlotTimelines['attachment'] {
  return keys.map(([time, name]) => ({ time, name }));
}

/** rgba keys: [time, 'rrggbbaa'] (linear). */
export function color(keys: readonly (readonly [number, string])[]): SlotTimelines['rgba'] {
  return keys.map(([time, c]) => ({ time, color: c }));
}

function curveFor(ease: Ease, bez: number[] | undefined): { curve?: SpineCurve } {
  if (ease === 'stepped') return { curve: 'stepped' };
  if (ease === 'ease' && bez) return { curve: bez };
  return {};
}

/** A looping sway: [0, a] → [T/2, b] → [T, a]. */
export function sway(period: number, a: number, b: number): readonly (readonly [number, number])[] {
  return [
    [0, a],
    [period / 2, b],
    [period, a],
  ];
}
