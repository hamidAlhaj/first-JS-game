import { HdPainter } from '../HdPainter';
import { RigBuilder, color, move, rot, scale, show, sway } from '../RigBuilder';
import type { PartPaint, RigDef } from '../RigBuilder';

/**
 * The five Forest monsters (docs/ART_PIPELINE_2D.md §6.2–6.6). Shapes follow the sketches in
 * art-source/enemies/forest/sketches/, colours the artist's pixel art next to them (reference only).
 * Master px, feet at (0,0), facing right, y up.
 */

const OUT = '#1d1712';
const shade = HdPainter.shade;

// ------------------------------------------------------------------ shared bits

const eyeOpen =
  (iris = '#2a2018'): PartPaint =>
  (p, w, h) => {
    p.eye(w / 2, h / 2, Math.min(w, h) / 2 - 2, iris);
  };

const eyeClosed: PartPaint = (p, w, h) => {
  p.stroke([[3, h * 0.45], [w / 2, h * 0.7], [w - 3, h * 0.45]], 3, OUT);
};

const mouthClosed: PartPaint = (p, w, h) => {
  p.stroke([[3, h * 0.4], [w / 2, h * 0.7], [w - 3, h * 0.4]], 3, OUT);
};

const mouthOpen: PartPaint = (p, w, h) => {
  p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, '#5a1e22', OUT);
  p.ellipse(w / 2, h * 0.7, w * 0.25, h * 0.15, '#d65a6a', false);
};

const dome =
  (base: string, stripes: string | null): PartPaint =>
  (p, w, h) => {
    p.blob(
      [
        [4, h - 3],
        [w * 0.1, h * 0.4],
        [w * 0.5, 3],
        [w * 0.9, h * 0.4],
        [w - 4, h - 3],
      ],
      base,
    );
    if (stripes) {
      p.clipEllipse(w / 2, h, w / 2 - 4, h - 4);
      for (let i = 1; i < 6; i++) {
        const x = (w * i) / 6;
        p.stroke([[x, h], [x + (x - w / 2) * 0.15, h * 0.15]], 5, stripes);
      }
      p.unclip();
    }
    p.shine(w * 0.3, h * 0.3, w * 0.12, h * 0.1, 0.3);
  };

const tuft =
  (c: string): PartPaint =>
  (p, w, h) => {
    p.leaf(w * 0.5, h - 2, w * 0.15, 3, 8, c);
    p.leaf(w * 0.5, h - 2, w * 0.55, 1, 9, shade(c, 0.15));
    p.leaf(w * 0.5, h - 2, w * 0.9, 5, 8, c);
  };

// ------------------------------------------------------------------ Grass Mound

export function buildGrassMoundRig(): RigDef {
  const green = '#3f9b3a';
  return new RigBuilder('grass_mound')
    .bone('body', 'root', 0, 0)
    .bone('grass_tuft_1', 'body', -26, 62)
    .bone('grass_tuft_2', 'body', 20, 66)
    .bone('eye_back', 'body', -18, 36)
    .bone('eye_front', 'body', 22, 36)
    .bone('mouth', 'body', 4, 20)
    .part('grass_tuft_1', 'grass_tuft_1', -26, 72, 28, 24, tuft('#57b84a'))
    .part('grass_tuft_2', 'grass_tuft_2', 20, 76, 28, 24, tuft('#57b84a'))
    .part('body', 'body', 0, 34, 116, 70, dome(green, shade(green, -0.2)))
    .part('eye_back', 'eye_back', -18, 36, 22, 24, eyeOpen())
    .part('eye_front', 'eye_front', 22, 36, 22, 24, eyeOpen())
    .part('mouth', 'mouth', 4, 20, 18, 10, mouthClosed, { image: 'mouth_closed' })
    .alt('mouth_open', 4, 18, 18, 14, mouthOpen)
    .anim('idle', {
      bones: {
        body: { scale: scale([[0, 1, 1], [0.6, 1.04, 0.96], [1.2, 1, 1]]) },
        grass_tuft_1: { rotate: rot(sway(1.2, -4, 6)) },
        grass_tuft_2: { rotate: rot(sway(1.2, 5, -5)) },
        eye_back: { scale: scale([[0, 1, 1], [1.0, 1, 1], [1.05, 1, 0.1], [1.12, 1, 1], [1.2, 1, 1]], 'linear') },
        eye_front: { scale: scale([[0, 1, 1], [1.0, 1, 1], [1.05, 1, 0.1], [1.12, 1, 1], [1.2, 1, 1]], 'linear') },
      },
    })
    .anim('windup', {
      bones: { body: { scale: scale([[0, 1, 1], [1, 1.22, 0.72]]) }, eye_back: { translate: move([[0, 0, 0], [1, -3, -6]]) }, eye_front: { translate: move([[0, 0, 0], [1, 3, -6]]) } },
    })
    .anim('hop', {
      bones: {
        root: { translate: move([[0, 0, 0], [0.5, 0, 26], [1, 0, 0]]) },
        body: { scale: scale([[0, 0.8, 1.25], [0.5, 0.95, 1.08], [0.85, 1.15, 0.85], [1, 1, 1]]) },
        grass_tuft_1: { rotate: rot([[0, 12], [0.5, -10], [1, 0]]) },
        grass_tuft_2: { rotate: rot([[0, -12], [0.5, 10], [1, 0]]) },
      },
      slots: { mouth: { attachment: show([[0, 'mouth_open'], [0.9, 'mouth_closed']]) } },
    })
    .anim('death', {
      bones: { body: { scale: scale([[0, 1, 1], [0.15, 1.3, 0.6], [0.5, 1.6, 0.05]]) } },
      slots: Object.fromEntries(['body', 'eye_back', 'eye_front', 'mouth', 'grass_tuft_1', 'grass_tuft_2'].map((s) => [s, { rgba: color([[0, 'ffffffff'], [0.5, 'ffffff00']]) }])),
    })
    .build();
}

// ------------------------------------------------------------------ Dirt Mound (hidden mine)

export function buildDirtMoundRig(): RigDef {
  const dirt = '#8a5a32';
  const visible = ['body', 'pebble_1', 'pebble_2', 'eye_back', 'eye_front', 'mouth'];
  return new RigBuilder('dirt_mound')
    .bone('body', 'root', 0, 0)
    .bone('pebble_1', 'body', -30, 30)
    .bone('pebble_2', 'body', 28, 44)
    .bone('eye_back', 'body', -18, 30)
    .bone('eye_front', 'body', 22, 30)
    .bone('mouth', 'body', 4, 16)
    .part('bump', 'root', 0, 8, 56, 20, (p, w, h) => {
      p.blob([[3, h - 2], [w * 0.3, h * 0.35], [w * 0.6, 3], [w - 3, h - 2]], shade(dirt, -0.1), shade(dirt, -0.45));
      p.ellipse(w * 0.7, h * 0.55, 3, 2.5, shade(dirt, -0.3), false);
    }, { hidden: true })
    .part('body', 'body', 0, 30, 118, 62, (p, w, h) => {
      dome(dirt, null)(p, w, h);
      for (const [x, y] of [[0.25, 0.65], [0.55, 0.45], [0.72, 0.75], [0.4, 0.85]] as const) p.ellipse(w * x, h * y, 3, 2.5, shade(dirt, -0.35), false);
    })
    .part('pebble_1', 'pebble_1', -30, 30, 14, 12, (p, w, h) => p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, '#9a9288'))
    .part('pebble_2', 'pebble_2', 28, 44, 12, 10, (p, w, h) => p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, '#8a847a'))
    .part('eye_back', 'eye_back', -18, 30, 22, 14, eyeClosed, { image: 'eye_closed' })
    .alt('eye_open', -18, 32, 20, 22, eyeOpen('#5a2a10'))
    .part('eye_front', 'eye_front', 22, 30, 22, 14, eyeClosed, { image: 'eye_closed' })
    .alt('eye_open', 22, 32, 20, 22, eyeOpen('#5a2a10'))
    .part('mouth', 'mouth', 4, 16, 16, 9, mouthClosed, { image: 'mouth_closed' })
    .alt('mouth_open', 4, 14, 18, 14, mouthOpen)
    .anim('buried', {
      slots: {
        bump: { attachment: show([[0, 'bump']]) },
        ...Object.fromEntries(visible.map((s) => [s, { attachment: show([[0, null]]) }])),
      },
      bones: { root: { scale: scale([[0, 1, 1], [1, 1.04, 1.04], [2, 1, 1]]) } },
    })
    .anim('burst', {
      bones: {
        root: { translate: move([[0, 0, -20], [0.2, 0, 18], [0.45, 0, 0]]) },
        body: { scale: scale([[0, 0.4, 1.4], [0.2, 1.2, 0.9], [0.45, 1, 1]]) },
        pebble_1: { translate: move([[0, 0, 0], [0.25, -20, 30], [0.45, 0, 0]]) },
        pebble_2: { translate: move([[0, 0, 0], [0.25, 18, 34], [0.45, 0, 0]]) },
      },
      slots: {
        eye_back: { attachment: show([[0, 'eye_open']]) },
        eye_front: { attachment: show([[0, 'eye_open']]) },
        mouth: { attachment: show([[0, 'mouth_open']]) },
      },
    })
    .anim('idle', {
      bones: { body: { scale: scale([[0, 1, 1], [0.8, 1.03, 0.97], [1.6, 1, 1]]) } },
      slots: { eye_back: { attachment: show([[0, 'eye_open']]) }, eye_front: { attachment: show([[0, 'eye_open']]) } },
    })
    .anim('windup', {
      bones: { body: { scale: scale([[0, 1, 1], [1, 1.18, 0.78]]) } },
      slots: { eye_back: { attachment: show([[0, 'eye_open']]) }, eye_front: { attachment: show([[0, 'eye_open']]) } },
    })
    .anim('hop', {
      bones: {
        root: { translate: move([[0, 0, 0], [0.5, 0, 18], [1, 0, 0]]) },
        body: { scale: scale([[0, 0.85, 1.18], [0.85, 1.12, 0.88], [1, 1, 1]]) },
      },
      slots: { eye_back: { attachment: show([[0, 'eye_open']]) }, eye_front: { attachment: show([[0, 'eye_open']]) }, mouth: { attachment: show([[0, 'mouth_open']]) } },
    })
    .anim('death', {
      bones: { body: { scale: scale([[0, 1, 1], [0.5, 1.5, 0.05]]) } },
      slots: Object.fromEntries(visible.map((s) => [s, { rgba: color([[0, 'ffffffff'], [0.5, 'ffffff00']]) }])),
    })
    .build();
}

// ------------------------------------------------------------------ Sapling

export function buildSaplingRig(): RigDef {
  const bark = '#7a4b2a';
  const leafC = '#5fbf3a';
  const legPaint: PartPaint = (p, w, h) => {
    p.limb(w / 2, 4, w / 2 + 2, h - 6, w - 4, w - 8, shade(bark, -0.1));
    p.stroke([[w / 2 + 2, h - 6], [w / 2 + 8, h - 2]], 4, shade(bark, -0.3));
  };
  const leafArm: PartPaint = (p, w, h) => {
    p.leaf(w / 2, 2, w / 2 + 4, h - 2, 14, leafC);
  };
  const sprout =
    (dx: number): PartPaint =>
    (p, w, h) => {
      p.leaf(w / 2, h - 2, w / 2 + dx, 2, 11, leafC);
    };
  return new RigBuilder('sapling')
    .bone('hip_back', 'root', -8, 50)
    .bone('hip_front', 'root', 8, 50)
    .bone('trunk', 'root', 0, 50)
    .bone('leaf_arm_back', 'trunk', -14, 110)
    .bone('leaf_arm_front', 'trunk', 14, 108)
    .bone('sprout_1', 'trunk', -8, 150)
    .bone('sprout_2', 'trunk', 2, 154)
    .bone('sprout_3', 'trunk', 12, 150)
    .bone('eyes', 'trunk', 8, 126)
    .part('leg_back', 'hip_back', -9, 26, 18, 52, legPaint)
    .part('leaf_arm_back', 'leaf_arm_back', -18, 90, 22, 44, leafArm, { rot: -15 })
    .part('sprout_1', 'sprout_1', -14, 168, 22, 40, sprout(-8))
    .part('sprout_3', 'sprout_3', 18, 168, 22, 40, sprout(8))
    .part('trunk', 'trunk', 0, 102, 44, 108, (p, w, h) => {
      p.blob([[6, h - 3], [4, h * 0.3], [w * 0.2, 3], [w * 0.8, 3], [w - 4, h * 0.3], [w - 6, h - 3]], bark);
      for (const x of [0.3, 0.5, 0.7]) p.stroke([[w * x, 10], [w * x + 1, h - 8]], 2, shade(bark, -0.35));
      p.ellipse(w * 0.62, h * 0.48, 2.5, 2.5, OUT, false); // knot nose
    })
    .part('sprout_2', 'sprout_2', 2, 174, 22, 44, sprout(0))
    .part('eyes', 'eyes', 8, 126, 30, 14, (p, w, h) => {
      p.ellipse(w * 0.25, h / 2, 5, 6, '#1a3a10', OUT);
      p.ellipse(w * 0.75, h / 2, 5, 6, '#1a3a10', OUT);
      p.ellipse(w * 0.25, h / 2, 2.5, 3, '#9bff6a', false);
      p.ellipse(w * 0.75, h / 2, 2.5, 3, '#9bff6a', false);
    }, { image: 'eyes_open' })
    .alt('eyes_glow', 8, 126, 40, 26, (p, w, h) => {
      p.glow(w * 0.3, h / 2, 12, '#9bff6a');
      p.glow(w * 0.7, h / 2, 12, '#9bff6a');
      p.ellipse(w * 0.3, h / 2, 5, 6, '#eaffd0', OUT);
      p.ellipse(w * 0.7, h / 2, 5, 6, '#eaffd0', OUT);
    })
    .part('leg_front', 'hip_front', 9, 24, 18, 52, legPaint)
    .part('leaf_arm_front', 'leaf_arm_front', 18, 88, 22, 44, leafArm, { rot: 15 })
    .anim('idle', {
      bones: {
        trunk: { scale: scale([[0, 1, 1], [0.9, 1.02, 1.03], [1.8, 1, 1]]) },
        sprout_1: { rotate: rot(sway(1.8, 0, 8)) },
        sprout_2: { rotate: rot(sway(1.8, 4, -4)) },
        sprout_3: { rotate: rot(sway(1.8, 0, -8)) },
        leaf_arm_back: { rotate: rot(sway(1.8, 0, -6)) },
        leaf_arm_front: { rotate: rot(sway(1.8, 0, 6)) },
      },
    })
    .anim('walk', {
      bones: {
        root: { translate: move([[0, 0, 0], [0.2, 0, 4], [0.4, 0, 0], [0.6, 0, 4], [0.8, 0, 0]]) },
        hip_front: { rotate: rot(sway(0.8, 22, -22)) },
        hip_back: { rotate: rot(sway(0.8, -22, 22)) },
        trunk: { rotate: rot(sway(0.8, -3, 3)) },
        leaf_arm_back: { rotate: rot(sway(0.8, 20, -20)) },
        leaf_arm_front: { rotate: rot(sway(0.8, -20, 20)) },
        sprout_2: { rotate: rot(sway(0.4, -5, 5)) },
      },
    })
    .anim('windup', {
      bones: { trunk: { rotate: rot([[0, 0], [1, 10]]) }, leaf_arm_front: { rotate: rot([[0, 0], [1, 130]]) } },
      slots: { eyes: { attachment: show([[0, 'eyes_glow']]) } },
    })
    .anim('attack', {
      bones: { trunk: { rotate: rot([[0, 10], [0.08, -12], [0.3, 0]]) }, leaf_arm_front: { rotate: rot([[0, 130], [0.08, -60], [0.3, 0]]) } },
    })
    .anim('death', {
      bones: { root: { rotate: rot([[0, 0], [0.5, -85]]), translate: move([[0, 0, 0], [0.5, 10, 0]]) } },
      slots: Object.fromEntries(['trunk', 'leg_back', 'leg_front', 'leaf_arm_back', 'leaf_arm_front', 'sprout_1', 'sprout_2', 'sprout_3', 'eyes'].map((s) => [s, { rgba: color([[0, 'ffffffff'], [0.3, 'ffffffff'], [0.6, 'ffffff00']]) }])),
    })
    .build();
}

// ------------------------------------------------------------------ Wood Golem

export function buildWoodGolemRig(): RigDef {
  const wood = '#8a5a32';
  const dark = '#5a3a1e';
  const core = '#7cff5a';
  return new RigBuilder('wood_golem')
    .bone('roots', 'root', 0, 0)
    .bone('torso', 'roots', 0, 40)
    .bone('core', 'torso', 4, 86)
    .bone('head', 'torso', 0, 122)
    .bone('arm_back', 'torso', -24, 104)
    .bone('branch_arm_upper', 'torso', 24, 104)
    .bone('branch_arm_lower', 'branch_arm_upper', 50, 104)
    .part('arm_back', 'arm_back', -32, 92, 22, 36, (p, w, h) => p.limb(w / 2, 4, w / 2 - 2, h - 4, 16, 12, dark), { rot: 10 })
    .part('roots', 'roots', 0, 22, 92, 46, (p, w, h) => {
      for (const [x2, y2] of [[4, h - 3], [w * 0.3, h - 2], [w * 0.55, h - 1], [w * 0.8, h - 3], [w - 3, h - 6]] as const) p.limb(w / 2, 6, x2, y2, 16, 6, dark);
    })
    .part('torso', 'torso', 0, 80, 70, 86, (p, w, h) => {
      p.blob([[w * 0.15, 6], [w * 0.85, 4], [w - 3, h * 0.45], [w * 0.75, h - 3], [w * 0.25, h - 3], [3, h * 0.45]], wood);
      for (const x of [0.25, 0.45, 0.7]) p.stroke([[w * x, 10], [w * x - 2, h - 8]], 2.5, shade(wood, -0.35));
      p.ellipse(w * 0.55, h * 0.4, 15, 15, '#2a1a0c', OUT); // core hollow
    })
    .part('core', 'core', 4, 86, 26, 26, (p, w, h) => {
      p.glow(w / 2, h / 2, w / 2, core, 0.7);
      p.ellipse(w / 2, h / 2, w * 0.32, h * 0.32, core, shade(core, -0.5));
      p.shine(w * 0.42, h * 0.4, 3, 2.5, 0.8);
    })
    .part('head', 'head', 2, 146, 44, 50, (p, w, h) => {
      p.blob([[w * 0.5, 3], [w - 4, h * 0.35], [w * 0.85, h - 4], [w * 0.15, h - 4], [4, h * 0.35]], wood);
      p.stroke([[w * 0.4, 6], [w * 0.38, h - 6]], 2, shade(wood, -0.35));
      p.ellipse(w * 0.62, h * 0.45, 5, 6, '#1a2a10', OUT);
      p.ellipse(w * 0.62, h * 0.45, 2.5, 3, core, false);
    })
    .part('branch_arm_upper', 'branch_arm_upper', 37, 104, 34, 18, (p, w, h) => p.limb(3, h / 2, w - 3, h / 2, 16, 13, wood))
    .part('branch_arm_lower', 'branch_arm_lower', 64, 104, 34, 26, (p, w, h) => {
      p.limb(3, h / 2, w - 6, h / 2, 13, 10, wood);
      p.limb(w * 0.5, h / 2, w - 4, 4, 6, 4, wood);
      p.limb(w * 0.6, h / 2, w - 4, h - 4, 6, 4, wood);
    })
    .anim('idle', {
      bones: {
        torso: { scale: scale([[0, 1, 1], [1, 1.02, 1.03], [2, 1, 1]]) },
        core: { scale: scale([[0, 1, 1], [1, 1.12, 1.12], [2, 1, 1]]) },
        branch_arm_upper: { rotate: rot(sway(2, 0, -6)) },
        head: { rotate: rot(sway(2, 0, 3)) },
      },
    })
    .anim('walk', {
      bones: {
        roots: { scale: scale([[0, 1, 1], [0.5, 1.08, 0.92], [1, 1, 1]]) },
        torso: { rotate: rot(sway(1, -4, 4)), translate: move([[0, 0, 0], [0.5, 0, 4], [1, 0, 0]]) },
        arm_back: { rotate: rot(sway(1, 12, -12)) },
      },
    })
    .anim('windup', {
      bones: { core: { scale: scale([[0, 1, 1], [1, 1.5, 1.5]]) }, branch_arm_upper: { rotate: rot([[0, 0], [1, 18]]) }, torso: { rotate: rot([[0, 0], [1, 6]]) } },
      slots: { core: { rgba: color([[0, 'ffffffff'], [0.5, 'd8ffd0ff'], [1, 'ffffffff']]) } },
    })
    .anim('attack', {
      bones: { branch_arm_upper: { rotate: rot([[0, 18], [0.06, -10], [0.3, 0]]) }, torso: { rotate: rot([[0, 6], [0.06, -6], [0.3, 0]]) }, core: { scale: scale([[0, 1.5, 1.5], [0.3, 1, 1]]) } },
    })
    .anim('death', {
      bones: {
        head: { translate: move([[0, 0, 0], [0.5, -16, -40]]), rotate: rot([[0, 0], [0.5, 70]]) },
        torso: { rotate: rot([[0, 0], [0.5, -20]]), translate: move([[0, 0, 0], [0.5, 0, -16]]) },
      },
      slots: Object.fromEntries(['roots', 'torso', 'core', 'head', 'arm_back', 'branch_arm_upper', 'branch_arm_lower'].map((s) => [s, { rgba: color([[0, 'ffffffff'], [0.3, 'ffffffff'], [0.6, 'ffffff00']]) }])),
    })
    .build();
}

// ------------------------------------------------------------------ Ancient Tree

export function buildAncientTreeRig(): RigDef {
  const bark = '#6b4423';
  const leafy = '#2f7d32';
  const glowC = '#b6ff6a';
  // dir = +1 points right (front), -1 points left (back)
  const rootPaint =
    (dir: number): PartPaint =>
    (p, w, h) => {
      const X = (x: number): number => (dir > 0 ? x : w - x);
      p.blob([[X(4), h * 0.35], [X(w * 0.45), 3], [X(w - 4), h * 0.6], [X(w * 0.8), h - 3], [X(w * 0.45), h * 0.7], [X(4), h * 0.85]], shade(bark, -0.1));
      p.stroke([[X(w * 0.15), h * 0.55], [X(w * 0.85), h * 0.62]], 2.5, shade(bark, -0.4));
    };
  const branch =
    (dir: number): PartPaint =>
    (p, w, h) =>
      dir > 0 ? p.limb(4, h - 4, w - 4, 4, 14, 9, bark) : p.limb(w - 4, h - 4, 4, 4, 14, 9, bark);
  const fist: PartPaint = (p, w, h) => {
    p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, '#9a6a40');
    p.stroke([[w * 0.3, h * 0.35], [w * 0.7, h * 0.4]], 2, shade('#9a6a40', -0.4));
  };
  const parts = ['root_back', 'root_front', 'branch_back', 'fist_back', 'trunk', 'face', 'branch_front', 'fist_front', 'canopy', 'canopy_front'];
  return new RigBuilder('ancient_tree')
    .bone('trunk', 'root', 0, 0)
    .bone('root_back', 'trunk', -24, 14)
    .bone('root_front', 'trunk', 24, 14)
    .bone('branch_back', 'trunk', -26, 96)
    .bone('fist_back', 'branch_back', -54, 120)
    .bone('branch_front', 'trunk', 26, 96)
    .bone('fist_front', 'branch_front', 54, 120)
    .bone('canopy', 'trunk', 0, 140)
    .bone('face', 'trunk', 6, 76)
    .part('root_back', 'root_back', -50, 14, 60, 30, rootPaint(-1))
    .part('branch_back', 'branch_back', -40, 108, 34, 30, branch(-1))
    .part('fist_back', 'fist_back', -56, 122, 26, 26, fist)
    .part('trunk', 'trunk', 0, 72, 76, 140, (p, w, h) => {
      p.blob([[3, h - 3], [w * 0.12, h * 0.55], [w * 0.18, 4], [w * 0.82, 4], [w * 0.88, h * 0.55], [w - 3, h - 3]], bark);
      for (const x of [0.22, 0.4, 0.6, 0.78]) p.stroke([[w * x, 12], [w * x + 2, h - 6]], 2.5, shade(bark, -0.35));
    })
    .part('face', 'face', 6, 76, 52, 34, (p, w, h) => {
      p.stroke([[4, 6], [w * 0.42, h * 0.35]], 5, OUT);
      p.stroke([[w - 4, 6], [w * 0.58, h * 0.35]], 5, OUT);
      p.ellipse(w * 0.3, h * 0.6, 6, 5, '#ffd23f', OUT);
      p.ellipse(w * 0.7, h * 0.6, 6, 5, '#ffd23f', OUT);
    }, { image: 'face_calm' })
    .alt('face_angry', 6, 76, 52, 34, (p, w, h) => {
      p.glow(w * 0.3, h * 0.6, 12, '#ffb03f');
      p.glow(w * 0.7, h * 0.6, 12, '#ffb03f');
      p.stroke([[4, 3], [w * 0.44, h * 0.42]], 6, OUT);
      p.stroke([[w - 4, 3], [w * 0.56, h * 0.42]], 6, OUT);
      p.ellipse(w * 0.3, h * 0.62, 6, 4, '#fff2a0', OUT);
      p.ellipse(w * 0.7, h * 0.62, 6, 4, '#fff2a0', OUT);
    })
    .part('branch_front', 'branch_front', 40, 108, 34, 30, branch(1))
    .part('fist_front', 'fist_front', 56, 122, 26, 26, fist)
    .part('canopy', 'canopy', 0, 176, 150, 96, (p, w, h) => {
      p.blob([[6, h * 0.7], [w * 0.1, h * 0.25], [w * 0.35, 4], [w * 0.65, 4], [w * 0.9, h * 0.25], [w - 6, h * 0.7], [w * 0.7, h - 4], [w * 0.3, h - 4]], leafy);
      for (const [x, y] of [[0.3, 0.4], [0.55, 0.3], [0.75, 0.5], [0.4, 0.65]] as const) p.stroke([[w * x - 9, h * y + 4], [w * x, h * y - 4], [w * x + 9, h * y + 4]], 2.5, shade(leafy, 0.3));
    })
    .part('canopy_front', 'canopy', -30, 150, 60, 34, (p, w, h) => {
      p.blob([[4, h * 0.6], [w * 0.3, 4], [w * 0.7, 6], [w - 4, h * 0.6], [w * 0.5, h - 3]], shade(leafy, 0.12));
    })
    .part('root_front', 'root_front', 50, 14, 60, 30, rootPaint(1))
    .part('root_glow', 'trunk', 0, 14, 170, 44, (p, w, h) => {
      p.glow(w * 0.18, h / 2, h * 0.7, glowC, 0.8);
      p.glow(w * 0.82, h / 2, h * 0.7, glowC, 0.8);
    }, { hidden: true })
    .anim('idle', {
      bones: {
        canopy: { scale: scale([[0, 1, 1], [1.2, 1.03, 1.02], [2.4, 1, 1]]), rotate: rot(sway(2.4, -1.5, 1.5)) },
        branch_back: { rotate: rot(sway(2.4, 0, 5)) },
        branch_front: { rotate: rot(sway(2.4, 0, -5)) },
      },
    })
    .anim('ring_windup', {
      bones: { canopy: { scale: scale([[0, 1, 1], [1, 1.14, 1.12]]) }, branch_back: { rotate: rot([[0, 0], [1, 25]]) }, branch_front: { rotate: rot([[0, 0], [1, -25]]) } },
      slots: { canopy: { rgba: color([[0, 'ffffffff'], [1, 'c8ffb0ff']]) }, face: { attachment: show([[0, 'face_angry']]) } },
    })
    .anim('ring', {
      bones: { canopy: { scale: scale([[0, 1.14, 1.12], [0.1, 0.94, 0.95], [0.3, 1, 1]]) } },
    })
    .anim('slash_windup', {
      bones: { root_back: { rotate: rot([[0, 0], [1, -18]]) }, root_front: { rotate: rot([[0, 0], [1, 18]]) } },
      slots: { root_glow: { attachment: show([[0, 'root_glow']]), rgba: color([[0, 'ffffff40'], [1, 'ffffffff']]) }, face: { attachment: show([[0, 'face_angry']]) } },
    })
    .anim('slash', {
      bones: {
        root_back: { rotate: rot([[0, -18], [0.08, 40], [0.3, 0]]), scale: scale([[0, 1, 1], [0.08, 1.6, 1], [0.3, 1, 1]]) },
        root_front: { rotate: rot([[0, 18], [0.08, -40], [0.3, 0]]), scale: scale([[0, 1, 1], [0.08, 1.6, 1], [0.3, 1, 1]]) },
      },
      slots: { face: { attachment: show([[0, 'face_angry']]) } },
    })
    .anim('death', {
      bones: { trunk: { rotate: rot([[0, 0], [0.6, -80]]) }, canopy: { scale: scale([[0, 1, 1], [0.6, 0.8, 0.8]]) } },
      slots: Object.fromEntries(parts.map((s) => [s, { rgba: color([[0, 'ffffffff'], [0.4, 'ffffffff'], [0.7, 'ffffff00']]) }])),
    })
    .build();
}
