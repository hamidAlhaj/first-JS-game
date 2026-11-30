import type { PyreFiendAI } from '../../config/enemies';
import { attackEvent, fireFan, moveAt, setAction, stop } from './common';
import type { Behaviour } from './common';

/**
 * Pyre Fiend: walks toward the nearest player; every 2 s stops (telegraph) and fires a fan of
 * slow fireballs. Below 50% HP it enrages: 40% faster and a 5-fireball fan.
 */
export const pyreFiendBehaviour: Behaviour<PyreFiendAI> = (ctx, ai) => {
  const e = ctx.enemy;
  if (!e.enraged && e.hp <= e.maxHp * ai.enrageAt) {
    e.enraged = true;
    ctx.world.events.push({ type: 'enemyEnraged', enemyId: e.id, x: e.x, y: e.y });
  }
  const speed = ai.speed * (e.enraged ? ai.enragedSpeedMultiplier : 1);

  if (e.action === 'windup') {
    stop(e);
    e.aimAngle = ctx.angle;
    if (e.actionTimer <= 0) {
      fireFan(ctx, {
        angle: ctx.angle,
        count: e.enraged ? ai.enragedFanCount : ai.fanCount,
        spreadDeg: ai.fanSpreadDeg,
        speed: ai.bulletSpeed,
        damage: ai.bulletDamage,
        kind: ai.bulletKind ?? 'fireball',
      });
      attackEvent(ctx, 'fan');
      setAction(e, 'move');
      // the windup is part of the interval: one attack every fireInterval seconds
      e.attackTimer = Math.max(0, ai.fireInterval - ai.windup);
    }
    return;
  }
  setAction(e, 'move');
  moveAt(e, ctx.angle, speed);
  if (e.attackTimer <= 0 && ctx.canSee && ctx.dist <= ai.range) {
    stop(e);
    setAction(e, 'windup', ai.windup);
  }
};
