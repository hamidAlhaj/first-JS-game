# Drawing levels by hand (دليل رسم الخرائط)

Levels are generated from a seed by default. Any level can instead be a **map drawn by hand** in the
free editor **Tiled** (https://www.mapeditor.org). When a hand-drawn map exists for a level, the game
uses it every time (same rooms and roads for everyone).

## العربي باختصار

1. نزّل برنامج **Tiled** (مجاني).
2. افتح قالب المرحلة من `art-source/maps/level_XX.json` (هو نسخة عن خريطة مولّدة، عدّل عليها أو امسح وارسم من جديد).
3. ارسم الأرض والجدران والطرقات بطبقة `tiles` (بلاط `logic`: أرض، جدار، جليد، حمم، درج).
4. بطبقة `rooms` ارسم مستطيل لكل غرفة **بترتيب مشي اللاعب**، ونوعها بخانة Class: `start` / `combat` / `chest` / `exit` / `boss` / `mini` / `final` / `maze`.
5. (اختياري) بطبقة `spawns` حط نقاط على أطراف الغرف: من هون بتفوت الوحوش.
6. احفظ بصيغة JSON وحط الملف بـ `apps/client/src/assets/maps/level_XX.json`. شغّل اللعبة — المرحلة صارت مرسومة باليد.

## 1. The files

| File | What |
|---|---|
| `art-source/maps/level_01.json` … `level_15.json` | templates (a generated layout per level) — start from these |
| `art-source/maps/logic.tsj` + `logic.png` | the `logic` tileset Tiled uses (5 tiles) |
| `apps/client/src/assets/maps/level_XX.json` | **live maps**: a file here replaces that level's generator |

Regenerate the templates: `node node_modules/.pnpm/rolldown@1.3.4/node_modules/rolldown/bin/cli.mjs ./scripts/export-maps.ts --platform node --format esm --file .audit/export-maps.mjs && node .audit/export-maps.mjs`

## 2. Layers

**`tiles`** (tile layer, tileset `logic`, 16 px per tile in the editor = 1 game tile):

| Tile | Meaning |
|---|---|
| 1 sand | floor (rooms and roads) |
| 2 dark | wall (an empty cell is a wall too; the map border is always wall) |
| 3 light blue | ice (slippery) |
| 4 orange | lava (burns) |
| 5 brown | stairs (walkable; pyramid) |

The look comes from the level's biome (forest / ice / lava / pyramid tileset), not from these colours.
Roads are just floor tiles between rooms — any shape, any width (3 tiles or more is comfortable).

**`rooms`** (object layer): one rectangle per room covering its FLOOR (not the walls around it).
- **Order matters:** list the rooms in the order the player walks through them (start first).
  Supply camps go outside the entrance of boss rooms (the door toward an earlier room).
- **Class** (or Type): `start` (exactly one), `combat`, `chest`, `exit` (portal), `boss`, `mini`
  (pyramid, one mini-boss), `final` / `maze` (level 6 only).
- Custom properties: `waves` (int, combat rooms), `miniBoss` (string, e.g. `bastet`; if missing, the
  level's list in `packages/shared/src/config/levels.ts` is used in order).
- **Doors are automatic:** every floor tile in the wall line around a room is a door (it closes when the
  fight starts). Leave walls where you want no door.

**`spawns`** (object layer, optional): points (Insert Point) inside a combat room, near its walls.
Wave monsters walk in from these. Without spawns they come through the doors and the wall middles.

## 3. Rules the game checks

- A map without a `tiles` layer, a `rooms` layer or a `start` room is refused; boss levels need a `boss`
  room. A refused map shows a "map error" message and the level is generated instead.
- Keep at least 56 px (3.5 tiles) between a spawn point and where the player enters, so nothing
  appears on top of the player (spawns closer than that to a player are skipped).
- Decoration (props, paintings) is not read from the map yet — walls get their decorations automatically.
