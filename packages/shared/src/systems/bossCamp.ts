import { BOSS_CAMP } from '../config/dungeon';
import { LOOT } from '../config/loot';
import type { Direction } from '../world/Dungeon';
import type { World } from '../world/World';
import { spawnPickup } from './drops';

const OUTWARD: Readonly<Record<Direction, readonly [number, number]>> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };

/**
 * Lays the BOSS_CAMP supplies in the corridor outside the ENTRY door of every boss, mini-boss and
 * final room (the door toward the earlier room: layouts are built start-first, so a lower room index).
 */
export function placeBossCamps(world: World): void {
  const d = world.dungeon;
  if (!d) return;
  const ts = d.grid.tileSize;
  const index = (id: string): number => Number(id.split('_')[1] ?? 0);
  for (const room of d.rooms) {
    if (room.type !== 'boss' && room.type !== 'mini' && room.type !== 'final') continue;
    const door = room.doors.filter((dr) => index(dr.toRoomId) < index(room.id)).sort((a, b) => index(a.toRoomId) - index(b.toRoomId))[0];
    const mid = door?.tiles[Math.floor(door.tiles.length / 2)];
    if (!door || !mid) continue;
    const [ox, oy] = OUTWARD[door.dir];
    let i = 0;
    for (const item of BOSS_CAMP) {
      for (let k = 0; k < item.count; k++, i++) {
        const along = 1.6 + Math.floor(i / 2) * 1.1; // tiles out from the door
        const across = (i % 2 === 0 ? -0.7 : 0.7) * ts;
        const x = (mid[0] + 0.5 + ox * along) * ts + (oy !== 0 ? across : 0);
        const y = (mid[1] + 0.5 + oy * along) * ts + (ox !== 0 ? across : 0);
        const value = item.kind === 'potion' ? LOOT.potionHeal : item.kind === 'armor' ? LOOT.armorValue : LOOT.ammoBoxValue;
        const p = spawnPickup(world, item.kind, value, x, y);
        p.vx = 0;
        p.vy = 0;
      }
    }
  }
}
