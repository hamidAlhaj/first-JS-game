import type { BatAI } from '../../config/enemies';
import { attackEvent, moveAt, setAction, stop } from './common';
import type { Behaviour } from './common';

/** Max wobble away from the target direction while cruising (radians). */
const WOBBLE = 1.2;

/** Cave Bat: fast erratic flight toward the player; hovers and shakes, then dives. */
export const batBehaviour: Behaviour<BatAI> = (ctx, ai) => {
  const e = ctx.enemy;
  switch (e.action) {
    case 'attack': // diving along the locked angle
      if (e.actionTimer <= 0) {
        setAction(e, 'move');
        e.attackTimer = ai.diveInterval;
      }
      return;
    case 'windup':
      stop(e);
      if (e.actionTimer <= 0) {
        moveAt(e, e.aimAngle, ai.diveSpeed);
        setAction(e, 'attack', ai.diveDuration);
        attackEvent(ctx, 'dive');
      }
      return;
    default:
      if (e.attackTimer <= 0 && ctx.canSee && ctx.dist <= ai.diveRange) {
        stop(e);
        e.aimAngle = ctx.angle; // locked at the start of the telegraph: fair to dodge
        setAction(e, 'windup', ai.diveWindup);
        return;
      }
      setAction(e, 'move');
      if (e.auxTimer <= 0) {
        e.auxTimer = ai.wobbleInterval;
        e.aimAngle = ctx.angle + ctx.world.rng.range(-WOBBLE, WOBBLE);
      }
      moveAt(e, e.aimAngle, ai.cruiseSpeed);
  }
};
