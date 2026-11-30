import type { GolemAI } from '../../config/enemies';
import { attackEvent, fireFan, moveAt, setAction, stop } from './common';
import type { Behaviour } from './common';

/**
 * Wood Golem: walks slowly toward the nearest player; every `fireInterval` it stops, its chest
 * core glows (telegraph) and its branch arm fires a fan of seeds.
 */
export const golemBehaviour: Behaviour<GolemAI> = (ctx, ai) => {
  const e = ctx.enemy;
  if (e.action === 'windup') {
    stop(e);
    e.aimAngle = ctx.angle;
    if (e.actionTimer <= 0) {
      const facing = Math.cos(ctx.angle) < 0 ? -1 : 1;
      fireFan(ctx, {
        angle: ctx.angle,
        count: ai.fanCount,
        spreadDeg: ai.fanSpreadDeg,
        speed: ai.bulletSpeed,
        damage: ai.bulletDamage,
        kind: ai.bulletKind,
        fromX: e.x + ai.muzzleX * facing,
        fromY: e.y + ai.muzzleY,
      });
      attackEvent(ctx, 'seeds');
      setAction(e, 'move');
      e.attackTimer = Math.max(0, ai.fireInterval - ai.windup);
    }
    return;
  }
  setAction(e, 'move');
  if (ctx.dist > ai.holdDistance || !ctx.canSee) moveAt(e, ctx.angle, ai.speed);
  else stop(e);
  if (e.attackTimer <= 0 && ctx.canSee && ctx.dist <= ai.range) {
    stop(e);
    setAction(e, 'windup', ai.windup);
  }
};
