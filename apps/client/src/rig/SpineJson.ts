/**
 * The subset of the Spine 4.2 skeleton-JSON format our puppet runtime understands
 * (docs/ART_PIPELINE_2D.md §4). Because it IS Spine JSON, the artist can later open the exported
 * rigs in the Spine Editor (Import Data) with the same images and keep working.
 *
 * Supported: bones (x, y, rotation, scaleX, scaleY, length), slots (draw order, default attachment,
 * color), region attachments in skins, animations with bone rotate / translate / scale timelines,
 * slot attachment and rgba timelines, events; curves: linear, "stepped" and bezier.
 * Not used yet (Spine Professional): meshes, weights, IK/path/transform constraints, clipping.
 *
 * Coordinates are Spine's: y points UP, angles in degrees counter-clockwise, units = master-art
 * pixels (8 per logic unit, see RIG_UNITS_PER_LOGIC).
 */

export interface SpineSkeletonInfo {
  readonly hash?: string;
  readonly spine: string;
  /** Folder with the part images, relative to the JSON. */
  readonly images?: string;
  readonly width?: number;
  readonly height?: number;
}

export interface SpineBone {
  readonly name: string;
  readonly parent?: string;
  readonly length?: number;
  readonly x?: number;
  readonly y?: number;
  readonly rotation?: number;
  readonly scaleX?: number;
  readonly scaleY?: number;
}

export interface SpineSlot {
  readonly name: string;
  readonly bone: string;
  /** Attachment shown in the setup pose (null/absent = hidden). */
  readonly attachment?: string | null;
  /** RRGGBBAA */
  readonly color?: string;
}

export interface SpineRegionAttachment {
  readonly type?: 'region';
  /** Image name (defaults to the attachment name). */
  readonly path?: string;
  readonly x?: number;
  readonly y?: number;
  readonly rotation?: number;
  readonly scaleX?: number;
  readonly scaleY?: number;
  readonly width: number;
  readonly height: number;
}

export interface SpineSkin {
  readonly name: string;
  /** slot name → attachment name → attachment */
  readonly attachments: Readonly<Record<string, Readonly<Record<string, SpineRegionAttachment>>>>;
}

/** "stepped", or a Spine bezier: [cx1, cy1, cx2, cy2] per channel (time, value pairs). */
export type SpineCurve = 'stepped' | readonly number[];

export interface RotateKey {
  readonly time?: number;
  readonly value?: number;
  readonly curve?: SpineCurve;
}
export interface Vec2Key {
  readonly time?: number;
  readonly x?: number;
  readonly y?: number;
  readonly curve?: SpineCurve;
}
export interface AttachmentKey {
  readonly time?: number;
  readonly name: string | null;
}
export interface RgbaKey {
  readonly time?: number;
  readonly color: string;
  readonly curve?: SpineCurve;
}
export interface EventKey {
  readonly time?: number;
  readonly name: string;
}

export interface BoneTimelines {
  readonly rotate?: readonly RotateKey[];
  readonly translate?: readonly Vec2Key[];
  readonly scale?: readonly Vec2Key[];
}
export interface SlotTimelines {
  readonly attachment?: readonly AttachmentKey[];
  readonly rgba?: readonly RgbaKey[];
}

export interface SpineAnimation {
  readonly bones?: Readonly<Record<string, BoneTimelines>>;
  readonly slots?: Readonly<Record<string, SlotTimelines>>;
  readonly events?: readonly EventKey[];
}

export interface SpineSkeletonJson {
  readonly skeleton: SpineSkeletonInfo;
  readonly bones: readonly SpineBone[];
  readonly slots: readonly SpineSlot[];
  readonly skins: readonly SpineSkin[];
  readonly events?: Readonly<Record<string, Record<string, never>>>;
  readonly animations: Readonly<Record<string, SpineAnimation>>;
}

/** Master art is drawn at 8 px per logic unit (docs/ART_PIPELINE_2D.md §2). */
export const RIG_UNITS_PER_LOGIC = 8;
