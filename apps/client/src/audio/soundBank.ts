import { noteHz } from './Synth';
import type { JingleParams, SfxParams } from './Synth';

/**
 * Every sound effect the game plays, as synth parameters (placeholders).
 * To use a real file later: give the entry a `file` path (public/assets/audio/...) — AudioSystem
 * loads files first and only synthesizes entries without one.
 */
export const SoundKeys = {
  Shoot: 'shoot',
  Swing: 'swing',
  SwordHit: 'sword_hit',
  EnemyHit: 'enemy_hit',
  EnemyDie: 'enemy_die',
  ArmorBlock: 'armor_block',
  BulletCut: 'bullet_cut',
  EnemyShoot: 'enemy_shoot',
  Laser: 'laser',
  PlayerHurt: 'player_hurt',
  ShieldHit: 'shield_hit',
  PlayerDie: 'player_die',
  Coin: 'coin',
  Energy: 'energy',
  Potion: 'potion',
  Chest: 'chest',
  DoorClose: 'door_close',
  DoorOpen: 'door_open',
  WaveStart: 'wave_start',
  RoomClear: 'room_clear',
  Skill: 'skill',
  Chain: 'chain',
  Swap: 'swap',
  Spawn: 'spawn',
  BossRoar: 'boss_roar',
  BossSlam: 'boss_slam',
  BossPhase: 'boss_phase',
  Explosion: 'explosion',
  Portal: 'portal',
  Victory: 'victory',
  GameOver: 'game_over',
  UiClick: 'ui_click',
  Lava: 'lava',
} as const;

export type SoundKey = (typeof SoundKeys)[keyof typeof SoundKeys];

export interface SoundEntry {
  /** Optional real audio file (relative to public/assets/). */
  file?: string;
  sfx?: SfxParams;
  jingle?: JingleParams;
  /** Default playback volume 0..1 (multiplied by the Sound setting). */
  volume: number;
  /** Don't replay faster than this (ms) — avoids walls of sound with many bullets. */
  minGapMs: number;
  /** Random pitch variation (± fraction) so repeats don't sound robotic. */
  pitchJitter?: number;
}

const C5 = noteHz(3);
const E5 = noteHz(7);
const G5 = noteHz(10);
const C6 = noteHz(15);

export const SOUND_BANK: Readonly<Record<SoundKey, SoundEntry>> = {
  shoot: { sfx: { wave: 'square', freq: 880, freqEnd: 220, duration: 0.08, duty: 0.3, decayPower: 2, volume: 0.35 }, volume: 0.5, minGapMs: 40, pitchJitter: 0.06 },
  swing: { sfx: { wave: 'noise', freq: 2400, freqEnd: 600, duration: 0.12, decayPower: 1.5, lowpass: 0.5, volume: 0.4 }, volume: 0.6, minGapMs: 60, pitchJitter: 0.08 },
  sword_hit: { sfx: { wave: 'noise', freq: 900, freqEnd: 150, duration: 0.1, decayPower: 2, crush: 6, volume: 0.6 }, volume: 0.8, minGapMs: 40, pitchJitter: 0.05 },
  enemy_hit: { sfx: { wave: 'square', freq: 320, freqEnd: 120, duration: 0.06, duty: 0.5, decayPower: 2, volume: 0.3 }, volume: 0.45, minGapMs: 35, pitchJitter: 0.1 },
  enemy_die: { sfx: { wave: 'noise', freq: 600, freqEnd: 60, duration: 0.25, decayPower: 1.6, crush: 8, volume: 0.5 }, volume: 0.6, minGapMs: 50, pitchJitter: 0.1 },
  armor_block: { sfx: { wave: 'square', freq: 1400, freqEnd: 1100, duration: 0.07, duty: 0.15, decayPower: 2.5, volume: 0.3 }, volume: 0.5, minGapMs: 50 },
  bullet_cut: { sfx: { wave: 'triangle', freq: 1800, freqEnd: 2600, duration: 0.06, decayPower: 2, volume: 0.35 }, volume: 0.5, minGapMs: 30, pitchJitter: 0.1 },
  enemy_shoot: { sfx: { wave: 'square', freq: 520, freqEnd: 300, duration: 0.08, duty: 0.5, decayPower: 2, volume: 0.2 }, volume: 0.3, minGapMs: 70, pitchJitter: 0.1 },
  laser: { sfx: { wave: 'saw', freq: 1400, freqEnd: 300, duration: 0.25, decayPower: 1.2, vibrato: 0.05, vibratoSpeed: 40, volume: 0.3 }, volume: 0.5, minGapMs: 100 },
  player_hurt: { sfx: { wave: 'square', freq: 260, freqEnd: 70, duration: 0.22, duty: 0.4, decayPower: 1.2, crush: 6, volume: 0.5 }, volume: 0.8, minGapMs: 100 },
  shield_hit: { sfx: { wave: 'triangle', freq: 700, freqEnd: 350, duration: 0.15, decayPower: 1.5, vibrato: 0.08, vibratoSpeed: 30, volume: 0.45 }, volume: 0.7, minGapMs: 100 },
  player_die: { sfx: { wave: 'square', freq: 400, freqEnd: 50, duration: 0.8, duty: 0.5, decayPower: 1, vibrato: 0.04, vibratoSpeed: 8, volume: 0.5 }, volume: 0.8, minGapMs: 500 },
  coin: { sfx: { wave: 'square', freq: 990, duration: 0.14, duty: 0.25, decayPower: 1.2, arpMul: 1.5, arpAt: 0.05, volume: 0.25 }, volume: 0.45, minGapMs: 45 },
  energy: { sfx: { wave: 'sine', freq: 600, freqEnd: 1300, duration: 0.09, decayPower: 1.5, volume: 0.3 }, volume: 0.35, minGapMs: 40, pitchJitter: 0.08 },
  potion: { sfx: { wave: 'triangle', freq: 400, freqEnd: 900, duration: 0.35, decayPower: 1, vibrato: 0.06, vibratoSpeed: 12, volume: 0.45 }, volume: 0.7, minGapMs: 200 },
  chest: { jingle: { wave: 'square', notes: [C5, E5, G5, C6], noteLength: 0.07, volume: 0.3, duty: 0.25 }, volume: 0.6, minGapMs: 300 },
  door_close: { sfx: { wave: 'noise', freq: 220, freqEnd: 60, duration: 0.3, decayPower: 1.2, lowpass: 0.25, crush: 4, volume: 0.6 }, volume: 0.8, minGapMs: 200 },
  door_open: { sfx: { wave: 'noise', freq: 120, freqEnd: 400, duration: 0.3, decayPower: 1.2, lowpass: 0.3, volume: 0.5 }, volume: 0.7, minGapMs: 200 },
  wave_start: { sfx: { wave: 'saw', freq: 220, freqEnd: 330, duration: 0.25, decayPower: 1, lowpass: 0.4, repeat: 2, repeatGap: 0.05, volume: 0.35 }, volume: 0.6, minGapMs: 300 },
  // room-clear jingle: rising major arpeggio
  room_clear: { jingle: { wave: 'square', notes: [C5, E5, G5, C6, G5, C6], noteLength: 0.08, volume: 0.28, duty: 0.5 }, volume: 0.7, minGapMs: 500 },
  skill: { sfx: { wave: 'saw', freq: 300, freqEnd: 1600, duration: 0.18, decayPower: 1, vibrato: 0.1, vibratoSpeed: 50, volume: 0.35 }, volume: 0.7, minGapMs: 150 },
  chain: { sfx: { wave: 'noise', freq: 4000, freqEnd: 1500, duration: 0.3, decayPower: 1.3, crush: 5, repeat: 3, repeatGap: 0.02, volume: 0.35 }, volume: 0.6, minGapMs: 150 },
  swap: { sfx: { wave: 'square', freq: 600, duration: 0.05, duty: 0.5, arpMul: 1.33, arpAt: 0.025, volume: 0.25 }, volume: 0.4, minGapMs: 80 },
  spawn: { sfx: { wave: 'sine', freq: 200, freqEnd: 700, duration: 0.3, decayPower: 0.8, vibrato: 0.1, vibratoSpeed: 20, volume: 0.25 }, volume: 0.3, minGapMs: 120 },
  boss_roar: { sfx: { wave: 'saw', freq: 110, freqEnd: 55, duration: 1.1, decayPower: 0.8, vibrato: 0.08, vibratoSpeed: 9, lowpass: 0.35, volume: 0.6 }, volume: 0.9, minGapMs: 1000 },
  boss_slam: { sfx: { wave: 'noise', freq: 180, freqEnd: 40, duration: 0.45, decayPower: 1.4, lowpass: 0.3, crush: 4, volume: 0.8 }, volume: 1, minGapMs: 200 },
  boss_phase: { sfx: { wave: 'saw', freq: 90, freqEnd: 180, duration: 0.9, decayPower: 0.7, vibrato: 0.12, vibratoSpeed: 14, lowpass: 0.4, volume: 0.6 }, volume: 0.9, minGapMs: 1000 },
  explosion: { sfx: { wave: 'noise', freq: 300, freqEnd: 30, duration: 1.2, decayPower: 1.1, lowpass: 0.35, crush: 6, volume: 0.9 }, volume: 1, minGapMs: 500 },
  portal: { sfx: { wave: 'sine', freq: 300, freqEnd: 1200, duration: 0.6, decayPower: 0.8, vibrato: 0.15, vibratoSpeed: 10, volume: 0.4 }, volume: 0.7, minGapMs: 500 },
  victory: { jingle: { wave: 'square', notes: [C5, C5, G5, G5, C6, 0, G5, C6], noteLength: 0.12, volume: 0.3, duty: 0.5 }, volume: 0.8, minGapMs: 1000 },
  game_over: { jingle: { wave: 'triangle', notes: [noteHz(-2), noteHz(-5), noteHz(-9), noteHz(-14)], noteLength: 0.2, volume: 0.4 }, volume: 0.8, minGapMs: 1000 },
  ui_click: { sfx: { wave: 'square', freq: 1000, duration: 0.03, duty: 0.5, decayPower: 2, volume: 0.25 }, volume: 0.4, minGapMs: 40 },
  lava: { sfx: { wave: 'noise', freq: 500, freqEnd: 200, duration: 0.2, decayPower: 1, lowpass: 0.4, volume: 0.4 }, volume: 0.6, minGapMs: 300 },
};
