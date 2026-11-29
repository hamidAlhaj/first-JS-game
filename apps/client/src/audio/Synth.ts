/**
 * Tiny jsfxr-style sound synthesizer: renders a short effect from a few parameters into
 * raw samples. All sounds are generated once at startup — no audio files needed until
 * real sound effects exist (then swap entries in soundBank.ts for files).
 */

export type Wave = 'square' | 'saw' | 'triangle' | 'sine' | 'noise';

export interface SfxParams {
  wave: Wave;
  /** Start / end frequency in Hz (exponential slide). */
  freq: number;
  freqEnd?: number;
  /** Seconds. */
  duration: number;
  /** Attack seconds (fade in), the rest decays to 0. */
  attack?: number;
  /** Decay curve power (1 = linear, 2+ = punchier). */
  decayPower?: number;
  /** 0..1 */
  volume?: number;
  /** Square duty cycle 0..1. */
  duty?: number;
  /** Vibrato depth (fraction of freq) and speed (Hz). */
  vibrato?: number;
  vibratoSpeed?: number;
  /** Jump to freq × arpMul after arpAt seconds (coins, power-ups). */
  arpMul?: number;
  arpAt?: number;
  /** Simple one-pole low-pass 0..1 (1 = off, lower = darker). */
  lowpass?: number;
  /** Bit-crush steps (0 = off) for a crunchier retro sound. */
  crush?: number;
  /** Repeat the sound this many times with this gap (stutter / jingles). */
  repeat?: number;
  repeatGap?: number;
}

/** Note sequence rendered back-to-back (jingles). */
export interface JingleParams {
  wave: Wave;
  notes: readonly number[];
  noteLength: number;
  volume?: number;
  duty?: number;
}

export function renderSfx(p: SfxParams, sampleRate: number): Float32Array {
  const reps = Math.max(1, p.repeat ?? 1);
  const gap = p.repeatGap ?? 0;
  const one = Math.ceil(p.duration * sampleRate);
  const step = Math.ceil((p.duration + gap) * sampleRate);
  const out = new Float32Array(step * (reps - 1) + one);
  for (let r = 0; r < reps; r++) {
    const vol = (p.volume ?? 0.5) * (1 - r * 0.25);
    renderInto(out, r * step, one, p, sampleRate, Math.max(0, vol));
  }
  return out;
}

export function renderJingle(j: JingleParams, sampleRate: number): Float32Array {
  const n = Math.ceil(j.noteLength * sampleRate);
  const out = new Float32Array(n * j.notes.length + Math.ceil(0.15 * sampleRate));
  j.notes.forEach((f, i) => {
    if (f <= 0) return;
    const last = i === j.notes.length - 1;
    renderInto(
      out,
      i * n,
      last ? n * 3 : n,
      { wave: j.wave, freq: f, duration: (last ? n * 3 : n) / sampleRate, attack: 0.005, decayPower: 1.5, duty: j.duty ?? 0.5 },
      sampleRate,
      j.volume ?? 0.35,
    );
  });
  return out;
}

function renderInto(out: Float32Array, offset: number, length: number, p: SfxParams, sr: number, volume: number): void {
  const attack = Math.max(1, Math.floor((p.attack ?? 0.005) * sr));
  const decayPower = p.decayPower ?? 1.5;
  const f0 = p.freq;
  const f1 = p.freqEnd ?? p.freq;
  const duty = p.duty ?? 0.5;
  const lp = p.lowpass ?? 1;
  let phase = 0;
  let noiseValue = 0;
  let lastPhaseInt = -1;
  let filtered = 0;
  for (let i = 0; i < length && offset + i < out.length; i++) {
    const t = i / length;
    const time = i / sr;
    let f = f0 * Math.pow(f1 / f0, t);
    if (p.arpMul && p.arpAt !== undefined && time >= p.arpAt) f *= p.arpMul;
    if (p.vibrato) f *= 1 + Math.sin(time * Math.PI * 2 * (p.vibratoSpeed ?? 6)) * p.vibrato;
    phase += f / sr;
    const frac = phase - Math.floor(phase);
    let s: number;
    switch (p.wave) {
      case 'square':
        s = frac < duty ? 1 : -1;
        break;
      case 'saw':
        s = frac * 2 - 1;
        break;
      case 'triangle':
        s = frac < 0.5 ? frac * 4 - 1 : 3 - frac * 4;
        break;
      case 'sine':
        s = Math.sin(phase * Math.PI * 2);
        break;
      case 'noise': {
        // new random value every half cycle → pitch-controlled noise
        const pi = Math.floor(phase * 2);
        if (pi !== lastPhaseInt) {
          noiseValue = Math.random() * 2 - 1;
          lastPhaseInt = pi;
        }
        s = noiseValue;
        break;
      }
    }
    filtered += (s - filtered) * lp;
    s = filtered;
    if (p.crush) s = Math.round(s * p.crush) / p.crush;
    const env = i < attack ? i / attack : Math.pow(1 - (i - attack) / Math.max(1, length - attack), decayPower);
    out[offset + i] = (out[offset + i] ?? 0) + s * env * volume;
  }
}

/** Equal-tempered note frequency: n semitones from A4 (440 Hz). */
export function noteHz(semitonesFromA4: number): number {
  return 440 * Math.pow(2, semitonesFromA4 / 12);
}
