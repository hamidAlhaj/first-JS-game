# Game Design — Phase 1 (temporary world, will be replaced by our story)

All numbers are starting values; tune them in `packages/shared/src/config`.

## Core loop
Pick hero → enter level → walk through connected rooms → combat rooms lock until all enemy waves are dead → loot (energy, coins, potions, chest) → reach the exit portal → next level. **9 levels in 3 biomes** (Forest 1–3, Ice 4–6, Lava 7–9); levels 3, 6 and 9 end with a boss. Die = run over, back to menu.

## Player stats (HUD top-left: three bars)
| Stat | Value | Behaviour |
|---|---|---|
| Health (red) | 700 | Lost only after shield is 0. Restored by potions (+200). HUD shows e.g. "560/700". |
| Shield (grey) | 400 | Absorbs hits first. Regenerates 100 points/second after 3 s without taking damage. |
| Energy (blue) | 200 | Ammo for energy weapons. Restored by blue energy orbs from enemies. |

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
  - Cooldown 8 s, shown as a radial fill on the button. No energy cost.
  - Colors: `#FFD54A` core, `#FF9F1C` glow, white sparks. Never blue/cyan (to stay different).

## Weapons (Phase 1)
Player carries **2 weapon slots**; the swap button switches. Auto-aim: if an enemy is within 160 px and in line of sight, aim snaps to the nearest one; otherwise aim follows the movement direction (mobile) or the mouse (desktop).

| Weapon | Type | Damage | Rate | Energy cost | Notes |
|---|---|---|---|---|---|
| Old Pistol | ranged | 300 | 4 shots/s | 0 | Starting weapon, infinite. Bullet speed 260 px/s, slight spread 3°. |
| Iron Sword | melee | 500 | 2.5 swings/s | 0 | 100° arc in front, range 28 px. **Slashes destroy enemy bullets.** Small knockback. |

Weapon system must be data-driven (`shared/config/weapons.ts`) so we can add energy weapons later (shotgun, rifle, staff...) with `energyCost > 0`.

## Enemies
All enemy hits deal **100** (contact, bullets, arrows, lasers) unless noted.

### Forest (levels 1–2) — art from our artist (`art-source/enemies/forest/`)
| Enemy | HP | Behaviour | Appears in |
|---|---|---|---|
| Grass Mound | 500 | Green mound with eyes. Squashes (0.5 s telegraph) and hops toward the nearest player; contact damage. | L1, L2 |
| Dirt Mound | 700 | Sleepy brown mound: slower, longer hops, tougher. Contact damage. | L1, L2 |
| Sapling | 600 | Walking sapling. Keeps ~110 px away, glows (0.5 s) and throws one slow leaf every 1.8 s. | L1 (less often), L2 |
| Wood Golem | 1400 | Slow walker with a green core. Stops (0.6 s telegraph) and spits a fan of 3 seeds; below 40% HP it enrages (30% faster, fan of 5). | L2 (rare, max 1 per wave) |
| Elder Tree | 1800 | Rooted, never moves. Charges (0.8 s) and releases a ring of 12 slow leaves **with a 2-leaf gap** every 3.2 s. Touching it hurts. | L2 (rare, max 1 per wave) |

### Ice (levels 4–6) and Lava (levels 7–9) — placeholder art
| Enemy | HP | Behaviour | Appears in |
|---|---|---|---|
| Moss Slime | 600 | Slowly hops toward the nearest player (0.5 s squash telegraph), contact damage. Splits into 2 mini slimes (200 HP) on death. | L4–L6 |
| Cave Bat | 400 | Fast erratic flight; hovers and shakes 0.5 s, then dives. | L4–L8 |
| Bone Archer | 800 | Keeps distance (~120 px), draws 0.5 s, shoots 1 slow arrow every 1.5 s. | L4–L9 |
| Shield Beetle | 1400 | Front is armored (bullets from the front deal 0). Must be hit from side/back or with the sword. | L4–L9 |
| Ember Wisp | 700 | Floats, glows 0.6 s, fires a ring of 8 slow fireballs **with a gap** every 3 s. | L7–L9 |
| Rust Drone | 1000 | Charges a laser line (telegraphed red line 0.8 s) then fires. | L7–L9 |
| Pyre Fiend | 1600 | Walks toward the nearest player on three legs; every 2 s stops (0.5 s telegraph) and fires a fan of 3 slow fireballs (30° spread). **Below 50% HP it enrages**: 40% faster, fan of 5. | L5–L6 (rare, max 1 per wave), L7–L9 |

Enemies drop: blue energy orbs (always 1–3), coins (50%), small potion (5%).
Pyre Fiend drops double energy orbs (2–6) and has a higher coin chance (80%).
Elite version (L2+, chance rises from 5% to 16% by level 9): 2× HP, tinted, drops more.

### Fairness rules (apply to every enemy and boss, now and later)
1. **Enemy projectiles are slower than the player** (player 90 px/s; enemy bullets at most 85 px/s, enforced in code).
2. **Every damaging attack has a visible telegraph of at least 0.5 s** (squash, glow, red line, red circle…) before it can hit.
3. **Contact damage at most once per 0.6 s** per enemy.
4. **Nothing spawns within 48 px of a player** (waves, boss summons, slime splits).
5. **Rings and spirals always leave a safe gap** wide enough to walk through (rings skip bullets; spirals fire in bursts).

## Levels
Each level is generated from a seed: a grid of rooms connected by corridors. Difficulty rises smoothly from 1 to 9.

| Level | Biome | Name | Rooms (combat + chest) | Waves | Enemies / wave | Enemy HP × | Elite chance | End |
|---|---|---|---|---|---|---|---|---|
| 1 | Forest | Whispering Wood | 3 + 1 | 1 | 3–4 | 1.00 | 0% | portal |
| 2 | Forest | Deep Wood | 4 + 1 | 1–2 | 3–5 | 1.10 | 5% | portal |
| 3 | Forest | Ape's Clearing | **start room + boss arena only** | — | — | — | — | **Banana Ape** |
| 4 | Ice | Frozen Halls I | 4 + 1 | 1–2 | 4–6 | 1.20 | 8% | portal |
| 5 | Ice | Frozen Halls II | 5 + 1 | 2 | 5–6 | 1.30 | 10% | portal |
| 6 | Ice | Frozen Halls III | 5 + 1 | 2 | 5–7 | 1.40 | 10% | **Frost Gravemaw** |
| 7 | Lava | Ember Forge I | 5 + 1 | 2 | 6–7 | 1.50 | 12% | portal |
| 8 | Lava | Ember Forge II | 5 + 1 | 2–3 | 6–8 | 1.60 | 14% | portal |
| 9 | Lava | Ember Forge III | 5 + 1 | 2–3 | 7–9 | 1.75 | 16% | **Gravemaw** → victory |

| Biome | Palette | Hazard |
|---|---|---|
| Forest | grass greens, bark brown | none |
| Ice | icy blue, white | slippery ice tiles |
| Lava | dark red, orange lava cracks | lava tiles (100 damage/s) |

After a boss on level 3 or 6 the portal leads to the next level; beating Gravemaw on level 9 wins the run.

Room rules (Soul-Knight-like): when the player enters a combat room, doors close (barrier), enemies spawn with a short spawn effect, doors open when all waves are cleared and a small reward drops. Chest room: 1 chest with a random pickup. A minimap (top-right) shows visited rooms.

## Bosses
| Level | Boss | HP | Summons | Notes |
|---|---|---|---|---|
| 3 | **Banana Ape**, King of the Canopy | 12000 | Grass Mounds | **Placeholder:** uses Gravemaw's attacks with the ape art (phase 2 = big banana). Its own moveset comes in part 2. |
| 6 | **Frost Gravemaw**, the Frozen Colossus | 18200 (70%) | Cave Bats | Temporary: Gravemaw with an ice tint. |
| 9 | **Gravemaw**, the Rust Colossus | 26000 | Rust Drones | Final boss (below). |

### Gravemaw, the Rust Colossus (level 9)
Original design — **do not base it on any existing character**. A huge rusted iron golem (48×48 px sprite) with a glowing green furnace in its chest, mossy shoulders and chain-wrapped arms.

- HP 26000, boss health bar at the top of the screen with its name.
- **Phase 1 (100%–50%)**
  - *Chain Slam:* raises arm (telegraph 0.7 s, red circle), slams (100) → shockwave ring with a 3-bullet gap.
  - *Furnace Spray:* sweeps a cone of 12 bullets (80 px/s).
  - *Summon:* spawns 3 Rust Drones every 20 s.
- **Phase 2 (<50%)** — furnace turns bright green, moves 30% faster.
  - *Spiral Burst:* rotating spiral of bullets for 3 s, fired in bursts so the arms have gaps.
  - *Charge:* telegraphed dash across the room, stuns itself 1.5 s if it hits a wall (damage window).
- Death: big explosion, coins rain, portal → Victory screen.

## Economy & save (Phase 1)
- Coins collected per run (shown top-right). Nothing to buy yet — keep the system ready.
- `localStorage`: unlocked levels, best time per level, total coins, settings (sound, music, joystick size).

## Screens
Main menu (Play, Settings) → level select (locked/unlocked) → game → pause menu (Resume, Restart, Quit) → Game Over / Victory (time, kills, coins).

## Phase 2 notes (multiplayer) — for design awareness
- Co-op 2–4 players, room joined by a 4-letter code.
- Revive: a downed player can be revived by a teammate standing next to them for 3 s.
- Enemy HP scales ×(1 + 0.5 × (players − 1)).
- Database (PostgreSQL + Prisma): `User`, `Profile` (coins, unlocks), `Run` (level, time, result, players), later `Friend`.
