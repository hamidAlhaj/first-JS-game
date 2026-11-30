# CLAUDE.md — Project "Alaa" (working title)

A 2D top-down pixel-art roguelite shooter, **inspired by the genre of Soul Knight** (rooms that lock until cleared, energy-based weapons, a hero skill button, a boss at the end). It is an **original game**: never use Soul Knight's names, sprites, sounds, characters or UI art. Story, characters and art will be replaced later by our own artist/writer — so everything visual must be easy to swap.

Read these before doing any task:
- `docs/GAME_DESIGN.md` — hero, weapons, enemies, levels, boss (source of truth for gameplay numbers)
- `docs/STYLE_REFERENCE.md` — what "Soul-Knight-like" means for feel and mechanics
- `docs/ART_SPEC.md` — sprite sizes, animation names, asset file naming
- `docs/PROMPTS.md` — the build plan, step by step

## Tech stack (decided — do not change without asking)
- **Client:** Phaser 3 + TypeScript (strict) + Vite
- **Mobile controls:** virtual joystick (rexrainbow `rexVirtualJoystick` plugin) + on-screen buttons (attack, skill, swap weapon). Keyboard + mouse on desktop.
- **Web:** static Vite build, deployable to Vercel or Netlify
- **Android APK:** Capacitor wrapping the web build (landscape only)
- **Multiplayer (Phase 2):** Node.js + Colyseus (authoritative server, rooms, state sync)
- **Database (Phase 2):** PostgreSQL + Prisma ORM (accounts, profiles, unlocks, run history). NestJS for the REST/auth API.
- **Package manager:** pnpm workspaces

## Repo layout (monorepo)
```
/apps/client        Phaser game (Vite)
/apps/server        Colyseus game server        (Phase 2 — create empty placeholder only)
/apps/api           NestJS + Prisma REST API     (Phase 2 — create empty placeholder only)
/packages/shared    Pure TypeScript: types, constants, game data (weapons/enemies/levels), math, damage rules
/docs               Design documents
```

## THE MOST IMPORTANT RULE: build Phase 1 so Phase 2 multiplayer is easy
Phase 1 is **single-player only**, but it MUST be structured for online co-op (2–4 players) later:
1. **Data lives in `packages/shared`** — weapon stats, enemy stats, level configs, skill configs are plain TS objects/JSON. No Phaser imports in `shared`.
2. **Game logic is separate from rendering.** Entities have a plain, serializable state object (`id`, `x`, `y`, `hp`, `state`, ...). Phaser sprites only *display* that state.
3. **Input becomes commands.** Joystick/keyboard produce an `InputCommand { moveX, moveY, aimAngle, attack, skill, swap }` per tick. The player controller consumes commands — later the server will consume the same commands.
4. **Every entity has a unique string `id`** (players, enemies, bullets, pickups).
5. **Randomness uses a seeded RNG** from `shared` (dungeon generation, drops) so server and clients can reproduce it.
6. **Fixed-timestep update** (e.g. 60 Hz logic) independent of frame rate.
7. Think in terms of `players: Map<id, Player>` even when there is only one player. Enemy AI targets "the nearest player", never "the player".

## Code conventions
- TypeScript strict, no `any`. Small files, one class/system per file.
- Phaser scenes: `BootScene`, `PreloadScene`, `MenuScene`, `GameScene`, `UIScene` (HUD overlay, runs in parallel), `GameOverScene`.
- Systems (plain classes): `InputSystem`, `CombatSystem`, `EnemyAISystem`, `DungeonGenerator`, `RoomController`, `LootSystem`, `SkillSystem`.
- All magic numbers go into `shared/src/config/*`.
- Game logic units: **480×270** view, tile size **16**. Rendering is **HD 2D**: 1920×1080 canvas (1280×720 "Standard" option), every camera zooms ×4 (×2.667), `pixelArt: false`, `Scale.FIT`, landscape — see `docs/ART_PIPELINE_2D.md`.

## Assets
- Characters are **puppets** (separate body-part images + Spine-JSON-subset rigs, `apps/client/src/rig/`). Until real art exists, parts and textures are **drawn in code as smooth HD vector art** under the SAME names/keys the real art will use (see `docs/ART_PIPELINE_2D.md`). Real part PNGs go to `apps/client/src/assets/rigs/<rig>/images/`.
- Every biome uses ONLY the monsters our artist sends for it.
- All asset paths/keys live in one manifest: `apps/client/src/assets/manifest.ts`. Swapping art = dropping PNGs into `apps/client/public/assets/` and updating the manifest only.

## Workflow rules for Claude
- Work through `docs/PROMPTS.md` in order. After each step: run `pnpm build` and `pnpm typecheck`, fix errors, then open the game in a browser (Playwright) and take a screenshot to verify it actually runs.
- Keep the game playable after every step.
- Commit after each completed step with a clear message.
- If a design decision is missing, choose something reasonable, note it in `docs/DECISIONS.md`, and continue.

## Roadmap
- **Phase 1 (now):** single-player, hero Alaa, pistol + sword, 3 levels (Easy / Medium / Hard), boss in level 3, web build + Android APK. Progress saved in `localStorage`.
- **Phase 2:** online co-op 2–4 players with Colyseus (rooms by code, server-authoritative movement/combat, client-side prediction + interpolation). Accounts and saves via NestJS + Prisma + PostgreSQL.
- **Phase 3:** our own story, characters, art, more heroes and weapons.
