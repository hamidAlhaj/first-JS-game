import { isHittable } from '../types/EnemyState';
import { getWeapon } from '../config/weapons';
import type { MeleeWeaponConfig, RangedWeaponConfig } from '../config/weapons';
import type { InputCommand } from '../types/InputCommand';
import type { PlayerState } from '../types/PlayerState';
import { DEG_TO_RAD, angleDiff, distSq } from '../util/math';
import type { World } from '../world/World';
import { findAutoAimTarget } from './AutoAim';
import { damageEnemy, tickPlayerVitals } from './DamageRules';
import { spawnBullet } from './spawnBullet';

const TIMER_EPSILON = 1e-6;

/**
 * Player-side combat for one fixed step: weapon swap, aim (with auto-aim),
 * attacking with the active weapon, melee bullet-cutting, vitals.
 * Runs after movement. Pure logic on the World — the server will run it too.
 */
export class CombatSystem {
  updatePlayer(world: World, player: PlayerState, cmd: InputCommand, dt: number): void {
    tickPlayerVitals(player, dt);
    if (player.state !== 'alive') return;

    if (player.attackCooldown > 0) {
      player.attackCooldown -= dt;
      // float error: 24 steps of 1/60 s must fully clear a 0.4 s cooldown
      if (player.attackCooldown < TIMER_EPSILON) player.attackCooldown = 0;
    }
    if (cmd.swap) this.swap(world, player);
    this.resolveAim(world, player, cmd);

    const weapon = getWeapon(player.weapons[player.activeSlot]);
    if (weapon?.kind === 'melee' && player.meleeTimer > 0) {
      player.meleeTimer = Math.max(0, player.meleeTimer - dt);
      this.cutBullets(world, player, weapon);
    }

    // no attacks while a skill drives the body (e.g. mid-dash)
    if (!cmd.attack || !weapon || player.attackCooldown > 0 || player.skillTimer > 0) return;
    if (player.ammo < weapon.ammoCost) {
      // out of ammo: switch to the sword (it needs none) instead of clicking empty
      if (cmd.attack && player.attackCooldown <= 0) this.swap(world, player);
      return;
    }
    player.ammo -= weapon.ammoCost;
    player.attackCooldown = 1 / weapon.fireRate;

    if (weapon.kind === 'ranged') this.fire(world, player, weapon);
    else this.slash(world, player, weapon);
  }

  private swap(world: World, player: PlayerState): void {
    if (player.weapons.length < 2) return;
    player.activeSlot = (player.activeSlot + 1) % player.weapons.length;
    player.meleeTimer = 0;
    world.events.push({ type: 'swap', ownerId: player.id, weaponId: player.weapons[player.activeSlot] ?? '' });
  }

  /** Auto-aim at the nearest visible enemy, otherwise use the commanded aim. */
  private resolveAim(world: World, player: PlayerState, cmd: InputCommand): void {
    const target = findAutoAimTarget(world.grid, world.enemies, player.x, player.y);
    if (target) {
      player.aimAngle = Math.atan2(target.y - player.y, target.x - player.x);
      player.autoAimTargetId = target.id;
    } else {
      if (Number.isFinite(cmd.aimAngle)) player.aimAngle = cmd.aimAngle;
      player.autoAimTargetId = null;
    }
    const ax = Math.cos(player.aimAngle);
    if (Math.abs(ax) > 0.01) player.facing = ax < 0 ? -1 : 1;
  }

  private fire(world: World, player: PlayerState, weapon: RangedWeaponConfig): void {
    const halfSpread = (weapon.spreadDeg / 2) * DEG_TO_RAD;
    const mx = player.x + Math.cos(player.aimAngle) * weapon.muzzleOffset;
    const my = player.y + Math.sin(player.aimAngle) * weapon.muzzleOffset;
    for (let i = 0; i < weapon.pellets; i++) {
      const angle = player.aimAngle + world.rng.range(-halfSpread, halfSpread);
      spawnBullet(world, {
        team: 'player',
        kind: 'pistol',
        ownerId: player.id,
        x: mx,
        y: my,
        angle,
        speed: weapon.bulletSpeed,
        damage: weapon.damage,
        radius: weapon.bulletRadius,
        lifetime: weapon.bulletLifetime,
      });
    }
    world.events.push({ type: 'shot', ownerId: player.id, weaponId: weapon.id, x: mx, y: my, angle: player.aimAngle });
  }

  private slash(world: World, player: PlayerState, weapon: MeleeWeaponConfig): void {
    player.meleeTimer = weapon.activeTime;
    player.meleeAngle = player.aimAngle;
    world.events.push({
      type: 'melee',
      ownerId: player.id,
      weaponId: weapon.id,
      x: player.x,
      y: player.y,
      angle: player.meleeAngle,
      arcDeg: weapon.arcDeg,
      range: weapon.range,
    });

    const halfArc = (weapon.arcDeg / 2) * DEG_TO_RAD;
    for (const e of world.enemies.values()) {
      if (!isHittable(e)) continue;
      if (!inArc(player.x, player.y, player.meleeAngle, halfArc, weapon.range + e.radius, e.x, e.y)) continue;
      const hitAngle = Math.atan2(e.y - player.y, e.x - player.x);
      damageEnemy(world, e, weapon.damage, hitAngle, weapon.knockback);
    }
    this.cutBullets(world, player, weapon);
  }

  /** Deletes enemy bullets inside the active slash. */
  private cutBullets(world: World, player: PlayerState, weapon: MeleeWeaponConfig): void {
    if (!weapon.destroysBullets) return;
    const halfArc = (weapon.arcDeg / 2) * DEG_TO_RAD;
    for (const b of world.bullets.items) {
      if (!b.active || b.team !== 'enemy') continue;
      if (!inArc(player.x, player.y, player.meleeAngle, halfArc, weapon.range + b.radius, b.x, b.y)) continue;
      world.events.push({ type: 'bulletCut', x: b.x, y: b.y });
      world.bullets.release(b);
    }
  }
}

/** Point within `range` of (cx, cy) and within ±halfArc of `angle`. Very close points always count. */
function inArc(cx: number, cy: number, angle: number, halfArc: number, range: number, x: number, y: number): boolean {
  const d2 = distSq(cx, cy, x, y);
  if (d2 > range * range) return false;
  if (d2 < 16) return true;
  return Math.abs(angleDiff(Math.atan2(y - cy, x - cx), angle)) <= halfArc;
}
