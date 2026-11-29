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
