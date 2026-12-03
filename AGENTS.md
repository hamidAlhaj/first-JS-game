# AGENTS.md — instructions for ANY AI assistant working on this repo

(Codex, Cursor, Copilot, Gemini, ChatGPT, Claude… all of them: read this first.)

The full rules are in **`CLAUDE.md`** (same rules for every AI; the name is historical). Read it, then:
`docs/GAME_DESIGN.md` (gameplay numbers = source of truth), `docs/DECISIONS.md` (why things are the
way they are), `docs/ART_PIPELINE_2D.md` (puppet art), `docs/STORY.md`, `docs/MUSIC_GUIDE.md`,
`docs/PHASE2_REVIEW.md` (multiplayer plan), `docs/BUILD.md` (APK), `docs/MAP_EDITING.md` (hand-drawn levels),
`docs/ACCOUNTS.md` (Google sign-in + `apps/api` server).

## The short version

- **Stack (do not change without asking):** Phaser 3 + TypeScript strict + Vite, pnpm workspaces,
  Capacitor for Android. Monorepo: `apps/client` (game), `packages/shared` (pure logic, NO Phaser).
- **Logic and rendering are separate.** All gameplay (stats, AI, damage, levels) lives in
  `packages/shared` as plain serializable state; the client only draws it. Never put game rules in a view.
- **Multiplayer-ready:** seeded RNG (`world.rng`) for every random choice, fixed 60 Hz step, every
  entity has a string id, AI targets the *nearest player*, input becomes `InputCommand`s.
- **All numbers in `packages/shared/src/config/*`.** No magic numbers in systems or views.
- **Art:** characters are puppets (`apps/client/src/rig/`); temporary parts are drawn in code under
  the same names the real PNGs use (`apps/client/src/assets/rigs/<rig>/images/<part>.png`).
  Every biome uses ONLY the monsters our artist sends. Everything must be ORIGINAL (never copy another
  game's names, characters, art, music).
- **Fairness rules** (GAME_DESIGN.md): enemy shots slower than the player, every attack telegraphed
  ≥ 0.5 s, rings leave a gap. Check with the audit (command below).
- **Text:** story text only in `packages/shared/src/config/story.ts`, Arabic (default) + English.
- **Commits:** `feat: …`, `fix: …`, `docs: …`, `chore: …`. Keep the game playable after every commit.

## Commands

```
pnpm install
pnpm dev                 # http://localhost:5173  (?level=10 starts on level 10, ?seed=abc fixes the map)
pnpm typecheck
pnpm lint
pnpm build
# fairness + level audit (no browser needed):
node node_modules/.pnpm/rolldown@1.3.4/node_modules/rolldown/bin/cli.mjs ./scripts/audit.ts --platform node --format esm --file .audit/audit.mjs && node .audit/audit.mjs
```

Before you finish a task: typecheck, lint, build, run the audit, open the game and check it runs,
and update the docs you touched (GAME_DESIGN numbers, DECISIONS for any choice you made).
