import { ENEMY_BULLET } from '../../config/combat';
import type { ArcherAI } from '../../config/enemies';
import { attackEvent, fireFan, keepDistance, setAction, stop } from './common';
import type { Behaviour } from './common';

/** Bone Archer: keeps ~120 px away, draws (telegraph), looses one slow arrow every 1.5 s. */
export const archerBehaviour: Behaviour<ArcherAI> = (ctx, ai) => {
  const e = ctx.enemy;
  if (e.action === 'windup') {
    stop(e);
    e.aimAngle = ctx.angle;
    if (e.actionTimer <= 0) {
      fireFan(ctx, {
        angle: ctx.angle,
        count: 1,
        spreadDeg: 0,
        speed: ai.arrowSpeed,
        damage: ai.arrowDamage,
        kind: ai.bulletKind ?? 'arrow',
        radius: ENEMY_BULLET.arrowRadius,
      });
      attackEvent(ctx, 'arrow');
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
