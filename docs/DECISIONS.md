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
