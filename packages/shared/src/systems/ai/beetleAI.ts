import type { BeetleAI } from '../../config/enemies';
import { turnToward } from '../../util/math';
import { moveAt, setAction } from './common';
import type { Behaviour } from './common';

/**
 * Shield Beetle: plods forward in the direction its armored front faces, turning slowly
 * toward the nearest player — so the player can circle around to its side or back.
 */
export const beetleBehaviour: Behaviour<BeetleAI> = (ctx, ai) => {
  const e = ctx.enemy;
  e.aimAngle = turnToward(e.aimAngle, ctx.angle, ai.turnRate * ctx.dt);
  setAction(e, 'move');
  moveAt(e, e.aimAngle, ai.speed);
};
