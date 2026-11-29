import {
  ENEMY_BULLET,
  ENEMY_ROSTER,
  boxHitsWall,
  getEnemy,
  hasLineOfSight,
  pointInWall,
  spawnBullet,
  spawnEnemy,
} from '@alaa/shared';
import type { PlayerState, World } from '@alaa/shared';

/** F4: enemy bullets fired at the player from this distance / fan. */
const VOLLEY = { distance: 110, count: 5, spreadDeg: 24 } as const;
/** F1: spawn distances tried around the player, px. */
const SPAWN_DISTANCES = [80, 64, 100, 48] as const;

/**
 * Dev-build cheats (bound to keys only when import.meta.env.DEV):
 * F1 spawn the next enemy type, Shift+F1 all 7, Alt+F1 as elite; F4 a fan of enemy bullets.
 */
export class DebugTools {
  private spawnIndex = 0;

  constructor(
    private readonly world: () => World,
    private readonly player: () => PlayerState | undefined,
    private readonly toast: (message: string) => void,
  ) {}

  /** F1: the next of the 7 enemy types near the player (Alt+F1: as an elite). */
  spawnNext(elite = false): void {
    const slot = this.spawnIndex % ENEMY_ROSTER.length;
    const typeId = ENEMY_ROSTER[slot];
    this.spawnIndex++;
    if (!typeId) return;
    const spot = this.findSpawnSpot(typeId, this.spawnIndex);
    if (!spot) return;
    spawnEnemy(this.world(), typeId, spot.x, spot.y, { elite });
    const name = getEnemy(typeId)?.name ?? typeId;
    this.toast(`F1: ${elite ? 'Elite ' : ''}${name} (${slot + 1}/${ENEMY_ROSTER.length})`);
  }

  /** Shift+F1: one of each of the 7 types in a ring around the player. */
  spawnAll(): void {
    ENEMY_ROSTER.forEach((typeId, i) => {
      const spot = this.findSpawnSpot(typeId, i);
      if (spot) spawnEnemy(this.world(), typeId, spot.x, spot.y);
    });
    this.toast(`F1: all ${ENEMY_ROSTER.length} enemy types`);
  }

  /** F4: fan of enemy bullets aimed at the player, to test shield, blink and sword cuts. */
  enemyVolley(): void {
    const p = this.player();
    const world = this.world();
    if (!p || p.state !== 'alive') return;
    // first of 8 directions (starting at the aim) with open floor and a clear line to the player
    let from: { x: number; y: number } | null = null;
    for (let i = 0; i < 8 && !from; i++) {
      const a = p.aimAngle + (i * Math.PI) / 4;
      const x = p.x + Math.cos(a) * VOLLEY.distance;
      const y = p.y + Math.sin(a) * VOLLEY.distance;
      if (!pointInWall(world.grid, x, y) && hasLineOfSight(world.grid, x, y, p.x, p.y)) from = { x, y };
    }
    if (!from) return;
    const toPlayer = Math.atan2(p.y - from.y, p.x - from.x);
    const step = (VOLLEY.spreadDeg * Math.PI) / 180 / (VOLLEY.count - 1);
    for (let i = 0; i < VOLLEY.count; i++) {
      spawnBullet(world, {
        team: 'enemy',
        kind: 'enemy',
        ownerId: 'debug',
        x: from.x,
        y: from.y,
        angle: toPlayer - (step * (VOLLEY.count - 1)) / 2 + step * i,
        speed: ENEMY_BULLET.speed,
        damage: ENEMY_BULLET.damage,
        radius: ENEMY_BULLET.radius,
        lifetime: ENEMY_BULLET.lifetime,
      });
    }
  }

  /** A floor spot near the player with room for the enemy and a clear line to the player. */
  private findSpawnSpot(typeId: string, seedIndex: number): { x: number; y: number } | null {
    const p = this.player();
    const grid = this.world().grid;
    const r = getEnemy(typeId)?.radius ?? 6;
    if (!p) return null;
    for (const dist of SPAWN_DISTANCES) {
      for (let k = 0; k < 8; k++) {
        const a = ((seedIndex * 3 + k) % 8) * (Math.PI / 4);
        const x = p.x + Math.cos(a) * dist;
        const y = p.y + Math.sin(a) * dist;
        if (!boxHitsWall(grid, x, y, r, r) && hasLineOfSight(grid, x, y, p.x, p.y)) return { x, y };
      }
    }
    return null;
  }
}
