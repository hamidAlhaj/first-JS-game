import { ENEMY_SPAWN_TIME, ELITE } from '../config/enemies';
import type { EnemyConfig } from '../config/enemies';
import type { EntityState } from './EntityState';
import type { PharaohMoveKind } from '../config/pyramid';

/** spawning → alive → dead. Spawning enemies are untargetable and harmless. */
export type EnemyLifeState = 'spawning' | 'alive' | 'dead';

/** What the AI is doing right now (renderers use it for telegraphs). */
export type EnemyAction = 'idle' | 'move' | 'windup' | 'attack' | 'cooldown';

/** Serializable enemy state. */
export interface EnemyState extends EntityState {
  typeId: string;
  hp: number;
  maxHp: number;
  radius: number;
  state: EnemyLifeState;
  elite: boolean;
  /** Seconds left in the spawn effect. */
  spawnTimer: number;

  /** Desired velocity chosen by the AI this step, px/s. */
  moveX: number;
  moveY: number;
  /** Knockback velocity, decays over time, px/s. */
  kbX: number;
  kbY: number;
  /** Actual movement last step (for animation), px/s. */
  vx: number;
  vy: number;
  facing: 1 | -1;
  /** Aim / heading in radians (beetle armor direction, drone laser, fans). */
  aimAngle: number;

  action: EnemyAction;
  /** Seconds left in the current action. */
  actionTimer: number;
  /** Seconds until the next attack may start. */
  attackTimer: number;
  /** Generic per-behaviour timer (bat wobble, wisp drift change...). */
  auxTimer: number;
  targetId: string | null;
  /** Attacks performed so far (patterns that alternate). */
  attackCount: number;
  enraged: boolean;
  /** Seconds of stun left (Golden Surge, step 6). */
  stunTimer: number;
  /** Seconds until this enemy may deal contact damage again (fairness rule). */
  contactTimer: number;
  /** Buried / hidden (Dirt Mound mine): cannot be hit, targeted or touched, and does not hold a room shut. */
  hidden: boolean;
  /** Behind a frost shield (Frost Acolyte while his guardians live): cannot be hit or targeted. */
  shielded: boolean;
  /** Snowman lob in flight: landing point and seconds until impact (0 = none). */
  lobX: number;
  lobY: number;
  lobTimer: number;
  /** Hits do nothing ("IMMUNE"): Amistab's golden armor. */
  immune: boolean;
  /** Auto-aim ignores it (Wadjet while her eyes glow, Amun while invisible). It can still be hit. */
  veiled: boolean;
  /** Damage stops at 1 HP; the AI decides what happens (Osiris revives, Amistab changes form). */
  undying: boolean;
  /** Player bullets bounce back (Ma'at's Judgment). */
  reflecting: boolean;
  /** Seconds since it was last damaged (Hathor heals when left alone). */
  sinceHit: number;
  /** Wave monsters walk in from a door / opening at the room edge while `spawning`: they move by moveX/moveY. */
  entering: boolean;
  /** Where it came in (renderers draw the dark opening there). */
  entryX: number;
  entryY: number;
  /** Enemy that spawned this one (Furnace Bot → Cinder Drop), or null. */
  ownerId: string | null;
  /** Boss-only state machine data (null for normal enemies). */
  boss: BossRuntime | null;
}

/** Gravemaw: slam, spray, spiral, charge. Banana Ape: punch, pound, draw (phase change), swing. Frost Acolyte: flee, caught. */
export type BossAttack =
  | 'slam' | 'spray' | 'spiral' | 'charge' | 'punch' | 'pound' | 'draw' | 'swing' | 'flee' | 'caught'
  | 'zigzag' | 'pounce' | 'circle' | 'feint' | 'bite' | 'breath' | 'howl'
  | PharaohMoveKind;

/** Serializable boss state (Gravemaw, Banana Ape). */
export interface BossRuntime {
  phase: 1 | 2;
  attack: BossAttack | null;
  lastAttack: BossAttack | null;
  /** Per-attack counters/timers (bullets fired, sub-step clock). */
  step: number;
  timer: number;
  /** Locked target point (slam impact) and direction (spray sweep, charge). */
  targetX: number;
  targetY: number;
  angle: number;
  /** Set when a Charge ended against a wall (stunned damage window). */
  hitWall: boolean;
  /** Multi-stage bosses (Frost Acolyte): current stage, see config/acolyte.ts. */
  stage: number;
  /** Flee route as flat [x0, y0, x1, y1, ...] waypoints (Frost Acolyte). */
  path: number[];
  /** Pyramid mini-bosses: index of the current move in the boss's move list. */
  move: number;
  /** Amistab: current form (config/amistab.ts → AMISTAB_FORM). */
  form: number;
  /** Thoth: HP samples, oldest first (rewind). */
  log: number[];
  /** One-time special already used (Thoth's rewind, Osiris's revival). */
  used: boolean;
}

export interface EnemySpawnOptions {
  hpMultiplier?: number;
  elite?: boolean;
  /** Skip the spawn effect (e.g. mini slimes from a split). */
  instant?: boolean;
}

export function createEnemyState(
  id: string,
  config: EnemyConfig,
  x: number,
  y: number,
  options: EnemySpawnOptions = {},
): EnemyState {
  const elite = options.elite ?? false;
  const hp = Math.max(1, Math.round(config.hp * (options.hpMultiplier ?? 1) * (elite ? ELITE.hpMultiplier : 1)));
  const instant = (options.instant ?? false) || config.ai.behaviour === 'mine';
  return {
    id,
    typeId: config.id,
    x,
    y,
    hp,
    maxHp: hp,
    radius: config.radius,
    state: instant ? 'alive' : 'spawning',
    elite,
    spawnTimer: instant ? 0 : ENEMY_SPAWN_TIME,
    moveX: 0,
    moveY: 0,
    kbX: 0,
    kbY: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    aimAngle: 0,
    action: 'idle',
    actionTimer: 0,
    // stagger first attacks so a wave doesn't fire in sync
    attackTimer: 0.8 + (hashId(id) % 100) / 100,
    auxTimer: 0,
    targetId: null,
    attackCount: 0,
    enraged: false,
    stunTimer: 0,
    contactTimer: 0,
    hidden: config.ai.behaviour === 'mine',
    shielded: false,
    lobX: 0,
    lobY: 0,
    lobTimer: 0,
    immune: false,
    veiled: false,
    undying: false,
    reflecting: false,
    sinceHit: 0,
    entering: false,
    entryX: 0,
    entryY: 0,
    ownerId: null,
    boss: config.boss
      ? { phase: 1, attack: null, lastAttack: null, step: 0, timer: 0, targetX: x, targetY: y, angle: 0, hitWall: false, stage: 0, path: [], move: 0, form: 0, log: [], used: false }
      : null,
  };
}

/** Small deterministic hash so the stagger is the same on every machine. */
function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

/** Can be hit, targeted and auto-aimed at (alive and not buried). */
export function isHittable(e: EnemyState): boolean {
  return e.state === 'alive' && !e.hidden && !e.shielded;
}
