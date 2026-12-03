/**
 * Writes one Tiled map template per level (art-source/maps/level_XX.json, from a generated dungeon)
 * plus the `logic` tileset, and checks that every template loads back into the same level.
 * Run (from the repo root):
 *   node node_modules/.pnpm/rolldown@1.3.4/node_modules/rolldown/bin/cli.mjs ./scripts/export-maps.ts --platform node --format esm --file .audit/export-maps.mjs
 *   node .audit/export-maps.mjs
 * To make a map live, copy it to apps/client/src/assets/maps/ (docs/MAP_EDITING.md).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { DungeonGenerator, LEVEL_COUNT, dungeonFromTiled, dungeonToTiled } from '../packages/shared/src/index';
import type { LevelNumber } from '../packages/shared/src/index';

mkdirSync('art-source/maps', { recursive: true });
const gen = new DungeonGenerator();
for (let n = 1; n <= LEVEL_COUNT; n++) {
  const level = n as LevelNumber;
  const d = gen.generate('map', level);
  const map = dungeonToTiled(d);
  // self-check: the template loads back into the same tiles, rooms and doors
  const back = dungeonFromTiled(JSON.parse(JSON.stringify(map)), 'map', level);
  const same = back.grid.tiles.every((t, i) => t === d.grid.tiles[i]);
  if (!same || back.rooms.length !== d.rooms.length) throw new Error(`level ${n}: round trip differs`);
  for (const r of d.rooms) {
    const b = back.rooms.find((x) => x.id === r.id);
    if (!b || b.doors.length !== r.doors.length || b.type !== r.type || b.miniBoss !== r.miniBoss) throw new Error(`level ${n} ${r.id}: room/doors differ`);
  }
  // a broken file must be refused with a readable error (the game then generates the level)
  let refused = false;
  try {
    dungeonFromTiled({ ...map, layers: [] }, 'map', level);
  } catch {
    refused = true;
  }
  if (!refused) throw new Error('a map without layers was accepted');
  writeFileSync(`art-source/maps/level_${String(n).padStart(2, '0')}.json`, JSON.stringify(map));
}
writeFileSync(
  'art-source/maps/logic.tsj',
  JSON.stringify(
    {
      type: 'tileset',
      version: '1.10',
      tiledversion: '1.10.2',
      name: 'logic',
      image: 'logic.png',
      imagewidth: 80,
      imageheight: 16,
      tilewidth: 16,
      tileheight: 16,
      tilecount: 5,
      columns: 5,
      margin: 0,
      spacing: 0,
    },
    null,
    1,
  ),
);
console.log(`maps: ${LEVEL_COUNT} templates OK`);
