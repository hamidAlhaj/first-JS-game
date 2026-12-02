import Phaser from 'phaser';
import { BOSS_FX, DEG_TO_RAD, RENDER, getEnemy, rayToWall } from '@alaa/shared';
import type { EnemyAttackKind, EnemyState, PharaohMove, PharaohSpec, TileGrid } from '@alaa/shared';
import { PuppetRigView } from '../rig/PuppetRigView';
import type { EnemyLikeView } from './EnemyLikeView';

const DEATH_TIME = 1.4;
/** Mini-bosses stand a head taller than Alaa. */
export const GOD_SIZE = 1.3;
const WARN = 0xffb03f;
const DANGER = 0xff4a3a;

/** Moves posed as a weapon swing; every other move is a spell (arms up). */
const SWINGS: ReadonlySet<PharaohMove['kind']> = new Set(['melee', 'charge', 'pounce', 'teleport', 'pull', 'slam', 'breath', 'gust', 'dive']);

/**
 * Draws the telegraph / effect of the current pyramid move (shared by every mini-boss and Amistab).
 * Everything here reads the logic state only: what you see is exactly what will hit.
 */
export function drawMove(g: Phaser.GameObjects.Graphics, s: EnemyState, m: PharaohMove | undefined, grid: TileGrid, timeMs: number): void {
  const b = s.boss;
  if (!b || !m) return;
  const wind = s.action === 'windup';
  const k = wind ? Phaser.Math.Clamp(1 - s.actionTimer / Math.max(0.01, m.tele), 0, 1) : 1;
  const blink = Math.sin(timeMs * 0.03) > -0.2 ? 1 : 0.5;
  const a = b.angle;
  const cone = (range: number, deg: number, col: number, alpha: number): void => {
    g.fillStyle(col, alpha);
    g.slice(s.x, s.y, range, a - (deg / 2) * DEG_TO_RAD, a + (deg / 2) * DEG_TO_RAD, false);
    g.fillPath();
  };
  switch (m.kind) {
    case 'pounce':
      if (wind || s.action === 'attack') {
        g.fillStyle(DANGER, 0.12 + 0.2 * k).fillCircle(b.targetX, b.targetY, m.radius);
        g.lineStyle(1, DANGER, 0.9 * blink).strokeCircle(b.targetX, b.targetY, m.radius);
      }
      break;
    case 'charge':
      if (wind) {
        const len = m.speed * m.time;
        g.lineStyle(s.radius * 2, DANGER, 0.12 + 0.25 * k).lineBetween(s.x, s.y, s.x + Math.cos(a) * len, s.y + Math.sin(a) * len);
        g.lineStyle(1, DANGER, 0.8 * blink).lineBetween(s.x, s.y, s.x + Math.cos(a) * len, s.y + Math.sin(a) * len);
      }
      break;
    case 'fan':
      if (wind) cone(70, Math.max(16, m.spreadDeg), WARN, 0.12 + 0.18 * k);
      break;
    case 'breath':
      if (wind) cone(m.range, m.coneDeg, DANGER, 0.12 + 0.25 * k);
      if (s.action === 'attack') cone(m.range, m.coneDeg, 0xff8a1c, 0.45);
      break;
    case 'gust':
      if (wind) cone(m.range, m.coneDeg, 0xbfeaff, 0.1 + 0.2 * k);
      if (s.action === 'attack') {
        for (let i = -2; i <= 2; i++) {
          const aa = a + i * (m.coneDeg / 5) * DEG_TO_RAD;
          const d = ((timeMs * 0.3) % m.range) * 0.8 + 10;
          g.lineStyle(1.2, 0xeaf8ff, 0.8).lineBetween(s.x + Math.cos(aa) * d, s.y + Math.sin(aa) * d, s.x + Math.cos(aa) * (d + 18), s.y + Math.sin(aa) * (d + 18));
        }
      }
      break;
    case 'beam': {
      const len = rayToWall(grid, s.x, s.y, s.aimAngle, 600);
      const ex = s.x + Math.cos(s.aimAngle) * len;
      const ey = s.y + Math.sin(s.aimAngle) * len;
      g.setDepth(30_002);
      if (wind) g.lineStyle(0.8, DANGER, (0.4 + 0.5 * k) * blink).lineBetween(s.x, s.y, ex, ey);
      else if (s.action === 'attack') {
        const f = 0.8 + 0.2 * Math.sin(timeMs * 0.08);
        g.lineStyle(m.halfWidth * 2.6, 0xffb040, 0.45 * f).lineBetween(s.x, s.y, ex, ey);
        g.lineStyle(m.halfWidth * 1.3, 0xffe08a, 0.9 * f).lineBetween(s.x, s.y, ex, ey);
        g.lineStyle(m.halfWidth * 0.4, 0xffffff, 1).lineBetween(s.x, s.y, ex, ey);
      }
      break;
    }
    case 'pull':
      if (wind) {
        g.lineStyle(m.halfWidth * 2, WARN, 0.12 + 0.2 * k).lineBetween(s.x, s.y, s.x + Math.cos(a) * m.range, s.y + Math.sin(a) * m.range);
        g.lineStyle(1, WARN, 0.9 * blink).lineBetween(s.x, s.y, s.x + Math.cos(a) * m.range, s.y + Math.sin(a) * m.range);
      }
      break;
    case 'melee':
      if (s.action === 'attack' && b.step % 2 === 0) {
        g.fillStyle(DANGER, 0.2).fillCircle(b.targetX, b.targetY, m.radius);
        g.lineStyle(1, DANGER, 0.9).strokeCircle(b.targetX, b.targetY, m.radius);
      }
      break;
    case 'teleport':
      if (m.thrust && s.action === 'attack' && b.step === 1) {
        g.fillStyle(DANGER, 0.2).fillCircle(b.targetX, b.targetY, m.thrust.radius);
        g.lineStyle(1, DANGER, 0.9).strokeCircle(b.targetX, b.targetY, m.thrust.radius);
      }
      break;
    case 'ring':
    case 'homing':
    case 'summon':
    case 'traps':
    case 'zone':
    case 'darkness':
    case 'lane':
      if (wind) {
        // a sigil under the caster
        g.lineStyle(1, 0xffd36a, 0.4 + 0.5 * k).strokeCircle(s.x, s.y + s.radius, 10 + 8 * k);
        g.lineStyle(0.6, 0xffd36a, 0.6 * k).strokeCircle(s.x, s.y + s.radius, 6 + 4 * k);
      }
      break;
    case 'dive':
      if (s.action === 'attack' && b.step >= 1) {
        const locked = b.step === 2;
        g.fillStyle(0x000000, locked ? 0.45 : 0.3).fillEllipse(b.targetX, b.targetY, m.radius * 2, m.radius * 1.3);
        g.lineStyle(1, DANGER, locked ? 0.9 * blink : 0.5).strokeEllipse(b.targetX, b.targetY, m.radius * 2, m.radius * 1.3);
      }
      break;
    case 'reflect':
      if (s.action === 'attack') {
        g.lineStyle(1.5, 0xffe07a, 0.6 + 0.3 * Math.sin(timeMs * 0.02)).strokeCircle(s.x, s.y - 4, s.radius + 8);
        g.fillStyle(0xffe07a, 0.12).fillCircle(s.x, s.y - 4, s.radius + 8);
      }
      break;
    default:
      break;
  }
}

/** Wadjet's warning: a big eye over her head while her eyes glow, wide open while she gazes. */
function drawEye(g: Phaser.GameObjects.Graphics, x: number, y: number, open: number, timeMs: number): void {
  const w = 12;
  const h = 4 + 4 * open;
  const pulse = 0.7 + 0.3 * Math.sin(timeMs * 0.025);
  g.fillStyle(0x000000, 0.5).fillEllipse(x, y, w * 2 + 4, h * 2 + 4);
  g.fillStyle(0xfff6d0, pulse).fillEllipse(x, y, w * 2, h * 2);
  g.fillStyle(0x5aff3a, 1).fillCircle(x, y, h * 0.8);
  g.fillStyle(0x000000, 1).fillEllipse(x, y, 2, h * 1.4);
  g.lineStyle(1.2, 0x000000, 1).strokeEllipse(x, y, w * 2, h * 2);
  if (open > 0.5) for (let i = 0; i < 8; i++) {
    const aa = (i / 8) * Math.PI * 2;
    g.lineStyle(1, 0xc8ff8a, 0.8).lineBetween(x + Math.cos(aa) * (w + 3), y + Math.sin(aa) * (h + 3), x + Math.cos(aa) * (w + 8), y + Math.sin(aa) * (h + 8));
  }
}

/** One pyramid mini-boss: its god puppet, the telegraphs of its moves and its special states. */
export class PharaohView implements EnemyLikeView {
  private readonly puppet: PuppetRigView;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly overlay: Phaser.GameObjects.Graphics;
  private readonly floor: Phaser.GameObjects.Graphics;
  private readonly spec: PharaohSpec | null;
  private prevX: number;
  private prevY: number;
  private flashUntil = 0;
  private lastTime = -1;
  private dying = -1;
  private readonly spawnedAt: number;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly state: EnemyState,
    private readonly grid: TileGrid,
  ) {
    this.prevX = state.x;
    this.prevY = state.y;
    this.spawnedAt = scene.time.now;
    const ai = getEnemy(state.typeId)?.ai;
    this.spec = ai?.behaviour === 'pharaoh' ? ai : null;
    this.shadow = scene.add.ellipse(state.x, state.y, state.radius * 2.8, 7, 0x000000, 0.35);
    // telegraphs sit above the darkness overlay so they stay visible at night
    this.floor = scene.add.graphics().setDepth(30_001);
    this.puppet = new PuppetRigView(scene, state.typeId).play('idle');
    this.puppet.size = GOD_SIZE;
    this.overlay = scene.add.graphics();
  }

  get id(): string {
    return this.state.id;
  }

  get done(): boolean {
    return this.dying >= DEATH_TIME;
  }

  capturePrevious(): void {
    this.prevX = this.state.x;
    this.prevY = this.state.y;
  }

  flash(): void {
    this.flashUntil = this.scene.time.now + RENDER.hitFlashMs;
  }

  enrage(): void {
    this.flashUntil = this.scene.time.now + RENDER.enrageFlashMs;
  }

  onAttack(kind: EnemyAttackKind | 'release'): void {
    if (kind === 'slash' || kind === 'slam') this.puppet.playOverlay('attack');
  }

  die(): void {
    if (this.dying >= 0) return;
    this.dying = 0;
    this.puppet.play('death', { loop: false, mix: 0.1 });
    this.overlay.clear();
    this.floor.clear();
  }

  render(alpha: number, timeMs: number): void {
    const s = this.state;
    const b = s.boss;
    const dt = this.lastTime < 0 ? 0 : Math.min(0.1, (timeMs - this.lastTime) / 1000);
    this.lastTime = timeMs;
    const p = this.puppet;
    if (this.dying >= 0) {
      this.dying += dt;
      p.flash = null;
      p.update(dt);
      p.render();
      this.shadow.setAlpha(Math.max(0, 1 - this.dying / DEATH_TIME));
      return;
    }
    const x = Phaser.Math.Linear(this.prevX, s.x, alpha);
    const y = Phaser.Math.Linear(this.prevY, s.y, alpha);
    const feetY = y + s.radius;
    const spec = this.spec;
    const m = b?.attack && spec ? spec.moves[b.move] : undefined;
    const moving = Math.hypot(s.vx, s.vy) > 4;

    // --- clip from state
    if (s.action === 'windup' && m) p.pose(SWINGS.has(m.kind) ? 'windup' : 'cast', 1 - s.actionTimer / Math.max(0.01, m.tele), 0.06);
    else if (s.action === 'attack' && m && !SWINGS.has(m.kind)) p.pose('cast', 1, 0.06);
    else if (s.action === 'attack' && m && (m.kind === 'charge' || m.kind === 'pounce')) p.play('walk', { speed: 2.4, mix: 0.05 });
    else p.play(moving ? 'walk' : 'idle', { speed: moving ? 1.3 : 1 });

    // --- telegraphs
    const g = this.overlay.clear().setDepth(feetY + 0.5);
    const fl = this.floor.clear();
    drawMove(m?.kind === 'beam' ? g : fl, s, m, this.grid, timeMs);
    if (m?.kind === 'gaze' && (s.action === 'windup' || s.action === 'attack')) {
      drawEye(g.setDepth(30_002), x, feetY - 62, s.action === 'attack' ? 1 : 0.3, timeMs);
    }

    // --- flying, diving, hiding
    const flying = getEnemy(s.typeId)?.flying === true;
    let lift = flying ? 8 + Math.sin(timeMs * 0.004) * 3 : 0;
    if (m?.kind === 'dive' && s.action === 'attack') {
      const up = b?.step === 0 ? Math.min(1, (b?.timer ?? 0) / m.up) : 1;
      lift = s.hidden ? 40 + 260 * up : lift;
    }
    let a = 1;
    if (s.state === 'spawning') a = Math.min(1, (timeMs - this.spawnedAt) / BOSS_FX.introFadeMs);
    // Amun: only a shimmer while invisible
    if (spec?.invisible && s.veiled && s.action === 'move') a = 0.1 + 0.06 * Math.sin(timeMs * 0.01);
    if (s.hidden) a *= 0.6;

    p.x = x;
    p.y = feetY;
    p.lift = lift;
    p.facing = Math.abs(s.vx) > 6 ? (s.vx < 0 ? -1 : 1) : s.facing;
    p.depth = feetY;
    p.alpha = a;
    const healing = spec?.heal && s.sinceHit >= spec.heal.after && s.hp < s.maxHp;
    p.flash = timeMs < this.flashUntil ? 0xffffff : s.action === 'windup' && Math.floor(timeMs / 90) % 2 === 0 ? 0xffd080 : null;
    p.tint = s.reflecting ? 0xffe9a0 : healing ? 0xb0ffb8 : b?.phase === 2 ? 0xff9a9a : null;
    p.update(dt);
    p.render();
    this.shadow
      .setPosition(x, feetY)
      .setDepth(feetY - 0.7)
      .setAlpha(a * (s.hidden ? 0 : 1))
      .setScale(1 - Math.min(0.5, lift / 120), 1);
  }

  destroy(): void {
    this.puppet.destroy();
    this.shadow.destroy();
    this.overlay.destroy();
    this.floor.destroy();
  }
}
