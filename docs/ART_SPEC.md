# Art Spec — for our artist

> **OUTDATED for characters (2026-11-30):** the game is now smooth HD 2D. Characters are puppets made of
> separate body-part images — follow **docs/ART_PIPELINE_2D.md** (part names, pivots, sizes, where to
> drop the PNGs). This file still describes the old pixel-art rules, kept only for reference.

The game runs at **480×270** pixels and is scaled up with sharp pixels (no smoothing). Draw at 1× size; never scale art yourself.

## Sizes
| Thing | Size (px) | Notes |
|---|---|---|
| Floor/wall tiles | 16×16 | Tileset PNG, grid 16, no spacing |
| Hero | 16×24 (frame) | Feet at bottom-center |
| Small enemies (slime, bat) | 16×16 | |
| Medium enemies (archer, beetle, wisp, drone, pyre fiend) | 24×24 | Pyre Fiend art is drawn at 48×48 (2×) and shown at 24×24 with nearest-neighbor scaling |
| Boss | 48×48 (frame) | Gravemaw's file is 96×96 (2×) and shown at 48×48 |
| Weapons (held) | 16×8 to 24×12 | Drawn pointing RIGHT; the game rotates them. Handle/pivot marked in notes |
| Bullets | 4×4 to 8×8 | Very bright, high contrast |
| Pickups (coin, energy orb, potion) | 8×8 | |
| Chest | 16×16 | closed + open frames |
| UI icons (skill, swap) | 32×32 | |

Style: 1 px dark outline, limited palette per level, light from top-left. Characters face RIGHT; the game flips them for left.

## Animations (sprite sheet: one row per animation, frames left → right)
| Key | Frames | FPS |
|---|---|---|
| `idle` | 4 | 6 |
| `run` | 6 | 12 |
| `hit` | 2 | 12 |
| `death` | 6 | 10 |
| `skill` (hero only) | 4 | 14 |
| `attack` (enemies) | 4 | 10 |
| Boss: `idle`, `walk`, `slam`, `spray`, `charge`, `death` | 4–8 each | 10 |

## File naming (drop files into `apps/client/public/assets/`)
```
characters/alaa.png            + alaa.json   (sheet + frame data, e.g. Aseprite JSON export)
enemies/moss_slime.png         + .json
enemies/cave_bat.png ...
enemies/pyre_fiend.png         (48x48, single frame for now: white three-legged fiend, red flame mane,
                               three blue eyes, black teeth. Until frames exist the game fakes
                               walk bob, squash/stretch on fire, hit flash and death pop)
bosses/crimson_boss.png        (Gravemaw: 96x96 file shown at 48x48, user's own design; source art in art-source/bosses/,
                               rebuild with: python art-source/tools/cutout_boss.py 96 box.
                               Until frames exist the game fakes walk bob, slam raise/squash, glow pulse, hit flash)
weapons/old_pistol.png
weapons/iron_sword.png
fx/golden_surge.png            (lightning frames)
fx/portal.png                  (24x24 exit portal swirl; the game rotates and pulses it)
props/chest.png                (16x16 per frame: closed, open)
tiles/level1_crypt.png         (tileset)
tiles/level2_ice.png
tiles/level3_forge.png
ui/icon_skill.png, ui/icon_swap.png, ui/joystick_base.png, ui/joystick_thumb.png
```
Aseprite: File → Export Sprite Sheet → Layout "By rows", Output JSON "Array", tags = animation names above.
Free alternatives to Aseprite: LibreSprite, Piskel.
