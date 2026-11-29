# Alaa (working title)

2D top-down pixel-art roguelite shooter — Phaser 3 + TypeScript + Vite, pnpm monorepo.
Design docs live in [`docs/`](docs/); the build plan is [`docs/PROMPTS.md`](docs/PROMPTS.md).

## Requirements
- Node.js 20.19+ (tested on 24)
- pnpm 10

## Commands
```bash
pnpm install      # install everything
pnpm dev          # run the game at http://localhost:5173
pnpm build        # production build -> apps/client/dist
pnpm typecheck    # TypeScript check of all packages
pnpm lint         # ESLint
```

## Layout
```
apps/client       Phaser game (Vite)
apps/server       Colyseus server   (Phase 2 placeholder)
apps/api          NestJS + Prisma   (Phase 2 placeholder)
packages/shared   engine-agnostic game data, RNG, fixed-timestep loop, types
docs/             design documents + DECISIONS.md
```

## Swapping placeholder art
All textures are listed in `apps/client/src/assets/manifest.ts`. Put the PNG in
`apps/client/public/assets/<path from the manifest>` and set `useFile: true` on that entry.
