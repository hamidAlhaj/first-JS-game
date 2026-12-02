import { createEmptyInputCommand } from '../types/InputCommand';
import type { InputCommand } from '../types/InputCommand';
import type { RoomData } from '../world/Dungeon';
import type { World } from '../world/World';
import { BulletSystem } from './BulletSystem';
import { EnemyAISystem } from './EnemyAISystem';
import { LootSystem } from './LootSystem';
import { MarkSystem } from './MarkSystem';
import { PlayerController } from './PlayerController';
import { RoomController } from './RoomController';

/**
 * One fixed simulation step of the whole world, in a fixed order.
 * The client calls this with the local player's command; the Phase 2 server calls the
 * very same code with every player's command for the tick.
 *
 * Order: players (skill → move → combat → hazards) → rooms (locks, waves, chest, portal, boss)
 * → enemy AI → bullets → deaths / loot / pickups.
 */
export class Simulation {
  private readonly playerController = new PlayerController();
  private readonly rooms = new RoomController();
  private readonly enemyAI = new EnemyAISystem();
  private readonly bullets = new BulletSystem();
  private readonly loot = new LootSystem();
  private readonly marks = new MarkSystem();

  /** `commands`: player id → that player's command this tick (a player with none stands still). */
  step(world: World, commands: ReadonlyMap<string, InputCommand>, dt: number, tick: number): void {
    for (const p of world.players.values()) {
      this.playerController.step(world, p, commands.get(p.id) ?? createEmptyInputCommand(tick), dt);
    }
    this.rooms.update(world, dt);
    this.enemyAI.update(world, dt);
    this.marks.update(world, dt);
    this.bullets.update(world, dt);
    this.loot.update(world, dt);
  }

  /** The room containing a point, or null in corridors. */
  roomAt(world: World, x: number, y: number): RoomData | null {
    return this.rooms.roomAt(world, x, y);
  }
}
