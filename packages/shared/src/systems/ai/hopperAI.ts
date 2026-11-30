import type { HopperAI, MineAI } from '../../config/enemies';
import { damagePlayer } from '../DamageRules';
import { attackEvent, moveAt, setAction, stop } from './common';
import type { AIContext, Behaviour } from './common';

/** Grass Mound: squash (telegraph) → hop toward the nearest player → rest → repeat. */
export const hopperBehaviour: Behaviour<HopperAI> = (ctx, ai) => hop(ctx, ai);

/**
 * Dirt Mound: a buried mine. When a player comes within `triggerRadius` it bursts out and deals
 * `burstDamage` at once — unavoidable by design (the one exception to the fairness rules).
 * Afterwards it is a slow hopper and never buries again.
 */
export const mineBehaviour: Behaviour<MineAI> = (ctx, ai) => {
  const e = ctx.enemy;
  if (e.hidden) {
    stop(e);
    setAction(e, 'idle');
    if (ctx.dist > ai.triggerRadius) return;
    e.hidden = false;
    e.aimAngle = ctx.angle;
    setAction(e, 'attack', ai.burstTime);
    e.attackTimer = ai.burstTime + ai.hop.hopInterval;
    attackEvent(ctx, 'burst');
    damagePlayer(ctx.world, ctx.target, ai.burstDamage);
    return;
  }
  if (e.action === 'attack' && e.attackCount === 0) {
    // still popping out of the ground
    stop(e);
    if (e.actionTimer <= 0) {
      e.attackCount = 1;
      setAction(e, 'cooldown');
    }
    return;
  }
  hop(ctx, ai.hop);
};

function hop(ctx: AIContext, ai: Omit<HopperAI, 'behaviour'>): void {
  const e = ctx.enemy;
  switch (e.action) {
    case 'attack': // mid-hop: keep the hop velocity
      if (e.actionTimer <= 0) {
        stop(e);
        setAction(e, 'cooldown');
        e.attackTimer = ai.hopInterval;
      }
      return;
    case 'windup':
      stop(e);
      if (e.actionTimer <= 0) {
        e.aimAngle = ctx.angle;
        moveAt(e, ctx.angle, ai.hopSpeed);
        setAction(e, 'attack', ai.hopDuration);
        attackEvent(ctx, 'hop');
      }
      return;
    default:
      stop(e);
      if (e.attackTimer <= 0) setAction(e, 'windup', ai.hopWindup);
  }
}
