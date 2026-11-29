/**
 * Presentation numbers (no gameplay effect). Logic positions are on the ground plane
 * (feet); these lift things visually so they appear at hand / chest height.
 */
export const RENDER = {
  /** Bullets are drawn this many px above their logic position. */
  bulletLift: 7,
  /** Held weapon pivot, relative to the player's logic position. */
  weaponHoldX: 2,
  weaponHoldY: -7,
  /** Muzzle flash lifetime, ms. */
  muzzleFlashMs: 60,
  /** Sword slash arc fade, ms. */
  slashFadeMs: 140,
  /** Invulnerability blink period, ms. */
  blinkPeriodMs: 80,
  /** Enemy hit flash, ms. */
  hitFlashMs: 80,
  /** Floating damage numbers. */
  damageNumberRisePx: 14,
  damageNumberMs: 600,
  damageNumberPool: 32,
  /** Short spark when a bullet hits a wall or is cut. */
  sparkMs: 120,
  sparkPool: 32,

  /** Enemy fake animation (until real frames exist). */
  enemyBobPx: 1.5,
  enemyBobSpeed: 0.018,
  enemyTiltDeg: 4,
  /** Flying enemies hover this high above their shadow, with a gentle bob. */
  flyLift: 6,
  flyBobPx: 1.5,
  /** Squash/stretch when an enemy attacks. */
  squashMs: 180,
  squashAmount: 0.28,
  /** Anticipation squash while winding up. */
  windupSquash: 0.12,
  enrageFlashMs: 260,
  /** Death pop: scale up and fade. */
  deathPopMs: 200,
  deathPopScale: 1.6,
  deathParticles: 8,
  deathPool: 12,
  laserMs: 160,
  eliteTint: 0xff9c9c,
  eliteScale: 1.15,
  pickupBobPx: 1,
  pickupPool: 64,
} as const;

/** Golden Surge visuals. */
export const SURGE_FX = {
  /** Lightning is drawn this high above the ground (body height). */
  lift: 8,
  trailLifeMs: 260,
  boltLifeMs: 300,
  /** Jagged segment length and sideways jitter, px. */
  segment: 6,
  jitter: 3,
  /** Re-jag the bolts this often for flicker, ms. */
  flickerMs: 45,
  ghostEveryTicks: 2,
  ghostLifeMs: 220,
  ghostPool: 8,
  /** Gold tint on Alaa while dashing. */
  dashTint: 0xffe08a,
  stunSparks: 3,
} as const;

/** Gravemaw visuals (fake animation until real frames exist). */
export const BOSS_FX = {
  /** Heavy, slow walk bob (px) and step rate. */
  walkBobPx: 2.5,
  walkBobSpeed: 0.009,
  walkTiltDeg: 2,
  /** Chain Slam: rise this much (px) and stretch while winding up, then squash on impact. */
  slamRaisePx: 6,
  slamStretch: 0.14,
  slamSquash: 0.22,
  slamSquashMs: 220,
  /** Glow pulse (crimson, additive). Phase 2 is brighter and faster. */
  glowColor: 0xff2a2a,
  glowAlpha: [0.18, 0.42] as const,
  glowPulse: [0.004, 0.009] as const,
  glowRadius: 26,
  telegraphRed: 0xff2e2e,
  telegraphOrange: 0xff9f1c,
  introFadeMs: 900,
  explosionMs: 700,
  explosionRadius: 60,
} as const;

/** Pooled square particles (hit sparks, debris, dust). */
export const PARTICLES = {
  poolSize: 256,
  drag: 5,
  gravity: 260,
} as const;

/** Game feel (client only; presentation, no effect on the simulation's results). */
export const JUICE = {
  /** Freeze the action briefly when the sword connects / kills (ms). */
  hitStopMs: 55,
  hitStopKillMs: 85,
  /** Footstep dust every this many px walked. */
  footstepEveryPx: 14,
  /** Camera shake: duration ms, intensity. */
  shakeHurt: [140, 0.006] as const,
  shakeShield: [80, 0.003] as const,
  shakeEliteKill: [120, 0.004] as const,
  shakeSwordHit: [50, 0.0015] as const,
} as const;

/** Minimap (top-right): one layout cell = `cell` px, rooms drawn `room` px square. */
export const MINIMAP = {
  right: 474,
  top: 6,
  cell: 9,
  room: 6,
  pad: 2,
  blinkMs: 400,
} as const;

/** Centre-screen banners (level intro, waves, room cleared). */
export const BANNER = {
  y: 52,
  holdMs: 1100,
  fadeMs: 300,
} as const;

/** HUD layout (480x270 screen px). */
export const HUD = {
  x: 6,
  y: 6,
  barWidth: 64,
  barHeight: 7,
  barGap: 3,
  coinX: 474,
  coinY: 8,
  /** Desktop weapon slot box (bottom-right). */
  weaponSlotX: 448,
  weaponSlotY: 240,
  weaponSlotSize: 30,
} as const;
