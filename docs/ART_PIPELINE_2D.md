# Art Pipeline 2D — from pixel art to smooth high-resolution animation

Status: **plan only, no code changed yet.** Written 2026-11-30, before Phase 2 (multiplayer).
Goal: replace the 480×270 pixel-art look with smooth HD 2D characters, **without touching game
logic** (`packages/shared`) and keeping the multiplayer-ready architecture from CLAUDE.md.

Decision (ours): **start with (1) code-driven puppet animation from body-part PNGs**, built so the
*same body-part art and the same rig data* open in **Spine** later.

---

## 1. The three options compared

| | (1) Puppet from body parts (our code) | (2) Spine + official Phaser runtime | (3) Frame-by-frame sprite sheets |
|---|---|---|---|
| **What it is** | Each character is ~8–25 separate PNG parts (head, arms, legs…). Our code places them on a bone hierarchy and animates bone rotation / position / scale from keyframe data. | Same idea, but the artist rigs and animates in the Spine Editor; the `spine-phaser-v3` runtime plays it. Adds meshes (bending), IK, constraints. | Every animation frame is a full drawing. Played like a flip-book. |
| **Artist workflow** | Draw the character once in a **layered file** (Krita / Photoshop / Affinity / GIMP → PSD), one layer per part, in a neutral pose, plus a dot on each joint. No animation tool needed: animations are made in our JSON/keyframe tool (Claude writes them, artist reviews and tweaks timing). | Same layered drawing, then the artist imports it into Spine, places bones, animates in Spine's timeline (good animation tool, a learning curve of a few days). | Draw and paint every frame of every animation, keeping the character "on model". Most hand-work by far. |
| **Software cost** | $0 (Krita is free). | Spine **Essential $69** (rigid parts, no meshes/IK) or **Professional $379** (meshes, IK) — per named person (2 computers each), for companies under $500k/year revenue (Enterprise above). Prices as listed on esotericsoftware.com in Nov 2026. Spine's licence also requires a licence for the **developer who integrates the runtime**, so budget one for the artist and one for whoever integrates. Check the licence text before buying. | $0. |
| **Art effort (rough)** | Low per animation: parts are drawn once (≈ 1–2 days per character for a skilled artist), every new animation is just data. | Same drawing time + rigging (≈ ½–1 day per character) + animating in Spine. Best result per hour once learned. | High: ~30–60 frames per character × 7 enemies + hero + boss ≈ **300–450 painted frames**. Weeks of work; every later change (new animation, new outfit) means more frames. |
| **File size (download)** | Small: one atlas per character. All characters fit in **one 2048×2048 atlas ≈ 1–2 MB PNG**. | Same atlas + tiny skeleton files (≈ 10–60 KB each). Meshes add a little. | Large: ≈ 300–450 frames. At 1080p display size ≈ 8–15 MB PNG; at 2× quality ≈ 4× more. |
| **GPU memory** | ≈ 16 MB (one 2048² atlas) for all characters. | Same as (1). | ≈ 20 MB at 1080p scale; ≈ 80 MB at 2× — too much for mid-range phones. Needs splitting / loading per level. |
| **Performance, mid-range Android** | Very good. ~150 part sprites on screen in a busy level 3 wave (hero 20, 9 enemies × ~12, boss ~25), all from one atlas → **1–2 draw calls**. Bone math is a few hundred small matrix multiplies per frame — negligible next to the 16.7 ms frame budget (to be measured on a phone in step A8). | Good. Rigid parts cost the same as (1). Meshes are skinned on the CPU, so keep mesh count modest. Each skeleton may break Phaser's batch: tens of skeletons are fine. | Best CPU (1 sprite per character) but worst memory and download. |
| **Look** | Clean "cut-out / paper puppet" motion, smooth because everything is sub-pixel and filtered. Cloth/scarf sway via short chains of parts. | Same, plus soft bending (meshes), squash, foot planting (IK). Highest quality. | Anything the artist can draw (smears, true perspective turns). Hand-drawn feel. |
| **Effort to switch later** | **To Spine: low–medium.** Our rig file *is* a Spine-JSON subset and the parts already follow Spine's image naming, so the artist opens it in Spine (Import Data) and keeps working. We swap one renderer class. **To frames: low** (we can bake puppet animations into sprite sheets offline). | High lock-in to the Spine Editor + runtime version (editor 4.x must match runtime 4.x). | **To (1) or (2): high** — frames can't become parts; the artist redraws each character as parts. |

**Why (1) now:** no licence cost, smallest files, best memory profile on phones, the artist only draws
each character once, and every animation stays editable as data. Structured as a Spine subset, it
upgrades to (2) when we want meshes/IK — with the same art.

---

## 2. New resolution — game logic units stay unchanged

The simulation in `packages/shared` works in **logic units** (today 1 logic unit = 1 screen pixel):
the view is 480×270 units, tiles are 16 units, Alaa walks 90 units/s, hitboxes are in units.
**None of that changes.** We only change how many screen pixels one unit covers.

| | Now | HD |
|---|---|---|
| Canvas (internal resolution) | 480×270 | **1920×1080** (Scale.FIT, landscape) — "Standard" quality option 1280×720 for weak phones |
| Main camera zoom | 1 | **4** (1080p) / 2.667 (720p) → the camera still shows exactly 480×270 logic units |
| 1 logic unit on screen | 1 px | **4 px** at 1080p |
| Tile (16 units) | 16 px | **64 px** |
| `pixelArt` / `roundPixels` | true / true | **false / false** (smooth filtering, sub-pixel motion) + mipmaps on atlases |
| HUD (UIScene) | 480×270 layout | **same 480×270 layout values**, UIScene camera zoom 4, text at high resolution |
| `shared/` | — | **unchanged** (no import, constant or rule changes) |

So `GAME_WIDTH/GAME_HEIGHT` (logic view) and `TILE_SIZE` keep their values; a new client-only
`RENDER_SCALE` (4) and canvas size are added. Touch input (joystick area, buttons) converts pointer
positions through the UI camera, so its layout numbers stay in logic units too.

**Art scale rule:** artists draw **masters at 8 px per logic unit (2× of 1080p)**. The game ships an
atlas at **4 px per unit** (1080p). The 2× masters stay in `art-source/` for close-ups (boss intro
zoom), tablets, or a future 4K option — no redraw needed.

| Thing | Logic size (units) | Shipped @1080p (px) | Master @2× (px) |
|---|---|---|---|
| Alaa (whole figure, standing) | 16 × 24 | 64 × 96 | 128 × 192 |
| Small enemy (slime, bat) | 16 × 16 | 64 × 64 | 128 × 128 |
| Medium enemy (archer, beetle, wisp, drone, Pyre Fiend) | 24 × 24 | 96 × 96 | 192 × 192 |
| Gravemaw (boss) | 48 × 48 | 192 × 192 | 384 × 384 |
| Floor / wall tile | 16 × 16 | 64 × 64 | 128 × 128 |
| Bullet | 4–8 | 16–32 | 32–64 |
| Pickup | 8 × 8 | 32 × 32 | 64 × 64 |
| Weapon (held) | 16×8 – 24×12 | 64×32 – 96×48 | 128×64 – 192×96 |

(The figure sizes are the bounding box of the whole character in its rest pose; parts are listed below.)

---

## 3. How it stays multiplayer-ready

- **Animation is 100% client-side presentation.** The server never knows about bones, parts or
  animation clips. Rig files live in `apps/client`, not in `shared`.
- **Animations are chosen from the existing serializable state only** — `state`, `action`
  (`idle/move/windup/attack/cooldown`), `facing`, `aimAngle`, velocity, `skillTimer`,
  `invulnTimer`, `stunTimer`, `boss.attack`, `boss.phase` — plus one-shot `CombatEvent`s
  (`shot`, `melee`, `enemyAttack`, `enemyHit`, `enemyKilled`, `bossAttack`…). These already
  exist and are what the server will broadcast in Phase 2. **No new fields in `shared` are needed.**
- **No root motion.** Animations never move the character's logic position; dashes, knockback and
  charges are simulated and the puppet just follows. Hitboxes stay the config circles/boxes.
- **Remote players** are animated exactly like the local one, from their interpolated state.
- **One renderer interface** (`RigView`) with two implementations: `PuppetRigView` now,
  `SpineRigView` later. Scenes only talk to the interface.

---

## 4. Rig format (Spine-compatible subset)

One rig per character: `<name>.json`, written in **Spine 4.2 skeleton-JSON format**, using only:

- `skeleton` header, **bones** (`name, parent, x, y, rotation, scaleX, scaleY, length`),
- **slots** (`name, bone, attachment`; the slot list order = draw order),
- **region attachments** in the `default` skin (`x, y, rotation, width, height` = where the PNG sits relative to its bone),
- extra **skins** for variants (e.g. `elite`),
- **animations** with bone `rotate / translate / scale` timelines, slot `attachment` (swap image, e.g. open/closed mouth) and `rgba` timelines, `events` (footstep, release), curves `linear / stepped / bezier`.

Not used in phase A (need Spine Professional later): meshes, weights, IK/path/transform constraints, clipping.
Because it is real Spine JSON, the artist can later **Import Data** into the Spine Editor with the
same `images/` folder and continue. (We will verify the import with the Spine trial before relying on it — migration step A3.)

**Key concept for the artist — the pivot is the bone.** Each part rotates around one point (its
joint). In Spine terms that point is the bone origin; the image is placed relative to it.

---

## 5. File naming and delivery

- Lowercase `snake_case`, no spaces. Characters face **right**; use **front / back** (nearer /
  farther from the viewer), never left/right. Chains are numbered from the root: `scarf_tail_1…3`.
- Image names = Spine attachment names → files `images/<part>.png`.

```
art-source/rigs/alaa/alaa.psd           ← layered master (@2×), one layer per part, rest pose
art-source/rigs/alaa/images/*.png       ← parts exported by our script (trimmed, @2×)
apps/client/public/assets/rigs/alaa/alaa.json        ← rig + animations (Spine-JSON subset)
apps/client/public/assets/rigs/alaa/alaa.atlas.png   ← packed parts @1080p (4 px/unit)
apps/client/public/assets/rigs/alaa/alaa.atlas.json  ← atlas frames (Phaser format)
```

**What the artist delivers per character:** one layered PSD (Krita/Photoshop/Affinity/GIMP can all
save PSD) at master scale, transparent background, with:
1. one **layer per part**, named exactly as in the tables below, drawn **complete** (draw the hidden
   part of a shoulder or hip too — joints overlap so nothing tears when they rotate);
2. the character assembled in a **relaxed rest pose** (standing, arms slightly away from the body,
   facing right);
3. a layer group named **`pivots`** with one small dot per part, layer named `pivot_<part>`, placed
   on that part's joint (where it should rotate). Our export script turns dots into bone origins.
4. Optional `ref_*` layers (reference, ignored).

**PNG export (done by our script, not by hand):** each part trimmed to its pixels + 2 px padding,
RGBA, straight alpha, sRGB. Atlas packed with 2 px padding/extrusion, power-of-two size, max 2048×2048.

---

## 6. Body parts and pivot points

Sizes are **approximate master sizes (@2×, px)** for the part's bounding box — the artist may
deviate; the export reads real sizes. "Pivot" = the joint the part rotates around (bone origin).
Parent = which part it hangs from. Order in each table = back-to-front draw order (top = furthest back).

### 6.1 Alaa — hooded wanderer (master figure 128 × 192)

| Part | Draws | Pivot (joint) | Parent | ≈ size |
|---|---|---|---|---|
| `scarf_tail_3` | scarf tip | where it joins tail_2 | `scarf_tail_2` | 30×20 |
| `scarf_tail_2` | scarf middle | joins tail_1 | `scarf_tail_1` | 34×22 |
| `scarf_tail_1` | scarf start behind the neck | back of the neck | `neck` | 36×24 |
| `arm_upper_back` | far upper arm (in cloak sleeve) | far shoulder | `torso` | 24×44 |
| `arm_lower_back` | far forearm | far elbow | `arm_upper_back` | 22×40 |
| `hand_back` | far hand | far wrist | `arm_lower_back` | 20×20 |
| `thigh_back` | far thigh | far hip | `pelvis` | 26×44 |
| `shin_back` | far shin | far knee | `thigh_back` | 22×42 |
| `foot_back` | far boot | far ankle | `shin_back` | 32×18 |
| `cloak_back` | back half of the short cloak | upper back (between shoulders) | `torso` | 70×70 |
| `pelvis` | hips / belt | centre of hips (= **root of the body**) | `root` | 50×30 |
| `thigh_front` | near thigh | near hip | `pelvis` | 26×44 |
| `shin_front` | near shin | near knee | `thigh_front` | 22×42 |
| `foot_front` | near boot | near ankle | `shin_front` | 32×18 |
| `torso` | chest + body of the cloak | waist (bottom centre of chest) | `pelvis` | 60×64 |
| `cloak_front` | front flap of the cloak | upper chest | `torso` | 50×56 |
| `neck` | neck (mostly hidden) | base of the neck | `torso` | 20×20 |
| `head` | face + front of the hood | base of the skull (top of neck) | `neck` | 60×60 |
| `hood_back` | back of the hood (drawn behind head) | same as head | `head` | 56×56 |
| `goggles` | bronze goggles (separate for glint / push up) | centre of the goggle strap | `head` | 40×16 |
| `scarf_neck` | scarf wrap around the neck | front of the neck | `neck` | 50×22 |
| `arm_upper_front` | near upper arm | near shoulder | `torso` | 24×44 |
| `arm_lower_front` | near forearm | near elbow | `arm_upper_front` | 22×40 |
| `hand_front` | near hand, open grip (holds the weapon) | near wrist | `arm_lower_front` | 20×20 |
| `weapon_grip` | *(no image)* point where weapons attach | centre of the grip in the hand | `hand_front` | — |

Draw order note: `hood_back` is drawn **before** `torso` in the slot list even though its bone is a
child of `head` (draw order is per slot, not per bone).

Weapons stay separate images (`weapons/old_pistol.png`, `weapons/iron_sword.png`) drawn pointing
right with the **grip at a marked pivot**; the front arm aims them procedurally (`aimAngle`).

### 6.2 Moss Slime (master 128 × 128; Mini Slime reuses it at 0.6 scale)

| Part | Draws | Pivot | Parent | ≈ size |
|---|---|---|---|---|
| `body` | the jelly dome | bottom centre (squash/stretch from the floor) | `root` | 110×90 |
| `moss_cap` | moss on top | top centre of the body | `body` | 70×30 |
| `eye_back`, `eye_front` | eyes | eye centre | `body` | 18×22 |
| `mouth` | mouth (attachments `mouth_closed`, `mouth_open`) | mouth centre | `body` | 24×12 |
| `drip` | a hanging drip (wobble) | where it hangs from | `body` | 14×24 |

### 6.3 Cave Bat (master 128 × 128)

| Part | Draws | Pivot | Parent | ≈ size |
|---|---|---|---|---|
| `wing_back_outer` | far wing tip | far wing "wrist" | `wing_back_inner` | 50×40 |
| `wing_back_inner` | far wing inner | far shoulder | `body` | 44×40 |
| `body` | furry body | body centre | `root` | 44×50 |
| `ear_back`, `ear_front` | ears | ear base | `head` | 14×22 |
| `head` | head with eyes | neck | `body` | 40×36 |
| `mouth` | fangs (`mouth_closed` / `mouth_open`) | jaw hinge | `head` | 18×12 |
| `wing_front_inner` | near wing inner | near shoulder | `body` | 44×40 |
| `wing_front_outer` | near wing tip | near wing "wrist" | `wing_front_inner` | 50×40 |

### 6.4 Bone Archer (master 192 × 192)

| Part | Draws | Pivot | Parent | ≈ size |
|---|---|---|---|---|
| `arm_upper_back`, `arm_lower_back`, `hand_back` | far arm bones (holds the bow) | shoulder / elbow / wrist | chain from `ribcage` | 16×44 / 14×42 / 18×18 |
| `bow` | the bow (string drawn by code between two marked tips) | grip | `hand_back` | 40×110 |
| `thigh_back`, `shin_back`, `foot_back` | far leg bones | hip / knee / ankle | chain from `pelvis` | 16×46 / 14×46 / 30×14 |
| `pelvis` | pelvis bone (**root of the body**) | hip centre | `root` | 44×26 |
| `spine` | vertebrae | bottom of spine | `pelvis` | 14×50 |
| `ribcage` | ribs | bottom of the ribcage | `spine` | 50×50 |
| `thigh_front`, `shin_front`, `foot_front` | near leg | hip / knee / ankle | chain from `pelvis` | as above |
| `skull` | skull (eye glow in a separate slot `eye_glow`) | top of the spine | `ribcage` | 50×50 |
| `jaw` | lower jaw | jaw hinge | `skull` | 34×16 |
| `arm_upper_front`, `arm_lower_front`, `hand_front` | near arm (draws the string) | shoulder / elbow / wrist | chain from `ribcage` | as far arm |
| `arrow` | the nocked arrow (hidden after release) | arrow nock | `hand_front` | 90×10 |

### 6.5 Shield Beetle (master 192 × 192)

| Part | Draws | Pivot | Parent | ≈ size |
|---|---|---|---|---|
| `leg_back_1…3` | far legs (one image used 3×) | leg base | `body` | 30×36 |
| `shell` | back shell (two halves meet in the middle line) | shell centre | `body` | 140×100 |
| `body` | underside / belly (**root**) | body centre | `root` | 120×70 |
| `head` | head | neck | `body` | 50×44 |
| `mandible_back`, `mandible_front` | pincers | pincer hinge | `head` | 30×16 |
| `shield` | the armored front plate | where the plate is held | `head` | 40×110 |
| `leg_front_1…3` | near legs (one image used 3×) | leg base | `body` | 30×36 |

### 6.6 Ember Wisp (master 192 × 192)

| Part | Draws | Pivot | Parent | ≈ size |
|---|---|---|---|---|
| `flame_back` | big soft back flame (flicker by scale) | bottom centre | `core` | 120×150 |
| `core` | bright ball (**root**) | centre | `root` | 80×80 |
| `flame_tongue_1…3` | three flame tongues on top | tongue base | `core` | 30×60 |
| `eyes` | eyes (`eyes_open`, `eyes_closed` for blink / wind-up) | centre between eyes | `core` | 40×16 |

(Embers/sparks stay particles in code.)

### 6.7 Rust Drone (master 192 × 192)

| Part | Draws | Pivot | Parent | ≈ size |
|---|---|---|---|---|
| `rotor_back` | far propeller (blur image, spun by code) | rotor hub | `body` | 70×14 |
| `claw_back` | far dangling claw | claw hinge | `body` | 24×40 |
| `body` | hull (**root**) | hull centre | `root` | 120×80 |
| `eye` | lens housing | lens centre | `body` | 40×40 |
| `eye_glow` | red glow (alpha pulses during the laser charge) | lens centre | `eye` | 40×40 |
| `antenna` | antenna | base | `body` | 10×40 |
| `claw_front` | near claw | claw hinge | `body` | 24×40 |
| `rotor_front` | near propeller | rotor hub | `body` | 70×14 |

### 6.8 Pyre Fiend (master 192 × 192 — redrawn from the current 48×48 art as parts)

| Part | Draws | Pivot | Parent | ≈ size |
|---|---|---|---|---|
| `mane_back` | back flames of the mane | base of the mane | `body` | 150×110 |
| `leg_back` | far leg | hip | `body` | 34×50 |
| `arm_back` | far arm | shoulder | `body` | 34×50 |
| `body` | white body (**root**) | bottom centre of the body | `root` | 120×110 |
| `leg_mid` | middle leg | hip | `body` | 30×50 |
| `eye_1`, `eye_2`, `eye_3` | three blue eyes (`*_open` / `*_closed`) | eye centre | `body` | 18×18 |
| `jaw` | black teeth / mouth (`jaw_closed`, `jaw_open` for the fan) | mouth centre | `body` | 70×36 |
| `mane_flame_1…3` | front flame tongues (flicker, grow when enraged) | flame base | `body` | 34×60 |
| `leg_front` | near leg | hip | `body` | 34×50 |
| `arm_front` | near arm | shoulder | `body` | 34×50 |

### 6.9 Gravemaw — boss (master 384 × 384, from your crimson armored design)

| Part | Draws | Pivot | Parent | ≈ size |
|---|---|---|---|---|
| `cape_back` | torn back cloth | waist, back | `pelvis` | 220×200 |
| `aura_back` | red flame aura (additive, pulses — stronger in phase 2) | chest centre | `torso` | 300×300 |
| `pauldron_back` | far shoulder armor | far shoulder | `torso` | 110×90 |
| `arm_upper_back` | far upper arm | far shoulder | `torso` | 70×110 |
| `arm_lower_back` | far forearm + gauntlet | far elbow | `arm_upper_back` | 80×110 |
| `fist_back` | far fist | far wrist | `arm_lower_back` | 80×80 |
| `thigh_back` | far thigh | far hip | `pelvis` | 80×110 |
| `shin_back` | far greave | far knee | `thigh_back` | 76×110 |
| `boot_back` | far boot | far ankle | `shin_back` | 110×60 |
| `pelvis` | belt + lion buckle (**root of the body**) | hip centre | `root` | 150×80 |
| `thigh_front`, `shin_front`, `boot_front` | near leg | hip / knee / ankle | chain from `pelvis` | as far leg |
| `cape_front` | front cloth strips | belt buckle | `pelvis` | 120×160 |
| `torso` | chest armor | waist | `pelvis` | 190×170 |
| `head` | red face (attachments `face_calm`, `face_roar`) | neck | `torso` | 80×90 |
| `jaw` | teeth / lower face (opens for the roar) | jaw hinge | `head` | 60×30 |
| `hair` | white mane (sways) | top/back of head | `head` | 150×130 |
| `eyes_glow` | yellow eye glow (brighter in phase 2) | between the eyes | `head` | 50×20 |
| `pauldron_front` | near shoulder armor | near shoulder | `torso` | 110×90 |
| `arm_upper_front` | near upper arm | near shoulder | `torso` | 70×110 |
| `arm_lower_front` | near forearm + gauntlet | near elbow | `arm_upper_front` | 80×110 |
| `fist_front` | near fist (the slam fist) | near wrist | `arm_lower_front` | 80×80 |
| `flame_shoulder_1…2`, `flame_arm_1…2` | small red flame licks (flicker) | flame base | shoulders / forearms | 40×60 |

---

## 7. Animations needed

Names = Spine animation names. "Procedural" = done in code on top of the clip (aim, look-at, breathing,
scarf/cape sway physics, hit flash, glow) so the artist does not have to key it.

**Alaa:** `idle` (loop) · `run` (loop) · `dash` (Golden Surge pose, short) · `hit` · `death` ·
`shoot` (front-arm recoil, layered on top of idle/run) · `slash` (sword swing, layered) ·
`victory` · *procedural:* front arm + weapon follow `aimAngle`, head looks toward aim, scarf/cloak
sway from velocity, invulnerability blink.

**Every enemy:** `idle` · `move` · `windup` (the telegraph — must read clearly) · `attack` ·
`hit` · `death` · `spawn` (appearing) — plus:
- Moss Slime: `hop` (squash → stretch → land) instead of `move`; `split` (death variant).
- Cave Bat: `fly` (wing loop) as `move`; `dive`.
- Bone Archer: `draw` (= windup, string pulled), `release`.
- Shield Beetle: `walk`; `block` (shield flinch when a bullet hits the front).
- Ember Wisp: `float`; `charge_ring` (= windup, swell + glow); `release_ring`.
- Rust Drone: `hover` (rotors procedural); `charge` (= windup, eye glow ramps); `fire`.
- Pyre Fiend: `walk` (three-leg gait); `breathe_fire` (= windup + fan); `enrage` (one-shot) and an `enraged` skin/tint.

**Gravemaw:** `intro` (rises + roar) · `idle` · `walk` (heavy) · `slam_windup` · `slam_impact` ·
`spray` (sweeping arm/chest) · `summon` · `spiral` (loop while firing) · `charge_windup` ·
`charge` (loop) · `stunned` (after hitting a wall, loop) · `phase2` (transition roar) · `death` ·
*procedural:* aura and eye glow strength by phase, cape/hair sway, hit flash.

Clips are chosen by an `Animator` per entity from state + events (section 3). Cross-fade 0.1–0.15 s
between clips; one-shot clips return to the state's loop.

---

## 8. Migration plan — prompts

Paste one prompt at a time, like `docs/PROMPTS.md`. Every prompt implicitly includes: *"Follow
CLAUDE.md and docs/ART_PIPELINE_2D.md. Do not change packages/shared unless the prompt says so.
Typecheck, lint, build, check in the browser, commit."* The game must stay playable after every step;
until real parts exist, characters use generated placeholder parts.

### A1. HD rendering, same logic units
```
Switch rendering to HD as described in docs/ART_PIPELINE_2D.md section 2: canvas 1920x1080 with a
"Standard 1280x720" quality option in Settings, main camera zoom = canvas width / 480, pixelArt and
roundPixels off, mipmaps for atlases, UIScene camera zoomed the same way so all HUD layout values stay
in 480x270 units, touch controls converting pointer positions through the UI camera. Add a client-only
RENDER_SCALE constant. packages/shared must not change. Verify with the bot playthrough that gameplay
numbers (speeds, hitboxes, waves) are identical and measure frame time on the 720p and 1080p settings.
```

### A2. Puppet runtime (Spine-JSON subset)
```
Implement the puppet runtime in apps/client/src/rig/: load a rig JSON in the Spine 4.2 skeleton format
subset from section 4 (bones, slots, region attachments, skins, rotate/translate/scale + attachment +
rgba timelines, events, linear/stepped/bezier curves), compute world transforms ourselves and draw each
slot as a flat Phaser Image from one atlas (no nested Containers), with animation mixing/cross-fade and
layered tracks (e.g. shoot on top of run). Define a RigView interface (play, setFacing, setAim, layers,
events) and a PuppetRigView implementation. Unit-test the timeline math. No game scene changes yet.
```

### A3. Art export tools + Spine compatibility check
```
Write art-source/tools/export_rig.py: read a layered PSD (psd-tools) following section 5 (one layer per
part, pivots group with pivot_<part> dots), export trimmed part PNGs to art-source/rigs/<name>/images/,
and create/update <name>.json bones+slots+default skin (keeping existing animations). Then pack the
parts into a Phaser atlas at 4 px per logic unit (and keep a 2x atlas option). Make a placeholder PSD
for Alaa from simple shapes to test the round trip. Document how to check that the JSON imports into
the Spine Editor (trial) with "Import Data".
```

### A4. Alaa as a puppet
```
Replace Alaa's sprite with a PuppetRigView using the rig from section 6.1 (placeholder parts until the
artist delivers). Author the animations from section 7 as rig JSON, an Animator that chooses clips from
PlayerState + events only, procedural aim (front arm + weapon follow aimAngle), head look, scarf/cloak
sway from velocity, dash pose, hit blink. Remote players must work the same way (animate any PlayerState).
```

### A5. Enemies as puppets
```
Convert all 7 enemies (+ mini slime) to puppets per sections 6.2–6.8 and 7, keeping every telegraph at
least as readable as now (windup clips must match the logic windup durations from shared config).
Pool PuppetRigViews like the current EnemyView pool. Elite = skin/tint.
```

### A6. Gravemaw as a puppet
```
Convert Gravemaw to a puppet per sections 6.9 and 7: intro, every attack's windup/impact, stunned,
phase-2 transition and stronger aura/eye glow, death. Keep the existing telegraph overlays (slam circle,
charge lane, spray cone) and the boss bar.
```

### A7. HD environment, FX and UI
```
Bring the non-character art to HD: tilesets (64 px per tile at 1080p, 128 px masters), bullets,
pickups, chest, portal, weapon icons, joystick and buttons, HUD bars, fonts. Keep every texture key in
the manifest so swapping art stays a file drop.
```

### A8. Mid-range Android performance pass
```
Profile the release APK on a mid-range Android phone (or the slowest device we have) with the F3
overlay: frame time, draw calls, atlas memory. Budget: all character atlases in one 2048x2048 (or two),
under 3 draw calls for characters, frame time under 8 ms at 1080p. Pick the default quality setting
from the results and document it.
```

### Later — moving to Spine (only when we want meshes / IK)
```
S1. Buy the Spine licences (see section 1). The artist imports each rig JSON + images into the Spine
    Editor (Import Data), adds meshes/IK where useful, and exports JSON or .skel + .atlas (Spine 4.2).
S2. Add @esotericsoftware/spine-phaser-v3 pinned to the same major.minor as the editor, implement
    SpineRigView behind the existing RigView interface, switch one character at a time (keep
    PuppetRigView as fallback), and compare frame time on Android.
S3. Remove our puppet runtime only after every character runs on Spine.
```

---

## 9. What we ask the artist to start with

1. **Alaa** layered PSD (section 6.1), rest pose, master scale 128×192, with the `pivots` group.
2. One enemy to validate the pipeline end to end — **Moss Slime** (fewest parts).
3. Then the other enemies, then Gravemaw (most parts; base it on the existing crimson design).

Until each delivery arrives, the game uses generated placeholder parts with the same names, so art can
be dropped in without code changes — the same rule as today's manifest.
