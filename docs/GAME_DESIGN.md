# Game Design — Phase 1 (temporary world, will be replaced by our story)

All numbers are starting values; tune them in `packages/shared/src/config`.

## Core loop
Pick hero → enter level → walk through connected rooms → combat rooms lock until all enemy waves are dead → loot (energy, coins, potions, chest) → reach the exit portal → next level. Level 3 ends with a boss. Die = run over, back to menu.

## Player stats (HUD top-left: three bars)
| Stat | Value | Behaviour |
|---|---|---|
| Health (red) | 7 | Lost only after shield is 0. Restored by potions. |
| Shield (grey) | 4 | Absorbs hits first. Regenerates 1 point/second after 3 s without taking damage. |
| Energy (blue) | 200 | Ammo for energy weapons. Restored by blue energy orbs from enemies. |

Short invulnerability (0.6 s, sprite blinks) after any hit.

## Hero: Alaa
- **Look (placeholder, NOT a knight in a helmet):** a hooded wanderer — short teal cloak with hood, bronze goggles over the eyes, a long amber scarf that trails while running. Our artist will redraw.
- **Speed:** 90 px/s.
- **Special skill — "Golden Surge"** (skill button, gold lightning icon):
  - Alaa dashes ~64 px toward the joystick direction leaving a **gold/amber lightning trail**.
  - At the end, **chain lightning** jumps to up to 4 nearby enemies (radius 96 px), 4 damage each, brief stun 0.5 s.
  - Alaa is invulnerable during the dash.
  - Cooldown 8 s, shown as a radial fill on the button. No energy cost.
  - Colors: `#FFD54A` core, `#FF9F1C` glow, white sparks. Never blue/cyan (to stay different).

## Weapons (Phase 1)
Player carries **2 weapon slots**; the swap button switches. Auto-aim: if an enemy is within 160 px and in line of sight, aim snaps to the nearest one; otherwise aim follows the movement direction (mobile) or the mouse (desktop).

| Weapon | Type | Damage | Rate | Energy cost | Notes |
|---|---|---|---|---|---|
| Old Pistol | ranged | 3 | 4 shots/s | 0 | Starting weapon, infinite. Bullet speed 260 px/s, slight spread 3°. |
| Iron Sword | melee | 5 | 2.5 swings/s | 0 | 100° arc in front, range 28 px. **Slashes destroy enemy bullets.** Small knockback. |

Weapon system must be data-driven (`shared/config/weapons.ts`) so we can add energy weapons later (shotgun, rifle, staff...) with `energyCost > 0`.

## Enemies (placeholder designs — colored shapes until art arrives)
| Enemy | HP | Behaviour | Appears in |
|---|---|---|---|
| Moss Slime | 6 | Slowly hops toward the nearest player, contact damage 1. Splits into 2 mini slimes (2 HP) on death. | L1, L2 |
| Cave Bat | 4 | Fast erratic flight, dives at player. | L1, L2, L3 |
| Bone Archer | 8 | Keeps distance (~120 px), shoots 1 slow arrow every 1.5 s. | L1, L2, L3 |
| Shield Beetle | 14 | Front is armored (bullets from the front deal 0). Must be hit from side/back or with the sword. | L2, L3 |
| Ember Wisp | 7 | Floats, fires a ring of 8 slow fireballs every 3 s. | L3 |
| Rust Drone | 10 | Charges a laser line (telegraphed red line 0.8 s) then fires. | L3 |
| Pyre Fiend | 16 | Walks toward the nearest player on three legs; every 2 s stops and fires a fan of 3 slow red-orange fireballs (30° spread). **Below 50% HP it enrages** (short red flash): 40% faster, fan of 5. | L2 (rare, max 1 per wave), L3 |

Enemies drop: blue energy orbs (always 1–3), coins (50%), small potion (5%).
Pyre Fiend drops double energy orbs (2–6) and has a higher coin chance (80%).
Elite version (L2+, 10% chance): 2× HP, tinted, drops more.

## Levels
Each level is generated from a seed: a grid of rooms connected by corridors.

| | Level 1 — Mossy Crypt (Easy) | Level 2 — Frozen Halls (Medium) | Level 3 — Ember Forge (Hard) |
|---|---|---|---|
| Rooms | Start + 4 combat + 1 chest + exit | Start + 5 combat + 1 chest + exit | Start + 5 combat + 1 chest + **Boss room** |
| Waves per room | 1–2 | 2 | 2–3 |
| Enemies per wave | 3–5 | 5–7 | 6–9 |
| Enemy HP multiplier | ×1.0 | ×1.3 | ×1.6 |
| Palette | green moss, grey stone | icy blue, white | dark red, orange lava cracks |
| Hazard | none | slippery ice tiles | lava tiles (1 damage/s) |
| End | portal | portal | boss → victory screen |

Room rules (Soul-Knight-like): when the player enters a combat room, doors close (barrier), enemies spawn with a short spawn effect, doors open when all waves are cleared and a small reward drops. Chest room: 1 chest with a random pickup. A minimap (top-right) shows visited rooms.

## Boss (Level 3) — "Gravemaw, the Rust Colossus"
Original design — **do not base it on any existing character**. A huge rusted iron golem (48×48 px sprite) with a glowing green furnace in its chest, mossy shoulders and chain-wrapped arms.

- HP 260, boss health bar at the top of the screen with its name.
- **Phase 1 (100%–50%)**
  - *Chain Slam:* raises arm (telegraph 0.7 s, red circle), slams → shockwave ring.
  - *Furnace Spray:* sweeps a cone of 12 bullets.
  - *Summon:* spawns 3 Rust Drones every 20 s.
- **Phase 2 (<50%)** — furnace turns bright green, moves 30% faster.
  - *Spiral Burst:* rotating spiral of bullets for 3 s.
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
