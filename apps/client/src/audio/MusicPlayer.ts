import { MUSIC } from './music';
import type { MusicTrack, MusicTrackId } from './music';
import { noteHz } from './Synth';

const LOOKAHEAD_S = 0.12;
const TICK_MS = 25;
const FADE_S = 0.6;

/**
 * Music: a real file if there is one — `public/assets/audio/music/<track id>.ogg` (or `.mp3`),
 * looped — otherwise the code track below (docs/MUSIC_GUIDE.md).
 *
 * Step sequencer for the placeholder music. Notes are scheduled slightly ahead on the
 * AudioContext clock (lookahead), so timing stays tight regardless of the frame rate.
 * Each note is a short-lived oscillator + gain envelope; drums use a shared noise buffer.
 */
export class MusicPlayer {
  private track: MusicTrack | null = null;
  private trackId: MusicTrackId | null = null;
  private step = 0;
  private nextTime = 0;
  private timer: number | null = null;
  private trackGain: GainNode | null = null;
  private readonly noise: AudioBuffer;
  /** Decoded music files by track id (missing files are simply not here). */
  private readonly files = new Map<MusicTrackId, AudioBuffer>();
  private source: AudioBufferSourceNode | null = null;

  constructor(
    private readonly ctx: AudioContext,
    private readonly output: AudioNode,
  ) {
    this.noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.3), ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (const id of Object.keys(MUSIC) as MusicTrackId[]) void this.load(id);
  }

  /** Looks for the track's file; when it arrives while that track is playing, switches to it. */
  private async load(id: MusicTrackId): Promise<void> {
    for (const ext of ['ogg', 'mp3']) {
      try {
        const res = await fetch(`assets/audio/music/${id}.${ext}`);
        if (!res.ok) continue;
        const buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
        this.files.set(id, buf);
        if (this.trackId === id) {
          this.trackId = null;
          this.play(id);
        }
        return;
      } catch {
        // missing or not audio (a dev server answers with its HTML page): keep the code track
      }
    }
  }

  get current(): MusicTrackId | null {
    return this.trackId;
  }

  /** Cross-fades to another track (no-op if it is already playing). */
  play(id: MusicTrackId): void {
    if (this.trackId === id) return;
    this.fadeOutCurrent();
    this.trackId = id;
    this.track = MUSIC[id];
    this.trackGain = this.ctx.createGain();
    this.trackGain.gain.setValueAtTime(0, this.ctx.currentTime);
    this.trackGain.gain.linearRampToValueAtTime(1, this.ctx.currentTime + FADE_S);
    this.trackGain.connect(this.output);
    const file = this.files.get(id);
    if (file) {
      this.track = null;
      const src = this.ctx.createBufferSource();
      src.buffer = file;
      src.loop = true;
      src.connect(this.trackGain);
      src.start();
      this.source = src;
      return;
    }
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.05;
    if (this.timer === null) this.timer = window.setInterval(() => this.schedule(), TICK_MS);
  }

  stop(): void {
    this.fadeOutCurrent();
    this.track = null;
    this.trackId = null;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private fadeOutCurrent(): void {
    const g = this.trackGain;
    const src = this.source;
    this.source = null;
    if (!g) return;
    if (src) window.setTimeout(() => src.stop(), FADE_S * 1000 + 100);
    const now = this.ctx.currentTime;
    g.gain.cancelScheduledValues(now);
    g.gain.setValueAtTime(g.gain.value, now);
    g.gain.linearRampToValueAtTime(0, now + FADE_S);
    window.setTimeout(() => g.disconnect(), FADE_S * 1000 + 100);
    this.trackGain = null;
  }

  private schedule(): void {
    const t = this.track;
    const out = this.trackGain;
    if (!t || !out || this.ctx.state !== 'running') return;
    const stepDur = 60 / t.bpm / 4;
    // if the tab was suspended for a while, don't try to catch up on missed notes
    if (this.nextTime < this.ctx.currentTime - 0.2) this.nextTime = this.ctx.currentTime + 0.02;
    while (this.nextTime < this.ctx.currentTime + LOOKAHEAD_S) {
      for (const lane of t.lanes) {
        const n = lane.notes[this.step % lane.notes.length];
        if (n !== null && n !== undefined) {
          this.note(out, lane.wave, noteHz(t.root + n + lane.octave * 12), this.nextTime, stepDur * lane.length, lane.volume);
        }
      }
      const d = t.drums[this.step % t.drums.length];
      if (d === 'k') this.kick(out, this.nextTime, t.drumVolume * 2.2);
      else if (d === 's') this.hit(out, this.nextTime, 0.12, 1800, t.drumVolume * 1.4);
      else if (d === 'h') this.hit(out, this.nextTime, 0.03, 7000, t.drumVolume);
      this.nextTime += stepDur;
      this.step++;
    }
  }

  private note(out: AudioNode, wave: string, freq: number, at: number, dur: number, vol: number): void {
    const osc = this.ctx.createOscillator();
    osc.type = wave === 'saw' ? 'sawtooth' : wave === 'noise' ? 'square' : (wave as OscillatorType);
    osc.frequency.setValueAtTime(freq, at);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.01);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * 0.3), at + dur * 0.9);
    g.gain.linearRampToValueAtTime(0, at + dur);
    osc.connect(g).connect(out);
    osc.start(at);
    osc.stop(at + dur + 0.02);
  }

  private kick(out: AudioNode, at: number, vol: number): void {
    const osc = this.ctx.createOscillator();
    osc.frequency.setValueAtTime(150, at);
    osc.frequency.exponentialRampToValueAtTime(40, at + 0.12);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.15);
    osc.connect(g).connect(out);
    osc.start(at);
    osc.stop(at + 0.16);
  }

  private hit(out: AudioNode, at: number, dur: number, cutoff: number, vol: number): void {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = cutoff;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    src.connect(f).connect(g).connect(out);
    src.start(at);
    src.stop(at + dur + 0.01);
  }
}
