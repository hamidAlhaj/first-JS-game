import type Phaser from 'phaser';
import { MINIMAP } from '@alaa/shared';
import type { Dungeon, RoomData, RoomState } from '@alaa/shared';

const COLORS = {
  panel: 0x000000,
  room: 0x6b6f7a,
  cleared: 0x8d93a0,
  active: 0xe63946,
  current: 0xffffff,
  corridor: 0x6b6f7a,
  chest: 0xffcc33,
  exit: 0xa07cff,
  boss: 0xff4a1c,
} as const;

/**
 * Top-right minimap: visited rooms (and the corridors between them), the current room
 * highlighted, icons for chest / exit / boss rooms once visited. Redraws only on change.
 */
export class Minimap {
  private readonly g: Phaser.GameObjects.Graphics;
  private lastKey = '';
  /** Top-left of the map area. */
  private readonly ox: number;
  private readonly oy: number;
  readonly height: number;

  constructor(
    scene: Phaser.Scene,
    private readonly dungeon: Dungeon,
  ) {
    const w = dungeon.layoutW * MINIMAP.cell;
    this.height = dungeon.layoutH * MINIMAP.cell;
    this.ox = MINIMAP.right - w;
    this.oy = MINIMAP.top;
    scene.add
      .rectangle(this.ox - MINIMAP.pad, this.oy - MINIMAP.pad, w + MINIMAP.pad * 2, this.height + MINIMAP.pad * 2, COLORS.panel, 0.45)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0xffffff, 0.15);
    this.g = scene.add.graphics();
  }

  /** Bottom edge in screen px (the coin counter sits below it). */
  get bottom(): number {
    return this.oy + this.height + MINIMAP.pad;
  }

  update(rooms: ReadonlyMap<string, RoomState>, currentRoomId: string | null, blinkOn: boolean): void {
    let key = `${currentRoomId}|${blinkOn}`;
    for (const st of rooms.values()) key += st.visited ? (st.phase === 'cleared' ? 'c' : st.phase === 'active' ? 'a' : 'v') : '-';
    if (key === this.lastKey) return;
    this.lastKey = key;

    const g = this.g.clear();
    const visited = this.dungeon.rooms.filter((r) => rooms.get(r.id)?.visited);
    const visitedIds = new Set(visited.map((r) => r.id));
    // corridors between visited rooms (drawn once per pair)
    g.fillStyle(COLORS.corridor, 1);
    for (const r of visited) {
      for (const d of r.doors) {
        if (!visitedIds.has(d.toRoomId) || d.toRoomId < r.id) continue;
        const other = this.dungeon.rooms.find((o) => o.id === d.toRoomId);
        if (!other) continue;
        const a = this.center(r);
        const b = this.center(other);
        g.fillRect(Math.min(a.x, b.x) - 0.5, Math.min(a.y, b.y) - 0.5, Math.abs(a.x - b.x) + 1, Math.abs(a.y - b.y) + 1);
      }
    }
    for (const r of visited) {
      const st = rooms.get(r.id);
      const isCurrent = r.id === currentRoomId;
      const color = st?.phase === 'active' ? COLORS.active : st?.phase === 'cleared' && r.type === 'combat' ? COLORS.cleared : COLORS.room;
      const { x, y } = this.center(r);
      const s = MINIMAP.room;
      g.fillStyle(color, 1).fillRect(x - s / 2, y - s / 2, s, s);
      if (isCurrent && blinkOn) g.lineStyle(1, COLORS.current, 1).strokeRect(x - s / 2 - 0.5, y - s / 2 - 0.5, s + 1, s + 1);
      const icon = r.type === 'chest' ? COLORS.chest : r.type === 'exit' ? COLORS.exit : r.type === 'boss' ? COLORS.boss : null;
      if (icon !== null) g.fillStyle(icon, 1).fillRect(x - 1, y - 1, 2, 2);
    }
  }

  private center(r: RoomData): { x: number; y: number } {
    return { x: this.ox + (r.gx + 0.5) * MINIMAP.cell, y: this.oy + (r.gy + 0.5) * MINIMAP.cell };
  }
}
