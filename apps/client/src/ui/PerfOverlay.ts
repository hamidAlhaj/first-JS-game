import Phaser from 'phaser';
import { GAME_HEIGHT, LOGIC_HZ } from '@alaa/shared';
import { AudioSystem } from '../audio/AudioSystem';
import { Theme } from '../config/theme';
import type { GameScene } from '../scenes/GameScene';

const SAMPLES = 90;
const GRAPH = { x: 6, y: GAME_HEIGHT - 70, w: 90, h: 24 } as const;
const BUDGET_MS = 1000 / 60;

/**
 * F3 performance overlay: FPS, frame / logic / render time (avg and worst over the last
 * ~1.5 s), a frame-time graph with the 16.7 ms budget line, pool usage and audio state.
 */
export class PerfOverlay {
  private readonly text: Phaser.GameObjects.Text;
  private readonly graph: Phaser.GameObjects.Graphics;
  private readonly frameMs: number[] = [];
  private readonly logicMs: number[] = [];
  private readonly renderMs: number[] = [];
  private renderStart = 0;
  private visible = false;

  constructor(private readonly scene: Phaser.Scene) {
    this.text = scene.add
      .text(6, GRAPH.y - 4, '', { fontFamily: Theme.fontFamily, fontSize: '7px', color: '#d6ffd6', backgroundColor: '#000000aa' })
      .setOrigin(0, 1)
      .setResolution(4)
      .setVisible(false);
    this.graph = scene.add.graphics().setVisible(false);
    scene.game.events.on(Phaser.Core.Events.PRE_RENDER, this.onPreRender, this);
    scene.game.events.on(Phaser.Core.Events.POST_RENDER, this.onPostRender, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.game.events.off(Phaser.Core.Events.PRE_RENDER, this.onPreRender, this);
      scene.game.events.off(Phaser.Core.Events.POST_RENDER, this.onPostRender, this);
    });
  }

  toggle(): void {
    this.visible = !this.visible;
    this.text.setVisible(this.visible);
    this.graph.setVisible(this.visible);
  }

  update(game: GameScene, deltaMs: number): void {
    push(this.frameMs, deltaMs);
    push(this.logicMs, game.perf.logicMs);
    if (!this.visible) return;

    const p = game.localPlayer;
    const parts = game.particleStats;
    const views = game.enemyViewStats;
    const lines = [
      `fps ${Math.round(this.scene.game.loop.actualFps)}   frame ${avg(this.frameMs).toFixed(1)} / max ${max(this.frameMs).toFixed(1)} ms`,
      `logic ${avg(this.logicMs).toFixed(2)} / max ${max(this.logicMs).toFixed(2)} ms   render ${avg(this.renderMs).toFixed(2)} / max ${max(this.renderMs).toFixed(2)} ms`,
      `tick ${game.logicTick} @${LOGIC_HZ}Hz   objects ${game.displayObjectCount}`,
      `bullets ${game.activeBullets}/${game.bulletPoolSize}   particles ${parts.active}/${parts.capacity}`,
      `enemies ${game.enemyCount} (views ${views.active}, pooled ${views.pooled})   pickups ${game.pickupCount}`,
      `audio ${AudioSystem.state}  voices ${AudioSystem.activeVoices}  music ${AudioSystem.currentTrack ?? '-'}`,
      `pos ${p ? `${p.x.toFixed(0)},${p.y.toFixed(0)}` : '-'}`,
    ];
    this.text.setText(lines.join('\n'));

    const g = this.graph.clear();
    g.fillStyle(0x000000, 0.6).fillRect(GRAPH.x, GRAPH.y, GRAPH.w, GRAPH.h);
    const scale = GRAPH.h / (BUDGET_MS * 2);
    const bw = GRAPH.w / SAMPLES;
    this.frameMs.forEach((ms, i) => {
      const h = Math.min(GRAPH.h, ms * scale);
      g.fillStyle(ms > BUDGET_MS * 1.2 ? 0xff5a5a : 0x7be37b, 1).fillRect(GRAPH.x + i * bw, GRAPH.y + GRAPH.h - h, Math.max(1, bw), h);
    });
    g.fillStyle(0xffd54a, 1).fillRect(GRAPH.x, GRAPH.y + GRAPH.h - BUDGET_MS * scale, GRAPH.w, 1); // 60 fps line
  }

  private onPreRender(): void {
    this.renderStart = performance.now();
  }

  private onPostRender(): void {
    push(this.renderMs, performance.now() - this.renderStart);
  }
}

function push(arr: number[], v: number): void {
  arr.push(v);
  if (arr.length > SAMPLES) arr.shift();
}

function avg(arr: readonly number[]): number {
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
}

function max(arr: readonly number[]): number {
  return arr.length ? Math.max(...arr) : 0;
}
