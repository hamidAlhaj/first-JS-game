import { AMISTAB, AMISTAB_FORM as F } from '../../config/amistab';
import type { AmistabAI } from '../../config/amistab';
import { boxHitsWall } from '../../movement/collideBox';
import { roomCenterPx } from '../../world/Dungeon';
import { stop } from './common';
import type { AIContext } from './common';
import { addMark, cancelMove, pharaohBehaviour, roomOf } from './pharaohAI';

/**
 * Amistab, the Pharaoh of Africa (config/amistab.ts). The moves come from the shared pyramid move
 * engine; this file only runs the story: forms, the level 11 choice and scripted defeat, and the
 * level 15 armor core. BossRuntime.form = current form, timer = clock in the form.
 */
export function amistabBehaviour(ctx: AIContext, ai: AmistabAI): void {
  const { world, enemy: e, dt } = ctx;
  const b = e.boss;
  if (!b) return;
  const fx = (f: 'choice' | 'armor' | 'defeat' | 'core' | 'break'): void => {
    world.events.push({ type: 'bossFx', enemyId: e.id, fx: f, x: e.x, y: e.y });
  };
  const toForm = (form: number): void => {
    cancelMove(e);
    b.form = form;
    b.timer = 0;
    b.step = 0;
  };

  switch (b.form) {
    case F.human: {
      e.undying = true; // the human form never dies — it changes
      if (ai.script === 'throne' && e.hp <= e.maxHp * AMISTAB.choiceAt) {
        toForm(F.choice);
        e.immune = true;
        world.choice = 'pending';
        fx('choice');
        return;
      }
      if (ai.script === 'final' && e.hp <= 1) {
        toForm(F.arming);
        e.immune = true;
        fx('armor');
        return;
      }
      pharaohBehaviour(ctx, ai.script === 'final' ? AMISTAB.humanFinal : AMISTAB.human);
      return;
    }
    case F.choice:
      stop(e);
      if (world.choice === 'no') {
        toForm(F.arming);
        fx('armor');
      }
      return;
    case F.arming:
      stop(e);
      b.timer += dt;
      if (b.timer < AMISTAB.armTime) return;
      grow(ctx, AMISTAB.radiusArmor);
      if (ai.script === 'throne') {
        toForm(F.armorScripted);
        world.nonLethal = true; // he overwhelms, he does not kill: the defeat is scripted
        e.auxTimer = AMISTAB.overwhelm;
      } else {
        toForm(F.armor);
        e.maxHp = AMISTAB.armorHp;
        e.hp = AMISTAB.armorHp;
      }
      e.attackTimer = 0.6;
      return;
    case F.armorScripted: {
      e.immune = true;
      if (b.step < 100) {
        // overwhelm for a while (whole moves), then the final slam
        if (e.auxTimer > 0 || b.attack !== null) {
          pharaohBehaviour(ctx, AMISTAB.armor);
          return;
        }
        stop(e);
        b.step = 100;
        b.timer = 0;
        b.attack = 'slam';
        e.action = 'windup';
        addMark(world, e, 'shadow', ctx.target.x, ctx.target.y, AMISTAB.finalSlam.radius, AMISTAB.finalSlam.tele, {});
        world.events.push({ type: 'bossAttack', enemyId: e.id, attack: 'slam', stage: 'telegraph', x: e.x, y: e.y });
        return;
      }
      stop(e);
      b.timer += dt;
      if (b.timer >= AMISTAB.finalSlam.tele) {
        e.action = 'attack';
        world.events.push({ type: 'bossAttack', enemyId: e.id, attack: 'slam', stage: 'release', x: e.x, y: e.y });
        world.scriptedDefeat = true;
        fx('defeat');
        toForm(F.done);
      }
      return;
    }
    case F.done:
      stop(e);
      e.immune = true;
      return;
    case F.armor:
      e.undying = true;
      e.immune = e.auxTimer <= 0; // only the open ankh core takes damage
      if (e.hp <= 1) {
        toForm(F.breaking);
        e.immune = true;
        fx('break');
        return;
      }
      pharaohBehaviour(ctx, AMISTAB.armor, (m) => {
        if (m.kind !== 'slam') return;
        e.auxTimer = AMISTAB.coreOpen;
        fx('core');
      });
      return;
    case F.breaking:
      stop(e);
      b.timer += dt;
      if (b.timer < AMISTAB.breakTime) return;
      toForm(F.duel);
      grow(ctx, AMISTAB.radiusHuman);
      e.maxHp = AMISTAB.duelHp;
      e.hp = AMISTAB.duelHp;
      e.undying = false;
      e.immune = false;
      e.attackTimer = 0.8;
      return;
    case F.duel:
      pharaohBehaviour(ctx, AMISTAB.duel);
      return;
    default:
      return;
  }
}

/** Change size; a growing armor that would stick in a wall steps to the room centre. */
function grow(ctx: AIContext, radius: number): void {
  const { world, enemy: e } = ctx;
  e.radius = radius;
  if (!boxHitsWall(world.grid, e.x, e.y, radius, radius)) return;
  const room = roomOf(world, e.x, e.y);
  if (!room) return;
  const c = roomCenterPx(room, world.grid.tileSize);
  e.x = c.x;
  e.y = c.y;
}
