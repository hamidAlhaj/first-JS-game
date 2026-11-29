import type { Wave } from './Synth';

/**
 * Placeholder chiptune tracks (to be replaced by real music later).
 * A track is a few looping 16th-note lanes. Notes are semitones relative to `root`
 * (null = rest). Each lane loops independently, so lanes of different lengths phase nicely.
 */
export type MusicTrackId = 'menu' | 'level1' | 'level2' | 'level3' | 'boss';

export interface Lane {
  wave: Wave;
  /** Octave offset from the track root (in octaves). */
  octave: number;
  /** Note length in steps. */
  length: number;
  volume: number;
  notes: readonly (number | null)[];
}

export interface MusicTrack {
  bpm: number;
  /** Root note as semitones from A4. */
  root: number;
  lanes: readonly Lane[];
  /** Kick (k), snare/noise hit (s), hat (h) pattern per 16th; '.' = rest. */
  drums: string;
  drumVolume: number;
}

const _ = null;

export const MUSIC: Readonly<Record<MusicTrackId, MusicTrack>> = {
  // calm, a little mysterious
  menu: {
    bpm: 84,
    root: -9, // C4
    lanes: [
      { wave: 'triangle', octave: -1, length: 4, volume: 0.22, notes: [0, _, _, _, 0, _, _, _, -4, _, _, _, -5, _, _, _] },
      { wave: 'square', octave: 0, length: 2, volume: 0.07, notes: [7, _, 12, _, 10, _, 7, _, 5, _, 7, _, 3, _, 5, _, 7, _, 12, _, 15, _, 14, _, 12, _, 10, _, 7, _, _, _] },
    ],
    drums: 'h...h...h...h...',
    drumVolume: 0.05,
  },
  // Mossy Crypt: minor, steady walk
  level1: {
    bpm: 104,
    root: 0, // A4 → A minor
    lanes: [
      { wave: 'triangle', octave: -2, length: 2, volume: 0.24, notes: [0, _, 0, _, 7, _, 0, _, -2, _, -2, _, 5, _, -2, _, -4, _, -4, _, 3, _, -4, _, -5, _, -5, _, 2, _, -5, _] },
      { wave: 'square', octave: 0, length: 2, volume: 0.06, notes: [0, _, 3, _, 7, _, 3, 5, 7, _, 10, _, 7, _, 5, _, 3, _, 5, _, 3, _, 0, _, -2, _, 0, _, _, _, _, _] },
    ],
    drums: 'k...s...k.k.s...',
    drumVolume: 0.08,
  },
  // Frozen Halls: slow, glassy
  level2: {
    bpm: 90,
    root: -5, // E4 → E minor
    lanes: [
      { wave: 'sine', octave: -2, length: 4, volume: 0.26, notes: [0, _, _, _, _, _, _, _, -4, _, _, _, _, _, _, _, -2, _, _, _, _, _, _, _, -5, _, _, _, _, _, _, _] },
      { wave: 'triangle', octave: 1, length: 1, volume: 0.08, notes: [0, 7, 12, 7, 15, 7, 12, 7, -4, 3, 8, 3, 12, 3, 8, 3, -2, 5, 10, 5, 14, 5, 10, 5, -5, 2, 7, 2, 11, 2, 7, 2] },
    ],
    drums: 'h.......h...h...',
    drumVolume: 0.05,
  },
  // Ember Forge: fast, driving
  level3: {
    bpm: 132,
    root: -7, // D4 → D minor
    lanes: [
      { wave: 'saw', octave: -2, length: 1, volume: 0.12, notes: [0, 0, 12, 0, 0, 12, 0, 0, 3, 3, 15, 3, -2, -2, 10, -2] },
      { wave: 'square', octave: 0, length: 2, volume: 0.06, notes: [12, _, 10, _, 7, _, 8, _, 7, _, 3, _, 5, _, _, _, 12, _, 15, _, 17, _, 15, _, 12, _, 10, _, 12, _, _, _] },
    ],
    drums: 'k.h.s.h.k.k.s.hh',
    drumVolume: 0.09,
  },
  // Gravemaw: heavy and urgent
  boss: {
    bpm: 150,
    root: -9, // C4 → C minor
    lanes: [
      { wave: 'saw', octave: -2, length: 1, volume: 0.13, notes: [0, 0, 0, 12, 0, 0, 1, 13, 0, 0, 0, 12, -2, -2, -1, 11] },
      { wave: 'square', octave: 0, length: 1, volume: 0.06, notes: [12, _, 15, _, 19, _, 18, _, 15, _, 12, _, 11, _, 12, 13, 12, _, 15, _, 20, _, 19, _, 15, _, 13, _, 12, _, _, _] },
    ],
    drums: 'k.s.k.s.kks.k.ss',
    drumVolume: 0.1,
  },
};
