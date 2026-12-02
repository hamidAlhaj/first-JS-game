/**
 * Headless check for docs/GAME_DESIGN.md "Fairness rules" and the level table.
 * Run (bundles with the rolldown that Vite already installs, then runs in Node; no Phaser):
 *   node node_modules/.pnpm/rolldown@1.3.4/node_modules/rolldown/bin/cli.mjs ./scripts/audit.ts --platform node --format esm --file .audit/audit.mjs
 *   node .audit/audit.mjs
 */
import {
  ACOLYTE,
  APE,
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
const playerSpeed = HERO_ALAA.speed;

// 1. projectiles slower than the player, 2. telegraphs >= 0.5 s, 5. rings with gaps
if (ENEMY_BULLET.maxSpeed >= playerSpeed) fail(`ENEMY_BULLET.maxSpeed ${ENEMY_BULLET.maxSpeed} >= player ${playerSpeed}`);
for (const e of Object.values(ENEMIES)) {
  const ai = e.ai;
  const speeds: number[] = [];
  const telegraphs: number[] = [];
  switch (ai.behaviour) {
    case 'hopper':
      telegraphs.push(ai.hopWindup);
      break;
    case 'mine':
      // the burst is the documented exception (unavoidable by design); its hops are normal
      telegraphs.push(ai.hop.hopWindup);
      break;
    case 'shooter':
    case 'golem':
      speeds.push(ai.bulletSpeed);
      telegraphs.push(ai.windup);
      break;
    case 'tree':
      speeds.push(ai.bulletSpeed);
      telegraphs.push(ai.ringWindup);
      if (ai.ringGap < 1) fail(`${e.id}: ring without a gap`);
      // root slash: 0.4 s telegraph by design (documented exception)
      break;
    case 'dasher':
      speeds.push(ai.shardSpeed);
      telegraphs.push(ai.windup);
      break;
    case 'charger':
      telegraphs.push(ai.windup);
      break;
    case 'turret':
      speeds.push(ai.bulletSpeed);
      telegraphs.push(ai.windup);
      break;
    case 'lobber':
      // the landing shadow shows for the whole flight
      telegraphs.push(ai.flightTime);
      break;
    case 'roller':
    case 'puff':
    case 'bouncer':
      // contact only (limited by the 0.6 s contact rule); must not outrun the player
      speeds.push(ai.speed);
      break;
    case 'bomber':
      // 0.4 s fuse = documented exception; must still not outrun the player
      speeds.push(ai.speed);
      break;
    case 'slammer':
      telegraphs.push(ai.windup);
      break;
    case 'breather':
      telegraphs.push(ai.windup);
      break;
    case 'boss':
    case 'ape':
    case 'acolyte':
    case 'ashfang':
      // Ashfang: 0.25-0.35 s telegraphs by design (documented exception)
      break;
  }
  for (const s of speeds) if (s >= playerSpeed) fail(`${e.id}: projectile ${s} px/s >= player`);
  for (const t of telegraphs) if (t < FAIRNESS.minTelegraph) fail(`${e.id}: telegraph ${t}s < ${FAIRNESS.minTelegraph}s`);
}
for (const [name, t] of [
  ['gravemaw slam', BOSS.chainSlam.telegraph],
  ['gravemaw spray', BOSS.furnaceSpray.telegraph],
  ['gravemaw spiral', BOSS.spiralBurst.telegraph],
  ['gravemaw charge', BOSS.charge.telegraph],
  ['ape punch', APE.punch.telegraph],
  ['ape pound (phase 1)', APE.pound.telegraph[0]],
  ['ape pound (phase 2)', APE.pound.telegraph[1]],
  ['ape swing', APE.swing.telegraph],
  ['acolyte pistol', ACOLYTE.pistol.telegraph],
] as const) {
  if (t < FAIRNESS.minTelegraph) fail(`${name}: telegraph ${t}s`);
}
for (const [name, s] of [
  ['gravemaw slam ring', BOSS.chainSlam.ringSpeed],
  ['gravemaw spray', BOSS.furnaceSpray.speed],
  ['gravemaw spiral', BOSS.spiralBurst.speed],
  ['ape shockwave', APE.pound.ringSpeed],
  ['acolyte pistol', ACOLYTE.pistol.speed],
  ['acolyte run (chase)', ACOLYTE.runSpeed],
] as const) {
  if (s >= playerSpeed) fail(`${name}: ${s} px/s >= player`);
}
if (BOSS.chainSlam.ringGap < 1) fail('gravemaw slam ring without a gap');
if (APE.pound.ringGap < 1) fail('ape shockwave ring without a gap');
const armGap = (BOSS.spiralBurst.burstOff + 1) * BOSS.spiralBurst.speed * BOSS.spiralBurst.interval;
const needed = 2 * (BOSS.bulletRadius + 5);
if (armGap <= needed) fail(`gravemaw spiral: arm gap ${armGap}px <= ${needed}px`);

// levels: generate for many seeds; boss levels = start + arena; locked levels have no enemies yet
const gen = new DungeonGenerator();
for (let n = 1; n <= LEVEL_COUNT; n++) {
  const cfg = getLevel(n);
  for (let i = 0; i < 30; i++) {
    const d = gen.generate(`audit${i}`, cfg.number);
    const expect = cfg.mazeRooms > 0 ? 3 + cfg.mazeRooms : 1 + cfg.combatRooms + cfg.chestRooms + 1;
    if (d.rooms.length !== expect) fail(`level ${n} seed ${i}: ${d.rooms.length} rooms, expected ${expect}`);
    if (cfg.end === 'boss' && !d.rooms.some((r) => r.type === 'boss')) fail(`level ${n}: no boss room`);
  }
  const spawnable = Object.values(ENEMIES).filter((e) => e.spawn[cfg.number]);
  if (!cfg.locked && cfg.combatRooms > 0 && spawnable.length === 0) fail(`level ${n}: no enemies can spawn`);
  if (cfg.boss && !ENEMIES[cfg.boss]) fail(`level ${n}: unknown boss ${cfg.boss}`);
  console.log(
    `L${n} ${cfg.biome.padEnd(6)} ${cfg.name.padEnd(17)} ${cfg.locked ? 'LOCKED ' : cfg.alwaysOpen ? 'OPEN   ' : '       '}rooms ${cfg.combatRooms}+${cfg.chestRooms} ` +
      `boss ${cfg.boss ?? '-'} | ${spawnable.map((e) => e.id).join(', ')}`,
  );
}

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log('\nfairness + levels: OK');
