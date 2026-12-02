import type { BulletKind } from '../types/BulletState';
import type { MarkStyle } from '../types/MarkState';
import type { EnemyConfig } from './enemies';

/**
 * Pyramid Palace (levels 10–15) — docs/GAME_DESIGN.md. NO regular monsters: every room holds ONE
 * mini-boss (helpers only come from its own summons). Original designs based on ancient Egyptian
 * mythology (public domain). Each mini-boss is a list of moves from one shared library, run by
 * systems/ai/pharaohAI.ts; every move starts with a telegraph (`tele`, seconds) unless noted.
 */

/** A shared move. All randomness comes from the world's seeded rng. */
export type PharaohMove =
  /** Leap to a spot near the player (landing circle shown), area hit on landing. */
  | { kind: 'pounce'; tele: number; reach: number; time: number; radius: number; damage: number }
  /** Straight charge along a shown lane; hits the first time it touches. */
  | { kind: 'charge'; tele: number; speed: number; time: number; damage: number }
  /** Aimed fan of bullets, `volleys` times `every` s apart. */
  | { kind: 'fan'; tele: number; count: number; spreadDeg: number; speed: number; damage: number; bullet: BulletKind; volleys: number; every: number }
  /** Rings of bullets with a safe gap of `gap` bullets. */
  | { kind: 'ring'; tele: number; count: number; gap: number; speed: number; damage: number; bullet: BulletKind; rings: number; every: number }
  /** Slow homing bullets (they turn `turn` rad/s toward the nearest player). */
  | { kind: 'homing'; tele: number; count: number; speed: number; turn: number; damage: number; bullet: BulletKind; life: number }
  /** Marks on the floor that go off after `delay` (around / on the player, or anywhere in the room). */
  | { kind: 'traps'; tele: number; count: number; delay: number; radius: number; damage: number; spread: number; style: MarkStyle; root?: number; stagger?: number }
  /** Zones that stay: slow / burn whoever stands inside. */
  | { kind: 'zone'; tele: number; count: number; delay: number; radius: number; life: number; slow: number; dot: number; spread: number; style: MarkStyle }
  /** Straight beam to the wall (warning line during the telegraph), optionally sweeping. */
  | { kind: 'beam'; tele: number; time: number; tickDamage: number; halfWidth: number; sweepDegPerSec: number; spinFull?: boolean }
  /** Calls helpers (at most `max` of its own alive). */
  | { kind: 'summon'; tele: number; id: string; count: number; max: number; line?: boolean }
  /** A glyph portal opens (`tele` s), then it steps through: behind the player / a random spot / close by. */
  | { kind: 'teleport'; tele: number; to: 'behind' | 'random' | 'near'; thrust?: { tele: number; reach: number; radius: number; damage: number } }
  /** Wind in a cone that pushes players away. */
  | { kind: 'gust'; tele: number; coneDeg: number; range: number; push: number; time: number; damage: number }
  /** A hook along a shown line pulls whoever it catches in, then the next move (`then`) starts. */
  | { kind: 'pull'; tele: number; range: number; halfWidth: number; speed: number; then: number }
  /** Close combo: per hit a short wind-up (impact circle shown), then the hit. */
  | { kind: 'melee'; tele: number; hits: number; gap: number; reach: number; radius: number; damage: number; lunge: number }
  /** A serpent sweeps across the room in a shown lane. */
  | { kind: 'lane'; tele: number; halfWidth: number; time: number; damage: number }
  /** Flies out of reach (shadow follows the player), the shadow stops, then it dives. */
  | { kind: 'dive'; tele: number; up: number; track: number; lock: number; radius: number; damage: number }
  /** Fire cone. */
  | { kind: 'breath'; tele: number; coneDeg: number; range: number; damage: number }
  /** Wadjet: eyes glow (`tele`), then she gazes; facing her (aim within ±fov) turns you to stone. */
  | { kind: 'gaze'; tele: number; time: number; fovDeg: number; stone: number }
  /** Ma'at: scales glow (`tele`), then player bullets bounce back for `time` s (swords still work). */
  | { kind: 'reflect'; tele: number; time: number }
  /** Night (Nut) / sandstorm (Set): the room goes dark except a light around each player. */
  | { kind: 'darkness'; tele: number; time: number }
  /** Amistab's armor: a huge slam on a shown spot; the ankh core may open after it. */
  | { kind: 'slam'; tele: number; reach: number; radius: number; damage: number };

export type PharaohMoveKind = PharaohMove['kind'];

/** One mini-boss (or one of Amistab's forms). */
export interface PharaohSpec {
  readonly speed: number;
  /** Preferred distance from the player between moves, px. */
  readonly keep: number;
  /** Rest between moves, random in [min, max] s. */
  readonly rest: readonly [number, number];
  readonly moves: readonly PharaohMove[];
  /** Sekhmet: below `at` of max HP, blood rage: faster (`speed` ×) and shorter rests. */
  readonly rage?: { readonly at: number; readonly speed: number };
  /** Hathor: heals `perSecond` while not hit for `after` s. */
  readonly heal?: { readonly after: number; readonly perSecond: number };
  /** Thoth: once, at `at` of max HP, turns back time `seconds` (heals what he lost since then). */
  readonly rewind?: { readonly at: number; readonly seconds: number };
  /** Osiris: when killed the first time he revives once with this share of max HP. */
  readonly revive?: number;
  /** Amun: invisible (only a shimmer) except during telegraphs and attacks. */
  readonly invisible?: boolean;
  /** Hits never take the last HP (Amistab's scripted level 11 armor). */
  readonly nonLethal?: boolean;
}

/** Ai block for every pyramid mini-boss. */
export interface PharaohAI extends PharaohSpec {
  readonly behaviour: 'pharaoh';
}

const T = 0.6; // standard telegraph
const BOSS_DROPS = { energyMin: 0, energyMax: 0, coinChance: 0, potionChance: 0 } as const;

/** Display name, title (banner, boss bar) and Arabic name. */
export interface PyramidProfile {
  readonly name: string;
  readonly title: string;
  readonly ar: string;
}

function mini(id: string, profile: PyramidProfile, hp: number, ai: Omit<PharaohAI, 'behaviour'>, o: { radius?: number; flying?: boolean } = {}): EnemyConfig & { profile: PyramidProfile } {
  return {
    id,
    name: `${profile.name}, ${profile.title}`,
    profile,
    hp,
    radius: o.radius ?? 9,
    contactDamage: 100,
    flying: o.flying ?? false,
    boss: true,
    drops: BOSS_DROPS,
    spawn: {},
    ai: { behaviour: 'pharaoh', ...ai },
  };
}

// ------------------------------------------------------------------ Level 10: Gate of the Pyramid

export const BASTET = mini('bastet', { name: 'Bastet', title: 'the Cat Guardian', ar: 'باستيت' }, 12000, {
  speed: 60, keep: 60, rest: [0.6, 1.1],
  moves: [
    { kind: 'pounce', tele: 0.5, reach: 120, time: 0.4, radius: 20, damage: 180 },
    { kind: 'pounce', tele: 0.5, reach: 90, time: 0.35, radius: 18, damage: 160 },
    { kind: 'summon', tele: T, id: 'shadow_cat', count: 3, max: 3 },
  ],
});

export const WEPWAWET = mini('wepwawet', { name: 'Wepwawet', title: 'Opener of Ways', ar: 'وبواووت' }, 12500, {
  speed: 55, keep: 70, rest: [0.7, 1.2],
  moves: [
    { kind: 'teleport', tele: 0.7, to: 'behind', thrust: { tele: 0.45, reach: 22, radius: 14, damage: 190 } },
    { kind: 'melee', tele: 0.5, hits: 2, gap: 0.4, reach: 24, radius: 14, damage: 170, lunge: 120 },
    { kind: 'fan', tele: T, count: 3, spreadDeg: 24, speed: 80, damage: 120, bullet: 'arrow', volleys: 2, every: 0.4 },
  ],
});

export const SHU = mini('shu', { name: 'Shu', title: 'God of Air', ar: 'شو' }, 12500, {
  speed: 50, keep: 110, rest: [0.8, 1.3],
  moves: [
    { kind: 'gust', tele: 0.7, coneDeg: 70, range: 140, push: 170, time: 0.45, damage: 80 },
    { kind: 'homing', tele: T, count: 3, speed: 45, turn: 1.4, damage: 150, bullet: 'magic', life: 4.5 },
    { kind: 'fan', tele: T, count: 7, spreadDeg: 70, speed: 75, damage: 110, bullet: 'feather', volleys: 2, every: 0.5 },
  ],
});

export const SESHAT = mini('seshat', { name: 'Seshat', title: 'the Scribe', ar: 'سشات' }, 13000, {
  speed: 45, keep: 100, rest: [0.8, 1.3],
  moves: [
    { kind: 'traps', tele: 0.5, count: 5, delay: 1, radius: 16, damage: 170, spread: 50, style: 'glyph', stagger: 0.15 },
    { kind: 'beam', tele: 0.8, time: 1.2, tickDamage: 50, halfWidth: 5, sweepDegPerSec: 25 },
    { kind: 'traps', tele: 0.5, count: 8, delay: 1, radius: 14, damage: 150, spread: 0, style: 'glyph' },
  ],
});

// ------------------------------------------------------------------ Level 11: Throne Halls

export const WADJET = mini('wadjet', { name: 'Wadjet', title: 'the Cobra Goddess', ar: 'واجيت' }, 15000, {
  speed: 45, keep: 100, rest: [0.9, 1.4],
  moves: [
    { kind: 'gaze', tele: 0.8, time: 1.5, fovDeg: 60, stone: 3 },
    { kind: 'summon', tele: T, id: 'cobra', count: 3, max: 4 },
    { kind: 'fan', tele: T, count: 5, spreadDeg: 50, speed: 75, damage: 120, bullet: 'venom', volleys: 2, every: 0.45 },
  ],
});

export const ANUBIS = mini('anubis', { name: 'Anubis', title: 'Guardian of the Dead', ar: 'أنوبيس' }, 15500, {
  speed: 55, keep: 70, rest: [0.8, 1.2],
  moves: [
    { kind: 'pull', tele: 0.7, range: 150, halfWidth: 7, speed: 220, then: 1 },
    { kind: 'melee', tele: 0.45, hits: 3, gap: 0.35, reach: 22, radius: 15, damage: 170, lunge: 90 },
    { kind: 'summon', tele: T, id: 'mummy', count: 2, max: 2 },
  ],
});

export const NEITH = mini('neith', { name: 'Neith', title: 'the Archer Goddess', ar: 'نيت' }, 15500, {
  speed: 55, keep: 120, rest: [0.7, 1.2],
  moves: [
    { kind: 'fan', tele: T, count: 5, spreadDeg: 40, speed: 85, damage: 130, bullet: 'arrow', volleys: 3, every: 0.35 },
    { kind: 'traps', tele: 0.5, count: 7, delay: 0.9, radius: 12, damage: 150, spread: 60, style: 'arrows', stagger: 0.1 },
    { kind: 'traps', tele: 0.5, count: 1, delay: 0.8, radius: 18, damage: 60, spread: 0, style: 'net', root: 1 },
  ],
});

export const HATHOR = mini('hathor', { name: 'Hathor', title: 'Lady of the Sky', ar: 'حتحور' }, 16000, {
  speed: 60, keep: 100, rest: [0.8, 1.3],
  heal: { after: 3, perSecond: 400 },
  moves: [
    { kind: 'ring', tele: T, count: 24, gap: 4, speed: 60, damage: 130, bullet: 'sound', rings: 3, every: 0.7 },
    { kind: 'fan', tele: T, count: 3, spreadDeg: 30, speed: 80, damage: 120, bullet: 'magic', volleys: 3, every: 0.4 },
    { kind: 'charge', tele: 0.7, speed: 170, time: 0.7, damage: 170 },
  ],
}, { flying: true });

// ------------------------------------------------------------------ Level 12: Lower Tombs

export const SOBEK = mini('sobek', { name: 'Sobek', title: 'Lord of the Nile', ar: 'سوبك' }, 18000, {
  speed: 50, keep: 70, rest: [0.8, 1.3],
  moves: [
    { kind: 'zone', tele: 0.5, count: 3, delay: 0.8, radius: 24, life: 6, slow: 0.4, dot: 0, spread: 60, style: 'water' },
    { kind: 'charge', tele: 0.8, speed: 190, time: 0.8, damage: 200 },
    { kind: 'melee', tele: 0.5, hits: 2, gap: 0.4, reach: 26, radius: 15, damage: 180, lunge: 80 },
  ],
}, { radius: 10 });

export const THOTH = mini('thoth', { name: 'Thoth', title: 'God of Time', ar: 'تحوت' }, 18000, {
  speed: 45, keep: 110, rest: [0.8, 1.3],
  rewind: { at: 0.3, seconds: 3 },
  moves: [
    { kind: 'zone', tele: 0.6, count: 1, delay: 0.7, radius: 44, life: 5, slow: 0.5, dot: 0, spread: 0, style: 'time' },
    { kind: 'homing', tele: T, count: 4, speed: 45, turn: 1.2, damage: 140, bullet: 'magic', life: 4.5 },
    { kind: 'traps', tele: 0.5, count: 6, delay: 1, radius: 14, damage: 150, spread: 55, style: 'glyph', stagger: 0.12 },
  ],
});

export const RED_KING = mini('red_king', { name: 'King of the Red Crown', title: 'Lord of the Lower Kingdom', ar: 'ملك التاج الأحمر' }, 18500, {
  speed: 50, keep: 80, rest: [0.8, 1.3],
  moves: [
    { kind: 'summon', tele: T, id: 'mummy_soldier', count: 4, max: 4, line: true },
    { kind: 'charge', tele: 0.75, speed: 200, time: 0.7, damage: 200 },
    { kind: 'pull', tele: 0.7, range: 140, halfWidth: 7, speed: 220, then: 3 },
    { kind: 'melee', tele: 0.45, hits: 2, gap: 0.4, reach: 24, radius: 15, damage: 180, lunge: 90 },
  ],
});

export const APEP_PRIEST = mini('apep_priest', { name: 'Priest of Apep', title: 'Voice of the Serpent', ar: 'كاهن أبيب' }, 19000, {
  speed: 45, keep: 110, rest: [0.8, 1.3],
  moves: [
    { kind: 'lane', tele: 1, halfWidth: 14, time: 1.1, damage: 220 },
    { kind: 'zone', tele: 0.5, count: 3, delay: 0.7, radius: 16, life: 5, slow: 0, dot: 25, spread: 45, style: 'venom' },
    { kind: 'fan', tele: T, count: 4, spreadDeg: 36, speed: 75, damage: 120, bullet: 'venom', volleys: 2, every: 0.45 },
  ],
});

// ------------------------------------------------------------------ Level 13: Hall of Stars

export const NUT = mini('nut', { name: 'Nut', title: 'Goddess of the Sky', ar: 'نوت' }, 21000, {
  speed: 45, keep: 110, rest: [0.8, 1.3],
  moves: [
    { kind: 'traps', tele: 0.5, count: 9, delay: 1, radius: 14, damage: 170, spread: 0, style: 'star', stagger: 0.12 },
    { kind: 'darkness', tele: 0.8, time: 7 },
    { kind: 'ring', tele: T, count: 20, gap: 4, speed: 55, damage: 130, bullet: 'magic', rings: 2, every: 0.8 },
  ],
});

export const MAAT = mini('maat', { name: "Ma'at", title: 'the Scales of Truth', ar: 'ماعت' }, 21000, {
  speed: 45, keep: 100, rest: [0.8, 1.3],
  moves: [
    { kind: 'reflect', tele: 0.8, time: 2 },
    { kind: 'homing', tele: T, count: 5, speed: 50, turn: 1.3, damage: 140, bullet: 'feather', life: 4.5 },
    { kind: 'fan', tele: T, count: 7, spreadDeg: 80, speed: 75, damage: 120, bullet: 'feather', volleys: 2, every: 0.5 },
  ],
});

export const SET = mini('set', { name: 'Set', title: 'God of Chaos', ar: 'ست' }, 21500, {
  speed: 55, keep: 90, rest: [0.7, 1.2],
  moves: [
    { kind: 'darkness', tele: 0.8, time: 6 },
    { kind: 'teleport', tele: 0.7, to: 'random' },
    { kind: 'summon', tele: T, id: 'sand_devil', count: 2, max: 3 },
    { kind: 'melee', tele: 0.5, hits: 2, gap: 0.4, reach: 24, radius: 15, damage: 190, lunge: 100 },
  ],
});

export const SEKHMET = mini('sekhmet', { name: 'Sekhmet', title: 'Lioness of War', ar: 'سخمت' }, 22000, {
  speed: 60, keep: 70, rest: [0.7, 1.1],
  rage: { at: 0.5, speed: 1.25 },
  moves: [
    { kind: 'breath', tele: 0.6, coneDeg: 60, range: 80, damage: 190 },
    { kind: 'pounce', tele: 0.5, reach: 120, time: 0.4, radius: 20, damage: 200 },
    { kind: 'melee', tele: 0.45, hits: 2, gap: 0.35, reach: 22, radius: 15, damage: 180, lunge: 110 },
  ],
}, { radius: 10 });

// ------------------------------------------------------------------ Level 14: Summit Sanctum

export const HORUS = mini('horus', { name: 'Horus', title: 'the Falcon King', ar: 'حورس' }, 24000, {
  speed: 60, keep: 100, rest: [0.7, 1.2],
  moves: [
    { kind: 'dive', tele: 0.4, up: 0.5, track: 1.4, lock: 0.6, radius: 22, damage: 220 },
    { kind: 'beam', tele: 0.8, time: 0.9, tickDamage: 60, halfWidth: 5, sweepDegPerSec: 0 },
    { kind: 'melee', tele: 0.5, hits: 3, gap: 0.35, reach: 26, radius: 14, damage: 180, lunge: 120 },
  ],
}, { flying: true });

export const RA = mini('ra', { name: 'Ra', title: 'the Sun King', ar: 'رع' }, 25000, {
  speed: 45, keep: 100, rest: [0.8, 1.3],
  moves: [
    { kind: 'beam', tele: 1, time: 4, tickDamage: 55, halfWidth: 6, sweepDegPerSec: 75, spinFull: true },
    { kind: 'ring', tele: T, count: 28, gap: 5, speed: 60, damage: 140, bullet: 'orb', rings: 2, every: 0.7 },
    { kind: 'gust', tele: 0.7, coneDeg: 80, range: 130, push: 160, time: 0.45, damage: 100 },
  ],
}, { flying: true, radius: 10 });

export const OSIRIS = mini('osiris', { name: 'Osiris', title: 'Lord of the Dead', ar: 'أوزوريس' }, 25500, {
  speed: 40, keep: 100, rest: [0.8, 1.3],
  revive: 0.3,
  moves: [
    { kind: 'summon', tele: T, id: 'scarab_swarm', count: 4, max: 6 },
    { kind: 'summon', tele: T, id: 'mummy', count: 2, max: 3 },
    { kind: 'homing', tele: T, count: 4, speed: 45, turn: 1.2, damage: 150, bullet: 'magic', life: 4.5 },
    { kind: 'traps', tele: 0.5, count: 5, delay: 1, radius: 16, damage: 160, spread: 50, style: 'glyph', stagger: 0.12 },
  ],
});

export const AMUN = mini('amun', { name: 'Amun', title: 'the Hidden One', ar: 'آمون' }, 26000, {
  speed: 60, keep: 90, rest: [0.9, 1.4],
  invisible: true,
  moves: [
    { kind: 'melee', tele: 0.5, hits: 3, gap: 0.35, reach: 24, radius: 15, damage: 190, lunge: 110 },
    { kind: 'teleport', tele: 0.7, to: 'behind', thrust: { tele: 0.5, reach: 22, radius: 15, damage: 200 } },
    { kind: 'fan', tele: 0.5, count: 9, spreadDeg: 100, speed: 75, damage: 130, bullet: 'magic', volleys: 2, every: 0.5 },
  ],
});

// ------------------------------------------------------------------ helpers (summons only)

const HELPER_DROPS = { energyMin: 0, energyMax: 1, coinChance: 0.2, potionChance: 0 } as const;

function helper(id: string, name: string, hp: number, ai: EnemyConfig['ai'], radius = 6, contact = 100): EnemyConfig {
  return { id, name, hp, radius, contactDamage: contact, flying: false, drops: HELPER_DROPS, spawn: {}, ai };
}

export const PYRAMID_HELPERS: readonly EnemyConfig[] = [
  helper('shadow_cat', 'Shadow Cat', 600, { behaviour: 'hopper', hopInterval: 0.9, hopWindup: 0.45, hopDuration: 0.3, hopSpeed: 120 }, 6),
  helper('cobra', 'Cobra', 500, {
    behaviour: 'shooter', speed: 25, preferredDistance: 80, distanceTolerance: 10, fireInterval: 1.8, windup: 0.5,
    bulletSpeed: 70, bulletDamage: 100, bulletKind: 'venom', range: 180,
  }, 6, 0),
  helper('mummy', 'Mummy', 900, { behaviour: 'roller', speed: 28 }, 7),
  helper('mummy_soldier', 'Mummy Soldier', 1200, { behaviour: 'roller', speed: 22 }, 7),
  helper('scarab_swarm', 'Scarab Swarm', 300, { behaviour: 'roller', speed: 60 }, 5, 80),
  helper('sand_devil', 'Sand Devil', 500, { behaviour: 'bouncer', speed: 55 }, 7),
];

export const PYRAMID_BOSSES = [
  BASTET, WEPWAWET, SHU, SESHAT,
  WADJET, ANUBIS, NEITH, HATHOR,
  SOBEK, THOTH, RED_KING, APEP_PRIEST,
  NUT, MAAT, SET, SEKHMET,
  HORUS, RA, OSIRIS, AMUN,
] as const;

export const PYRAMID_ENEMIES: readonly EnemyConfig[] = [...PYRAMID_BOSSES, ...PYRAMID_HELPERS];

/** Seconds a mini-boss shows its intro (frozen, harmless) when its room locks. */
export const MINI_INTRO = 1.2;
