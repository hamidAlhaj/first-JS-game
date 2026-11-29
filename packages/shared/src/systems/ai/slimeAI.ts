import type { SlimeAI } from '../../config/enemies';
import { attackEvent, moveAt, setAction, stop } from './common';
import type { Behaviour } from './common';

/** Moss Slime: squash (telegraph), hop toward the nearest player, rest, repeat. */
export const slimeBehaviour: Behaviour<SlimeAI> = (ctx, ai) => {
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
};
