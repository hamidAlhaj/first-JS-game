import type { WispAI } from '../../config/enemies';
import { attackEvent, fireFan, moveAt, setAction, stop } from './common';
import type { Behaviour } from './common';

/** Drifts back toward the player when farther than this, px. */
const LEASH = 140;
/** Only attacks players within this distance, px. */
const ATTACK_RANGE = 260;

/** Ember Wisp: floats about, glows (telegraph) and releases a ring of 8 slow fireballs every 3 s. */
export const wispBehaviour: Behaviour<WispAI> = (ctx, ai) => {
  const e = ctx.enemy;
  if (e.action === 'windup') {
    stop(e);
    if (e.actionTimer <= 0) {
      // alternate the ring's rotation so consecutive rings leave different gaps
      const offset = e.attackCount % 2 === 1 ? Math.PI / ai.ringCount : 0;
      e.attackCount++;
      fireFan(ctx, {
        angle: offset,
        count: ai.ringCount,
        spreadDeg: 360,
        speed: ai.bulletSpeed,
        damage: ai.bulletDamage,
        kind: ai.bulletKind ?? 'ember',
        gap: ai.ringGap,
        gapStart: ctx.world.rng.int(0, ai.ringCount - 1),
      });
      attackEvent(ctx, 'ring');
      setAction(e, 'move');
      // the windup is part of the interval: one attack every ringInterval seconds
      e.attackTimer = Math.max(0, ai.ringInterval - ai.windup);
    }
    return;
  }
  setAction(e, 'move');
  if (ctx.dist > LEASH) {
    moveAt(e, ctx.angle, ai.driftSpeed);
  } else {
    if (e.auxTimer <= 0) {
      e.auxTimer = ai.driftChangeInterval;
      e.aimAngle = ctx.world.rng.range(-Math.PI, Math.PI);
    }
    moveAt(e, e.aimAngle, ai.driftSpeed);
  }
  if (e.attackTimer <= 0 && ctx.dist <= ATTACK_RANGE) {
    stop(e);
    setAction(e, 'windup', ai.windup);
  }
};
