/**
 * Headless check for docs/GAME_DESIGN.md "Fairness rules" and the 9-level table.
 * Run (bundles with the rolldown that Vite already installs, then runs in Node; no Phaser):
 *   node node_modules/.pnpm/rolldown@1.3.4/node_modules/rolldown/bin/cli.mjs scripts/audit.ts --platform node --format esm --file .audit/audit.mjs
 *   node .audit/audit.mjs
 */
import {
  BOSS,
  DungeonGenerator,
  ENEMIES,
  ENEMY_BULLET,
  FAIRNESS,
  HERO_ALAA,
  LEVEL_COUNT,
  getLevel,
} from '../packages/shared/src/index';

const problems: string[] = [];
const fail = (msg: string): void => {
  problems.push(msg);
};

// 1. projectiles slower than the player
const playerSpeed = HERO_ALAA.speed;
if (ENEMY_BULLET.maxSpeed >= playerSpeed) fail(`ENEMY_BULLET.maxSpeed ${ENEMY_BULLET.maxSpeed} >= player ${playerSpeed}`);
for (const e of Object.values(ENEMIES)) {
  const ai = e.ai;
  const speeds: number[] = [];
  const telegraphs: number[] = [];
  switch (ai.behaviour) {
    case 'archer':
      speeds.push(ai.arrowSpeed);
      telegraphs.push(ai.windup);
      break;
    case 'wisp':
      speeds.push(ai.bulletSpeed);
      telegraphs.push(ai.windup);
      if (ai.ringGap < 1) fail(`${e.id}: ring without a gap`);
      break;
    case 'pyreFiend':
      speeds.push(ai.bulletSpeed);
      telegraphs.push(ai.windup);
      break;
    case 'drone':
      telegraphs.push(ai.chargeTime);
      break;
    case 'bat':
      telegraphs.push(ai.diveWindup);
      break;
    case 'slime':
      telegraphs.push(ai.hopWindup);
      break;
    case 'beetle':
    case 'boss':
      break;
  }
  for (const s of speeds) if (s >= playerSpeed) fail(`${e.id}: projectile ${s} px/s >= player`);
  for (const t of telegraphs) if (t < FAIRNESS.minTelegraph) fail(`${e.id}: telegraph ${t}s < ${FAIRNESS.minTelegraph}s`);
}
// boss attacks
const b = BOSS;
for (const [name, t] of [
  ['slam', b.chainSlam.telegraph],
  ['spray', b.furnaceSpray.telegraph],
  ['spiral', b.spiralBurst.telegraph],
  ['charge', b.charge.telegraph],
  ['summon', b.summon.telegraph],
] as const) {
  if (t < FAIRNESS.minTelegraph) fail(`boss ${name}: telegraph ${t}s`);
}
for (const [name, s] of [
  ['slam ring', b.chainSlam.ringSpeed],
  ['spray', b.furnaceSpray.speed],
  ['spiral', b.spiralBurst.speed],
] as const) {
  if (s >= playerSpeed) fail(`boss ${name}: ${s} px/s >= player`);
}
if (b.chainSlam.ringGap < 1) fail('boss slam ring without a gap');
// spiral: gap along an arm = (burstOff + 1) volleys × spacing; must fit bullet + player
const armGap = (b.spiralBurst.burstOff + 1) * b.spiralBurst.speed * b.spiralBurst.interval;
const needed = 2 * (b.bulletRadius + 5);
if (armGap <= needed) fail(`boss spiral: arm gap ${armGap}px <= ${needed}px`);

// 2. every level generates for many seeds; level 3 = start + boss only
const gen = new DungeonGenerator();
for (let n = 1; n <= LEVEL_COUNT; n++) {
  const cfg = getLevel(n);
  for (let i = 0; i < 30; i++) {
    const d = gen.generate(`audit${i}`, cfg.number);
    const types = d.rooms.map((r) => r.type);
    const expect = 1 + cfg.combatRooms + cfg.chestRooms + 1;
    if (d.rooms.length !== expect) fail(`level ${n} seed ${i}: ${d.rooms.length} rooms, expected ${expect}`);
    if (cfg.end === 'boss' && !types.includes('boss')) fail(`level ${n}: no boss room`);
  }
  const spawnable = Object.values(ENEMIES).filter((e) => e.spawn[cfg.number]);
  if (cfg.combatRooms > 0 && spawnable.length === 0) fail(`level ${n}: no enemies can spawn`);
  if (cfg.boss && !ENEMIES[cfg.boss]) fail(`level ${n}: unknown boss ${cfg.boss}`);
  console.log(
    `L${n} ${cfg.biome.padEnd(6)} ${cfg.name.padEnd(17)} rooms ${cfg.combatRooms}+${cfg.chestRooms} hp×${cfg.enemyHpMultiplier} elite ${cfg.eliteChance} ` +
      `boss ${cfg.boss ?? '-'} | ${spawnable.map((e) => e.id).join(', ')}`,
  );
}

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log('\nfairness + levels: OK');
