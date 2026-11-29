# Build Plan — prompts for Claude Code

How to use: open this folder in Claude Code. Paste **one prompt at a time**, wait until it finishes and the game runs, try it yourself (`pnpm dev`), then go to the next. For big steps you can press Shift+Tab to use Plan mode first and approve the plan.

Every prompt implicitly includes: *"Follow CLAUDE.md and the docs. Keep the multiplayer-ready architecture. Run typecheck + build, open the game with Playwright, screenshot it, fix problems, then commit."*

---

## Phase 1 — single-player (10 prompts)

### 1. Project setup
```
Read CLAUDE.md and all files in /docs. Set up the pnpm monorepo exactly as described: apps/client (Phaser 3 + TypeScript strict + Vite), packages/shared, and empty placeholder folders for apps/server and apps/api with a README saying "Phase 2". Configure 480x270 pixelArt game with Scale.FIT, landscape. Create the scenes Boot, Preload, Menu, Game, UI, GameOver. Create the asset manifest and generate placeholder textures at runtime for every texture key listed in docs/ART_SPEC.md. Add a seeded RNG and a fixed-timestep loop in shared. Main menu with a Play button that opens an empty GameScene. Add scripts: dev, build, typecheck, lint.
```

### 2. Hero movement and controls
```
Implement the hero Alaa (placeholder sprite) with movement at the speed from GAME_DESIGN.md. Build the InputSystem that turns keyboard (WASD/arrows), mouse, and on mobile the rexVirtualJoystick (left half of the screen) plus on-screen buttons (attack, skill, swap) into InputCommand objects, as described in CLAUDE.md. Camera follows the hero smoothly. Make a simple test room with walls and collisions. Buttons must show only on touch devices.
```

### 3. Weapons and HUD
```
Implement the data-driven weapon system in shared/config/weapons.ts and the CombatSystem: Old Pistol and Iron Sword with the exact stats from GAME_DESIGN.md, 2 weapon slots and the swap button, auto-aim rules, bullets with pooling, sword arc that destroys enemy bullets. Build the UIScene HUD: health / shield / energy bars top-left with numbers, coin counter top-right, current weapon icon on the swap button. Shield regeneration and invulnerability blink after hits.
```

### 4. Enemies
```
Implement all 6 enemies from GAME_DESIGN.md with their behaviours, data in shared/config/enemies.ts, and an EnemyAISystem that always targets the nearest player from the players map. Enemy bullets must be bright and readable. Add hit flash, knockback, damage numbers, death effect, and drops (energy orbs, coins, potions) that fly to the player when close. Add a debug key (F1) to spawn each enemy type.
```

### 5. Dungeon generator and rooms
```
Implement the seeded DungeonGenerator: grid of rooms connected by corridors, with start room, combat rooms, a chest room, and an exit portal room, per the level table in GAME_DESIGN.md. Implement the RoomController: doors/barriers close when the player enters a combat room, waves spawn with a spawn effect, doors open after the last wave with a small reward. Add a minimap in the top-right showing visited rooms and the current room.
```

### 6. Golden Surge skill
```
Implement Alaa's skill "Golden Surge" exactly as described in GAME_DESIGN.md: dash with gold lightning trail, invulnerability during dash, chain lightning to up to 4 enemies with stun, 8 s cooldown with radial fill on the skill button. Colors gold/amber only. Make the SkillSystem generic (data in shared/config/skills.ts) so other heroes can be added later.
```

### 7. Three levels and progression
```
Create Level 1 (Mossy Crypt, Easy), Level 2 (Frozen Halls, Medium, slippery ice), Level 3 (Ember Forge, Hard, lava tiles) using the level table in GAME_DESIGN.md: palettes, room counts, waves, enemy mix, HP multipliers, elites. Add a level select screen with locked/unlocked levels, Game Over and Victory screens (time, kills, coins), pause menu (Resume / Restart / Quit), and save progress + settings in localStorage.
```

### 8. Boss — Gravemaw
```
Implement the Level 3 boss "Gravemaw, the Rust Colossus" from GAME_DESIGN.md as a state machine with both phases and every attack, each attack clearly telegraphed. Boss room entrance closes, boss intro (name banner, short camera pan), boss HP bar at the top. On death: explosion, coin rain, then the Victory screen. Make sure the fight is beatable with only the pistol and sword; give me a debug key (F2) to teleport to the boss room.
```

### 9. Juice, sound and polish
```
Add game feel: screenshake on big hits, hit-stop on sword hits, particles, muzzle flash, footstep dust, room-clear jingle. Add placeholder sound effects (generate simple ones, e.g. with jsfxr-style synthesis) and background music per level with volume settings. Make sure it runs at 60 fps: object pooling everywhere, check with a performance overlay (F3). Fix any bugs you find while playing all 3 levels end to end.
```

### 10. Web deploy + Android APK
```
Prepare release builds: 1) web — production Vite build, ready for Vercel/Netlify (add vercel.json or netlify.toml), 2) Android — add Capacitor to apps/client, landscape lock, fullscreen/immersive mode, keep screen on, correct app name "Alaa" and placeholder icon/splash. Write docs/BUILD.md explaining step by step how I build the APK in Android Studio and how to deploy the web version. Then do a final review of the whole codebase against CLAUDE.md and list anything that would block Phase 2 multiplayer.
```

---

## Phase 2 — multiplayer + database (later, short version)

### 11. Colyseus server
```
Create apps/server with Colyseus. Move all gameplay logic that the server needs into packages/shared. Make a DungeonRoom: 2–4 players, join by 4-letter code, server-authoritative movement, combat, enemies and loot, using the same InputCommand messages. Seed the dungeon on the server and send the seed to clients.
```

### 12. Client networking
```
Connect the client to the Colyseus server: lobby screen (create room / join with code), client-side prediction for the local player, interpolation for others, reconciliation. Add revive mechanics and enemy HP scaling for co-op from GAME_DESIGN.md.
```

### 13. Accounts and database
```
Create apps/api with NestJS + Prisma + PostgreSQL. Models: User, Profile (coins, unlocks, settings), Run (level, time, result, players). Auth with email/password + JWT. The game saves progress to the API when logged in and to localStorage when not. Add docker-compose for Postgres for local development.
```
