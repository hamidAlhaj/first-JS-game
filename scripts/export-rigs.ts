/**
 * Exports every puppet rig as Spine 4.2 JSON (art-source/rigs/<rig>/<rig>.json, for the Spine
 * Editor's "Import Data") and prints the part/pivot tables used in docs/ART_PIPELINE_2D.md §6.
 * Run (from the repo root):
 *   node node_modules/.pnpm/rolldown@1.3.4/node_modules/rolldown/bin/cli.mjs ./scripts/export-rigs.ts --platform node --format esm --file .audit/export-rigs.mjs
 *   node .audit/export-rigs.mjs            (writes JSON + prints markdown)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildAlaaRig } from '../apps/client/src/rig/rigs/alaa';
import { buildApeRig } from '../apps/client/src/rig/rigs/ape';
import { buildAncientTreeRig, buildDirtMoundRig, buildGrassMoundRig, buildSaplingRig, buildWoodGolemRig } from '../apps/client/src/rig/rigs/forest';
import {
  buildAcolyteRig,
  buildFrostEyeRig,
  buildGuardianCrystalRig,
  buildGuardianCubeRig,
  buildGuardianEyeRig,
  buildIceCrystalRig,
  buildIceCubeRig,
  buildIcePebbleRig,
  buildRollingSnowballRig,
  buildSnowmanRig,
  buildSnowPuffRig,
} from '../apps/client/src/rig/rigs/ice';
import { buildAshfangRig, buildBurningSkullRig, buildCinderDropRig, buildFurnaceBotRig, buildLavaBlobRig, buildLavaGolemRig } from '../apps/client/src/rig/rigs/lava';
import { GOD_BUILDERS, PYRAMID_HELPER_BUILDERS } from '../apps/client/src/rig/rigs/pyramid';
import { buildAmistabArmorRig, buildAmistabHumanRig } from '../apps/client/src/rig/rigs/amistab';
import type { RigDef } from '../apps/client/src/rig/RigBuilder';

const rigs: RigDef[] = [buildAlaaRig(), buildGrassMoundRig(), buildDirtMoundRig(), buildSaplingRig(), buildWoodGolemRig(), buildAncientTreeRig(), buildApeRig(),
  buildIcePebbleRig(), buildSnowPuffRig(), buildIceCrystalRig(), buildIceCubeRig(), buildRollingSnowballRig(), buildFrostEyeRig(), buildSnowmanRig(),
  buildGuardianEyeRig(), buildGuardianCrystalRig(), buildGuardianCubeRig(), buildAcolyteRig(),
  buildCinderDropRig(), buildLavaGolemRig(), buildLavaBlobRig(), buildFurnaceBotRig(), buildBurningSkullRig(), buildAshfangRig(),
  ...Object.values(GOD_BUILDERS).map((b) => b()), ...Object.values(PYRAMID_HELPER_BUILDERS).map((b) => b()), buildAmistabHumanRig(), buildAmistabArmorRig()];

for (const rig of rigs) {
  const dir = `art-source/rigs/${rig.name}`;
  mkdirSync(`${dir}/images`, { recursive: true });
  writeFileSync(`${dir}/${rig.name}.json`, JSON.stringify(rig.json, null, 2));

  // absolute pivots (setup pose has no rotation/scale, so offsets just add up)
  const abs = new Map<string, { x: number; y: number }>();
  for (const b of rig.json.bones) {
    const p = b.parent ? abs.get(b.parent) : undefined;
    abs.set(b.name, { x: (p?.x ?? 0) + (b.x ?? 0), y: (p?.y ?? 0) + (b.y ?? 0) });
  }
  const parentOf = new Map(rig.json.bones.map((b) => [b.name, b.parent ?? '—']));
  const skin = rig.json.skins[0]?.attachments ?? {};
  const lines: string[] = [];
  lines.push(`| Image (\`images/<name>.png\`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |`);
  lines.push('|---|---|---|---|---|---|');
  for (const slot of rig.json.slots) {
    const piv = abs.get(slot.bone) ?? { x: 0, y: 0 };
    for (const [img, att] of Object.entries(skin[slot.name] ?? {})) {
      const shown = slot.attachment === img ? '' : ' *(alt)*';
      lines.push(`| \`${img}\`${shown} | ${slot.name} | ${slot.bone} | ${Math.round(piv.x)}, ${Math.round(piv.y)} | ${parentOf.get(slot.bone)} | ${att.width} × ${att.height} |`);
    }
  }
  console.log(`\n<!-- rig:${rig.name} -->\n${lines.join('\n')}\n\nAnimations: ${Object.keys(rig.json.animations).map((a) => `\`${a}\``).join(' · ')}`);
}
