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
- **Temporary debug controls:** Esc in GameScene returns to the menu (it becomes the pause menu in step 7). In dev builds `window.__ALAA_GAME__` exposes the Phaser game for debugging.
