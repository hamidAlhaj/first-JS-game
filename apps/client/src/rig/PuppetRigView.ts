import Phaser from 'phaser';
import { Skeleton, animationDuration } from './Skeleton';
import type { SpineAnimation } from './SpineJson';
import { RIG_UNITS_PER_LOGIC } from './SpineJson';
import { getRig, partTextureKey } from './rigRegistry';

const DEG = Math.PI / 180;
/** Depth step between slots so the draw order holds inside one puppet. */
const SLOT_DEPTH_STEP = 0.001;

interface Track {
  name: string;
  anim: SpineAnimation;
  time: number;
  duration: number;
  loop: boolean;
  speed: number;
  /** true = time is set from outside every frame (synced to a logic timer), never advanced. */
  fixed: boolean;
}

export interface PlayOptions {
  loop?: boolean;
  /** Cross-fade from the previous clip, s. */
  mix?: number;
  speed?: number;
  /** Restart even if this clip is already playing. */
  restart?: boolean;
}

/**
 * The puppet runtime's view (docs/ART_PIPELINE_2D.md step A2): one flat Phaser Image per slot,
 * positioned from our own bone math every frame (no nested Containers). Two tracks:
 *  - base: looping state clip (idle / walk / ...) with cross-fade, or a clip posed at a fixed
 *    progress (telegraphs synced to logic timers);
 *  - overlay: a one-shot clip on top (hit, attack release), fading in/out.
 * Procedural tweaks (aim, head look) are added per frame with `addBoneRotation`.
 * Purely visual: it reads nothing from the simulation itself — views feed it from state.
 */
export class PuppetRigView {
  readonly skeleton: Skeleton;
  /** Invisible marker at the feet (camera follow target). */
  readonly anchor: Phaser.GameObjects.Zone;
  private readonly images: Phaser.GameObjects.Image[];
  private readonly rigName: string;
  private base: Track | null = null;
  private prev: Track | null = null;
  private mixTime = 0;
  private mixDuration = 0;
  private overlay: Track | null = null;
  private overlayWeight = 0;
  private readonly boneRot = new Map<number, number>();
  private readonly slotOverrides = new Map<number, string | null>();

  x = 0;
  /** Feet line (logic units). */
  y = 0;
  facing: 1 | -1 = 1;
  /** Extra size (elite, menu), on top of the rig's own scale. */
  size = 1;
  /** Squash & stretch multipliers around the feet. */
  squashX = 1;
  squashY = 1;
  /** Extra lift above the feet (jumps), logic units. */
  lift = 0;
  alpha = 1;
  depth = 0;
  /** Whole-body tint (multiply) or flash (fill). */
  tint: number | null = null;
  flash: number | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    rigName: string,
  ) {
    this.rigName = rigName;
    const rig = getRig(rigName);
    this.skeleton = new Skeleton(rig.json);
    this.images = rig.json.slots.map(() => scene.add.image(0, 0, '__WHITE').setVisible(false));
    this.anchor = scene.add.zone(0, 0, 1, 1);
  }

  get name(): string {
    return this.rigName;
  }

  get current(): string | null {
    return this.base?.name ?? null;
  }

  has(anim: string): boolean {
    return anim in this.skeleton.data.animations;
  }

  /** Base track: play `name` (looping by default), cross-fading from the current clip. */
  play(name: string, o: PlayOptions = {}): this {
    const anim = this.skeleton.data.animations[name];
    if (!anim) return this;
    if (this.base?.name === name && !this.base.fixed && !o.restart) {
      this.base.speed = o.speed ?? 1;
      return this;
    }
    this.startMix(o.mix ?? 0.12);
    this.base = { name, anim, time: 0, duration: animationDuration(anim), loop: o.loop ?? true, speed: o.speed ?? 1, fixed: false };
    return this;
  }

  /** Base track posed at `progress` (0..1) of `name` — for telegraphs synced to a logic timer. */
  pose(name: string, progress: number, mix = 0.08): this {
    const anim = this.skeleton.data.animations[name];
    if (!anim) return this;
    if (this.base?.name !== name || !this.base.fixed) {
      this.startMix(mix);
      this.base = { name, anim, time: 0, duration: animationDuration(anim), loop: false, speed: 0, fixed: true };
    }
    this.base.time = Phaser.Math.Clamp(progress, 0, 1) * this.base.duration;
    return this;
  }

  /** One-shot clip on top of the base track. */
  playOverlay(name: string, speed = 1): this {
    const anim = this.skeleton.data.animations[name];
    if (!anim) return this;
    this.overlay = { name, anim, time: 0, duration: animationDuration(anim), loop: false, speed, fixed: false };
    this.overlayWeight = 1;
    return this;
  }

  /** Extra rotation (degrees, Spine direction) for one bone, this frame only. */
  addBoneRotation(bone: string, degrees: number): this {
    const i = this.skeleton.bone(bone);
    if (i >= 0) this.boneRot.set(i, (this.boneRot.get(i) ?? 0) + degrees);
    return this;
  }

  /** Force a slot's attachment (e.g. the ape's banana in phase 2); `undefined` clears it. */
  setSlot(slot: string, attachment: string | null | undefined): this {
    const i = this.skeleton.slot(slot);
    if (i < 0) return this;
    if (attachment === undefined) this.slotOverrides.delete(i);
    else this.slotOverrides.set(i, attachment);
    return this;
  }

  /** Advance clips; `dt` in seconds. */
  update(dt: number): void {
    if (this.base && !this.base.fixed) {
      this.base.time += dt * this.base.speed;
      if (this.base.loop && this.base.duration > 0) this.base.time %= this.base.duration;
      else this.base.time = Math.min(this.base.time, this.base.duration);
    }
    if (this.prev && !this.prev.fixed) this.prev.time = Math.min(this.prev.time + dt * this.prev.speed, this.prev.duration || 0);
    if (this.mixDuration > 0) this.mixTime += dt;
    if (this.overlay) {
      this.overlay.time += dt * this.overlay.speed;
      if (this.overlay.time >= this.overlay.duration) this.overlay = null;
    }
  }

  /** True when a non-looping base clip has reached its end. */
  get finished(): boolean {
    return !!this.base && !this.base.loop && !this.base.fixed && this.base.time >= this.base.duration;
  }

  /** Pose the skeleton and place every part image. Call once per render frame, after `update`. */
  render(): void {
    const sk = this.skeleton;
    sk.reset();
    if (this.prev && this.mixDuration > 0 && this.mixTime < this.mixDuration) {
      sk.apply(this.prev.anim, this.prev.time, 1);
      if (this.base) sk.apply(this.base.anim, this.base.time, this.mixTime / this.mixDuration);
    } else {
      this.prev = null;
      if (this.base) sk.apply(this.base.anim, this.base.time, 1);
    }
    if (this.overlay) sk.apply(this.overlay.anim, this.overlay.time, this.overlayWeight);
    for (const [i, r] of this.boneRot) {
      const p = sk.pose[i];
      if (p) p.rotation += r;
    }
    this.boneRot.clear();
    for (const [i, a] of this.slotOverrides) {
      const st = sk.slots[i];
      if (st) st.attachment = a;
    }
    sk.updateWorld();
    this.placeImages();
  }

  /** Position of a bone in logic (world) coordinates, after the last render. */
  bonePosition(bone: string): { x: number; y: number } {
    const w = this.skeleton.world[this.skeleton.bone(bone)];
    const k = this.size / RIG_UNITS_PER_LOGIC;
    if (!w) return { x: this.x, y: this.y };
    return { x: this.x + this.facing * w.x * k * this.squashX, y: this.y - this.lift - w.y * k * this.squashY };
  }

  /** A fading copy of the current pose (Golden Surge afterimages). */
  ghost(tint: number, alpha: number, durationMs: number, depth: number): void {
    for (const img of this.images) {
      if (!img.visible) continue;
      const g = this.scene.add
        .image(img.x, img.y, img.texture.key)
        .setRotation(img.rotation)
        .setScale(img.scaleX, img.scaleY)
        .setTintFill(tint)
        .setAlpha(alpha * img.alpha)
        .setDepth(depth);
      this.scene.tweens.add({ targets: g, alpha: 0, duration: durationMs, onComplete: () => g.destroy() });
    }
  }

  setVisible(v: boolean): this {
    for (const img of this.images) img.setVisible(v && img.visible);
    if (!v) for (const img of this.images) img.setVisible(false);
    return this;
  }

  destroy(): void {
    for (const img of this.images) img.destroy();
    this.anchor.destroy();
  }

  private startMix(duration: number): void {
    if (this.base && duration > 0) {
      this.prev = this.base;
      this.mixTime = 0;
      this.mixDuration = duration;
    } else {
      this.prev = null;
      this.mixDuration = 0;
    }
  }

  private placeImages(): void {
    const sk = this.skeleton;
    const k = this.size / RIG_UNITS_PER_LOGIC;
    const f = this.facing;
    const baseY = this.y - this.lift;
    this.anchor.setPosition(this.x, this.y);
    for (let i = 0; i < this.images.length; i++) {
      const img = this.images[i] as Phaser.GameObjects.Image;
      const st = sk.slots[i];
      const attName = st?.attachment ?? null;
      const att = attName ? sk.attachments[i]?.get(attName) : undefined;
      if (!st || !att || st.a <= 0.001 || this.alpha <= 0.001) {
        img.setVisible(false);
        continue;
      }
      const key = partTextureKey(this.rigName, att.path ?? attName ?? '');
      if (img.texture.key !== key) img.setTexture(key);
      const w = sk.world[sk.slotBone[i] ?? 0];
      if (!w) continue;
      const ax = att.x ?? 0;
      const ay = att.y ?? 0;
      const ar = (att.rotation ?? 0) * DEG;
      const asx = att.scaleX ?? 1;
      const asy = att.scaleY ?? 1;
      const cos = Math.cos(ar);
      const sin = Math.sin(ar);
      // attachment matrix in skeleton space (y up)
      let px = w.a * ax + w.b * ay + w.x;
      const py = w.c * ax + w.d * ay + w.y;
      let ma = (w.a * cos + w.b * sin) * asx;
      const mc = (w.c * cos + w.d * sin) * asx;
      let mb = (-w.a * sin + w.b * cos) * asy;
      const md = (-w.c * sin + w.d * cos) * asy;
      // facing left: mirror x
      px *= f;
      ma *= f;
      mb *= f;
      // y up → y down
      const a2 = ma * this.squashX;
      const c2 = -mc * this.squashY;
      const b2 = -mb * this.squashX;
      const d2 = md * this.squashY;
      const sx = Math.hypot(a2, c2) || 1e-6;
      const sy = (a2 * d2 - b2 * c2) / sx;
      img
        .setVisible(true)
        .setPosition(this.x + px * k * this.squashX, baseY - py * k * this.squashY)
        .setRotation(Math.atan2(c2, a2))
        .setScale((sx * att.width * k) / img.frame.width, (sy * att.height * k) / img.frame.height)
        .setAlpha(st.a * this.alpha)
        .setDepth(this.depth + i * SLOT_DEPTH_STEP);
      if (this.flash !== null) img.setTintFill(this.flash);
      else {
        const tinted = st.r < 0.999 || st.g < 0.999 || st.b < 0.999 || this.tint !== null;
        if (tinted) img.setTint(mulColor(st.r, st.g, st.b, this.tint));
        else img.clearTint();
      }
    }
  }
}

function mulColor(r: number, g: number, b: number, tint: number | null): number {
  const t = tint ?? 0xffffff;
  const R = Math.round(((t >> 16) & 255) * r);
  const G = Math.round(((t >> 8) & 255) * g);
  const B = Math.round((t & 255) * b);
  return (R << 16) | (G << 8) | B;
}
