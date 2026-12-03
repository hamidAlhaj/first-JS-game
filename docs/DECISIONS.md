# Decisions log

Choices that the design docs did not specify. Change them freely — just update this file.

## Step 1 — project setup (2026-11-29)

- **Versions.** Phaser pinned to **3.90.0** (the stack says Phaser 3; npm's latest is 4.x). TypeScript **~6.0** rather than 7.x, because typescript-eslint supports TS `<6.1`. Vite 8, ESLint 10 (flat config, `typescript-eslint` strict preset). Node ≥ 20.19 (Vite 8 requirement).
- **`@alaa/shared` is consumed as TypeScript source** (`exports: ./src/index.ts`), with no build step. Vite bundles it into the client. The Phase 2 server can use it the same way (tsx / ts-node) or we add a build later.
- **Placeholder textures use Phaser `CanvasTexture`** (pixel-exact `fillRect`) instead of `Graphics.generateTexture`. The result is the same (a texture under the real key), but it is easier to draw crisp pixel art and to add numbered frames.
- **Swapping art:** each manifest entry has `useFile: false`. Drop the PNG (and Aseprite JSON for characters) into `apps/client/public/assets/` and set `useFile: true`. If a file fails to load, the placeholder is used instead, so the game never breaks.
- **Texture keys not named in ART_SPEC** (the spec gives sizes but no file names): `bullet_player`, `bullet_enemy`, `pickup_coin`, `pickup_energy`, `pickup_potion`, `chest` (2 frames: closed, open), plus file paths `fx/bullet_*.png`, `pickups/*.png`, `props/chest.png`.
- **Tileset frame order** (placeholder and real art must match): 0 floor, 1 floor variant, 2 wall, 3 wall top, 4 hazard (moss / ice / lava), 5 barrier (closed door). See `TileFrame` in `manifest.ts`.
- **`InputCommand` has an extra `tick` field** next to `moveX, moveY, aimAngle, attack, skill, swap`. Phase 2 needs it for server reconciliation.
- **Seeded RNG = mulberry32** with a 32-bit state that can be serialized (`getState`/`setState`). Text seeds are hashed with FNV-1a. `fork(label)` derives independent child streams (e.g. one per room).
- **Fixed timestep:** 60 Hz with an accumulator. Frame deltas are clamped to 250 ms and at most 8 logic steps run per frame, so a long pause doesn't trigger a catch-up storm.
- **Temporary debug controls (step 1):** Esc in GameScene returns to the menu (it becomes the pause menu in step 7). In dev builds `window.__ALAA_GAME__` exposes the Phaser game for debugging.

## Step 2 — hero movement and controls (2026-11-29)

- **Collision is our own tile-grid code in `shared`** (`TileGrid` + `moveAndCollide`, axis-separated AABB so the player slides along walls), not Phaser Arcade Physics. The Phase 2 server must run the same movement without Phaser.
- **The player position is the centre of a 10×8 px feet hitbox** (`HERO_ALAA.hitboxWidth/Height`). The 16×24 sprite is drawn with its feet on the bottom of that box. Depth = feet y.
- **Render interpolation:** logic moves the player at 60 Hz, and the view lerps between the previous and current logic positions every frame, so movement stays smooth on 120/144 Hz screens.
- **Desktop keys:** WASD / arrows move, the mouse aims, left click or **J** attacks, right click / **Space** / **K** uses the skill, **Q** / **E** swaps weapon. Until the mouse is moved, aim follows the movement direction.
- **Touch mode:** shown when the device has touch and its primary pointer is coarse (phones and tablets, not touch laptops). Force it with `?touch=1` (or hide it with `?touch=0`) for testing on desktop.
- **Floating joystick:** touching anywhere on the left half of the screen moves the joystick under the thumb. On release it goes back to a resting spot (bottom-left, faded). On mobile, aim follows the joystick direction (auto-aim comes in step 3).
- **Skill and swap are edge-triggered:** a press sets `skill`/`swap` to true for exactly one logic tick. Attack is held.
- **rex plugin + Phaser global:** `phaser3-rex-plugins` reads `window.Phaser` at import time, so `src/phaserGlobal.ts` sets it and must stay the first import in `main.ts`.
- **Test room:** a hand-made 44×30-tile room (`createTestRoom` in shared), replaced by the dungeon generator in step 5. A wall tile with floor below it shows the brick face; other walls show the wall top.
- **Known limitation:** walls are drawn below every sprite, so the hero doesn't yet go "behind" the top of a pillar. That will be fixed when real tilesets arrive (separate wall-top layer).

## Step 3 — weapons and HUD (2026-11-29)

- **All combat logic lives in `packages/shared/src/systems`** (`CombatSystem`, `BulletSystem`, `DamageRules`, `AutoAim`) and works on a plain `World` (players, enemies, bullet pool, grid, seeded RNG, id generator). It reports `CombatEvent`s (shot, melee, hits, deaths, bullet cut...). The client only draws effects from those events, and the Phase 2 server can broadcast the same events.
- **"Spread 3°"** is read as a total 3° cone, so each pistol shot deviates up to ±1.5°. Spread comes from the world's seeded RNG.
- **Ranges and sizes I picked:** pistol bullets live 1.2 s (≈312 px range) with a 3 px radius. Enemy bullets (defaults for step 4) move at 90 px/s with a 4 px radius and 1 damage. The player's hurt circle has a 5 px radius. Sword knockback is 8 px.
- **The sword slash stays "active" for 0.12 s**, cutting any enemy bullet that enters the 100° arc in that window, not just on the swing frame. It damages enemies only once, at the start of the swing.
- **Auto-aim applies on desktop too**, as GAME_DESIGN says: a visible enemy within 160 px overrides the mouse aim.
- **Damage overflow:** damage bigger than the remaining shield goes on to health. Shield regen gives +1 point per full second once 3 s have passed since the last hit.
- **Invulnerable players let enemy bullets pass through** (they aren't used up), so a fan of bullets can't land multiple hits during the 0.6 s blink.
- **Timer precision:** cooldowns treat anything under 1e-6 s as finished. Otherwise 24 ticks of 1/60 s leave a float remainder above zero and the sword fires at 2.4/s instead of 2.5/s.
- **Game-flow timers run on logic ticks** (`TickScheduler`), not Phaser's clock: the delay before Game Over and the dummy respawn. They stay in step with the simulation even when rendering is throttled (background tab).
- **Visual lift:** logic positions are on the ground (feet). Bullets are drawn 7 px higher and the weapon is held 7 px above the feet, so shots appear to leave the hand (`RENDER` in `shared/config/render.ts`).
- **HUD:** bars top-left with numbers (♥ health, ◆ shield, ✦ energy). Coins are top-right. On desktop a weapon slot box sits bottom-right with a "Q" hint; on touch the swap button shows the weapon in hand. The debug readout moved behind **F3** (it becomes the performance overlay in step 9).
- **Test-room helpers (removed or replaced in steps 4–5):** a training dummy (40 HP, respawns 1.5 s after it dies) and, in dev builds only, **F4**, which fires a fan of 5 enemy bullets at the player to test shield, blink and sword cuts.

## Step 4 — enemies (2026-11-29)

- **7th enemy "Pyre Fiend"** (requested): added to GAME_DESIGN.md, ART_SPEC.md, `shared/config/enemies.ts` and the manifest. It's the first real art: `public/assets/enemies/pyre_fiend.png` (48×48, loaded with `useFile: true`, drawn at 24×24 via the new manifest field `displayScale: 0.5` with nearest-neighbor filtering). The PNG was made from the pasted 576×576 image (an exact 12× upscale), scaled down with nearest-neighbor, with the flat background cleared by flood fill from the edges.
- **Fake animation for all enemies** until real frames exist: walk bob + slight tilt, hover bob for flyers, squash/stretch when an attack is released (plus anticipation squash during the windup), white hit flash, a red flash when the Pyre Fiend enrages, and a death pop (white silhouette swells and fades, with a particle burst).
- **Mini Slime** (2 HP, hidden 8th config) is what a Moss Slime splits into. It reuses the slime art at 0.6 scale and drops less (0–1 energy, 20% coin, no potion), so one slime doesn't flood the floor.
- **Contact damage 1:** slime, mini slime, bat, beetle, Pyre Fiend. Archer, wisp and drone are harmless to touch (they keep their distance).
- **Every attack is telegraphed** (STYLE_REFERENCE):
  - Slime: squash before each hop.
  - Bat: hover-and-shake for 0.35 s before diving.
  - Archer: glowing bow tip for 0.35 s.
  - Wisp: growing ring for 0.6 s.
  - Drone: locked red line for 0.8 s.
  - Pyre Fiend: stops and glows for 0.35 s.
- **Attack intervals include the telegraph**, so the archer shoots every 1.5 s, the Pyre Fiend fires every 2 s and the wisp rings every 3 s, as written in GAME_DESIGN. Measured cadences can run 1 tick (17 ms) long.
- **Numbers the design left open:**
  - Speeds (px/s): slime hop 70, bat 55 cruise / 160 dive, archer 35, beetle 28, wisp 18, drone 32, Pyre Fiend 32.
  - Bullet speeds (px/s): arrows 75, embers 55, fireballs 65.
  - Beetle armor covers a 120° front arc and turns at 1.5 rad/s, so you can circle it.
  - The drone keeps ~110 px away, its beam reaches 240 px and stops at walls.
  - Wisp rings alternate their rotation, so standing in a gap isn't always safe.
- **Hit reactions:** pistol hits push enemies 3 px, sword hits 8 px (knockback decays smoothly; walls stop it). Pistol bullets into the beetle's front deal 0 (a "0" pops up); the sword ignores the armor.
- **Loot:** an energy orb restores 4 energy, a coin is worth 1, a small potion heals 2 HP. Pickups scatter, then fly to any living player within 40 px. Potions are only picked up when hurt. Elites drop twice. Pickups don't expire yet.
- **Spawning:** enemies spend 0.5 s spawning (flickering grow-in, ring on the floor). During that time they can't be targeted and are harmless. Their first attack is staggered by a deterministic per-id offset, so a group doesn't fire in sync.
- **Level data is ready but not used yet:** each enemy has `spawn` rules per level (Pyre Fiend: L2 weight 0.3 with `maxPerWave: 1`, L3 weight 1), and elites (L2+, 10%, 2× HP, 2× drops) roll from `world.level`. The room/wave spawner (steps 5 and 7) reads these.
- **Debug (dev builds only):** **F1** spawns the next of the 7 types near the player (toast shows "F1: Cave Bat (2/7)"), **Shift+F1** spawns all 7 at once, **Alt+F1** spawns the next one as an elite. F4 (enemy bullet fan) stays.
- **Test room:** the training dummy is gone. The room starts with 2 Moss Slimes, a Cave Bat and a Bone Archer so the build stays playable until real rooms arrive in step 5.

## Step 5 — dungeon generator and rooms (2026-11-29)

- **Layout:** each level is a random *tree* of rooms grown from a start room on a small grid (about 4×4 cells). One room sits centred in each 32×32-tile cell, and neighbouring connected rooms get a straight 3-tile-wide corridor. No loops, so the path is always readable. The exit (or boss) room is the dead end farthest from the start (at least 3 rooms away). The chest goes on another dead end when possible.
- **Room counts follow the level table:** L1 = start + 4 combat + 1 chest + exit; L2 = 5 combat; L3 = 5 combat + chest + boss room. Combat rooms roll their wave count at generation time (L1 1–2, L2 2, L3 2–3). Wave sizes roll when the wave spawns (L1 3–5, L2 5–7, L3 6–9), with the level's HP multiplier and elite chance.
- **Room sizes (interior tiles):**
  - start 10–11 × 9–10
  - combat 16–22 × 12–16, with 0–3 2×2 pillars kept off the doorway lanes
  - chest 9–11 × 8–9
  - exit 11–13 × 10–11
  - boss 24–26 × 18–20
- **Determinism:** `DungeonGenerator.generate(seed, level)` uses only a `SeededRng` built from `"<seed>#L<level>"`. Checked: the same seed gives a byte-identical level, and 900 test levels (300 seeds × 3 levels) all had the right room counts and fully connected floors. A run picks a random seed; `?seed=abc` and `?level=2` in the URL fix them for testing.
- **Doors:** a combat room locks when a player is 12 px inside its floor. Its doorway tiles become `TileType.Barrier`, which is solid for movement, bullets and line of sight, and is drawn with the tileset's "barrier" frame. The first wave comes 0.5 s later. Each later wave comes 0.8 s after the previous one is fully dead; split mini slimes and anything else inside the room count. After the last wave the doors open and a small reward drops in the room's centre (2–4 energy orbs, 1 coin, 10% potion). Cleared rooms never lock again.
- **Chest:** opens when touched and holds one random thing: a potion, 5 coins or 8 energy orbs. A centre banner says what it was.
- **Portal:** stepping in fades out and loads the next level of the same run, carrying HP, energy, coins, weapons, kills and time. The shield refills between levels. After level 3 it shows the Victory screen. **Until the boss exists (step 8), the level 3 boss room just holds the portal.**
- **Minimap (top-right):** visited rooms and the corridors between them. The current room has a blinking white outline. A locked room shows red, a cleared combat room lighter grey. Chest rooms have a yellow dot, exit rooms purple, the boss room red. Unvisited rooms are hidden. The coin counter moved below the minimap.
- **Banners:** level name + difficulty on arrival, "Wave n/m", "Room cleared", "Chest opened".
- **Pyre Fiend rarity on level 2:** its spawn weight is 0.12 (other L2 enemies 1). Measured: it appears in about 11% of L2 waves, never more than one per wave. On level 3 it has normal weight and no cap, so a wave can hold several. Worth watching when we balance level 3.
- **New art key:** `portal` (`fx/portal.png`, 24×24, rotated and pulsed by the game). It's added to ART_SPEC.md together with the existing chest sheet.
- **Phase 2 note:** when a room locks, players still in the corridor are shut out. In co-op the server should pull every player into the room when it locks (as the genre does). The RoomController already works on all players, not "the" player.
- The hand-made test room from steps 2–4 has been removed.

## Step 6 — Golden Surge skill (2026-11-29)

- **Generic skills:** skills are data in `shared/config/skills.ts`. Each hero has a `skillId`, and `SkillSystem` runs whichever skill that is through a handler for its `kind`. Golden Surge is kind `dashChain`. A new hero needs only a config entry, plus a handler if its skill is a new kind. Cooldown and energy cost are handled generically (Golden Surge costs 0 energy).
- **Fixed per-step order:** `PlayerController.step(world, player, cmd, dt)` runs skill → movement → combat. The server will call this same function in Phase 2. While a skill is active (`skillTimer > 0`) it moves the body itself: normal movement and attacks wait.
- **Dash:** 64 px in 0.15 s (9 logic ticks, about 427 px/s). The direction comes from the stick or movement keys. Standing still, it goes toward the auto-aim target, or the current aim (mouse) if there is none. Walls (and closed doors) stop the dash; enemies don't (Alaa passes through them). While dashing, `skillInvulnerable` blocks all damage (bullets, contact, lasers), with no hit blink.
- **Chain lightning** starts where the dash ends. It jumps to the nearest living enemy within **96 px of the previous point** (Alaa, then each enemy in turn), needing line of sight, up to 4 enemies. Each hit deals 4 damage with no knockback and stuns for 0.5 s. Stunned enemies don't move, attack or deal contact damage, and show gold sparks circling over their heads. Enemies still spawning can't be hit.
- **Cooldown:** 8 s, counted from activation (measured: usable again after 481 ticks). The touch skill button and a new desktop skill slot (left of the weapon slot, "SPC" hint) both show a radial fill: a dark pie for the time left, shrinking clockwise from 12 o'clock, with a gold rim that fills up and a short gold flash when ready.
- **Visuals, gold/amber only** (`GOLDEN_SURGE_COLORS`: core #FFD54A, glow #FF9F1C, white sparks): a crackling jagged trail along the dash, gold afterimages every 2 ticks, Alaa tinted gold while dashing, and flickering chain bolts with white sparks on each hit. A small camera shake when the chain hits.

## Step 7 — three levels and progression (2026-11-29)

- **Palettes:** each level's placeholder tileset has its own style.
  - L1 Mossy Crypt: grey stone with green moss tufts.
  - L2 Frozen Halls: icy blue with white frost and snowy ledges.
  - L3 Ember Forge: dark red stone with glowing orange cracks.

  The background outside the walls is tinted per level. Tileset palettes are now 8 colours: floor, floorAlt, wall, wallTop, hazard, barrier, accent, hazardDark.
- **Hazards are tiles:** `TileType.Ice` (3) and `TileType.Lava` (4) are walkable (`isSolid` now means Wall or Barrier only). The generator places them only in combat rooms:
  - Ice: 2–4 patches of 3–6 tiles.
  - Lava: 3–4 patches of 3–5 tiles, never on the doorway lanes (centre cross ± 2 tiles).

  Checked: over 200–300 seeds per level, every room can be reached without stepping on lava.
- **Ice:** on ice the player's velocity eases toward the input (rate 2.5/s) instead of snapping, so you speed up slowly and keep sliding after letting go. The carried speed is capped at walking speed, so landing from a dash doesn't fling you. Enemies are not affected (kept simple). Tune with `ICE.acceleration`.
- **Lava:** 1 damage per full second of standing on it (shield first, normal invulnerability). Stepping off resets the timer. The Golden Surge dash is safe, and enemies aren't burned.
- **Order per player step:** skill → movement → combat → hazards (`PlayerController`).
- **Level select:** Menu → Play → three cards (tile preview, name, difficulty colour, best time). Level 1 is always open. Clearing level N (walking into its portal) unlocks N+1. Locked cards show a lock and "clear level N". Keys 1/2/3 start, Esc goes back. Starting from level 2 or 3 begins a fresh run there (base stats).
- **Settings:** sound and music volume in 10% steps (stored now, used in step 9), joystick size small/medium/large (×0.8/×1/×1.25, applied to the touch joystick), and Reset progress (asks for a second tap).
- **Pause:** Esc or P, the "II" button at the top centre (touch and mouse), and automatically when the window loses focus. The game and HUD freeze (no logic ticks). Resume clears held keys and the joystick. **Restart starts a new run from the level this run started on**, with a new seed unless `?seed=` is set. **Quit** banks the run's coins and returns to the menu.
- **Results screen:** Game Over or Victory with run time, kills, coins, the level you fell on, and which levels got a new best time this run. Retry / Play again starts from the run's first level. Between levels, the next level's banner shows "Level N cleared in m:ss (new best!)".
- **Save (localStorage key `alaa.save.v1`):** `{ unlockedLevel, bestTimes per level (time spent in that level), totalCoins (banked at death, victory or quit), settings }`. The shape is `SaveData` in `shared/types/SaveData.ts`, so Phase 2 can store it in Profile. Every read goes through `sanitizeSave`: corrupt or tampered data falls back to defaults or clamped values, and blocked storage never stops the game.

## Step 8 — Gravemaw boss (2026-11-29)

- **Boss art (your design):** `apps/client/public/assets/bosses/crimson_boss.png`, loaded with `useFile: true`. The file you provided was 1209×1301 RGB with a checkerboard *painted into* the image (no real transparency). Processing:
  - The background was removed by flood-filling inward from the image edges, taking only near-grey pixels brighter than 200; the dark outline stopped it, so the white hair is untouched.
  - One enclosed checker pocket (between the left flame and the arm, 1,220 px) was removed separately. 24 smaller candidates were checked by eye and turned out to be armour highlights, so they were kept.
  - The result was cropped to the figure and scaled with nearest-neighbor to fit 48×48 *keeping proportions* (41×48, centred, feet on the bottom edge), with hard 0/255 alpha.

  Your original is kept in `art-source/bosses/crimson_boss_source.png` (not shipped with the game).
- **Update: the boss file is now 96×96, drawn at 48×48** (`displayScale: 0.5`, same size and hitbox in game). In-game comparison, rendered in the real 480×270 canvas:
  - 48 nearest: noisy armour.
  - 96 nearest at half size: just as noisy, because the canvas only has 48×48 pixels for the boss, so the GPU skips every other pixel.
  - Area-averaged at 48 or 96: clean, readable armour.

  So the 96×96 file is made with **area-averaging plus a hard alpha cut** (no soft edges), not nearest-neighbor. It reads cleanly in game and keeps twice the detail for any close-up (e.g. a zoomed camera). Rebuild from the source with `python art-source/tools/cutout_boss.py 96 box` (`48 nearest` reproduces the previous version).
- **Unchanged from GAME_DESIGN:** name "Gravemaw, the Rust Colossus", HP 260, phase 2 below 50% (30% faster), and the attacks Chain Slam, Furnace Spray, Summon (3 Rust Drones every 20 s), Spiral Burst, Charge (wall → 1.5 s self-stun).
- **State machine:** walk toward the nearest player → pick an attack (never the same one twice in a row) → telegraph → release → recover → rest (1.1 s in phase 1, 0.8 s in phase 2).
  - Phase 1 alternates Chain Slam and Furnace Spray, with Summon on its own 20 s timer (first after 10 s, skipped while 3 minions are alive).
  - Phase 2 picks from Slam, Spray, Spiral Burst and Charge; Summon stops. GAME_DESIGN lists Summon under phase 1 only.
- **Telegraphs and numbers I chose:**

  | Attack | Telegraph | What happens |
  |---|---|---|
  | Chain Slam | 0.7 s rise + filling red circle (radius 30) on the target, at most 110 px away | 1 damage inside the circle + a 16-bullet shockwave ring |
  | Furnace Spray | 0.6 s orange cone | 12 bullets swept across 90° in 0.6 s |
  | Summon | 0.8 s purple rings where the drones appear | 3 Rust Drones |
  | Spiral Burst | 0.6 s growing ring | 3-arm spiral for 3 s (a volley every 0.1 s) |
  | Charge | 0.8 s red lane, as wide as Gravemaw, drawn to the wall it will hit | dash at 220 px/s, at most 1.2 s |

  Boss bullets are a separate crimson bullet kind.
- **The boss ignores knockback and stuns** (the Golden Surge chain still damages it). Its HP is not multiplied by the level's HP multiplier, since 260 is the design number. Touching it deals 1 damage.
- **Room flow:** the boss room locks like a combat room and Gravemaw appears with a 2.2 s intro. During the intro it can't act or be hurt. The camera pans to it and back, the name banner shows, and the HP bar fades in. When it dies, the drones die too, the doors open, there's an explosion, 30 coins and 10 energy orbs rain out, and the portal appears. The portal leads to the Victory screen.
- **Fake animation:** heavy walk bob with stomp-squash and sway; rise and stretch while Chain Slam winds up, then squash on impact (plus dust ring and shake); puff-up before Summon and Spiral; wobble and dizzy stars when stunned; fade-in during the intro; a crimson additive glow pulse that is stronger and faster in phase 2; white hit flash. **Glow colour:** crimson to match your art, instead of the green furnace in the old placeholder text.
- **HUD:** boss bar at the top with name and title, with a marker at the phase-2 threshold and recent damage shown in white. The pause button moved next to the health bars.
- **Debug F2** (dev builds): jump to the boss room, switching to level 3 first if needed.
- **Beatable with only pistol/sword (checked by simulation, real damage, no Golden Surge):** a scripted player that only circles and steps out of slam circles and charge lanes, without dodging bullets:
  - **Pistol:** won 3 of 4 runs in about 26 s with 3–4 HP left. The loss left the boss at 2 HP.
  - **Sword:** won 1 of 3 runs.

  A human dodging bullets (or cutting them with the sword) should do clearly better.

## Step 9 — juice, sound and polish (2026-11-29)

- **Audio runs on the Web Audio API directly** (`apps/client/src/audio/`), not Phaser's sound manager. This gives full control over synthesis, music scheduling and mixing. The context starts on boot, plays after the first click/tap/key (browser rule), suspends while the tab is hidden, and the game works silently if audio is unavailable.
- **33 placeholder sound effects are synthesized at startup** by a small jsfxr-style synth (`Synth.ts`). They're defined as data in `soundBank.ts`; giving an entry a `file` (under `public/assets/audio/`) switches it to real audio later. Each sound has a minimum gap (no walls of sound from bullet spam) and random pitch jitter. Enemy sounds fade with distance (360 px), and at most 24 effects play at once.
- **Music:** a lookahead step sequencer (`MusicPlayer.ts`) plays chiptune loops defined in `music.ts`, cross-fading between them:

  | Track | Key | Tempo |
  |---|---|---|
  | Menu | C minor | 84 bpm |
  | L1 Mossy Crypt | A minor | 104 bpm |
  | L2 Frozen Halls | E minor, glassy | 90 bpm |
  | L3 Ember Forge | D minor, driving | 132 bpm |
  | Gravemaw (from the boss intro until his death) | C minor | 150 bpm |

  The results screens stop the music and play a jingle. Music is mixed at 55% under the effects, and the pause menu ducks it to 35%.
- **The Sound and Music volumes from Settings apply live**: the Sound setting plays a sample coin at the new volume.
- **Event → sound mapping lives in one place** (`SoundDirector.ts`), for example: a sword hit sounds different from a bullet hit, the room-clear jingle is a rising arpeggio, Gravemaw roars on the intro, and his death is an explosion.
- **Hit-stop:** the action freezes for 55 ms when the sword connects (85 ms on a sword kill), with a tiny camera shake. Rendering keeps going. **Phase 2 note:** this pauses the local simulation, which is fine single-player. Online it must become visual-only, because the server can't stop for one player.
- **Particles:** a pooled system of 256 square particles (`Particles.ts`), updated by hand without tweens. It covers:
  - hit sparks in the shot direction, wall impact debris, gold bits from cut bullets;
  - death debris that falls to the floor (pink for elites), and player-hit sparks (red for health, grey for shield);
  - footstep dust every 14 px (grey on stone, white on ice, orange embers on lava).
- **Screen shake:** stronger when health is lost than when only shield is hit; also on elite kills, enemy enrage, Chain Slam, Charge into a wall and the boss explosion (some existed already).
- **Pooling:** bullets, bullet sprites, pickups, particles, damage numbers, sparks, afterimages, lasers, slam dust and enemy views (recycled with `bind`/`release`) are all pooled. Only rare one-off effects create objects: the boss view and explosion (once per run), and the level-start tilemap.
- **F3 performance overlay:**
  - FPS, plus frame / logic / render time (average and worst over the last ~1.5 s);
  - a frame-time graph with the 16.7 ms line;
  - bullets / particles / enemy views in use against their pools;
  - pickups, display objects, and the audio state (voices, current track).
- **Measured** (desktop CPU, worst case of a phase-2 boss, 14 enemies, 93 bullets, 56 particles, 730 objects): **0.9 ms per frame on average, 1.5 ms at the 95th percentile, 4.1 ms worst**, against a 16.7 ms budget. That leaves ~4× headroom for a mid-range phone (GPU time not included).
- **End-to-end check:** a scripted bot (pathfinding between rooms, avoiding lava, pistol plus sword against Shield Beetles, invulnerable so it tests flow, not difficulty) played seed "bot1" from level 1 to Victory: 15 combat rooms, 29 waves, 229 kills, chests opened, Gravemaw defeated, portals working. There were no errors, no stuck rooms, and no enemy or player inside a wall. No game bugs were found. Its first attempt stalled because the bot itself only used the pistol against Shield Beetles, whose armour blocks frontal shots as designed.

## Step 10 — web deploy, Android APK, review (2026-11-29)

- **Web:** `vercel.json` and `netlify.toml` at the repo root build the client from the monorepo (`pnpm --filter @alaa/client build`, output `apps/client/dist`). Vite now puts hashed bundles in `dist/static/` (cached forever) so they don't mix with the game art in `dist/assets/` (stable names, cached 1 hour). Phaser is in its own chunk; the rex joystick plugin must stay in the main chunk (see the comment in `vite.config.ts`).
- **Android:**
  - Capacitor 8 (`apps/client/capacitor.config.ts`, native project in `apps/client/android/`, committed). App id `com.alaa.game` — change it before the first store upload.
  - Landscape lock via `sensorLandscape` in the manifest. Immersive sticky full screen, keep-screen-on and notch area are set in `MainActivity.java`, so no plugins are needed for them.
  - `@capacitor/app` handles the back button (pause/resume → menu → exit) and pauses the run when the app goes to the background. The game also pauses when the page is hidden.
  - Placeholder icon and splash come from `art-source/tools/make_android_assets.py`.
- **Review fixes:** per-tick system order moved into the shared `Simulation`; game-flow delays moved to `shared/config/flow.ts`; debug cheats moved to `debug/DebugTools.ts`. Full findings are in `docs/PHASE2_REVIEW.md`.

## CI — APK built by GitHub Actions (2026-11-29)

- `.github/workflows/android.yml` builds the debug APK on every push to `main` (and on demand via "Run workflow"): pnpm + Node 22, Temurin Java 21, the runner's preinstalled Android SDK, `android:sync`, `./gradlew assembleDebug`, artifact **alaa-apk** (kept 30 days). This is now the main way to get the APK (no Android Studio needed); see docs/BUILD.md.
- The first run failed in the third-party `android-actions/setup-android@v3` step (it targets Node 20, which GitHub now forces onto Node 24). That step was removed: GitHub's Ubuntu runners already have the Android SDK (`ANDROID_HOME`, licences accepted), and Gradle downloads missing SDK parts itself. The workflow now only checks that the SDK is there. All actions are on their current major versions (checkout v7, setup-node v7, setup-java v6, pnpm v6, setup-gradle v6, upload-artifact v7).
- `gradlew` is stored with the executable bit (it was committed from Windows without it); the workflow also `chmod +x`es it.
- A newer push to `main` cancels a still-running build of an older push (concurrency group).

## Art pipeline 2D — plan (2026-11-30)

- **Move from pixel art to smooth HD 2D** before Phase 2, planned in `docs/ART_PIPELINE_2D.md` (no code changed yet).
- **Chosen approach:** code-driven puppet animation from body-part PNGs, with rigs stored as a **Spine 4.2 skeleton-JSON subset** so the same art and rigs can move to Spine (`@esotericsoftware/spine-phaser-v3`) later behind one `RigView` interface.
- **Logic units stay unchanged:** canvas 1920×1080 (720p quality option), camera zoom 4, `packages/shared` untouched. Masters drawn at 8 px per logic unit, shipped at 4 px per unit.

## Design change part 1 — 9 levels, health in hundreds, fairness audit (2026-11-30)

**Levels**
- 9 levels in 3 biomes: Forest 1–3 (new), Ice 4–6 (old Frozen Halls), Lava 7–9 (old Ember Forge). Table in GAME_DESIGN.md, data in `shared/config/levels.ts` (`biome`, `boss`, `eliteChance` per level). The old Mossy Crypt level is gone; its tileset stays in the manifest (`TilesCrypt`) for reuse.
- Level 3 = start room + boss arena only: `combatRooms: 0, chestRooms: 0`; the generator now allows an end room at depth 1 when a level has only 2 rooms.
- Bosses: L3 **Banana Ape** (placeholder: Gravemaw's moveset with the artist's ape art, phase 2 swaps to the big-banana sprite, 12000 HP, summons Grass Mounds); L6 **Frost Gravemaw** (Gravemaw art tinted ice blue, 70% HP = 18200, summons Cave Bats so the ice levels don't get lava drones); L9 **Gravemaw** (26000). Boss names/titles live in `BOSS_PROFILES`; each boss config carries its `summonId`.
- After the L3/L6 bosses the portal leads on; only L9 ends in victory. Music follows the biome (level1/2/3 tracks).
- Elite chance per level rises 0% → 16% (was a flat 10% from L2).
- Save format → version 2. A version-1 save (3-level layout) keeps coins and settings but restarts level progress and best times, because the old level numbers mean different levels now.
- Level select: 3×3 grid, one column per biome, boss levels outlined red.

**Forest enemies (artist's art, `art-source/enemies/forest/`)** — no behaviour notes came with the sketches, so they reuse existing AI behaviours with new numbers:
- Grass Mound = slime hops (no split); Dirt Mound = slower, tougher slime hops; Sapling = archer AI throwing leaves; Wood Golem = Pyre-Fiend AI (seed fan, enrages at 40%); Elder Tree = wisp AI with drift speed 0 (rooted), ring of 12 leaves with a 2-leaf gap.
- New bullet kind `leaf` (green placeholder texture). Art is 48×48 (tree 64×64, ape 96×96) shown at 0.5 scale, like the Pyre Fiend.

**Health ×100**
- Player 700 HP / 400 shield, shield regen 100/s, potion +200, lava 100 per second; pistol 300, sword 500, Golden Surge chain 400; every enemy HP ×100; every enemy hit 100; boss HP ×100. Energy (200) and coins are not health-related and stay.
- **Damage variance ±15%** on every hit (`rollDamage` in DamageRules, world's seeded RNG — same result on server and clients). Floating numbers already existed for enemies and the player; they now show the rolled values.

**Fairness audit** (rules written into GAME_DESIGN.md; `scripts/audit.ts` checks the config)
- Projectiles slower than the player (90 px/s): Furnace Spray 110 → 80; slam ring 80 → 75; default enemy bullet 90 → 80; and `spawnBullet` clamps every enemy bullet to 85 px/s so future configs can't break it.
- Telegraph ≥ 0.5 s: Bone Archer 0.35 → 0.5, Pyre Fiend 0.35 → 0.5, Cave Bat dive 0.35 → 0.5, slime hops 0.25 → 0.5 (mini slimes 0.2 → 0.5; hop intervals shortened a little so they keep their pace). Drone 0.8, Wisp 0.6 and all boss attacks (0.6–0.8) already passed.
- Contact damage at most once per 0.6 s per enemy: new `contactTimer` on EnemyState (before, only the player's 0.6 s invulnerability limited it).
- No spawning within 48 px of a player: waves already used 56 px. Boss summons now rotate to a spot ≥ 48 px from every player (or skip that minion). Mini slimes from a split near a player get the normal harmless spawn effect instead of appearing instantly.
- Safe gaps: Chain Slam ring leaves out 3 of 16 bullets, the Ember Wisp ring 1 of 8, the Elder Tree ring 2 of 12, each at a seeded random place. Spiral Burst fires in bursts (3 volleys on, 2 off), so each arm has 21 px holes (a bullet plus the player's hurt circle needs 18 px). Furnace Spray is a 90° cone, so you can always step out of its side.

## Correction to part 1 + part 2: only the artist's monsters, exact Forest behaviours, HD 2D (2026-11-30)

**Only our artist's monsters**
- Removed everywhere (config, AI, textures, views, docs): Moss Slime / Mini Slime, Cave Bat, Bone Archer, Shield Beetle (and its armor rule), Ember Wisp, Rust Drone (and the laser), Pyre Fiend. Pyre Fiend's PNG moved to `art-source/archive/enemies/`; the others never had files. Removed the temporary ice-tinted Gravemaw.
- Gravemaw (level 9) stays with his sprite and attacks; **Summon removed**, he fights alone.
- Rule written into GAME_DESIGN: every biome uses only the monsters the artist sends for it.
- Levels: 1 = Grass Mound, Dirt Mound, Sapling · 2 = all five · 3 = start room + arena, Banana Ape alone · 4–8 locked "Coming soon" (`locked` in levels.ts; tiles/hazards kept) · 9 = start room + arena, Gravemaw alone, `alwaysOpen` (playable from level select as a final-boss test).
- A run ends in victory when the next level is locked (today: after the Banana Ape) — `nextPlayableLevel()`.

**Forest behaviours (exact numbers from the request; AI files in `shared/systems/ai/`)**
- New behaviours instead of the old ones: `hopper` (Grass Mound), `mine` (Dirt Mound), `shooter` (Sapling), `golem` (Wood Golem), `tree` (Ancient Tree), `ape` (Banana Ape). Gravemaw keeps `boss`.
- Dirt Mound: `EnemyState.hidden` — buried mines can't be hit, auto-aimed, chained or touched, spawn without the spawn effect (it would reveal them), and don't keep a room closed (otherwise a player could be stuck looking for one). A mine still buried when its room clears stays where it is. Max 2 per wave. Burst = 50 at 20 px, unavoidable on purpose (documented fairness exception).
- Ancient Tree: rooted (no movement/knock-back). Root slash hits within 44 px in two 120° cones (left + right), so standing directly above/below it is the safe spot; 1.5 s cooldown; 0.4 s telegraph = documented fairness exception.
- Wood Golem: seeds leave the branch-arm tip (muzzle offset); no enrage (not in the request).
- Banana Ape (`config/ape.ts`): 18000 HP. Punch Combo = 2 telegraphed punches (0.5 s each, 150, impact circle 18 px at 22 px reach, small lunge). Ground Pound = he glides through the air to the locked spot during the 0.7 s (phase 2: 0.6 s) shadow telegraph, then 100 in 26 px + 16-bullet shockwave ring with a 3-bullet gap. Phase change (50%) interrupts everything with a 1.2 s Banana Draw. Banana Swing = 140° cone, 64 px, 0.6 s telegraph, 100 + knock-back: a forced slide (new `pushX/pushY/pushTimer` on PlayerState, input ignored) at 320 px/s up to 220 px, stopped by walls.
- New bullet kinds: `seed`, `orb`, `shockwave` (+ `leaf`); new attack event kinds: `burst`, `leaf`, `seeds`, `ring`, `slash`.

**HD 2D (ART_PIPELINE_2D steps A1 + A2, plus the Forest part of A4/A5/A7)**
- Canvas 1920×1080 (Settings → Graphics: "Standard 720p" = 1280×720; changing it reloads the game). Every camera zooms by canvas/480, so all logic and UI layouts keep their 480×270 numbers. `pixelArt`/`roundPixels` off, antialias on. Text uses a smooth sans-serif font at resolution 4.
- Puppet runtime in `apps/client/src/rig/`: Spine-4.2-JSON-subset rigs (bones, slots, region attachments, rotate/translate/scale/attachment/rgba timelines, linear/stepped/bezier curves), our own bone math, one flat Phaser Image per slot, base track with cross-fade + overlay track + per-frame procedural bone tweaks. Telegraph clips are *posed by the logic timer's progress*, so the art can never drift from the simulation (multiplayer-safe: views only read state + events).
- Rigs are authored in code (`rig/rigs/*.ts`) in absolute rest-pose coordinates and converted to Spine's parent-relative format; `scripts/export-rigs.ts` writes `art-source/rigs/<rig>/<rig>.json` for the Spine Editor and prints the part tables in ART_PIPELINE_2D §6 (so the doc matches the code exactly).
- Temporary HD parts are drawn in code with `HdPainter` (vector shapes, gradient shading, outlines; no pixels) at the screen's resolution (0.5 texture px per master px at 1080p). **Real parts:** PNGs in `apps/client/src/assets/rigs/<rig>/images/<image>.png` are found by Vite (`import.meta.glob`) at build time and replace the drawn ones — no code changes, no 404 requests for missing parts. (Not `public/`: a glob can only see `src/`.)
- Other HD textures (bullets, pickups, chest, portal, weapons, skill/swap icons, joystick, Forest tiles) are manifest entries with `hd`: drawn at 4 px per logic unit, shown at 1/4. Real files for them must be 4 px per logic unit. Gravemaw's sprite and the Ice/Lava tiles stay pixel art with nearest filtering.
- Enemy views are no longer pooled: a removed enemy's view plays its `death` clip, then is destroyed (few enemies per room, so pooling bought little).
- Dropped: the sprite "death pop", Aseprite loading, the Mossy Crypt tileset and all pixel character drawers.
- Old saves: unaffected (the save version stays 2; `graphics` setting added with default `hd`).
- **Performance note:** inside the Claude app's browser pane, even an empty WebGL canvas (any size, 480×270 included) only reaches ~5 fps at the moment, so frame rate could not be judged there; the game's own work per frame measured ≈ 2 ms (logic + render submit). A real check on a mid-range phone is ART_PIPELINE step A8.

## Ice biome (levels 4–6) + story (2026-12-02)

**Monsters** (`shared/config/ice.ts`, AI in `shared/systems/ai/iceAI.ts`, rigs in `client/src/rig/rigs/ice.ts`)
- Seven new behaviours: `roller` (Ice Pebble, 75 px/s), `puff` (Snow Puff: aura sets `PlayerState.slowTimer/slowAmount`, read by player movement), `dasher` (Ice Crystal: locked line, 210 px/s dash ≤ 0.55 s, 3 shards in a 50° fan aimed at the player), `charger` (Ice Cube: locked lane, 190 px/s, 150 once per charge, 1 s wall stun), `bouncer` (Rolling Snowball: reflects the axis that hit a wall), `turret` (Frost Eye: 6 frost leaves over 60°), `lobber` (Snowman: `EnemyState.lobX/lobY/lobTimer` — the landing shadow shows for the 0.7 s flight, 120 in a 20 px splash).
- Dashes/charges are faster than the player, but they are not projectiles and are telegraphed 0.6 s along a locked line (same rule as the old bat dive). All projectiles ≤ 80 px/s. The audit script checks all of this.
- Snowman spawns only in levels 4–5 (it has no other spawn rule). Level 5 = more waves (2–3), more enemies (5–7), HP ×1.15 and higher weights for Cube / Eye / Snowman / Crystal.
- **Guardians:** the user asked that monsters reused as guardians look different from the earlier levels → `frost_eye_guardian`, `ice_crystal_guardian`, `ice_cube_guardian`: same behaviour, ×2 HP, own rigs (dark violet "black ice", gold rune + spiked crown). They never spawn in waves.
- Ice tiles are now HD (snow floor, ice-block walls, glossy slippery patches); ice patches are also placed in the maze rooms.

**Level 6 — Frozen Maze**
- `LevelConfig.mazeRooms` (12): the generator lays out start → the arena (`boss` room, the start's only neighbour) → 12 small `maze` rooms → `final` room (the dead end farthest away, ≥ 6 rooms past the arena). Corridors are the normal straight ones between grid cells, so the maze is a branching tree with dead ends.
- **Frost Acolyte** (`config/acolyte.ts`, `ai/acolyteAI.ts`): stage machine on `BossRuntime.stage` (0 shielded → 1 pistol → 2 maze flee → 3 waiting → 4 pistol → 5 room flee → 6 caught). His flee route is computed once (BFS over the room graph → door-to-door waypoints in `BossRuntime.path`, plain numbers so it serializes). `EnemyState.shielded` makes him un-hittable while guardians live. `EnemyConfig.surrenders` keeps him at ≥ 1 HP so he can never just die from damage — reaching 1 HP in stage 5 counts as "caught", as the request says.
- RoomController: spawns the guardians around him, opens the arena when he flees, locks the final room only once he waits in it (so a player who finds it first is not locked in alone), and on his death opens everything and puts the portal where he fell.
- He shoots an enemy copy of the Old Pistol: bursts of 3 (100 each, 80 px/s) after a 0.5 s muzzle-glow telegraph; strafes at 90 px; runs at 80 px/s (player 90).
- Chase help: an arrow at the screen edge (UIScene) whenever he is fleeing and off screen; banners "He flees into the maze!" / "He is running away!".

**Story + dialogue**
- All text in `shared/config/story.ts` (Arabic + English, speaker names are first drafts); lore in `docs/STORY.md`. Shown by `DialogueScene` when a boss dies (the Acolyte "dies" right after being caught, so his line appears then; the game is paused under the box, so he is frozen kneeling).
- Settings → Language: العربية (default) / English (`SaveData.settings.language`).
- Font: **Cairo** bundled offline through `@fontsource/cairo` (weights 600/700, Arabic + Latin subsets as woff2 in the build); PreloadScene waits for it.
- **RTL:** Phaser's own `rtl` text option draws nothing when the text resolution is above 1 (ours is 4 for HD), so the dialogue wraps every line in Unicode right-to-left embedding marks (U+202B … U+202C) instead; the browser then shapes and orders Arabic correctly, including "..." and "!".
- Co-op: the dialogue pauses only locally for now; the plan is in PHASE2_REVIEW.md §2 item 9.
- Not checked visually: the in-app browser pane was too narrow for readable screenshots, so the Arabic box was verified by measuring the rendered text (2 wrapped lines filling the box) — please look at it once on a real screen.

## Lava biome (levels 7–8) + Ashfang (2026-12-02)

- **Lava floor** (`config/hazards.ts` LAVA: 5 every 0.25 s): treated as damage over time — new `damagePlayer` options `{ dot, ignoreShield }`. Lava goes straight to health ("5 HP"), ignores and never starts the 0.6 s hit invulnerability (otherwise a lava tick would make the player immune to monsters, and the 0.25 s rate could never happen). DoT hits show small embers instead of shaking the camera.
- **Cinder Drop** (`bomber`): explosion hits players and every other monster in 30 px, then it removes itself. 0.4 s fuse = documented fairness exception (requested); it runs at 85 px/s so you can outrun it.
- **Lava Golem** (`slammer`): impact spot locked at the start of the 0.6 s telegraph (stored in `lobX/lobY`). Generic `EnemyConfig.splitInto` (3 × `lava_blob`, which reuse the `hopper` behaviour); splits next to a player get the harmless spawn effect.
- **Furnace Bot**: the Snowman's `lobber` behaviour with an optional spawner (`spawnId/spawnEvery/spawnMaxAlive`); spawned Cinder Drops remember their bot in `EnemyState.ownerId`. They count for clearing the room like any enemy.
- **Burning Skull** (`breather`): stream length = ray to the nearest wall (`breathEnd`, shared so the client draws the exact same line); 60 per 0.2 s as DoT; the stream turns toward the player at most 22°/s.
- **Ashfang** (`config/ashfang.ts`, `ai/ashfangAI.ts`): every random choice (move, rest, telegraph length, zigzag weave, circle radius/direction, pounce reach, bite gaps, cone width) comes from `world.rng`, stored in `BossRuntime.path` so a server/client pair reproduces it. Contact hits during dashes land once per move (`hitWall` flag). `EnemyConfig.ignoresShield` makes his contact damage skip the shield too. Banner title comes from `BOSS_PROFILES`.
- Levels 7–8 unlocked; level 8 = a normal level whose end room is Ashfang's arena (that is "the final room"); its portal leads to level 9 (Gravemaw, unchanged).
- Lava tiles are HD now, so no pixel tilesets are left (only Gravemaw's sprite stays pixel art).
- Cinder Drop explosion effect is drawn at its real damage radius (30 px), not the boss-size blast.

## Pyramid Palace (levels 10–15) + Amistab (2026-12-02)

- **One move library for 20 mini-bosses** (`config/pyramid.ts` → `PharaohMove`, run by `ai/pharaohAI.ts`): pounce, charge, fan, ring, homing, traps, zone, beam, summon, teleport, gust, pull, melee combo, lane, dive, breath, gaze, reflect, darkness, slam. A boss = HP + a move list + passives (rage, heal, rewind, revive, invisible). Rest → random move (never the same twice, seeded rng) → telegraph → move. Amistab's forms reuse the same engine (`ai/amistabAI.ts` only runs the story).
- **Floor marks** (`types/MarkState.ts`, `systems/MarkSystem.ts`): glyph traps, starfall / arrow-rain shadows, the net, water / venom / time zones, the serpent lane, portals and slam shadows are plain world state (`world.marks`), so they serialize and the client draws exactly what will hit. Marks vanish with their boss.
- New status fields (all serializable): player `stoneTimer` (Wadjet: no move/shoot/skill) and `rootTimer` (Neith's net: no move/dash); enemy `immune` ("IMMUNE" event), `veiled` (auto-aim skips it), `undying` (damage stops at 1 HP so the AI can change form / revive), `reflecting` (player bullets fly back as hers, 120 damage), `sinceHit` (Hathor's heal). Homing enemy bullets: `BulletState.homing` (rad/s); speed stays under the player's.
- **Layout**: pyramid levels skip the tree generator — a chain of rooms going up (or one step sideways, always to the same side, so it never overlaps), stairs tiles (`TileType.Stairs`, walkable) in vertical corridors. Room type `mini` + `RoomData.miniBoss`; `RoomData.climb` drives the darkness (levels 12–15: darkness × (1 − climb / last)).
- **Throne fight** uses the boss room. Level 11: Amistab never dies; `world.choice` / `world.nonLethal` / `world.scriptedDefeat` drive the story; the client shows the cutscene, the buttons, the secret ending (CreditsScene) and moves the run to level 12 with full health (level 11 is saved as cleared). Level 15: human (undying) → armor 60000 (`immune` unless the core timer runs, 3 s after each slam; the slam is listed twice so it comes often) → breaking → duel 8000 → normal death → last words → "TO BE CONTINUED..." + credits → victory.
- **Core hits**: while the core is open every hit on the armor counts (we did not add a hit-position check: the core is at the centre of its body and the window is the point).
- **Fairness**: all pyramid telegraphs ≥ 0.5 s (audit checks every move). Exceptions documented in GAME_DESIGN.md: combo follow-up hits, Wadjet's gaze, the level 11 scripted defeat. Telegraph graphics, floor-mark warnings and enemy bullets draw above the darkness overlay.
- **Level 9** is no longer "always open" (the run continues to 10). Level select: 5 × 3 cards.
- **Art**: anime-style HD puppets; all 20 gods share one skeleton (`GOD_SPECS`); Amistab has two rigs (human, armor). The armor got bigger (×1.6) and a dark aura after the first in-game look, per the owner's "make him scary" note.
- **Not verified in a real browser timeline**: tweens (crowd charge, credits roll, fades) were checked in code only — our headless frame stepping does not advance Phaser tweens; please watch the level 11 cutscene and the credits once on a real screen.

## Next tasks batch (docs/NEXT_PROMPT.md) — 2026-12-03

- **Ammo instead of mana:** the old `energy` (unused: every weapon cost 0) is renamed to `ammo` everywhere (state, configs, drops, HUD, textures: ammo box). Pistol 1 per shot, sword 0, max 200, box +4. An empty gun switches to the next weapon on the next attack press (no soft-lock: the sword is free).
- **Armor does not regenerate:** the regen code and its hero fields are deleted. Chosen sources: armor pieces (+150; new pickup, only picked up when not full) from chests, room rewards (35%), every mini-boss, the boss camps; a full refill between levels (kept from before); bigger max in the shop.
- **Gold:** banked into the save on every coin pickup (the GameScene `pickup` event), so it can never be lost; the old banking at death/quit/victory is removed (no double count). Shop prices/effects in `shared/config/shop.ts`, `applyUpgrades` runs when each level's player is created (server-ready: pure shared function). New weapon Scatter Gun; `WEAPON_SLOTS` 3.
- **Supply camps:** placed when the world is created (`systems/bossCamp.ts`), in the corridor outside the room's entry door = the door toward the lower room index (layouts are built start-first). Checked on 15 levels × 20 seeds: never inside a wall.
- **Walk-in waves:** wave monsters spawn on the room's inner edge (doors and wall middles, or the map's `spawns`) and walk 30 px inward over 1.2 s while still `spawning` (harmless, untargetable). Entries closer than 56 px to a player are skipped. Rooted monsters and mines keep rising from the floor (a tree sliding through a door looks wrong). Headless check: 140 rooms, 1321 walk-ins, none stuck, all rooms clear.
- **Hand-drawn maps:** Tiled JSON (`shared/world/TiledMap.ts`, pure, server-ready). Live maps are bundled from `apps/client/src/assets/maps/level_XX.json` (Vite glob, no runtime fetch) instead of `public/assets/maps` as the prompt suggested, so a missing file costs nothing and the APK has no 404s. Doors are found from the drawn floor; `toRoomId` by flood fill. A broken map falls back to the generator with a toast. Templates for all 15 levels come from the generator (`scripts/export-maps.ts`, with a round-trip self-check). Decoration layers are not read yet.
- **Music files:** `MusicPlayer` looks for `assets/audio/music/<track>.ogg|mp3` at start-up and switches to it when it arrives; missing files keep the code track.
- **Google accounts:** `apps/api` (NestJS 11, Prisma 6, PostgreSQL) — `POST /auth/google` verifies the ID token (google-auth-library, audience = our client ids) and returns our own JWT (60 days); `GET/PUT /save` store `sanitizeSave`d data and merge with `mergeSaves` (shared: max progress, union achievements, max upgrades, gold of the newer save). Client: `@capgo/capacitor-social-login@8` (Capacitor 8). Nest DI uses explicit `@Inject` (no decorator metadata needed). Not run against a real database or Google here (no Postgres on this machine): covered by a smoke test with fakes (`apps/api/test.cjs`). The owner's setup steps: docs/ACCOUNTS.md. CI reads `VITE_API_URL` / `VITE_GOOGLE_WEB_CLIENT_ID` from repo variables and can sign with a fixed keystore secret (Google checks the APK's SHA-1).
