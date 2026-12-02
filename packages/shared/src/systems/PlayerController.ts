import { HEROES } from '../config/player';
import { applyPlayerMovement } from '../movement/PlayerMovement';
import type { InputCommand } from '../types/InputCommand';
import type { PlayerState } from '../types/PlayerState';
import type { World } from '../world/World';
import { CombatSystem } from './CombatSystem';
import { HazardSystem } from './HazardSystem';
import { SkillSystem } from './SkillSystem';

/**
 * Applies one InputCommand to one player for one fixed step, in a fixed order:
 * skill (may take over the body) → movement → combat (aim, weapons, vitals) → floor hazards.
 * The client runs this for the local player; the Phase 2 server runs it for every player.
 */
export class PlayerController {
  private readonly skills = new SkillSystem();
  private readonly combat = new CombatSystem();
  private readonly hazards = new HazardSystem();

  step(world: World, player: PlayerState, cmd: InputCommand, dt: number): void {
    const hero = HEROES[player.heroId];
    if (!hero) return;
    // stone (Wadjet): no moving, shooting or skill; net (Neith): no moving or dashing
    if (player.stoneTimer > 0 || player.rootTimer > 0) {
      const stone = player.stoneTimer > 0;
      player.stoneTimer = Math.max(0, player.stoneTimer - dt);
      player.rootTimer = Math.max(0, player.rootTimer - dt);
      player.pushTimer = 0;
      cmd = { ...cmd, moveX: 0, moveY: 0, skill: false, ...(stone ? { attack: false, swap: false } : {}) };
    }
    this.skills.update(world, player, cmd, dt);
    if (!this.skills.isBusy(player)) applyPlayerMovement(player, cmd, hero, world.grid, dt);
    this.combat.updatePlayer(world, player, cmd, dt);
    this.hazards.update(world, player, dt);
  }
}
