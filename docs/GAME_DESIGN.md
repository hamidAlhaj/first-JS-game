# Game Design — Phase 1 (temporary world, will be replaced by our story)

Graphics: smooth HD 2D (1920×1080, or 1280×720 "Standard" in Settings), game logic in 480×270 units — see docs/ART_PIPELINE_2D.md.

All numbers are starting values; tune them in `packages/shared/src/config`.

## Core loop
Pick hero → enter level → walk through connected rooms → combat rooms lock until all enemy waves are dead (monsters walk in through the doors and openings at the room edges) → loot (ammo, gold, potions, armor, chest) → reach the exit portal → next level. **15 levels in 4 biomes** (Forest 1–3, Ice 4–6, Lava 7–9, Pyramid 10–15). Die = run over, back to menu (the gold you picked up is kept). Between runs: spend gold in the shop.

## Player stats (HUD top-left: three bars)
| Stat | Value | Behaviour |
|---|---|---|
| Health (red) | 700 | Lost only after shield is 0. Restored by potions (+200). HUD shows e.g. "560/700". |
| Armor (grey) | 400 | Absorbs hits first. **Does not regenerate.** Comes back from armor pieces (+150: drops, chests, every mini-boss, the supply camp before each boss), refills fully between levels, and its maximum grows in the shop. |
| Ammo (amber) | 200 | Guns spend it (pistol 1 per shot, Scatter Gun 2); the sword needs none. Ammo boxes (+4) drop from monsters, chests and bosses. Empty gun → switches to the sword by itself. |

Short invulnerability (0.6 s, sprite blinks) after any hit.

**Health scale:** all health and damage numbers are in hundreds (a "normal" enemy hit = 100).
**Damage variance:** every hit is randomly ±15% (seeded RNG, so server and clients agree), e.g. a 300 pistol shot deals 255–345. Floating damage numbers show the exact value.

## Hero: Alaa
- **Look (placeholder, NOT a knight in a helmet):** a hooded wanderer — short teal cloak with hood, bronze goggles over the eyes, a long amber scarf that trails while running. Our artist will redraw.
- **Speed:** 90 px/s.
- **Special skill — "Golden Surge"** (skill button, gold lightning icon):
  - Alaa dashes ~64 px toward the joystick direction leaving a **gold/amber lightning trail**.
  - At the end, **chain lightning** jumps to up to 4 nearby enemies (radius 96 px), 400 damage each, brief stun 0.5 s.
  - Alaa is invulnerable during the dash.
  - Cooldown 8 s, shown as a radial fill on the button. No ammo cost.
  - Colors: `#FFD54A` core, `#FF9F1C` glow, white sparks. Never blue/cyan (to stay different).

## Weapons (Phase 1)
Player carries **2 weapons** (3 with the Scatter Gun from the shop); the swap button cycles them. Auto-aim: if an enemy is within 160 px and in line of sight, aim snaps to the nearest one; otherwise aim follows the movement direction (mobile) or the mouse (desktop).

| Weapon | Type | Damage | Rate | Ammo cost | Notes |
|---|---|---|---|---|---|
| Old Pistol | ranged | 300 | 4 shots/s | 1 | Starting weapon. Bullet speed 260 px/s, slight spread 3°. |
| Iron Sword | melee | 500 | 2.5 swings/s | 0 | 100° arc in front, range 28 px. **Slashes destroy enemy bullets.** Small knockback. |
| Scatter Gun | ranged | 5 × 160 | 2 shots/s | 2 | Bought in the shop (400 gold). 5 pellets, 26° spread, short range. |

Weapons are data-driven (`shared/config/weapons.ts`).

## Enemies
**Rule: every biome uses ONLY the monsters our artist sends for it.** All old placeholder enemies
(Moss Slime, Cave Bat, Bone Archer, Shield Beetle, Ember Wisp, Rust Drone, Pyre Fiend) are removed;
their art is archived in `art-source/archive/`. Gravemaw is the only old thing that stays (level 9).

### Forest (levels 1–3) — designs from our artist (`art-source/enemies/forest/`)
Shown as HD puppets (temporary art drawn in code until the artist's part PNGs arrive, see docs/ART_PIPELINE_2D.md).

| Monster | HP | Behaviour | Appears in |
|---|---|---|---|
| Grass Mound | 600 | Squashes (0.5 s telegraph) and hops toward the nearest player. Contact damage 100. | L1, L2 |
| Dirt Mound | 400 | **Hidden mine:** buried, almost invisible (a tiny dirt bump), cannot be hit or targeted and does not keep a room closed. When a player comes within **20 px** it bursts out and deals **50 damage instantly — unavoidable by design** (the one exception to the fairness rules). Afterwards a slow hopper (contact 100) that never buries again. Max 2 per wave. | L1, L2 |
| Sapling | 800 | Keeps ~110 px away; eyes glow (0.5 s) and it throws a leaf every 1.5 s (100). | L1, L2 |
| Wood Golem | 1000 | Walks slowly; its chest core glows (0.6 s), then its branch arm fires 3 seeds in a 30° fan every 2 s (100 each). Max 1 per wave. | L2 |
| Ancient Tree | 1800 | Rooted, never moves. Canopy glows (0.8 s) → ring of 12 green orbs every 3 s (100 each) **with a 2-orb gap**. A player within **40 px**: roots glow **0.4 s**, then both roots slash at once — one cone to the left, one to the right — like two swords (**150**). Contact 100. Max 1 per wave. | L2 |

Enemies drop: ammo boxes (always 1–3), coins (50%), small potion (5%). Golem and Tree drop more.
Elite version (from L2, 5%): 2× HP, tinted, bigger, drops more.

### Ice (levels 4–6) — designs from our artist (`art-source/sketches/ice/`, refs `art-source/enemies/ice/`)
HD puppets drawn close to the sketches. Levels 4 and 5 mix all seven; level 5 has more waves and more of the strong ones.

| Monster | HP | Behaviour | Appears in |
|---|---|---|---|
| Ice Pebble | 400 | Small rough rock with a surprised face. Rolls straight at the nearest player (75 px/s, slower than you). Contact 100. | L4, L5 |
| Snow Puff | 700 | Fluffy cloud with almond eyes, round nose and a wide grin. Floats slowly toward you; its **frost aura (radius 40 px) slows players by 40%** while inside. Contact 100. | L4, L5 |
| Ice Crystal | 800 | Diamond with an inner diamond. **0.6 s line telegraph**, then dashes straight along it; where it stops it **shatters 3 shards** at you (100 each). | L4, L5 |
| Ice Cube | 1200 | Square ice block, **no face, a notch on its left side**. **0.6 s telegraph** (lane shown), then slides at you (**150**); **stunned 1 s** if it hits a wall. | L4, L5 |
| Rolling Snowball | 600 | Snowball with eyes and a carrot nose. Rolls in straight lines, **bouncing off walls**. Contact 100. | L4, L5 |
| Frost Eye | 1400 | Rooted spiky ice crown with **one big eye and a toothy mouth**. **Eye opens 0.5 s**, then an aimed spread of **6 frost leaves** (100 each). | L4, L5 |
| Snowman | 1100 | Keeps its distance and **lobs snowballs in an arc**; the landing spot shows a **shadow 0.7 s** before impact (**120** splash). **Only in levels 4 and 5.** | L4, L5 |

### Lava (levels 7–8) — designs from our artist (`art-source/sketches/lava/`, refs `art-source/enemies/lava/`)
Original designs, HD puppets drawn close to the sketches. Level 7: all four (Burning Skull rare, max 1 per wave). Level 8: all four, more Burning Skulls (max 2), harder waves; its final room is Ashfang.

| Monster | HP | Behaviour |
|---|---|---|
| Cinder Drop | 300 | A small living flame. Runs at the nearest player (85 px/s); close by it **glows for 0.4 s, then explodes**: **200** in a 30 px radius — it also hurts **other monsters** — and dies. |
| Lava Golem | 2500 | One-eyed rock blob with glowing cracks. Slow. Raises its arms (**0.6 s**, impact circle shown) and slams (**200**). On death it **splits into 3 Lava Blobs** (400 HP each, hop at you, contact 100). |
| Furnace Bot | 1600 | Tall metal box robot, flame on top, one round eye, a hatch. Keeps its distance; the hatch opens and glows (**0.5 s**), then it lobs a fireball in an arc — **shadow 0.7 s** before landing, **150** splash. **Every 8 s it builds 1 Cinder Drop** (max 3 of its own alive); destroying it stops that. |
| Burning Skull | 2200 | The strongest normal monster. Floats in a flame aura; contact 100. **Fire Breath:** mouth glows + a thin warning line for **0.8 s**, then a fire stream **to the far wall** for 2.2 s that slowly sweeps toward you (22°/s): **60 every 0.2 s** while you are inside — step out of it. |

**Lava floor:** standing on lava burns **5 HP every 0.25 s** (20 HP/s) straight into health — the shield does not help and there are no invulnerability frames (`shared/config/hazards.ts` → `LAVA`).

### Pyramid Palace (levels 10–15) — refs from our artist (`art-source/enemies/pyramid/`, reference only)
**No regular monsters.** Every room holds exactly ONE mini-boss, alone (its helpers come only from its
own summons). The doors lock on entry and open when it dies (a reward with a potion drops). Rooms form a
chain that climbs UP the pyramid, joined by stairs. Original designs based on ancient Egyptian
mythology (public domain), drawn as HD "anime" puppets (docs/ART_PIPELINE_2D.md §6.10–6.12).
Numbers: `shared/config/pyramid.ts` (one shared move library, run by `systems/ai/pharaohAI.ts`).

| Level | Mini-boss | HP | Moves (every one telegraphed ≥ 0.5 s) |
|---|---|---|---|
| 10 | **Bastet** | 12000 | fast pounces (landing circle); summons 3 Shadow Cats (600 HP) |
| 10 | **Wepwawet**, Opener of Ways | 12500 | sand portal glyph (0.7 s) → appears behind you → spear thrust; spear combo; arrows |
| 10 | **Shu**, god of air | 12500 | wind gust cone that pushes you; slow homing tornado orbs; feather volleys |
| 10 | **Seshat**, the scribe | 13000 | glowing hieroglyph traps that explode after 1 s; sweeping moon-staff beam |
| 11 | **Wadjet**, cobra goddess | 15000 | summons Cobras (500 HP); **STONE GAZE** (below); venom fans |
| 11 | **Anubis** | 15500 | crook hook (shown line) pulls you in → flail combo; summons 2 Mummies |
| 11 | **Neith**, archer goddess | 15500 | arrow fans; arrow rain (shadows); net trap that roots for 1 s |
| 11 | **Hathor** (flies) | 16000 | sistrum sound rings with gaps; magic shots; charge; **heals 400/s if not hit for 3 s** |
| 12 | **Sobek** | 18000 | water zones that slow 40%; death-roll charge (shown lane); trident combo |
| 12 | **Thoth**, god of time | 18000 | time bubble (−50% speed inside); homing orbs; glyphs; **once at 30% HP he rewinds 3 s** (heals what he lost) |
| 12 | **King of the Red Crown** | 18500 | 4 Mummy Soldiers in a shield wall; khopesh charge; crook pull → combo |
| 12 | **Priest of Apep** | 19000 | a giant shadow serpent sweeps across the room in a shown lane (1 s); venom puddles; venom fans |
| 13 | **Nut**, sky goddess | 21000 | starfall (shadows + falling stars); **NIGHT**: 7 s of darkness except a light around you; rings |
| 13 | **Ma'at** | 21000 | **JUDGMENT**: scales glow 0.8 s, then she reflects bullets for 2 s (use the sword); homing feathers |
| 13 | **Set**, god of chaos | 21500 | **sandstorm** (vision); random teleports; Sand Devils; khopesh combo |
| 13 | **Sekhmet**, lioness of war | 22000 | fire-breath cone; pounces; **blood rage at 50%** (+25% speed, shorter rests) |
| 14 | **Horus** (flies) | 24000 | flies out of reach — his shadow follows you, stops 0.6 s, then he dives; Eye of Horus laser; spear combo |
| 14 | **Ra** (flies) | 25000 | sun disk beam that rotates around him; solar flare rings; wing gusts |
| 14 | **Osiris** | 25500 | scarab swarms and mummies; homing orbs; glyphs; **lord of the dead: revives once with 30% HP** |
| 14 | **Amun**, the hidden one | 26000 | **invisible** between attacks (only a shimmer), visible during every telegraph; combo, portal thrust, fans |

Helpers (summons only): Shadow Cat 600 (hops), Cobra 500 (venom spit), Mummy 900, Mummy Soldier 1200,
Scarab Swarm 300, Sand Devil 500 (bounces). A mini-boss's helpers fall with it.

**Wadjet's Stone Gaze:** her eyes glow for 0.8 s (a big EYE icon over her head), then she gazes for 1.5 s.
If Alaa **faces her** (aim within ±60°) he turns to **stone for 3 s** (cannot move, shoot or dash). Look
away. While her eyes glow and during the gaze **auto-aim never targets her**.

**Darkness:** levels 12–15 start dark (lower tombs) and get brighter room by room as you climb
(level 12 starts at 85% dark, 13 at 65%, 14 at 45%, 15 at 30%). Telegraphs and enemy bullets are always
drawn above the darkness.

### Fairness rules (apply to every enemy and boss, now and later)
1. **Enemy projectiles are slower than the player** (player 90 px/s; enemy bullets at most 85 px/s, enforced in code).
2. **Every damaging attack has a visible telegraph of at least 0.5 s** (squash, glow, red line, red circle…) before it can hit.
3. **Contact damage at most once per 0.6 s** per enemy.
4. **Nothing spawns within 48 px of a player.**
5. **Rings and spirals always leave a safe gap** wide enough to walk through (rings skip bullets; spirals fire in bursts).

**Exceptions, by design:** the Dirt Mound's burst (50, unavoidable — the point of a mine), the
Ancient Tree's root slash (0.4 s telegraph, only when you stand right next to it), the Cinder Drop's
0.4 s fuse, and Ashfang's 0.25–0.35 s telegraphs (the wild boss). Pyramid: the follow-up hits of a
combo (each shows its impact circle for its gap, 0.26–0.45 s), **Wadjet's Stone Gaze** (a look-away rule,
no damage) and **the level 11 scripted defeat** (the armor cannot be hurt and cannot kill — the level
ends by story).

## Levels
Each level is generated from a seed: a grid of rooms connected by corridors (pyramid: a chain of rooms climbing up by stairs). Difficulty rises from 1 to 15.

| Level | Biome | Name | Rooms (combat + chest) | Waves | Enemies / wave | Enemy HP × | Elite | Monsters | End |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Forest | Whispering Wood | 3 + 1 | 1 | 3–4 | 1.00 | 0% | Grass Mound, Dirt Mound, Sapling | portal |
| 2 | Forest | Deep Wood | 4 + 1 | 1–2 | 3–5 | 1.10 | 5% | all 5 Forest monsters | portal |
| 3 | Forest | Ape's Clearing | **start room + boss arena only** | — | — | — | — | — | **Banana Ape**, alone |
| 4 | Ice | Frozen Halls I | 4 + 1 | 1–2 | 4–6 | 1.00 | 8% | all 7 Ice monsters | portal |
| 5 | Ice | Frozen Halls II | 5 + 1 | 2–3 | 5–7 | 1.15 | 10% | all 7, strong ones more often | portal |
| 6 | Ice | Frozen Maze | **start → guardian arena → maze of 12 small icy rooms → final room** | — | — | — | — | 3 guardians | **Frost Acolyte** |
| 7 | Lava | Ember Forge I | 5 + 1 | 2 | 4–6 | 1.00 | 10% | Cinder Drop, Lava Golem, Furnace Bot, Burning Skull (rare) | portal |
| 8 | Lava | Ember Forge II | 5 + 1 + **final room** | 2–3 | 5–7 | 1.15 | 14% | all 4, more Burning Skulls | **Ashfang** (final room) |
| 9 | Lava | Ember Forge III | **start room + boss arena only** | — | — | — | — | — | **Gravemaw**, alone |
| 10 | Pyramid | Gate of the Pyramid | start + **4 mini-boss rooms** | — | — | — | — | Bastet, Wepwawet, Shu, Seshat | portal |
| 11 | Pyramid | Throne Halls | start + 4 mini-boss rooms + **Throne Hall** | — | — | — | — | Wadjet, Anubis, Neith, Hathor | **Amistab** (scripted defeat) |
| 12 | Pyramid | Lower Tombs (dark) | start + 4 mini-boss rooms | — | — | — | — | Sobek, Thoth, Red King, Priest of Apep | portal |
| 13 | Pyramid | Hall of Stars | start + 4 mini-boss rooms | — | — | — | — | Nut, Ma'at, Set, Sekhmet | portal |
| 14 | Pyramid | Summit Sanctum | start + 4 mini-boss rooms | — | — | — | — | Horus, Ra, Osiris, Amun | portal |
| 15 | Pyramid | Amistab's Throne | **start room + throne only** | — | — | — | — | — | **Amistab** (final boss) |

- A run goes through all 15 levels by portal (level 11 → 12 by the scripted fall); beating Amistab on
  level 15 wins it ("TO BE CONTINUED..." + credits).

| Biome | Look | Hazard |
|---|---|---|
| Forest | HD: grass floor, log walls, hedge tops | none |
| Ice | HD: snow floor, ice-block walls, glossy ice patches | slippery ice patches (combat and maze rooms) |
| Lava | HD: dark basalt floor, glowing lava cracks, lava pools, obsidian walls | lava pools: 5 HP every 0.25 s, ignores shield |
| Pyramid | HD: sandstone floor with inlaid glyphs, sandstone block walls with gold/lapis trim, hieroglyph paintings, torches, stairs, golden gates, columns | darkness on levels 12–15 |

Room rules (Soul-Knight-like): when the player enters a combat room, doors close (barrier), enemies spawn with a short spawn effect, doors open when all waves are cleared and a small reward drops. Chest room: 1 chest with a random pickup. A minimap (top-right) shows visited rooms.

## Bosses
Bosses fight **alone** (no summons; pyramid mini-bosses may summon as part of their ability).

### Banana Ape, King of the Canopy (level 3)
A huge forest ape (artist's design: `art-source/enemies/forest/boss_ape_*.png`, sketch `sketches/boss_ape.jpg`).
HP **18000**, contact 100. Beatable with the pistol and the sword.
- **Phase 1 — fists**
  - *Punch Combo:* two punches. Before each, the fist is raised and a red circle shows the impact spot (0.5 s); each punch lunges a little and hits for **150**.
  - *Ground Pound:* leaps; his **shadow on the landing spot** grows for **0.7 s**; on landing: 100 in the circle, **screen shake** and a **shockwave ring** (100 each, 3-bullet gap, slower than the player).
- **Phase 2 — below 50% HP:** *Banana Draw* — he pulls the giant banana from his back (1.2 s), then:
  - *Banana Swing:* wide 140° arc in front of him, **cone telegraph 0.6 s**, **100** damage and a **knock-back that slides the player to the arena edge** (stops at walls).
  - *Ground Pound* continues, slightly faster (0.6 s shadow). He walks 15% faster.
- Death: he topples; coins rain; portal.

### Frost Acolyte (level 6)
A **weak human mage** (artist's sketch `i8_ice_boss_mage`: brown hair, blue jumpsuit, frost swirl in his hand), HP **6000**.
- **Guardian arena:** three guardians protect him — **Guardian Eye, Guardian Crystal, Guardian Cube** (the Frost Eye, Ice Crystal and Ice Cube with **×2 HP** and their **own look**: dark violet "black ice", gold runes and a spiked crown, so they never look like the level 4–5 monsters). He stands behind a **frost shield** and **cannot be hit** until all three are dead.
- **Pistol:** then he fights with the **same weapon as the player** — an enemy Old Pistol: bursts of 3 shots (100 each, normal enemy bullet speed), the muzzle glows **0.5 s** before each burst; he keeps his distance and keeps shooting.
- **75% HP → he flees into the maze.** The arena opens; he runs through the icy corridors and rooms (80 px/s, slightly slower than you). An **arrow at the screen edge** points to him while he is off screen.
- **Final room:** when you reach it, the **doors lock** and he fights again with the pistol.
- **25% HP → he flees again** inside the final room. When you **catch him** (touch him, or bring him to his last HP — he cannot die from damage) he stops, says his **last words**, then dies. Portal in the final room.

### Ashfang, Gravemaw's Hound (level 8, final room)
Gravemaw's crazed hound (artist's beast sketch: horned head, huge toothy jaw, flame mane, long flaming tail, four clawed legs). **The hardest fight so far on purpose — most players should lose the first tries.**
- HP **32000** (highest in the game). **Its hits ignore the shield** — damage goes straight to health.
- **Unpredictable:** every 0.8–1.6 s (random) it picks a **random move** with random parameters, **never the same twice in a row** (world's seeded RNG, so it stays deterministic for multiplayer):
  zigzag dash (200) · leap / pounce on you (220) · circle around you, then lunge (200) · fake retreat, then sudden charge (220) · **triple bite** (250 per bite) · fire-breath burst (cone, 150) · **howl** (+30% speed for 4 s).
- **Short telegraphs: 0.25–0.35 s**, only a quick orange flash (plus a small hint: pounce spot, bite spot, breath cone, dash direction).
- **Berserk below 50%:** 25% faster, rests 40% shorter.
- Intro banner "Ashfang — Gravemaw's Hound". On death a short line (story.ts); the portal leads to level 9.

### Amistab, the Pharaoh of Africa (level 11 Throne Hall, level 15 final boss) — `shared/config/amistab.ts`
A sorcerer pharaoh: golden mask, crescent khopesh, violet orb of power (anime-style, docs/ART_PIPELINE_2D.md §6.11–6.12).
**Level 11 — the scripted defeat (NOT a game over):**
1. After the 4 rooms, the THRONE HALL: a crowd of warriors and gods charges at Alaa; Amistab raises
   his hand, they stop; he mocks Alaa and fights him 1 vs 1.
2. Human form, Alaa's size, **30000 HP**: khopesh combos (3 hits), homing magic orbs, short teleports with a thrust, orb fans.
3. At **50%** he stops, laughs and offers a CHOICE: "Become one of my followers?" **[Yes] [No]**.
   - **Yes** → secret "bad ending": Alaa kneels, "Alaa became the fourth follower of Amistab...",
     credits, then back to the choice. Achievement **"Follower of the Pharaoh"** (saved).
   - **No** → he puts on his **GOLDEN ARMOR** (the biggest thing in the game). Bullets and swords do
     nothing ("IMMUNE"). For ~20 s it overwhelms Alaa (slams, orb-cannon fans, blade combo, rings,
     charges) — its hits never take the last HP — then a final slam ends the level.
4. Cutscene: Alaa is thrown to the bottom of the pyramid, on the OTHER side; level 12 starts there
   (full health; progress saved, level 12 unlocked).

**Level 15 — the final fight (Amistab's throne at the top):**
- Phase 1, human form **30000**: the same moves with faster combos (4 hits) and shorter rests.
- Phase 2, golden armor **60000** (highest HP in the game): after every slam the **ankh core in its
  chest opens for 3 s** — only then does it take damage (otherwise "IMMUNE"). Slams come often.
- Phase 3: at 0 the armor breaks apart; a short human duel (**8000**).
- On death: last words, then "TO BE CONTINUED..." and the credits; the run is won.

### Gravemaw, the Rust Colossus (level 9)
Original design — **do not base it on any existing character**. A huge rusted iron golem (current crimson sprite, 48×48 at game size).

- HP 26000, boss health bar at the top of the screen with its name. **Fights alone** (the Summon attack is removed).
- **Phase 1 (100%–50%)**
  - *Chain Slam:* raises arm (telegraph 0.7 s, red circle), slams (100) → shockwave ring with a 3-bullet gap.
  - *Furnace Spray:* sweeps a cone of 12 bullets (80 px/s).
- **Phase 2 (<50%)** — furnace turns bright green, moves 30% faster.
  - *Spiral Burst:* rotating spiral of bullets for 3 s, fired in bursts so the arms have gaps.
  - *Charge:* telegraphed dash across the room, stuns itself 1.5 s if it hits a wall (damage window).
- Death: big explosion, coins rain, portal → Victory screen.

## Story
The full lore is in **docs/STORY.md**; every line of text lives in `packages/shared/src/config/story.ts`.
- **Dialogue box** at the bottom: speaker name, typewriter text, **tap / click / Space to continue**; the game is paused while it shows.
- **Language** setting (Settings → Language): **العربية** (default) or English. Arabic is drawn right-to-left with the bundled offline **Cairo** font.
- Bosses say their last words when they die (the Frost Acolyte when he is caught).

## Economy & save
- **Gold** (coins) is banked the moment you pick it up: it is never lost (death, quitting, closing the app).
  The total shows on the main menu and in level select.
- **Shop** (main menu, `shared/config/shop.ts`): Max health +100 (5 levels: 60/120/220/350/500), Max armor +100
  (same prices), Max ammo +50 (4 levels: 40/90/160/250), Scatter Gun (400). Upgrades apply at the start of every level.
- **Supply camp:** outside the entrance of every boss, mini-boss and final room: 1 potion, 1 armor piece, 3 ammo boxes.
- **Room clear reward:** ammo, gold, potion 10%, armor piece 35%; mini-boss: ammo, gold, potion, armor piece.
- Save (`SaveData`): unlocked levels, best times, gold, shop upgrades, achievements, settings — on the device;
  with **Google sign-in** also on our server, merged across devices (docs/ACCOUNTS.md).
- Levels can be **drawn by hand** in Tiled (docs/MAP_EDITING.md); without a map a level is generated.

## Screens
Main menu (Play, Settings) → level select (locked/unlocked) → game → pause menu (Resume, Restart, Quit) → Game Over / Victory (time, kills, coins).

## Phase 2 notes (multiplayer) — for design awareness
- Co-op 2–4 players, room joined by a 4-letter code.
- Revive: a downed player can be revived by a teammate standing next to them for 3 s.
- Enemy HP scales ×(1 + 0.5 × (players − 1)).
- Database (PostgreSQL + Prisma): `User`, `Profile` (coins, unlocks), `Run` (level, time, result, players), later `Friend`.
