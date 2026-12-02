# Art Pipeline 2D — from pixel art to smooth high-resolution animation

Status (2026-11-30): **A1 (HD rendering) and A2 (puppet runtime) are done**, and the Forest is fully
HD: Alaa, the five Forest monsters and the Banana Ape are puppets with TEMPORARY parts drawn in code
(smooth vector shapes, no pixels) under the exact image names below, plus HD tiles, bullets,
pickups, props and HUD. The artist's real PNG parts replace them with no code changes (§5).
Next: A3 (PSD → parts export tool), then real art. Gravemaw (level 9) keeps its sprite for now.
Goal: replace the 480×270 pixel-art look with smooth HD 2D characters, **without touching game
logic** (`packages/shared`) and keeping the multiplayer-ready architecture from CLAUDE.md.

Decision (ours): **start with (1) code-driven puppet animation from body-part PNGs**, built so the
*same body-part art and the same rig data* open in **Spine** later.

---

## 1. The three options compared

| | (1) Puppet from body parts (our code) | (2) Spine + official Phaser runtime | (3) Frame-by-frame sprite sheets |
|---|---|---|---|
| **What it is** | Each character is ~8–25 separate PNG parts (head, arms, legs…). Our code places them on a bone hierarchy and animates bone rotation / position / scale from keyframe data. | Same idea, but the artist rigs and animates in the Spine Editor; the `spine-phaser-v3` runtime plays it. Adds meshes (bending), IK, constraints. | Every animation frame is a full drawing. Played like a flip-book. |
| **Artist workflow** | Draw the character once in a **layered file** (Krita / Photoshop / Affinity / GIMP → PSD), one layer per part, in a neutral pose, plus a dot on each joint. No animation tool needed: animations are made in our JSON/keyframe tool (Claude writes them, artist reviews and tweaks timing). | Same layered drawing, then the artist imports it into Spine, places bones, animates in Spine's timeline (good animation tool, a learning curve of a few days). | Draw and paint every frame of every animation, keeping the character "on model". Most hand-work by far. |
| **Software cost** | $0 (Krita is free). | Spine **Essential $69** (rigid parts, no meshes/IK) or **Professional $379** (meshes, IK) — per named person (2 computers each), for companies under $500k/year revenue (Enterprise above). Prices as listed on esotericsoftware.com in Nov 2026. Spine's licence also requires a licence for the **developer who integrates the runtime**, so budget one for the artist and one for whoever integrates. Check the licence text before buying. | $0. |
| **Art effort (rough)** | Low per animation: parts are drawn once (≈ 1–2 days per character for a skilled artist), every new animation is just data. | Same drawing time + rigging (≈ ½–1 day per character) + animating in Spine. Best result per hour once learned. | High: ~30–60 frames per character × 7 enemies + hero + boss ≈ **300–450 painted frames**. Weeks of work; every later change (new animation, new outfit) means more frames. |
| **File size (download)** | Small: one atlas per character. All characters fit in **one 2048×2048 atlas ≈ 1–2 MB PNG**. | Same atlas + tiny skeleton files (≈ 10–60 KB each). Meshes add a little. | Large: ≈ 300–450 frames. At 1080p display size ≈ 8–15 MB PNG; at 2× quality ≈ 4× more. |
| **GPU memory** | ≈ 16 MB (one 2048² atlas) for all characters. | Same as (1). | ≈ 20 MB at 1080p scale; ≈ 80 MB at 2× — too much for mid-range phones. Needs splitting / loading per level. |
| **Performance, mid-range Android** | Very good. ~150 part sprites on screen in a busy level 3 wave (hero 20, 9 enemies × ~12, boss ~25), all from one atlas → **1–2 draw calls**. Bone math is a few hundred small matrix multiplies per frame — negligible next to the 16.7 ms frame budget (to be measured on a phone in step A8). | Good. Rigid parts cost the same as (1). Meshes are skinned on the CPU, so keep mesh count modest. Each skeleton may break Phaser's batch: tens of skeletons are fine. | Best CPU (1 sprite per character) but worst memory and download. |
| **Look** | Clean "cut-out / paper puppet" motion, smooth because everything is sub-pixel and filtered. Cloth/scarf sway via short chains of parts. | Same, plus soft bending (meshes), squash, foot planting (IK). Highest quality. | Anything the artist can draw (smears, true perspective turns). Hand-drawn feel. |
| **Effort to switch later** | **To Spine: low–medium.** Our rig file *is* a Spine-JSON subset and the parts already follow Spine's image naming, so the artist opens it in Spine (Import Data) and keeps working. We swap one renderer class. **To frames: low** (we can bake puppet animations into sprite sheets offline). | High lock-in to the Spine Editor + runtime version (editor 4.x must match runtime 4.x). | **To (1) or (2): high** — frames can't become parts; the artist redraws each character as parts. |

**Why (1) now:** no licence cost, smallest files, best memory profile on phones, the artist only draws
each character once, and every animation stays editable as data. Structured as a Spine subset, it
upgrades to (2) when we want meshes/IK — with the same art.

---

## 2. New resolution — game logic units stay unchanged

The simulation in `packages/shared` works in **logic units** (today 1 logic unit = 1 screen pixel):
the view is 480×270 units, tiles are 16 units, Alaa walks 90 units/s, hitboxes are in units.
**None of that changes.** We only change how many screen pixels one unit covers.

| | Now | HD |
|---|---|---|
| Canvas (internal resolution) | 480×270 | **1920×1080** (Scale.FIT, landscape) — "Standard" quality option 1280×720 for weak phones |
| Main camera zoom | 1 | **4** (1080p) / 2.667 (720p) → the camera still shows exactly 480×270 logic units |
| 1 logic unit on screen | 1 px | **4 px** at 1080p |
| Tile (16 units) | 16 px | **64 px** |
| `pixelArt` / `roundPixels` | true / true | **false / false** (smooth filtering, sub-pixel motion) + mipmaps on atlases |
| HUD (UIScene) | 480×270 layout | **same 480×270 layout values**, UIScene camera zoom 4, text at high resolution |
| `shared/` | — | **unchanged** (no import, constant or rule changes) |

So `GAME_WIDTH/GAME_HEIGHT` (logic view) and `TILE_SIZE` keep their values; a new client-only
`RENDER_SCALE` (4) and canvas size are added. Touch input (joystick area, buttons) converts pointer
positions through the UI camera, so its layout numbers stay in logic units too.

**Art scale rule:** artists draw **masters at 8 px per logic unit (2× of 1080p)**. The game ships an
atlas at **4 px per unit** (1080p). The 2× masters stay in `art-source/` for close-ups (boss intro
zoom), tablets, or a future 4K option — no redraw needed.

| Thing | Logic size (units) | Shipped @1080p (px) | Master @2× (px) |
|---|---|---|---|
| Alaa (whole figure, standing) | 16 × 24 | 64 × 96 | 128 × 192 |
| Small monster (Grass Mound, Dirt Mound) | 16 × 16 | 64 × 64 | 128 × 128 |
| Medium monster (Sapling, Wood Golem; Ancient Tree ≈ 28) | 24 × 24 | 96 × 96 | 192 × 192 |
| Boss (Banana Ape, Gravemaw) | 48 × 48 | 192 × 192 | 384 × 384 |
| Floor / wall tile | 16 × 16 | 64 × 64 | 128 × 128 |
| Bullet | 4–8 | 16–32 | 32–64 |
| Pickup | 8 × 8 | 32 × 32 | 64 × 64 |
| Weapon (held) | 16×8 – 24×12 | 64×32 – 96×48 | 128×64 – 192×96 |

(The figure sizes are the bounding box of the whole character in its rest pose; parts are listed below.)

---

## 3. How it stays multiplayer-ready

- **Animation is 100% client-side presentation.** The server never knows about bones, parts or
  animation clips. Rig files live in `apps/client`, not in `shared`.
- **Animations are chosen from the existing serializable state only** — `state`, `action`
  (`idle/move/windup/attack/cooldown`), `facing`, `aimAngle`, velocity, `skillTimer`,
  `invulnTimer`, `stunTimer`, `boss.attack`, `boss.phase` — plus one-shot `CombatEvent`s
  (`shot`, `melee`, `enemyAttack`, `enemyHit`, `enemyKilled`, `bossAttack`…). These already
  exist and are what the server will broadcast in Phase 2. **No new fields in `shared` are needed.**
- **No root motion.** Animations never move the character's logic position; dashes, knockback and
  charges are simulated and the puppet just follows. Hitboxes stay the config circles/boxes.
- **Remote players** are animated exactly like the local one, from their interpolated state.
- **One renderer interface** (`RigView`) with two implementations: `PuppetRigView` now,
  `SpineRigView` later. Scenes only talk to the interface.

---

## 4. Rig format (Spine-compatible subset)

One rig per character: `<name>.json`, written in **Spine 4.2 skeleton-JSON format**, using only:

- `skeleton` header, **bones** (`name, parent, x, y, rotation, scaleX, scaleY, length`),
- **slots** (`name, bone, attachment`; the slot list order = draw order),
- **region attachments** in the `default` skin (`x, y, rotation, width, height` = where the PNG sits relative to its bone),
- extra **skins** for variants (e.g. `elite`),
- **animations** with bone `rotate / translate / scale` timelines, slot `attachment` (swap image, e.g. open/closed mouth) and `rgba` timelines, `events` (footstep, release), curves `linear / stepped / bezier`.

Not used in phase A (need Spine Professional later): meshes, weights, IK/path/transform constraints, clipping.
Because it is real Spine JSON, the artist can later **Import Data** into the Spine Editor with the
same `images/` folder and continue. (We will verify the import with the Spine trial before relying on it — migration step A3.)

**Key concept for the artist — the pivot is the bone.** Each part rotates around one point (its
joint). In Spine terms that point is the bone origin; the image is placed relative to it.

---

## 5. File naming and delivery

- Lowercase `snake_case`, no spaces. Characters face **right**; use **front / back** (nearer /
  farther from the viewer), never left/right. Chains are numbered from the root: `scarf_tail_1…3`.
- Image names = Spine attachment names → files `images/<image>.png`.

```
art-source/rigs/<rig>/<rig>.psd         ← layered master (@2×), one layer per part, rest pose
art-source/rigs/<rig>/<rig>.json        ← the rig as Spine 4.2 JSON (exported by scripts/export-rigs.ts,
                                           open it in the Spine Editor with "Import Data")
apps/client/src/assets/rigs/<rig>/images/<image>.png   ← DROP THE REAL PARTS HERE (any resolution)
```

**Drop-in rule (works today):** put a PNG named exactly like an image in the tables below into
`apps/client/src/assets/rigs/<rig>/images/` (e.g. `alaa/images/head.png`). Vite picks it up at build
time and it replaces the drawn placeholder; it is scaled to the listed size, so masters at 8 px per
logic unit fit exactly. Parts without a PNG keep their placeholder. **No code changes.**
`<rig>` = `alaa`, `grass_mound`, `dirt_mound`, `sapling`, `wood_golem`, `ancient_tree`, `banana_ape`, `ice_pebble`, `snow_puff`, `ice_crystal`, `ice_cube`, `rolling_snowball`, `frost_eye`, `snowman`, `frost_eye_guardian`, `ice_crystal_guardian`, `ice_cube_guardian`, `frost_acolyte`, `cinder_drop`, `lava_golem`, `lava_blob`, `furnace_bot`, `burning_skull`, `ashfang`.
Today the rigs live in code (`apps/client/src/rig/rigs/*.ts`, written in rest-pose coordinates);
an atlas packer comes with step A3/A8.

**What the artist delivers per character:** one layered PSD (Krita/Photoshop/Affinity/GIMP can all
save PSD) at master scale, transparent background, with:
1. one **layer per part**, named exactly as in the tables below, drawn **complete** (draw the hidden
   part of a shoulder or hip too — joints overlap so nothing tears when they rotate);
2. the character assembled in a **relaxed rest pose** (standing, arms slightly away from the body,
   facing right);
3. a layer group named **`pivots`** with one small dot per part, layer named `pivot_<part>`, placed
   on that part's joint (where it should rotate). Our export script turns dots into bone origins.
4. Optional `ref_*` layers (reference, ignored).

**PNG export (done by our script, not by hand):** each part trimmed to its pixels + 2 px padding,
RGBA, straight alpha, sRGB. Atlas packed with 2 px padding/extrusion, power-of-two size, max 2048×2048.

---

## 6. Body parts and pivot points

These tables are generated from the rigs the game uses (`node .audit/export-rigs.mjs`, see
scripts/export-rigs.ts), so they are exact. Coordinates are **master px** (8 per logic unit) in the
**rest pose**: origin between the feet, **x to the right (the way the character faces), y UP**.
"Pivot" = the point the image rotates around (its bone's origin) — put the `pivot_<part>` dot there.
"Size" = the box the image is drawn into (the artist may draw slightly bigger/smaller; it is scaled).
Rows are in **draw order, back to front**. *(alt)* = another image for the same slot, swapped in by
animations (e.g. `mouth_open`). Characters face **right**; `front`/`back` = nearer/farther limb.

### 6.1 Alaa — hooded wanderer (logic 16 × 24 → master 128 × 192)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `scarf_tail_3` | scarf_tail_3 | scarf_tail_3 | -48, 128 | scarf_tail_2 | 26 × 14 |
| `scarf_tail_2` | scarf_tail_2 | scarf_tail_2 | -30, 132 | scarf_tail_1 | 30 × 16 |
| `scarf_tail_1` | scarf_tail_1 | scarf_tail_1 | -8, 136 | neck | 30 × 18 |
| `hood_back` | hood_back | head | 4, 140 | neck | 62 × 60 |
| `arm_upper_back` | arm_upper_back | arm_upper_back | -10, 124 | torso | 18 × 34 |
| `arm_lower_back` | arm_lower_back | arm_lower_back | -11, 98 | arm_upper_back | 16 × 32 |
| `hand_back` | hand_back | hand_back | -11, 74 | arm_lower_back | 16 × 16 |
| `thigh_back` | thigh_back | thigh_back | -8, 68 | pelvis | 22 × 38 |
| `shin_back` | shin_back | shin_back | -8, 38 | thigh_back | 20 × 36 |
| `foot_back` | foot_back | foot_back | -8, 10 | shin_back | 30 × 14 |
| `cloak_back` | cloak_back | cloak_back | -4, 126 | torso | 60 × 66 |
| `pelvis` | pelvis | pelvis | 0, 70 | root | 46 × 24 |
| `thigh_front` | thigh_front | thigh_front | 8, 66 | pelvis | 22 × 38 |
| `shin_front` | shin_front | shin_front | 8, 36 | thigh_front | 20 × 36 |
| `foot_front` | foot_front | foot_front | 8, 8 | shin_front | 30 × 14 |
| `torso` | torso | torso | 0, 78 | pelvis | 54 × 60 |
| `cloak_front` | cloak_front | cloak_front | 6, 122 | torso | 44 × 50 |
| `neck` | neck | neck | 2, 132 | torso | 20 × 20 |
| `scarf_neck` | scarf_neck | neck | 2, 132 | torso | 50 × 22 |
| `head` | head | head | 4, 140 | neck | 60 × 60 |
| `goggles` | goggles | goggles | 14, 164 | head | 40 × 16 |
| `arm_upper_front` | arm_upper_front | arm_upper_front | 10, 122 | torso | 18 × 34 |
| `arm_lower_front` | arm_lower_front | arm_lower_front | 11, 96 | arm_upper_front | 16 × 32 |
| `hand_front` | hand_front | hand_front | 12, 72 | arm_lower_front | 18 × 18 |

Animations: `idle` · `run` · `dash` · `hit` · `death`

`weapon_grip` is a bone without an image: weapons (`weapons/old_pistol.png`, `weapons/iron_sword.png`,
HD textures) are drawn at it, rotated to the aim by code.

### 6.2 Grass Mound (green striped mound, eyes; master ≈ 120 × 100)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `grass_tuft_1` | grass_tuft_1 | grass_tuft_1 | -26, 62 | body | 28 × 24 |
| `grass_tuft_2` | grass_tuft_2 | grass_tuft_2 | 20, 66 | body | 28 × 24 |
| `body` | body | body | 0, 0 | root | 116 × 70 |
| `eye_back` | eye_back | eye_back | -18, 36 | body | 22 × 24 |
| `eye_front` | eye_front | eye_front | 22, 36 | body | 22 × 24 |
| `mouth_closed` | mouth | mouth | 4, 20 | body | 18 × 10 |
| `mouth_open` *(alt)* | mouth | mouth | 4, 20 | body | 18 × 14 |

Animations: `idle` · `windup` · `hop` · `death`

### 6.3 Dirt Mound — hidden mine (brown mound, sleepy eyes; master ≈ 120 × 70)

`bump` is the tiny dirt bump shown while it is buried (everything else hidden); `burst` pops it out.

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `bump` *(alt)* | bump | root | 0, 0 | — | 56 × 20 |
| `body` | body | body | 0, 0 | root | 118 × 62 |
| `pebble_1` | pebble_1 | pebble_1 | -30, 30 | body | 14 × 12 |
| `pebble_2` | pebble_2 | pebble_2 | 28, 44 | body | 12 × 10 |
| `eye_closed` | eye_back | eye_back | -18, 30 | body | 22 × 14 |
| `eye_open` *(alt)* | eye_back | eye_back | -18, 30 | body | 20 × 22 |
| `eye_closed` | eye_front | eye_front | 22, 30 | body | 22 × 14 |
| `eye_open` *(alt)* | eye_front | eye_front | 22, 30 | body | 20 × 22 |
| `mouth_closed` | mouth | mouth | 4, 16 | body | 16 × 9 |
| `mouth_open` *(alt)* | mouth | mouth | 4, 16 | body | 18 × 14 |

Animations: `buried` · `burst` · `idle` · `windup` · `hop` · `death`

### 6.4 Sapling (walking sapling with leaf arms; master ≈ 60 × 196)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `leg_back` | leg_back | hip_back | -8, 50 | root | 18 × 52 |
| `leaf_arm_back` | leaf_arm_back | leaf_arm_back | -14, 110 | trunk | 22 × 44 |
| `sprout_1` | sprout_1 | sprout_1 | -8, 150 | trunk | 22 × 40 |
| `sprout_3` | sprout_3 | sprout_3 | 12, 150 | trunk | 22 × 40 |
| `trunk` | trunk | trunk | 0, 50 | root | 44 × 108 |
| `sprout_2` | sprout_2 | sprout_2 | 2, 154 | trunk | 22 × 44 |
| `eyes_open` | eyes | eyes | 8, 126 | trunk | 30 × 14 |
| `eyes_glow` *(alt)* | eyes | eyes | 8, 126 | trunk | 40 × 26 |
| `leg_front` | leg_front | hip_front | 8, 50 | root | 18 × 52 |
| `leaf_arm_front` | leaf_arm_front | leaf_arm_front | 14, 108 | trunk | 22 × 44 |

Animations: `idle` · `walk` · `windup` · `attack` · `death`

### 6.5 Wood Golem (wood body, green core, one branch arm that shoots; master ≈ 110 × 172)

The seeds leave the tip of `branch_arm_lower` (logic muzzle offset in `shared/config/enemies.ts`).

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `arm_back` | arm_back | arm_back | -24, 104 | torso | 22 × 36 |
| `roots` | roots | roots | 0, 0 | root | 92 × 46 |
| `torso` | torso | torso | 0, 40 | roots | 70 × 86 |
| `core` | core | core | 4, 86 | torso | 26 × 26 |
| `head` | head | head | 0, 122 | torso | 44 × 50 |
| `branch_arm_upper` | branch_arm_upper | branch_arm_upper | 24, 104 | torso | 34 × 18 |
| `branch_arm_lower` | branch_arm_lower | branch_arm_lower | 50, 104 | branch_arm_upper | 34 × 26 |

Animations: `idle` · `walk` · `windup` · `attack` · `death`

### 6.6 Ancient Tree (rooted; canopy, angry face, two branch fists, two slashing roots; master ≈ 180 × 225)

`root_glow` is the glow shown during the 0.4 s root-slash telegraph.

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `root_back` | root_back | root_back | -24, 14 | trunk | 60 × 30 |
| `branch_back` | branch_back | branch_back | -26, 96 | trunk | 34 × 30 |
| `fist_back` | fist_back | fist_back | -54, 120 | branch_back | 26 × 26 |
| `trunk` | trunk | trunk | 0, 0 | root | 76 × 140 |
| `face_calm` | face | face | 6, 76 | trunk | 52 × 34 |
| `face_angry` *(alt)* | face | face | 6, 76 | trunk | 52 × 34 |
| `branch_front` | branch_front | branch_front | 26, 96 | trunk | 34 × 30 |
| `fist_front` | fist_front | fist_front | 54, 120 | branch_front | 26 × 26 |
| `canopy` | canopy | canopy | 0, 140 | trunk | 150 × 96 |
| `canopy_front` | canopy_front | canopy | 0, 140 | trunk | 60 × 34 |
| `root_front` | root_front | root_front | 24, 14 | trunk | 60 × 30 |
| `root_glow` *(alt)* | root_glow | trunk | 0, 0 | root | 170 × 44 |

Animations: `idle` · `ring_windup` · `ring` · `slash_windup` · `slash` · `death`

### 6.7 Banana Ape — level 3 boss (master ≈ 290 × 370)

Phase 1 shows `banana_back` (on his back); from the Banana Draw on, `banana_held` (in his front fist).

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `tail` | tail | tail | -70, 120 | pelvis | 70 × 84 |
| `banana_back` | banana_back | banana_back | -50, 230 | torso | 50 × 130 |
| `arm_upper_back` | arm_upper_back | arm_upper_back | -80, 222 | torso | 64 × 80 |
| `arm_lower_back` | arm_lower_back | arm_lower_back | -104, 162 | arm_upper_back | 56 × 76 |
| `fist_back` | fist_back | fist_back | -108, 104 | arm_lower_back | 66 × 62 |
| `leg_back` | leg_back | leg_back | -40, 110 | pelvis | 64 × 86 |
| `foot_back` | foot_back | foot_back | -44, 30 | leg_back | 82 × 44 |
| `pelvis` | pelvis | pelvis | 0, 110 | root | 156 × 64 |
| `torso` | torso | torso | 0, 120 | pelvis | 206 × 166 |
| `chest` | chest | torso | 0, 120 | pelvis | 120 × 104 |
| `leg_front` | leg_front | leg_front | 40, 108 | pelvis | 64 × 86 |
| `foot_front` | foot_front | foot_front | 44, 28 | leg_front | 82 × 44 |
| `head` | head | head | 0, 250 | torso | 156 × 136 |
| `face_calm` | face | head | 0, 250 | torso | 96 × 86 |
| `face_roar` *(alt)* | face | head | 0, 250 | torso | 96 × 96 |
| `arm_upper_front` | arm_upper_front | arm_upper_front | 80, 220 | torso | 64 × 80 |
| `arm_lower_front` | arm_lower_front | arm_lower_front | 104, 160 | arm_upper_front | 56 × 76 |
| `banana_held` *(alt)* | banana_held | fist_front | 110, 102 | arm_lower_front | 56 × 150 |
| `fist_front` | fist_front | fist_front | 110, 102 | arm_lower_front | 66 × 62 |

Animations: `idle` · `walk` · `punch_windup` · `punch` · `pound_air` · `pound_land` · `banana_draw` · `swing_windup` · `swing` · `death`

### 6.8a Ice Pebble (rough octagon rock, two eyes, "o" mouth, crack top-right)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `body` | body | body | 0, 40 | root | 82 × 76 |
| `crack` | crack | body | 0, 40 | root | 20 × 20 |
| `eye_back` | eye_back | body | 0, 40 | root | 12 × 14 |
| `eye_front` | eye_front | body | 0, 40 | root | 12 × 14 |
| `mouth` | mouth | body | 0, 40 | root | 12 × 14 |

Animations: `idle` · `move` · `death`

### 6.8b Snow Puff (fluffy cloud: almond eyes, round nose, wide grin; frost aura = the 40 px slow zone)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `aura` | aura | aura | 0, 60 | root | 640 × 640 |
| `body` | body | body | 0, 60 | root | 124 × 104 |
| `eye_back` | eye_back | body | 0, 60 | root | 16 × 26 |
| `eye_front` | eye_front | body | 0, 60 | root | 16 × 26 |
| `nose` | nose | body | 0, 60 | root | 14 × 14 |
| `mouth` | mouth | body | 0, 60 | root | 72 × 26 |

Animations: `idle` · `death`

### 6.8c Ice Crystal (diamond with an inner diamond, 3 shards below)

`rune` is empty on the normal crystal; the guardian version draws its gold crown/rune there.

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `shard_1` | shard_1 | shards | 0, 18 | crystal | 22 × 20 |
| `shard_2` | shard_2 | shards | 0, 18 | crystal | 22 × 20 |
| `shard_3` | shard_3 | shards | 0, 18 | crystal | 22 × 20 |
| `crystal` | crystal | crystal | 0, 70 | root | 84 × 116 |
| `rune` | rune | crystal | 0, 70 | root | 84 × 116 |

Animations: `idle` · `windup` · `dash` · `death`

### 6.8d Ice Cube (square block, NO face, notch on its left side)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `cube` | cube | cube | 0, 0 | root | 124 × 108 |
| `rune` | rune | cube | 0, 0 | root | 124 × 108 |

Animations: `idle` · `move` · `windup` · `charge` · `stunned` · `death`

### 6.8e Rolling Snowball (eyes, carrot nose, mouth dots)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `ball` | ball | ball | 0, 56 | root | 112 × 112 |
| `face` | face | face | 6, 60 | ball | 70 × 50 |
| `nose` | nose | face | 6, 60 | ball | 46 × 14 |

Animations: `idle` · `move` · `death`

### 6.8f Frost Eye (spiky ice crown: ONE big eye + toothy mouth, 6 frost leaves around)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `frost_leaf_1` | frost_leaf_1 | frost_leaf_1 | -72, 150 | shell | 40 × 34 |
| `frost_leaf_2` | frost_leaf_2 | frost_leaf_2 | -82, 100 | shell | 40 × 34 |
| `frost_leaf_3` | frost_leaf_3 | frost_leaf_3 | -72, 50 | shell | 40 × 34 |
| `frost_leaf_4` | frost_leaf_4 | frost_leaf_4 | 72, 150 | shell | 40 × 34 |
| `frost_leaf_5` | frost_leaf_5 | frost_leaf_5 | 82, 100 | shell | 40 × 34 |
| `frost_leaf_6` | frost_leaf_6 | frost_leaf_6 | 72, 50 | shell | 40 × 34 |
| `shell` | shell | shell | 0, 90 | root | 130 × 196 |
| `eye_closed` | eye | eye | 0, 110 | shell | 44 × 64 |
| `eye_open` *(alt)* | eye | eye | 0, 110 | shell | 44 × 64 |
| `mouth` | mouth | mouth | 0, 58 | shell | 64 × 22 |
| `rune` | rune | shell | 0, 90 | root | 130 × 196 |

Animations: `idle` · `windup` · `attack` · `death`

### 6.8g Snowman (two snow balls + head, stick arms, carrot, bow tie, buttons)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `arm_back` | arm_back | arm_back | -30, 130 | ball_middle | 44 × 40 |
| `ball_bottom` | ball_bottom | ball_bottom | 0, 0 | root | 124 × 104 |
| `ball_middle` | ball_middle | ball_middle | 0, 96 | ball_bottom | 92 × 80 |
| `bowtie` | bowtie | ball_middle | 0, 96 | ball_bottom | 30 × 14 |
| `head` | head | head | 0, 150 | ball_middle | 70 × 64 |
| `nose` | nose | head | 0, 150 | ball_middle | 40 × 12 |
| `arm_front` | arm_front | arm_front | 30, 130 | ball_middle | 44 × 40 |
| `snowball_held` *(alt)* | snowball_held | arm_front | 30, 130 | ball_middle | 24 × 24 |

Animations: `idle` · `walk` · `windup` · `attack` · `death`

### 6.8h Guardians (level 6): Guardian Eye / Crystal / Cube

Same parts and pivots as 6.8f / 6.8c / 6.8d under the rig names `frost_eye_guardian`,
`ice_crystal_guardian`, `ice_cube_guardian`, but a **different look**: dark violet "black ice",
gold rune + spiked crown in the `rune` image. Draw them as their own images in
`apps/client/src/assets/rigs/<guardian rig>/images/`.

### 6.8i Frost Acolyte — level 6 boss (human mage; same bone names as Alaa so aiming works the same)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `spell` | spell | spell | -13, 64 | hand_back | 34 × 34 |
| `arm_upper_back` | arm_upper_back | arm_upper_back | -12, 124 | torso | 16 × 32 |
| `arm_lower_back` | arm_lower_back | arm_lower_back | -13, 98 | arm_upper_back | 14 × 30 |
| `hand_back` | hand_back | hand_back | -13, 74 | arm_lower_back | 14 × 14 |
| `thigh_back` | thigh_back | thigh_back | -8, 68 | pelvis | 20 × 38 |
| `shin_back` | shin_back | shin_back | -8, 38 | thigh_back | 18 × 36 |
| `foot_back` | foot_back | foot_back | -8, 10 | shin_back | 26 × 12 |
| `pelvis` | pelvis | pelvis | 0, 70 | root | 40 × 22 |
| `thigh_front` | thigh_front | thigh_front | 8, 66 | pelvis | 20 × 38 |
| `shin_front` | shin_front | shin_front | 8, 36 | thigh_front | 18 × 36 |
| `foot_front` | foot_front | foot_front | 8, 8 | shin_front | 26 × 12 |
| `torso` | torso | torso | 0, 78 | pelvis | 46 × 60 |
| `neck` | neck | neck | 2, 132 | torso | 16 × 16 |
| `head` | head | head | 2, 140 | neck | 54 × 56 |
| `hair` | hair | head | 2, 140 | neck | 58 × 30 |
| `arm_upper_front` | arm_upper_front | arm_upper_front | 12, 122 | torso | 16 × 32 |
| `arm_lower_front` | arm_lower_front | arm_lower_front | 13, 96 | arm_upper_front | 14 × 30 |
| `hand_front` | hand_front | hand_front | 14, 72 | arm_lower_front | 16 × 16 |

Animations: `idle` · `run` · `hit` · `caught` · `death`

The enemy Old Pistol is drawn at `weapon_grip` (tinted ice blue); `spell` is the frost swirl in his back hand.

### 6.8j Cinder Drop (small living flame with a face)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `body` | body | body | 0, 0 | root | 84 × 96 |
| `face` | face | face | 4, 30 | body | 44 × 28 |

Animations: `idle` · `move` · `windup` · `death`

### 6.8k Lava Golem (one-eyed rock blob, glowing cracks; `cracks` pulses)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `leg_back` | leg_back | leg_back | -22, 54 | root | 42 × 60 |
| `arm_back` | arm_back | arm_back | -54, 120 | body | 40 × 76 |
| `body` | body | body | 0, 60 | root | 130 × 150 |
| `cracks` | cracks | body | 0, 60 | root | 130 × 150 |
| `eye` | eye | eye | 4, 140 | body | 36 × 36 |
| `leg_front` | leg_front | leg_front | 22, 54 | root | 42 × 60 |
| `arm_front` | arm_front | arm_front | 54, 118 | body | 40 × 76 |

Animations: `idle` · `walk` · `windup` · `slam` · `death`

### 6.8l Lava Blob (from a dying Lava Golem)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `body` | body | body | 0, 0 | root | 84 × 60 |
| `cracks` | cracks | body | 0, 0 | root | 84 × 60 |
| `eye` | eye | body | 0, 0 | root | 22 × 22 |

Animations: `idle` · `windup` · `hop` · `death`

### 6.8m Furnace Bot (tall metal box, flame on top, one round eye, hatch: `hatch_closed` / `hatch_open`)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `side_back` | side_back | body | 0, 0 | root | 22 × 54 |
| `body` | body | body | 0, 0 | root | 96 × 176 |
| `eye` | eye | body | 0, 0 | root | 38 × 38 |
| `hatch_closed` | hatch | hatch | 6, 60 | body | 50 × 58 |
| `hatch_open` *(alt)* | hatch | hatch | 6, 60 | body | 50 × 58 |
| `side_front` | side_front | body | 0, 0 | root | 22 × 54 |
| `flame_1` | flame_1 | flame | 0, 176 | body | 34 × 44 |
| `flame_3` | flame_3 | flame | 0, 176 | body | 34 × 44 |
| `flame_2` | flame_2 | flame | 0, 176 | body | 40 × 58 |

Animations: `idle` · `walk` · `windup` · `attack` · `death`

### 6.8n Burning Skull (skull inside a flame aura; jaw opens for the fire breath)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `flame_back_1` | flame_back_1 | skull | 0, 70 | root | 50 × 120 |
| `flame_back_2` | flame_back_2 | skull | 0, 70 | root | 50 × 120 |
| `aura` | aura | skull | 0, 70 | root | 170 × 190 |
| `skull` | skull | skull | 0, 70 | root | 104 × 96 |
| `eyes` | eyes | skull | 0, 70 | root | 80 × 34 |
| `jaw` | jaw | jaw | 0, 44 | skull | 84 × 30 |

Animations: `idle` · `windup` · `breath` · `death`

### 6.8o Ashfang — Gravemaw's hound, level 8 boss (horned head, toothy jaw, flame mane, flaming tail, four clawed legs)

| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `tail_flame` | tail_flame | tail_2 | -130, 140 | tail_1 | 48 × 70 |
| `tail_2` | tail_2 | tail_2 | -130, 140 | tail_1 | 30 × 54 |
| `tail_1` | tail_1 | tail_1 | -92, 110 | body | 56 × 32 |
| `leg_hind_back` | leg_hind_back | leg_hind_back | -62, 80 | body | 40 × 86 |
| `leg_fore_back` | leg_fore_back | leg_fore_back | 52, 80 | body | 40 × 86 |
| `body` | body | body | 0, 96 | root | 220 × 96 |
| `cracks` | cracks | body | 0, 96 | root | 220 × 96 |
| `mane_1` | mane_1 | mane | 0, 140 | body | 56 × 70 |
| `mane_2` | mane_2 | mane | 0, 140 | body | 60 × 80 |
| `mane_3` | mane_3 | mane | 0, 140 | body | 56 × 70 |
| `leg_hind_front` | leg_hind_front | leg_hind_front | -48, 76 | body | 42 × 86 |
| `leg_fore_front` | leg_fore_front | leg_fore_front | 66, 76 | body | 42 × 86 |
| `horn_back` | horn_back | head | 110, 120 | body | 30 × 60 |
| `head` | head | head | 110, 120 | body | 104 × 72 |
| `horn_front` | horn_front | head | 110, 120 | body | 30 × 64 |
| `jaw` | jaw | jaw | 120, 104 | head | 92 × 30 |
| `eye` | eye | head | 110, 120 | body | 26 × 14 |

Animations: `idle` · `run` · `crouch` · `leap` · `bite` · `breath` · `howl` · `death`

### 6.9 Gravemaw — level 9 boss (LATER: still a sprite today; master 384 × 384, from your crimson armored design)

| Part | Draws | Pivot | Parent | ≈ size |
|---|---|---|---|---|
| `cape_back` | torn back cloth | waist, back | `pelvis` | 220×200 |
| `aura_back` | red flame aura (additive, pulses — stronger in phase 2) | chest centre | `torso` | 300×300 |
| `pauldron_back` | far shoulder armor | far shoulder | `torso` | 110×90 |
| `arm_upper_back` | far upper arm | far shoulder | `torso` | 70×110 |
| `arm_lower_back` | far forearm + gauntlet | far elbow | `arm_upper_back` | 80×110 |
| `fist_back` | far fist | far wrist | `arm_lower_back` | 80×80 |
| `thigh_back` | far thigh | far hip | `pelvis` | 80×110 |
| `shin_back` | far greave | far knee | `thigh_back` | 76×110 |
| `boot_back` | far boot | far ankle | `shin_back` | 110×60 |
| `pelvis` | belt + lion buckle (**root of the body**) | hip centre | `root` | 150×80 |
| `thigh_front`, `shin_front`, `boot_front` | near leg | hip / knee / ankle | chain from `pelvis` | as far leg |
| `cape_front` | front cloth strips | belt buckle | `pelvis` | 120×160 |
| `torso` | chest armor | waist | `pelvis` | 190×170 |
| `head` | red face (attachments `face_calm`, `face_roar`) | neck | `torso` | 80×90 |
| `jaw` | teeth / lower face (opens for the roar) | jaw hinge | `head` | 60×30 |
| `hair` | white mane (sways) | top/back of head | `head` | 150×130 |
| `eyes_glow` | yellow eye glow (brighter in phase 2) | between the eyes | `head` | 50×20 |
| `pauldron_front` | near shoulder armor | near shoulder | `torso` | 110×90 |
| `arm_upper_front` | near upper arm | near shoulder | `torso` | 70×110 |
| `arm_lower_front` | near forearm + gauntlet | near elbow | `arm_upper_front` | 80×110 |
| `fist_front` | near fist (the slam fist) | near wrist | `arm_lower_front` | 80×80 |
| `flame_shoulder_1…2`, `flame_arm_1…2` | small red flame licks (flicker) | flame base | shoulders / forearms | 40×60 |

---

### 6.10 Pyramid Palace — the 20 mini-bosses (levels 10–14), ONE shared skeleton

ORIGINAL designs based on ancient Egyptian mythology (public domain); the artist's pixel sheets in
`art-source/enemies/pyramid/` are colour / idea references only — no existing artwork, card deck or
game character is copied. Style: sharp, cel-shaded **"anime"** look (hard dark outlines, almond eyes
with glowing irises, gold trims with a rim light). **All 20 gods use the same bones, the same part
names and the same animations** — only the painted parts differ, so one Spine skeleton serves all of
them (`apps/client/src/rig/rigs/pyramid.ts` → `GOD_SPECS`). Drawn at 1.3× (`GOD_SIZE`).

| Rig | Head | Crown | Front hand / back hand | Extras |
|---|---|---|---|---|
| `bastet` | black cat | uraeus | sistrum / ankh | 3 shadow cats (summon) |
| `wepwawet` | grey jackal | nemes | spear / was-sceptre | sand portals |
| `shu` | human (man) | ostrich feather | feather / ankh | air aura ring |
| `seshat` | human (woman) | 7-point star | moon staff / scroll | glyph traps |
| `wadjet` | human (woman) | three cobras | snake staff / ankh | eye warning icon (gaze) |
| `anubis` | black jackal | nemes | crook / flail | mummies |
| `neith` | human (woman) | white horns | bow / spear | |
| `hathor` | human (woman) | horns + sun disk | sistrum / ankh | wings (`wing_back`, `wing_front`) |
| `sobek` | crocodile | nemes | trident / ankh | |
| `thoth` | ibis | moon | moon staff / scroll | |
| `red_king` | human (man) | red crown | khopesh / crook | mummy soldiers |
| `apep_priest` | human (man) | violet uraeus | snake staff ×2 | |
| `nut` | human (woman, star-blue skin) | star band | star orb / — | |
| `maat` | human (woman) | feather of truth | scales / feather | |
| `set` | Set-beast (square ears) | — | khopesh / was | sand aura ring |
| `sekhmet` | lioness | sun disk | khopesh / ankh | |
| `horus` | falcon | nemes | spear / ankh | wings |
| `ra` | falcon | sun disk | was / ankh | wings |
| `osiris` | human (green skin), bandaged | atef | crook / flail | |
| `amun` | human (blue skin) | twin plumes | was / ankh | aura ring |

Shared skeleton (pivots from `bastet`; every god has the same table — image sizes too):

<!-- rig:bastet -->
| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `aura` | aura | aura | 0, 110 | root | 230 × 230 |
| `wing_back` | wing_back | wing_back | -14, 132 | torso | 130 × 110 |
| `item_back` | item_back | hand_back | -15, 78 | arm_lower_back | 44 × 150 |
| `arm_upper_back` | arm_upper_back | arm_upper_back | -14, 132 | torso | 18 × 34 |
| `arm_lower_back` | arm_lower_back | arm_lower_back | -15, 104 | arm_upper_back | 16 × 32 |
| `hand_back` | hand_back | hand_back | -15, 78 | arm_lower_back | 15 × 15 |
| `hair_back` | hair_back | head | 2, 148 | neck | 50 × 60 |
| `thigh_back` | thigh_back | thigh_back | -9, 70 | pelvis | 20 × 38 |
| `shin_back` | shin_back | shin_back | -9, 40 | thigh_back | 18 × 36 |
| `foot_back` | foot_back | foot_back | -9, 10 | shin_back | 26 × 12 |
| `pelvis` | pelvis | pelvis | 0, 74 | root | 44 × 22 |
| `thigh_front` | thigh_front | thigh_front | 9, 68 | pelvis | 20 × 38 |
| `shin_front` | shin_front | shin_front | 9, 38 | thigh_front | 18 × 36 |
| `foot_front` | foot_front | foot_front | 9, 8 | shin_front | 26 × 12 |
| `skirt` | skirt | pelvis | 0, 74 | root | 58 × 84 |
| `torso` | torso | torso | 0, 82 | pelvis | 50 × 64 |
| `collar` | collar | torso | 0, 82 | pelvis | 52 × 22 |
| `neck` | neck | neck | 2, 140 | torso | 16 × 16 |
| `head` | head | head | 2, 148 | neck | 62 × 66 |
| `crown` | crown | head | 2, 148 | neck | 56 × 48 |
| `glow` | glow | head | 2, 148 | neck | 48 × 48 |
| `arm_upper_front` | arm_upper_front | arm_upper_front | 14, 130 | torso | 18 × 34 |
| `arm_lower_front` | arm_lower_front | arm_lower_front | 15, 102 | arm_upper_front | 16 × 32 |
| `hand_front` | hand_front | hand_front | 16, 76 | arm_lower_front | 16 × 16 |
| `item_front` | item_front | hand_front | 16, 76 | arm_lower_front | 48 × 156 |
| `wing_front` *(alt)* | wing_front | wing_front | -6, 132 | torso | 130 × 110 |

Animations: `idle` · `walk` · `windup` · `attack` · `cast` · `death`

Helpers (summons only): shadow cat, cobra, mummy, mummy soldier (with a shield), scarab swarm, sand devil.

<!-- rig:shadow_cat -->
| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `body` | body | body | 0, 0 | root | 80 × 60 |

Animations: `idle` · `move` · `walk` · `windup` · `hop` · `attack` · `death`

<!-- rig:cobra -->
| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `body` | body | body | 0, 0 | root | 60 × 72 |

Animations: `idle` · `move` · `walk` · `windup` · `hop` · `attack` · `death`

<!-- rig:mummy -->
| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `body` | body | body | 0, 0 | root | 64 × 92 |

Animations: `idle` · `move` · `walk` · `windup` · `hop` · `attack` · `death`

<!-- rig:mummy_soldier -->
| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `body` | body | body | 0, 0 | root | 64 × 92 |

Animations: `idle` · `move` · `walk` · `windup` · `hop` · `attack` · `death`

<!-- rig:scarab_swarm -->
| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `body` | body | body | 0, 0 | root | 70 × 44 |

Animations: `idle` · `move` · `walk` · `windup` · `hop` · `attack` · `death`

<!-- rig:sand_devil -->
| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `body` | body | body | 0, 0 | root | 70 × 92 |

Animations: `idle` · `move` · `walk` · `windup` · `hop` · `attack` · `death`

### 6.11 Amistab, the Pharaoh of Africa — human form (levels 11 and 15)

Original anime / mecha design (owner's direction, Dec 2026: "make him serious and scary, like he came
out of an anime"): an armored sorcerer-king, Alaa's size — angular golden nemes war-helmet with a
glowing cyan visor, dark teal under-suit, violet kilt, a **crescent khopesh-scythe** in the front hand
and a **violet orb of power** in the back hand. Extra clips: `raise` (stops the crowd), `laugh` (the choice).

<!-- rig:amistab_human -->
| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `orb` | orb | hand_back | -15, 76 | arm_lower_back | 44 × 44 |
| `arm_upper_back` | arm_upper_back | arm_upper_back | -14, 130 | torso | 18 × 34 |
| `arm_lower_back` | arm_lower_back | arm_lower_back | -15, 102 | arm_upper_back | 16 × 32 |
| `hand_back` | hand_back | hand_back | -15, 76 | arm_lower_back | 15 × 15 |
| `cape` | cape | torso | 0, 80 | pelvis | 40 × 100 |
| `thigh_back` | thigh_back | thigh_back | -9, 68 | pelvis | 20 × 38 |
| `shin_back` | shin_back | shin_back | -9, 38 | thigh_back | 20 × 38 |
| `foot_back` | foot_back | foot_back | -9, 8 | shin_back | 28 × 12 |
| `pelvis` | pelvis | pelvis | 0, 72 | root | 44 × 22 |
| `thigh_front` | thigh_front | thigh_front | 9, 66 | pelvis | 20 × 38 |
| `shin_front` | shin_front | shin_front | 9, 36 | thigh_front | 20 × 38 |
| `foot_front` | foot_front | foot_front | 9, 6 | shin_front | 28 × 12 |
| `kilt` | kilt | pelvis | 0, 72 | root | 52 × 40 |
| `torso` | torso | torso | 0, 80 | pelvis | 52 × 62 |
| `collar` | collar | torso | 0, 80 | pelvis | 54 × 20 |
| `neck` | neck | neck | 2, 138 | torso | 16 × 16 |
| `head` | head | head | 2, 146 | neck | 66 × 74 |
| `visor` | visor | head | 2, 146 | neck | 40 × 18 |
| `arm_upper_front` | arm_upper_front | arm_upper_front | 14, 128 | torso | 18 × 34 |
| `arm_lower_front` | arm_lower_front | arm_lower_front | 15, 100 | arm_upper_front | 16 × 32 |
| `hand_front` | hand_front | hand_front | 16, 74 | arm_lower_front | 16 × 16 |
| `scythe` | scythe | hand_front | 16, 74 | arm_lower_front | 64 × 170 |

Animations: `idle` · `walk` · `windup` · `attack` · `cast` · `raise` · `laugh` · `death`

### 6.12 Amistab's GOLDEN ARMOR — the war-mech (the biggest thing in the game)

A giant Egyptian war-mech (~3.5× Alaa, drawn at 1.6×): nemes helmet with a slit **visor** that glows,
**pyramid chest** with the **ANKH CORE** (`core_closed` / `core_open` — on level 15 only the open core
takes damage), **scarab pauldrons** with cyan gems, a **crescent khopesh blade** on the front forearm,
an **orb cannon** on the back forearm, teal loincloth with a cyan line, a dark violet **aura** behind.
Clips: `arm` (plates assemble around him), `slam_windup` / `slam`, `break` (level 15: it falls apart).

<!-- rig:amistab_armor -->
| Image (`images/<name>.png`) | Slot (draw order) | Rotates around bone | Pivot (x, y) | Parent bone | Size (w × h) |
|---|---|---|---|---|---|
| `aura` | aura | torso | 0, 230 | pelvis | 420 × 520 |
| `cannon` | cannon | cannon | -90, 222 | forearm_back | 110 × 110 |
| `arm_back` | arm_back | arm_back | -84, 380 | shoulder_back | 54 × 100 |
| `forearm_back` | forearm_back | forearm_back | -88, 300 | arm_back | 56 × 96 |
| `shoulder_back` | shoulder_back | shoulder_back | -78, 390 | torso | 110 × 90 |
| `tasset_back` | tasset_back | pelvis | 0, 210 | root | 70 × 110 |
| `thigh_back` | thigh_back | thigh_back | -36, 200 | pelvis | 66 × 100 |
| `shin_back` | shin_back | shin_back | -38, 118 | thigh_back | 70 × 104 |
| `foot_back` | foot_back | foot_back | -40, 30 | shin_back | 100 × 40 |
| `pelvis` | pelvis | pelvis | 0, 210 | root | 130 × 60 |
| `loincloth` | loincloth | pelvis | 0, 210 | root | 70 × 130 |
| `thigh_front` | thigh_front | thigh_front | 36, 196 | pelvis | 70 × 100 |
| `shin_front` | shin_front | shin_front | 38, 114 | thigh_front | 74 × 104 |
| `foot_front` | foot_front | foot_front | 40, 26 | shin_front | 104 × 40 |
| `torso` | torso | torso | 0, 230 | pelvis | 200 × 210 |
| `core_closed` | core | torso | 0, 230 | pelvis | 70 × 90 |
| `core_open` *(alt)* | core | torso | 0, 230 | pelvis | 70 × 90 |
| `head` | head | head | 6, 430 | torso | 130 × 120 |
| `visor` | visor | head | 6, 430 | torso | 60 × 20 |
| `shoulder_front` | shoulder_front | shoulder_front | 84, 386 | torso | 120 × 96 |
| `arm_front` | arm_front | arm_front | 90, 376 | shoulder_front | 56 × 100 |
| `forearm_front` | forearm_front | forearm_front | 94, 296 | arm_front | 60 × 100 |
| `blade` | blade | blade | 98, 220 | forearm_front | 200 × 200 |
| `tasset_front` | tasset_front | pelvis | 0, 210 | root | 74 × 112 |

Animations: `idle` · `walk` · `windup` · `attack` · `slam_windup` · `slam` · `cast` · `core_open` · `arm` · `break`

## 7. Animations needed

Names = Spine animation names. Clips marked *(posed)* are not played in real time: the game poses
them by the **progress of the logic telegraph** (0 → 1), so the art always matches the attack timing.
"Procedural" = done in code on top of the clip, so the artist does not key it.

| Rig | Animations |
|---|---|
| Alaa | `idle` (breathing, scarf sway) · `run` · `dash` (Golden Surge) · `hit` (overlay) · `death` · *procedural:* front arm + weapon follow the aim, head looks toward the aim, blink while invulnerable, gold tint while dashing |
| Grass Mound | `idle` (breathing, blink) · `windup` *(posed, squash)* · `hop` *(posed)* · `death` |
| Dirt Mound | `buried` (only the bump) · `burst` *(posed, pops out)* · `idle` · `windup` *(posed)* · `hop` *(posed)* · `death` |
| Sapling | `idle` · `walk` · `windup` *(posed: eyes glow, arm back)* · `attack` (throw, overlay) · `death` |
| Wood Golem | `idle` · `walk` · `windup` *(posed: core glows)* · `attack` (arm recoil, overlay) · `death` |
| Ancient Tree | `idle` · `ring_windup` *(posed: canopy swells/glows)* · `ring` (overlay) · `slash_windup` *(posed: roots glow)* · `slash` (both roots, overlay) · `death` |
| Ice Pebble / Rolling Snowball | `idle` · `move` (rolling) · `death` |
| Snow Puff | `idle` (float, aura turning) · `death` |
| Ice Crystal (+ guardian) | `idle` · `windup` *(posed)* · `dash` · `death` |
| Ice Cube (+ guardian) | `idle` · `move` · `windup` *(posed)* · `charge` · `stunned` · `death` |
| Frost Eye (+ guardian) | `idle` · `windup` *(posed: eye opens)* · `attack` (overlay) · `death` |
| Snowman | `idle` · `walk` · `windup` *(posed: snowball in hand)* · `attack` (throw, overlay) · `death` |
| Frost Acolyte | `idle` · `run` · `hit` (overlay) · `caught` (kneels) · `death` · *procedural:* pistol arm aims |
| Banana Ape | `idle` · `walk` · `punch_windup` *(posed)* · `punch` (overlay) · `pound_air` *(posed: leap)* · `pound_land` (overlay) · `banana_draw` *(posed, phase change)* · `swing_windup` *(posed)* · `swing` (overlay) · `death` |

On every character: white **hit flash**, elite tint, spawn-in flicker — done by code (tint/alpha), no
art needed. Gravemaw keeps its sprite for now; its future clip list: `intro` · `idle` · `walk` ·
`slam_windup` · `slam_impact` · `spray` · `spiral` · `charge_windup` · `charge` · `stunned` · `phase2` · `death`.

---

## 8. Migration plan — prompts

Paste one prompt at a time, like `docs/PROMPTS.md`. Every prompt implicitly includes: *"Follow
CLAUDE.md and docs/ART_PIPELINE_2D.md. Do not change packages/shared unless the prompt says so.
Typecheck, lint, build, check in the browser, commit."* The game must stay playable after every step;
until real parts exist, characters use generated placeholder parts.

### A1. HD rendering, same logic units — ✅ DONE
```
Switch rendering to HD as described in docs/ART_PIPELINE_2D.md section 2: canvas 1920x1080 with a
"Standard 1280x720" quality option in Settings, main camera zoom = canvas width / 480, pixelArt and
roundPixels off, mipmaps for atlases, UIScene camera zoomed the same way so all HUD layout values stay
in 480x270 units, touch controls converting pointer positions through the UI camera. Add a client-only
RENDER_SCALE constant. packages/shared must not change. Verify with the bot playthrough that gameplay
numbers (speeds, hitboxes, waves) are identical and measure frame time on the 720p and 1080p settings.
```

### A2. Puppet runtime (Spine-JSON subset) — ✅ DONE (`apps/client/src/rig/`)
```
Implement the puppet runtime in apps/client/src/rig/: load a rig JSON in the Spine 4.2 skeleton format
subset from section 4 (bones, slots, region attachments, skins, rotate/translate/scale + attachment +
rgba timelines, events, linear/stepped/bezier curves), compute world transforms ourselves and draw each
slot as a flat Phaser Image from one atlas (no nested Containers), with animation mixing/cross-fade and
layered tracks (e.g. shoot on top of run). Define a RigView interface (play, setFacing, setAim, layers,
events) and a PuppetRigView implementation. Unit-test the timeline math. No game scene changes yet.
```

### A3. Art export tools + Spine compatibility check
```
Write art-source/tools/export_rig.py: read a layered PSD (psd-tools) following section 5 (one layer per
part, pivots group with pivot_<part> dots), export trimmed part PNGs to art-source/rigs/<name>/images/,
and create/update <name>.json bones+slots+default skin (keeping existing animations). Then pack the
parts into a Phaser atlas at 4 px per logic unit (and keep a 2x atlas option). Make a placeholder PSD
for Alaa from simple shapes to test the round trip. Document how to check that the JSON imports into
the Spine Editor (trial) with "Import Data".
```

### A4. Alaa as a puppet — ✅ done with temporary parts (real parts: drop-in)
```
Replace Alaa's sprite with a PuppetRigView using the rig from section 6.1 (placeholder parts until the
artist delivers). Author the animations from section 7 as rig JSON, an Animator that chooses clips from
PlayerState + events only, procedural aim (front arm + weapon follow aimAngle), head look, scarf/cloak
sway from velocity, dash pose, hit blink. Remote players must work the same way (animate any PlayerState).
```

### A5. Enemies as puppets — ✅ done for the 5 Forest monsters + Banana Ape (temporary parts)
```
Convert all 7 enemies (+ mini slime) to puppets per sections 6.2–6.8 and 7, keeping every telegraph at
least as readable as now (windup clips must match the logic windup durations from shared config).
Pool PuppetRigViews like the current EnemyView pool. Elite = skin/tint.
```

### A6. Gravemaw as a puppet — later (still a sprite)
```
Convert Gravemaw to a puppet per sections 6.9 and 7: intro, every attack's windup/impact, stunned,
phase-2 transition and stronger aura/eye glow, death. Keep the existing telegraph overlays (slam circle,
charge lane, spray cone) and the boss bar.
```

### A7. HD environment, FX and UI — ✅ done for the Forest (HD tiles, bullets, pickups, props, HUD icons, joystick; Ice/Lava tiles later)
```
Bring the non-character art to HD: tilesets (64 px per tile at 1080p, 128 px masters), bullets,
pickups, chest, portal, weapon icons, joystick and buttons, HUD bars, fonts. Keep every texture key in
the manifest so swapping art stays a file drop.
```

### A8. Mid-range Android performance pass
```
Profile the release APK on a mid-range Android phone (or the slowest device we have) with the F3
overlay: frame time, draw calls, atlas memory. Budget: all character atlases in one 2048x2048 (or two),
under 3 draw calls for characters, frame time under 8 ms at 1080p. Pick the default quality setting
from the results and document it.
```

### Later — moving to Spine (only when we want meshes / IK)
```
S1. Buy the Spine licences (see section 1). The artist imports each rig JSON + images into the Spine
    Editor (Import Data), adds meshes/IK where useful, and exports JSON or .skel + .atlas (Spine 4.2).
S2. Add @esotericsoftware/spine-phaser-v3 pinned to the same major.minor as the editor, implement
    SpineRigView behind the existing RigView interface, switch one character at a time (keep
    PuppetRigView as fallback), and compare frame time on Android.
S3. Remove our puppet runtime only after every character runs on Spine.
```

---

## 9. What we ask the artist to start with

1. **Alaa** — layered PSD (section 6.1), rest pose, master scale 128 × 192, with the `pivots` group.
   Or simply the part PNGs with the names of §6.1 → `apps/client/src/assets/rigs/alaa/images/`.
2. **Grass Mound** (fewest parts) to check the round trip end to end.
3. The other Forest monsters, then the **Banana Ape** (both banana images).
4. Then the Ice monsters (levels 4–6 unlock when they exist), Lava, and Gravemaw as a puppet.

Until each delivery arrives, the game uses the temporary drawn parts with the same names, so art can
be dropped in without code changes — the same rule as the texture manifest.
