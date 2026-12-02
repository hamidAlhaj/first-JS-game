# Codebase review against CLAUDE.md, and what blocks Phase 2 (online co-op)

Reviewed at the end of Phase 1 (step 10).

## 1. CLAUDE.md conformance

| Rule | Status | Notes |
|---|---|---|
| Data lives in `packages/shared`, no Phaser there | ✅ | Weapons, enemies, boss, skills, levels, dungeon, hazards and loot are all plain TS in `shared/src/config`. Checked: no `phaser`, `window`, `document`, `Math.random` or clocks anywhere in `shared`. |
| Logic separate from rendering | ✅ | All simulation runs on the plain `World` (`shared/src/world/World.ts`). Views (`apps/client/src/views`) only read state and draw. |
| Input becomes commands | ✅ | `InputSystem` produces one `InputCommand` per tick; `PlayerController` consumes it. **Fixed in this step:** the whole per-tick order now lives in the shared `Simulation.step(world, commands, dt, tick)`, which takes a command per player id. GameScene only feeds it. |
| Unique string ids | ✅ | Players, enemies, bullets, pickups and chests all use `IdGenerator` (`enemy_12`, `bullet_340` …). |
| Seeded RNG | ✅ | Level generation uses `SeededRng("<seed>#L<level>")`; gameplay randomness uses `world.rng`. Visual-only randomness (particles, lightning jitter, sound pitch) uses `Math.random` on the client, which is fine. |
| Fixed timestep 60 Hz | ✅ | `FixedTimestep` with a clamp. Game-flow timers (death screen, portal) also count logic ticks. |
| `players: Map`, target the nearest player | ✅ | Enemies, auto-aim, pickups, chain lightning, lasers and room locks loop over all players. Verified with a second player in step 4. |
| TypeScript strict, no `any` | ✅ | No `any`. Two `as unknown as` casts at library edges only (`webkitAudioContext`, the rex joystick's internal pointer). |
| Small files, one class/system per file | ⚠️ | Mostly yes. `GameScene.ts` is still the largest (≈690 lines: scene setup, event → effects mapping, run flow, pause). This step moved the system order (to `Simulation`) and the debug cheats (to `debug/DebugTools.ts`) out of it. Splitting the event → effects mapping and the run flow into their own classes would shrink it further. |
| Named scenes / systems | ✅ | Boot, Preload, Menu, Game, UI and GameOver (plus LevelSelect, Settings and Pause). InputSystem, CombatSystem, EnemyAISystem, DungeonGenerator, RoomController, LootSystem and SkillSystem all exist. |
| All magic numbers in `shared/src/config` | ⚠️ | Every gameplay number is in shared config. This step moved the game-flow delays there too (`config/flow.ts`). About 35 named constants remain in client files; they are **presentation only** (audio mix and timing, banner and toast durations, UI layout, view colours). They don't affect the simulation. Moving them is optional. |
| 480×270, pixelArt, Scale.FIT, 16 px tiles | ✅ | |
| Placeholder textures with the final keys, one manifest | ✅ | `assets/manifest.ts`. Two real art files are in use (`useFile: true`) and the rest are generated. |
| Workflow: build + typecheck + browser check + commit per step | ✅ | Every step was committed. Runtime checks used a scripted harness in the browser pane (Playwright itself wasn't connected), and a full level 1 → 3 bot playthrough was run in steps 9 and 10. |

## 2. What would block or slow down Phase 2

Ordered by how much work they will cause.

1. **Run and level flow lives in the client.** Level transitions (portal → next level with carried stats), death → Game Over, and restart/quit are in `GameScene` and use the client-only `TickScheduler`. The server needs its own version: one authoritative "run" object in `shared` (current level, seed, carried player stats, ready/transition states) that both sides follow. *Biggest structural gap.*
2. **Hit-stop pauses the local simulation.** The 55–85 ms sword freeze stops `Simulation.step` on the client. Online, the server can't freeze for one player, and client prediction would drift. Change it to a visual-only freeze (keep stepping logic, hold the rendered positions) before networking.
3. **State is not yet a network schema.** `World` holds Maps plus a few class instances (`BulletPool`, `SeededRng`, `IdGenerator`). Colyseus needs `@colyseus/schema` classes, or a snapshot/delta layer.
   - **Bullets:** there are up to 256 bullet slots, so syncing every bullet's position each tick would be expensive. Better: send spawn events (position, angle, speed, kind) and let clients simulate the bullets deterministically.
   - **Events:** `world.events` is already the right shape to broadcast.
4. **Rooms lock with players outside.** In co-op, a player still in the corridor when a room locks would be shut out. Teleport or pull all living players into the room when it locks, as the genre does. A `TODO` is noted in DECISIONS.md, step 5.
5. **Every player gets the hero's base config.** `PlayerController` looks up `HEROES[player.heroId]`; that's fine. But the starting loadout and `createPlayerState` are called from `GameScene`; joining/spawning players must move to the shared run logic (item 1).
6. **Revive and co-op HP scaling aren't implemented.** Both are in GAME_DESIGN's Phase 2 notes ("downed" state, revive by standing near for 3 s; enemy HP × (1 + 0.5 × (players − 1))). `PlayerState.state` is `'alive' | 'dead'` today; a `'downed'` state will be needed.
7. **Input timing.** `InputCommand.tick` exists for reconciliation. Edge-triggered actions (skill, swap) are queued until the next tick on the client; the server must apply them exactly once per command (no repeats when a command is resent).
8. **Pickup and chest ownership.** The first player to touch a pickup gets it. That's acceptable for co-op, but coins should probably be shared or split per player (design decision).

9. **Story dialogue pauses only the local game.** Today a boss's last words open `DialogueScene` and pause `GameScene` on this device. Online the server must keep running. Plan:
   - the server emits the story event (`bossDefeated` / the Frost Acolyte's `caught`), with the line id from `shared/config/story.ts`, never the text;
   - each client shows the box in its own language, and the simulation keeps going (the boss is already dead or surrendered, and the room is safe);
   - for long cutscenes later: the server enters a short "story" state that freezes AI and damage for everyone, and closes it when every player taps continue (or after a timeout), so no one is hit while reading.
10. **The Frost Acolyte's chase targets the nearest player.** With 2–4 players, the final room should lock when *any* player enters it while he waits, and the doors should pull the others in (item 4).
11. **The level 11 choice and the scripted defeat (Amistab).** Built for co-op already in the shared state, the client only shows it:
   - the choice is `world.choice` ('none' → 'pending' → 'no'); Amistab waits (immune, still) while it is 'pending'. Online, the server opens a vote: every living player gets the two buttons; **"No" wins as soon as any player picks it** (the story must go on); a player who picks "Yes" sees the secret ending locally (achievement saved to their own profile) and is shown the choice again. Timeout (e.g. 20 s): 'no'.
   - while the armor overwhelms, `world.nonLethal` keeps every player at ≥ 1 HP; the final slam sets `world.scriptedDefeat` (one flag for the whole room) — every client plays the fall and the server moves the run to level 12 for everyone (run flow, item 1), healing everybody.
   - the throne crowd and the kneeling/bad-ending scenes are purely visual (client only).
   - Wadjet's Stone Gaze already checks every player's own aim; auto-aim ignoring a `veiled` boss is in shared `AutoAim`, so it works the same for each player.
12. **Darkness (levels 12–15, Nut's night, Set's sandstorm)** is visual per client: each one draws the light around its own player. The logic does not depend on it.

Not blocking: ids, the seeded dungeon (the server sends the seed, clients rebuild the same level), nearest-player AI, the data-driven configs, and the `SaveData` shape (ready for the Profile table).

## 3. Release-build notes

- The production build was tested in a browser (`pnpm preview`) by clicking through menu → level select → level 1. This found and fixed two real bugs:
  - a chunk-ordering crash, where the joystick plugin loaded before the global `Phaser` existed;
  - the 96×96 boss drawn at full size in the menu.
- Debug cheats (F1/F2/F4) are inert in production (their only call site is behind `import.meta.env.DEV`); their code still ships, about 2 KB.
- An Android debug APK was **not** built on this machine. Capacitor 8 needs Java 21; this PC has Java 17 and 25, and Gradle 8.14 can't run on 25. Android Studio's bundled Java 21 handles this — see `docs/BUILD.md`.
