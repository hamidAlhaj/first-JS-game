import { isHittable } from '../types/EnemyState';
import { MOVE_DEADZONE } from '../config/controls';
import { getEnemy } from '../config/enemies';
import { getSkill } from '../config/skills';
import type { DashChainSkill, SkillConfig, SkillKind } from '../config/skills';
import { HEROES } from '../config/player';
import { moveAndCollide } from '../movement/collideBox';
import type { EnemyState } from '../types/EnemyState';
import type { InputCommand } from '../types/InputCommand';
import type { PlayerState } from '../types/PlayerState';
import { distSq } from '../util/math';
import { hasLineOfSight } from '../world/lineOfSight';
import type { World } from '../world/World';
import { damageEnemy } from './DamageRules';

/** Logic for one kind of skill. `C` is that kind's config. */
interface SkillHandler<C extends SkillConfig> {
  /** Called once when the skill is triggered. */
  start(world: World, player: PlayerState, cmd: InputCommand, skill: C): void;
  /** Called every step while `player.skillTimer > 0`. Must end the active phase itself. */
  update(world: World, player: PlayerState, skill: C, dt: number): void;
}

const TIMER_EPSILON = 1e-6;

/**
 * Generic hero skills: cooldown, energy cost, trigger on `cmd.skill`, and per-kind logic.
 * Add a new skill by adding config in config/skills.ts and (for a new kind) a handler below.
 */
export class SkillSystem {
  /** Advance timers and start the skill if requested. Runs before movement. */
  update(world: World, player: PlayerState, cmd: InputCommand, dt: number): void {
    if (player.state !== 'alive') return;
    const skill = getSkill(player.skillId);
    if (!skill) return;

    if (player.skillCooldown > 0) {
      player.skillCooldown -= dt;
      if (player.skillCooldown < TIMER_EPSILON) player.skillCooldown = 0;
    }

    if (player.skillTimer > 0) {
      runUpdate(world, player, skill, dt);
      return;
    }
    if (!cmd.skill || player.skillCooldown > 0 || player.energy < skill.energyCost) return;
    player.energy -= skill.energyCost;
    player.skillCooldown = skill.cooldown;
    runStart(world, player, cmd, skill);
  }

  /** True while the skill controls the player's body (normal movement is skipped). */
  isBusy(player: PlayerState): boolean {
    return player.skillTimer > 0;
  }
}

/** Golden Surge: dash (invulnerable), then chain lightning that stuns. */
const dashChain: SkillHandler<DashChainSkill> = {
  start(world, p, cmd, s) {
    // direction: the stick / movement keys; standing still → toward the auto-aim target,
    // otherwise this tick's aim (mouse). Skills run before combat updates p.aimAngle.
    let dx = cmd.moveX;
    let dy = cmd.moveY;
    const len = Math.hypot(dx, dy);
    if (len < MOVE_DEADZONE) {
      const aim = p.autoAimTargetId || !Number.isFinite(cmd.aimAngle) ? p.aimAngle : cmd.aimAngle;
      dx = Math.cos(aim);
      dy = Math.sin(aim);
    } else {
      dx /= len;
      dy /= len;
    }
    p.skillDirX = dx;
    p.skillDirY = dy;
    p.skillTimer = s.dashDuration;
    p.skillInvulnerable = s.invulnerableDuringDash;
    if (Math.abs(dx) > 0.01) p.facing = dx < 0 ? -1 : 1;
    world.events.push({ type: 'skillStarted', playerId: p.id, skillId: s.id, x: p.x, y: p.y, angle: Math.atan2(dy, dx) });
  },

  update(world, p, s, dt) {
    const step = Math.min(dt, p.skillTimer);
    const speed = s.dashDistance / s.dashDuration;
    const hero = HEROES[p.heroId];
    const box = { x: p.x, y: p.y, halfW: (hero?.hitboxWidth ?? 10) / 2, halfH: (hero?.hitboxHeight ?? 8) / 2 };
    moveAndCollide(world.grid, box, p.skillDirX * speed * step, p.skillDirY * speed * step); // walls stop the dash
    p.vx = (box.x - p.x) / dt;
    p.vy = (box.y - p.y) / dt;
    p.x = box.x;
    p.y = box.y;
    p.moving = true;
    p.skillTimer -= dt;
    if (p.skillTimer > TIMER_EPSILON) return;

    p.skillTimer = 0;
    p.skillInvulnerable = false;
    world.events.push({ type: 'skillEnded', playerId: p.id, skillId: s.id, x: p.x, y: p.y });
    chainLightning(world, p, s);
  },
};

/** Jumps from the caster to the nearest visible enemy, then enemy to enemy, up to `chainTargets`. */
function chainLightning(world: World, p: PlayerState, s: DashChainSkill): void {
  const points = [{ x: p.x, y: p.y }];
  const targetIds: string[] = [];
  const hit = new Set<string>();
  let fromX = p.x;
  let fromY = p.y;
  const r2 = s.chainRadius * s.chainRadius;

  for (let i = 0; i < s.chainTargets; i++) {
    let best: EnemyState | null = null;
    let bestD = r2;
    for (const e of world.enemies.values()) {
      if (!isHittable(e) || hit.has(e.id)) continue;
      const d = distSq(fromX, fromY, e.x, e.y);
      if (d > bestD || !hasLineOfSight(world.grid, fromX, fromY, e.x, e.y)) continue;
      best = e;
      bestD = d;
    }
    if (!best) break;
    hit.add(best.id);
    targetIds.push(best.id);
    points.push({ x: best.x, y: best.y });
    const died = damageEnemy(world, best, s.chainDamage, Math.atan2(best.y - fromY, best.x - fromX), 0);
    // bosses are immune to stuns
    if (!died && !getEnemy(best.typeId)?.boss) best.stunTimer = Math.max(best.stunTimer, s.stunDuration);
    fromX = best.x;
    fromY = best.y;
  }
  world.events.push({ type: 'chainLightning', playerId: p.id, points, targetIds });
}

const HANDLERS: { [K in SkillKind]: SkillHandler<Extract<SkillConfig, { kind: K }>> } = {
  dashChain,
};

function runStart(world: World, p: PlayerState, cmd: InputCommand, skill: SkillConfig): void {
  HANDLERS[skill.kind].start(world, p, cmd, skill);
}

function runUpdate(world: World, p: PlayerState, skill: SkillConfig, dt: number): void {
  HANDLERS[skill.kind].update(world, p, skill, dt);
}
