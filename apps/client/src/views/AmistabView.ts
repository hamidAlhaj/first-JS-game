import Phaser from 'phaser';
import { AMISTAB, AMISTAB_FORM as F, BOSS_FX, RENDER, getEnemy } from '@alaa/shared';
import type { EnemyAttackKind, EnemyState, PharaohSpec, TileGrid } from '@alaa/shared';
import { PuppetRigView } from '../rig/PuppetRigView';
import type { EnemyLikeView } from './EnemyLikeView';
import { drawMove } from './PharaohView';

const DEATH_TIME = 2.2;
/** The armor towers over everything (its rig is already ~3× Alaa; this adds a little more). */
const ARMOR_SIZE = 1.6;
const HUMAN_SIZE = 1.05;

/**
 * Amistab (config/amistab.ts): the anime-style sorcerer-king and his GOLDEN ARMOR war-mech.
 * Two puppets, one shown per form; the armor assembles around him ('arm') and, on level 15,
 * breaks apart ('break'). The ankh core opens (cyan) while it can be damaged.
 */
export class AmistabView implements EnemyLikeView {
  private readonly human: PuppetRigView;
  private readonly armor: PuppetRigView;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly overlay: Phaser.GameObjects.Graphics;
  private readonly floor: Phaser.GameObjects.Graphics;
  private readonly final: boolean;
  private prevX: number;
  private prevY: number;
  private flashUntil = 0;
  private lastTime = -1;
  private dying = -1;
  private lastForm = -1;
  private readonly spawnedAt: number;
  /** Set by GameScene during the level 11 cutscene (he raises his hand to stop the crowd). */
  pose: 'raise' | 'laugh' | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly state: EnemyState,
    private readonly grid: TileGrid,
  ) {
    this.prevX = state.x;
    this.prevY = state.y;
    this.spawnedAt = scene.time.now;
    const ai = getEnemy(state.typeId)?.ai;
    this.final = ai?.behaviour === 'amistab' && ai.script === 'final';
    this.shadow = scene.add.ellipse(state.x, state.y, 20, 7, 0x000000, 0.4);
    this.floor = scene.add.graphics().setDepth(30_001);
    this.human = new PuppetRigView(scene, 'amistab_human').play('idle');
    this.human.size = HUMAN_SIZE;
    this.armor = new PuppetRigView(scene, 'amistab_armor').play('idle');
    this.armor.size = ARMOR_SIZE;
    this.armor.setVisible(false);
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
    if (kind !== 'slash' && kind !== 'slam') return;
    if (this.armored) this.armor.playOverlay(this.state.boss?.attack === 'slam' ? 'slam' : 'attack');
    else this.human.playOverlay('attack');
  }

  die(): void {
    if (this.dying >= 0) return;
    this.dying = 0;
    this.human.play('death', { loop: false, mix: 0.1 });
    this.overlay.clear();
    this.floor.clear();
  }

  private get armored(): boolean {
    const f = this.state.boss?.form ?? 0;
    return f === F.armorScripted || f === F.done || f === F.armor || f === F.breaking || (f === F.arming && (this.state.boss?.timer ?? 0) > AMISTAB.armTime * 0.35);
  }

  /** The current move list (for telegraphs and clips). */
  private spec(): PharaohSpec {
    const f = this.state.boss?.form ?? 0;
    if (f === F.duel) return AMISTAB.duel;
    if (this.armored) return AMISTAB.armor;
    return this.final ? AMISTAB.humanFinal : AMISTAB.human;
  }

  render(alpha: number, timeMs: number): void {
    const s = this.state;
    const b = s.boss;
    const dt = this.lastTime < 0 ? 0 : Math.min(0.1, (timeMs - this.lastTime) / 1000);
    this.lastTime = timeMs;
    if (this.dying >= 0) {
      this.dying += dt;
      this.human.flash = null;
      this.human.update(dt);
      this.human.render();
      this.armor.setVisible(false);
      this.shadow.setAlpha(Math.max(0, 1 - this.dying / DEATH_TIME));
      return;
    }
    const x = Phaser.Math.Linear(this.prevX, s.x, alpha);
    const y = Phaser.Math.Linear(this.prevY, s.y, alpha);
    const feetY = y + s.radius;
    const form = b?.form ?? 0;
    const armored = this.armored;
    const spec = this.spec();
    const m = b?.attack && form !== F.armorScripted ? spec.moves[b.move] : b?.attack ? (b.step >= 100 ? undefined : spec.moves[b.move]) : undefined;
    const p = armored ? this.armor : this.human;
    const other = armored ? this.human : this.armor;
    other.setVisible(false);
    p.setVisible(true);
    const moving = Math.hypot(s.vx, s.vy) > 4;

    if (form !== this.lastForm) {
      if (form === F.arming) this.human.play('cast', { loop: false });
      if (armored && (this.lastForm === F.arming || this.lastForm === F.human)) this.armor.play('arm', { loop: false, mix: 0 });
      if (form === F.breaking) this.armor.play('break', { loop: false, mix: 0.05 });
      if (form === F.duel) this.human.play('idle', { mix: 0 });
      this.lastForm = form;
    }

    // --- clip from state
    const busy = (p === this.armor && (p.current === 'arm' || p.current === 'break') && !p.finished) || form === F.breaking;
    if (!busy) {
      if (this.pose === 'raise') p.play('raise', { loop: false });
      else if (form === F.choice || this.pose === 'laugh') p.play('laugh');
      else if (form === F.arming) p.play('cast', { loop: false });
      else if (b?.step === 100 || (s.action === 'windup' && b?.attack === 'slam')) p.pose(armored ? 'slam_windup' : 'windup', s.action === 'windup' ? Phaser.Math.Clamp(1 - s.actionTimer / Math.max(0.01, m?.tele ?? 1), 0, 1) : Math.min(1, (b?.timer ?? 0) / AMISTAB.finalSlam.tele), 0.06);
      else if (s.action === 'windup' && m) p.pose(m.kind === 'homing' || m.kind === 'fan' || m.kind === 'ring' ? 'cast' : 'windup', 1 - s.actionTimer / Math.max(0.01, m.tele), 0.06);
      else if (s.action === 'attack' && m && (m.kind === 'homing' || m.kind === 'fan' || m.kind === 'ring')) p.pose('cast', 1, 0.06);
      else p.play(moving ? 'walk' : 'idle', { speed: moving ? 1.2 : 1 });
    }
    if (armored) this.armor.setSlot('core', form === F.armor && s.auxTimer > 0 ? 'core_open' : 'core_closed');

    // --- telegraphs
    const g = this.overlay.clear().setDepth(feetY + 0.5);
    const fl = this.floor.clear();
    drawMove(fl, s, m, this.grid, timeMs);
    if (form === F.armor && s.auxTimer > 0) {
      // the open core: a pulsing cyan target on his chest
      const c = this.armor.bonePosition('torso');
      g.setDepth(20_000);
      g.lineStyle(1.2, 0x38f0ff, 0.6 + 0.4 * Math.sin(timeMs * 0.03)).strokeCircle(c.x, c.y - 10, 7 + 2 * Math.sin(timeMs * 0.02));
    }

    let a = 1;
    if (s.state === 'spawning') a = Math.min(1, (timeMs - this.spawnedAt) / BOSS_FX.introFadeMs);
    p.x = x;
    p.y = feetY;
    p.facing = Math.abs(s.vx) > 6 ? (s.vx < 0 ? -1 : 1) : s.facing;
    p.depth = feetY;
    p.alpha = a;
    p.flash = timeMs < this.flashUntil ? (s.immune ? 0xffe07a : 0xffffff) : s.action === 'windup' && Math.floor(timeMs / 90) % 2 === 0 ? 0x9a4aff : null;
    p.tint = null;
    p.update(dt);
    p.render();
    this.shadow.setPosition(x, feetY).setDepth(feetY - 0.7).setAlpha(a).setSize(s.radius * 2.8, armored ? 14 : 7);
  }

  destroy(): void {
    this.human.destroy();
    this.armor.destroy();
    this.shadow.destroy();
    this.overlay.destroy();
    this.floor.destroy();
  }
}
