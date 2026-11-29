import { SaveManager } from '../save/SaveManager';
import { MusicPlayer } from './MusicPlayer';
import type { MusicTrackId } from './music';
import { renderJingle, renderSfx } from './Synth';
import { SOUND_BANK } from './soundBank';
import type { SoundKey } from './soundBank';

/** Music is mixed under the effects; the Music setting scales it further. */
const MUSIC_MIX = 0.55;
/** While paused, music drops to this fraction. */
const DUCK = 0.35;
/** At most this many effects at once (oldest effects are not cut; new ones are skipped). */
const MAX_VOICES = 24;

/**
 * All game audio on the Web Audio API (independent of Phaser's sound manager):
 * synthesized effects (soundBank.ts), music (MusicPlayer), volume from Settings,
 * unlock on the first user gesture (mobile browsers), suspend when the tab is hidden.
 */
class AudioSystemImpl {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private music: MusicPlayer | null = null;
  private readonly buffers = new Map<SoundKey, AudioBuffer>();
  private readonly lastPlayed = new Map<SoundKey, number>();
  private voices = 0;
  private ducked = false;
  private wantedTrack: MusicTrackId | null = null;

  /** Create the context and render every sound once. Safe to call more than once. */
  init(): void {
    if (this.ctx) return;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return; // no audio support: the game stays silent but works
    const ctx = new Ctor();
    this.ctx = ctx;
    this.sfxGain = ctx.createGain();
    this.musicGain = ctx.createGain();
    this.sfxGain.connect(ctx.destination);
    this.musicGain.connect(ctx.destination);
    this.music = new MusicPlayer(ctx, this.musicGain);
    this.applySettings();

    for (const [key, entry] of Object.entries(SOUND_BANK) as [SoundKey, (typeof SOUND_BANK)[SoundKey]][]) {
      if (entry.file) {
        void this.loadFile(key, entry.file);
        continue;
      }
      const data = entry.sfx ? renderSfx(entry.sfx, ctx.sampleRate) : entry.jingle ? renderJingle(entry.jingle, ctx.sampleRate) : null;
      if (!data) continue;
      const buf = ctx.createBuffer(1, data.length, ctx.sampleRate);
      buf.getChannelData(0).set(data);
      this.buffers.set(key, buf);
    }

    // browsers only start audio after a user gesture
    const unlock = (): void => {
      void ctx.resume();
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('touchend', unlock);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void ctx.suspend();
      else void ctx.resume();
    });
  }

  get state(): string {
    return this.ctx?.state ?? 'unavailable';
  }

  get activeVoices(): number {
    return this.voices;
  }

  get currentTrack(): MusicTrackId | null {
    return this.music?.current ?? null;
  }

  play(key: SoundKey, volume = 1): void {
    const ctx = this.ctx;
    const buf = this.buffers.get(key);
    const entry = SOUND_BANK[key];
    if (!ctx || !buf || !this.sfxGain || ctx.state !== 'running') return;
    const now = performance.now();
    if (now - (this.lastPlayed.get(key) ?? -Infinity) < entry.minGapMs || this.voices >= MAX_VOICES) return;
    this.lastPlayed.set(key, now);

    const src = ctx.createBufferSource();
    src.buffer = buf;
    if (entry.pitchJitter) src.playbackRate.value = 1 + (Math.random() * 2 - 1) * entry.pitchJitter;
    const g = ctx.createGain();
    g.gain.value = entry.volume * volume;
    src.connect(g).connect(this.sfxGain);
    this.voices++;
    src.onended = () => {
      this.voices--;
      g.disconnect();
    };
    src.start();
  }

  playMusic(id: MusicTrackId): void {
    this.wantedTrack = id;
    this.music?.play(id);
  }

  stopMusic(): void {
    this.wantedTrack = null;
    this.music?.stop();
  }

  /** Lower the music (pause menu) or bring it back. */
  duck(on: boolean): void {
    this.ducked = on;
    this.applySettings();
  }

  /** Re-read Sound / Music volume from Settings. */
  applySettings(): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || !this.musicGain) return;
    const s = SaveManager.settings;
    const t = ctx.currentTime;
    this.sfxGain.gain.setTargetAtTime(s.soundVolume, t, 0.02);
    this.musicGain.gain.setTargetAtTime(s.musicVolume * MUSIC_MIX * (this.ducked ? DUCK : 1), t, 0.05);
    if (this.wantedTrack && !this.music?.current) this.music?.play(this.wantedTrack);
  }

  private async loadFile(key: SoundKey, file: string): Promise<void> {
    try {
      const res = await fetch(`assets/${file}`);
      const data = await res.arrayBuffer();
      const buf = await this.ctx?.decodeAudioData(data);
      if (buf) this.buffers.set(key, buf);
    } catch {
      // missing/undecodable file: that effect is silent
    }
  }
}

export const AudioSystem = new AudioSystemImpl();
