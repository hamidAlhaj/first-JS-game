import { PLAYER_HURT_RADIUS } from '../../config/combat';
import type { TreeAI } from '../../config/enemies';
import { DEG_TO_RAD, distSq } from '../../util/math';
import { damagePlayer } from '../DamageRules';
import { attackEvent, fireFan, setAction, stop } from './common';
import type { AIContext, Behaviour } from './common';

/**
 * Ancient Tree (rooted, never moves):
 *  - every `ringInterval` the canopy glows (telegraph) and releases a ring of orbs with a gap;
 *  - a player within `slashTrigger` px makes its roots glow for `slashWindup`, then both roots
 *    slash at once — one cone to the left, one to the right — like two swords.
 * `attackCount` remembers which attack the current wind-up belongs to (0 = ring, 1 = slash);
 * `auxTimer` is the slash cooldown.
 */
export const treeBehaviour: Behaviour<TreeAI> = (ctx, ai) => {
  const e = ctx.enemy;
  stop(e);
  if (e.action === 'windup') {
    if (e.actionTimer > 0) return;
    if (e.attackCount === 1) {
      slash(ctx, ai);
      e.auxTimer = ai.slashCooldown;
      setAction(e, 'attack', 0.25);
    } else {
      fireFan(ctx, {
        angle: 0,
        count: ai.ringCount,
        spreadDeg: 360,
        speed: ai.bulletSpeed,
        damage: ai.bulletDamage,
        kind: ai.bulletKind,
        gap: ai.ringGap,
        gapStart: ctx.world.rng.int(0, ai.ringCount - 1),
      });
      attackEvent(ctx, 'ring');
      e.attackTimer = Math.max(0, ai.ringInterval - ai.ringWindup);
      setAction(e, 'attack', 0.25);
    }
    return;
  }
  if (e.action === 'attack' && e.actionTimer > 0) return;
  setAction(e, 'idle');

  if (e.auxTimer <= 0 && ctx.dist <= ai.slashTrigger) {
    e.attackCount = 1;
    setAction(e, 'windup', ai.slashWindup);
    return;
  }
  if (e.attackTimer <= 0 && ctx.dist <= ai.ringRange) {
    e.attackCount = 0;
    setAction(e, 'windup', ai.ringWindup);
  }
};

/** Both roots at once: players within reach and inside the left or the right cone are hit. */
function slash(ctx: AIContext, ai: TreeAI): void {
  const e = ctx.enemy;
  const reach = ai.slashRange + PLAYER_HURT_RADIUS;
  const halfCos = Math.cos((ai.slashArcDeg / 2) * DEG_TO_RAD);
  for (const p of ctx.world.players.values()) {
    if (p.state !== 'alive') continue;
    const d2 = distSq(e.x, e.y, p.x, p.y);
    if (d2 > reach * reach) continue;
    const d = Math.sqrt(d2) || 1;
    // |cos| of the angle to the horizontal axis: inside either side cone
    if (Math.abs((p.x - e.x) / d) >= halfCos) damagePlayer(ctx.world, p, ai.slashDamage);
  }
  attackEvent(ctx, 'slash');
}
