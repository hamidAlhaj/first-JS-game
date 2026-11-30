import type { ShooterAI } from '../../config/enemies';
import { attackEvent, fireFan, keepDistance, setAction, stop } from './common';
import type { Behaviour } from './common';

/** Sapling: keeps ~110 px away, glows (telegraph), throws one leaf every `fireInterval`. */
export const shooterBehaviour: Behaviour<ShooterAI> = (ctx, ai) => {
  const e = ctx.enemy;
  if (e.action === 'windup') {
    stop(e);
    e.aimAngle = ctx.angle;
    if (e.actionTimer <= 0) {
      fireFan(ctx, { angle: ctx.angle, count: 1, spreadDeg: 0, speed: ai.bulletSpeed, damage: ai.bulletDamage, kind: ai.bulletKind });
      attackEvent(ctx, 'leaf');
      setAction(e, 'move');
      // the windup is part of the interval: one attack every fireInterval seconds
      e.attackTimer = Math.max(0, ai.fireInterval - ai.windup);
    }
    return;
  }
  setAction(e, 'move');
  keepDistance(ctx, ai.preferredDistance, ai.distanceTolerance, ai.speed);
  if (e.attackTimer <= 0 && ctx.canSee && ctx.dist <= ai.range) {
    stop(e);
    setAction(e, 'windup', ai.windup);
  }
};
