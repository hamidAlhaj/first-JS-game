import { HdPainter } from '../HdPainter';
import { RigBuilder, color, move, rot, scale, show, sway } from '../RigBuilder';
import type { PartPaint, RigDef } from '../RigBuilder';

/**
 * The Lava monsters and Ashfang (docs/ART_PIPELINE_2D.md §6.8j+), drawn close to the artist's
 * sketches in art-source/sketches/lava/ (colours: art-source/enemies/lava/, reference only).
 * Original designs. Master px, feet at (0,0), facing right, y up.
 */
const OUT = '#1a0c08';
const ROCK = '#4a3c3a';
const ROCK_LIGHT = '#6a5a54';
const FIRE = '#ff8a1c';
const FIRE_HOT = '#ffd23f';
const shade = HdPainter.shade;

const fade = (slots: readonly string[], from = 0, to = 0.5): Record<string, { rgba: ReturnType<typeof color> }> =>
  Object.fromEntries(slots.map((s) => [s, { rgba: color([[from, 'ffffffff'], [to, 'ffffff00']]) }]));

/** A flame tongue: base at the bottom centre, tip at the top. */
const flame =
  (outer = '#e0401a', inner = FIRE, core = FIRE_HOT): PartPaint =>
  (p, w, h) => {
    p.glow(w / 2, h * 0.65, w * 0.6, FIRE, 0.4);
    p.blob([[w * 0.5, 2], [w * 0.7, h * 0.35], [w - 3, h * 0.7], [w * 0.5, h - 3], [3, h * 0.7], [w * 0.3, h * 0.35]], outer, false);
    p.blob([[w * 0.5, h * 0.25], [w * 0.68, h * 0.6], [w * 0.5, h - 6], [w * 0.32, h * 0.6]], inner, false);
    p.blob([[w * 0.5, h * 0.5], [w * 0.6, h * 0.75], [w * 0.5, h - 10], [w * 0.4, h * 0.75]], core, false);
  };

/** Glowing lava cracks over a dark body (drawn as their own image so they can pulse). */
const cracks =
  (lines: readonly (readonly (readonly [number, number])[])[]): PartPaint =>
  (p, w, h) => {
    for (const l of lines) {
      const pts = l.map(([x, y]) => [x * w, y * h] as const);
      p.stroke(pts, 8, 'rgba(255,90,0,0.35)');
      p.stroke(pts, 4, FIRE);
      p.stroke(pts, 1.5, FIRE_HOT);
    }
  };

const fireEye: PartPaint = (p, w, h) => {
  p.glow(w / 2, h / 2, w / 2, FIRE, 0.5);
  p.ellipse(w / 2, h / 2, w * 0.36, h * 0.36, FIRE_HOT, OUT);
  p.ellipse(w / 2, h / 2, w * 0.2, h * 0.2, FIRE, false);
  p.ellipse(w / 2, h / 2, w * 0.08, h * 0.08, OUT, false);
};

// ------------------------------------------------------------------ Cinder Drop (l1)

export function buildCinderDropRig(): RigDef {
  const parts = ['body', 'face'];
  return new RigBuilder('cinder_drop')
    .bone('body', 'root', 0, 0)
    .bone('face', 'body', 4, 30)
    .part('body', 'body', 0, 46, 84, 96, flame('#d1301a', FIRE, '#ffb84a'))
    .part('face', 'face', 4, 28, 44, 28, (p, w, h) => {
      p.eye(w * 0.28, h * 0.38, 6, OUT, 0.2);
      p.eye(w * 0.72, h * 0.38, 6, OUT, 0.2);
      p.stroke([[w * 0.35, h * 0.78], [w * 0.5, h * 0.88], [w * 0.65, h * 0.78]], 2.5, OUT);
    })
    .anim('idle', { bones: { body: { scale: scale([[0, 1, 1], [0.15, 1.06, 0.95], [0.3, 0.96, 1.06], [0.45, 1, 1]]) } } })
    .anim('move', { bones: { body: { rotate: rot([[0, -8], [0.45, -8]]), scale: scale([[0, 1, 1], [0.12, 1.08, 0.94], [0.24, 0.95, 1.08], [0.36, 1, 1]]) } } })
    .anim('windup', {
      bones: { body: { scale: scale([[0, 1, 1], [0.5, 1.25, 1.25], [0.75, 1.1, 1.1], [1, 1.45, 1.45]]) } },
      slots: { body: { rgba: color([[0, 'ffffffff'], [1, 'fff2a0ff']]) } },
    })
    .anim('death', { bones: { body: { scale: scale([[0, 1.4, 1.4], [0.2, 2.2, 2.2]]) } }, slots: fade(parts, 0, 0.2) })
    .build();
}

// ------------------------------------------------------------------ Lava Blob (from a dying Lava Golem)

export function buildLavaBlobRig(): RigDef {
  const parts = ['body', 'cracks', 'eye'];
  return new RigBuilder('lava_blob')
    .bone('body', 'root', 0, 0)
    .part('body', 'body', 0, 30, 84, 60, (p, w, h) => p.blob([[4, h - 3], [w * 0.15, h * 0.35], [w * 0.5, 3], [w * 0.85, h * 0.35], [w - 4, h - 3]], ROCK))
    .part('cracks', 'body', 0, 30, 84, 60, cracks([[[0.2, 0.8], [0.35, 0.55], [0.3, 0.35]], [[0.7, 0.85], [0.62, 0.6], [0.75, 0.45]]]))
    .part('eye', 'body', 4, 34, 22, 22, fireEye)
    .anim('idle', { bones: { body: { scale: scale([[0, 1, 1], [0.5, 1.05, 0.95], [1, 1, 1]]) } }, slots: { cracks: { rgba: color([[0, 'ffffffff'], [0.5, 'ffffff80'], [1, 'ffffffff']]) } } })
    .anim('windup', { bones: { body: { scale: scale([[0, 1, 1], [1, 1.22, 0.75]]) } } })
    .anim('hop', { bones: { root: { translate: move([[0, 0, 0], [0.5, 0, 22], [1, 0, 0]]) }, body: { scale: scale([[0, 0.82, 1.22], [0.85, 1.15, 0.85], [1, 1, 1]]) } } })
    .anim('death', { bones: { body: { scale: scale([[0, 1, 1], [0.4, 1.5, 0.1]]) } }, slots: fade(parts, 0, 0.4) })
    .build();
}

// ------------------------------------------------------------------ Lava Golem (l2): one-eyed rock blob, glowing cracks

export function buildLavaGolemRig(): RigDef {
  const limb =
    (w1: number, w2: number): PartPaint =>
    (p, w, h) =>
      p.limb(w / 2, 8, w / 2, h - 8, Math.min(w - 4, w1), Math.min(w - 4, w2), ROCK);
  const parts = ['leg_back', 'arm_back', 'body', 'cracks', 'eye', 'leg_front', 'arm_front'];
  return new RigBuilder('lava_golem')
    .bone('body', 'root', 0, 60)
    .bone('arm_back', 'body', -54, 120)
    .bone('arm_front', 'body', 54, 118)
    .bone('leg_back', 'root', -22, 54)
    .bone('leg_front', 'root', 22, 54)
    .bone('eye', 'body', 4, 140)
    .part('leg_back', 'leg_back', -24, 28, 42, 60, limb(38, 34))
    .part('arm_back', 'arm_back', -62, 88, 40, 76, limb(34, 30))
    .part('body', 'body', 0, 104, 130, 150, (p, w, h) => {
      // pentagon-topped rock blob (from the sketch)
      p.poly([[w * 0.25, 4], [w * 0.75, 4], [w - 4, h * 0.3], [w - 8, h - 6], [8, h - 6], [4, h * 0.3]], ROCK, OUT);
      p.poly([[w * 0.28, 8], [w * 0.72, 8], [w * 0.88, h * 0.3], [w * 0.12, h * 0.3]], ROCK_LIGHT, false);
    })
    .part('cracks', 'body', 0, 100, 130, 150, cracks([
      [[0.2, 0.45], [0.3, 0.55], [0.22, 0.68]],
      [[0.75, 0.42], [0.66, 0.55], [0.74, 0.66]],
      [[0.45, 0.75], [0.5, 0.9]],
      [[0.82, 0.8], [0.88, 0.92]],
    ]))
    .part('eye', 'eye', 4, 140, 36, 36, fireEye)
    .part('leg_front', 'leg_front', 24, 26, 42, 60, limb(38, 34))
    .part('arm_front', 'arm_front', 62, 86, 40, 76, limb(34, 30))
    .anim('idle', {
      bones: { body: { scale: scale([[0, 1, 1], [1, 1.02, 1.02], [2, 1, 1]]) }, arm_back: { rotate: rot(sway(2, 0, -4)) }, arm_front: { rotate: rot(sway(2, 0, 4)) } },
      slots: { cracks: { rgba: color([[0, 'ffffffff'], [1, 'ffffff70'], [2, 'ffffffff']]) } },
    })
    .anim('walk', {
      bones: { leg_front: { rotate: rot(sway(1.2, 15, -15)) }, leg_back: { rotate: rot(sway(1.2, -15, 15)) }, body: { rotate: rot(sway(1.2, -3, 3)), translate: move([[0, 0, 0], [0.3, 0, 5], [0.6, 0, 0], [0.9, 0, 5], [1.2, 0, 0]]) } },
    })
    .anim('windup', {
      bones: { arm_back: { rotate: rot([[0, 0], [1, -160]]) }, arm_front: { rotate: rot([[0, 0], [1, 160]]) }, body: { translate: move([[0, 0, 0], [1, 0, 12]]), scale: scale([[0, 1, 1], [1, 0.95, 1.08]]) } },
      slots: { cracks: { rgba: color([[0, 'ffffffff'], [1, 'fff2a0ff']]) } },
    })
    .anim('slam', { bones: { arm_back: { rotate: rot([[0, -160], [0.08, 10], [0.4, 0]]) }, arm_front: { rotate: rot([[0, 160], [0.08, -10], [0.4, 0]]) }, body: { scale: scale([[0, 1.1, 0.85], [0.4, 1, 1]]) } } })
    .anim('death', { bones: { body: { scale: scale([[0, 1, 1], [0.4, 1.3, 0.4]]) } }, slots: fade(parts, 0.1, 0.5) })
    .build();
}

// ------------------------------------------------------------------ Furnace Bot (l3): tall metal box, flame on top, one eye, hatch

export function buildFurnaceBotRig(): RigDef {
  const METAL = '#8a929e';
  const parts = ['side_back', 'body', 'eye', 'hatch', 'side_front', 'flame_1', 'flame_2', 'flame_3'];
  return new RigBuilder('furnace_bot')
    .bone('body', 'root', 0, 0)
    .bone('hatch', 'body', 6, 60)
    .bone('flame', 'body', 0, 176)
    .part('side_back', 'body', -50, 100, 22, 54, (p, w, h) => p.rrect(3, 3, w - 6, h - 6, 4, shade(METAL, -0.25)))
    .part('body', 'body', 0, 90, 96, 176, (p, w, h) => {
      p.rrect(3, 3, w - 6, h - 6, 8, METAL, '#2a2e36');
      p.rrect(w * 0.12, 10, w * 0.76, h - 20, 6, shade(METAL, -0.12), false);
      for (const [x, y] of [[0.1, 0.06], [0.9, 0.06], [0.1, 0.94], [0.9, 0.94]] as const) p.ellipse(w * x, h * y, 3, 3, '#3a3e46', false);
    })
    .part('eye', 'body', 6, 132, 38, 38, (p, w, h) => {
      p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, '#3a3e46', '#2a2e36');
      fireEye(p, w, h);
    })
    .part('hatch', 'hatch', 6, 60, 50, 58, (p, w, h) => {
      p.rrect(3, 3, w - 6, h - 6, 5, '#6a1a14', '#2a0a08');
      p.rrect(w * 0.35, h * 0.2, w * 0.3, h * 0.6, 4, '#c0401a', false);
    }, { image: 'hatch_closed' })
    .alt('hatch_open', 6, 60, 50, 58, (p, w, h) => {
      p.rrect(3, 3, w - 6, h - 6, 5, '#2a0a08', '#2a0a08');
      p.glow(w / 2, h / 2, w * 0.6, FIRE_HOT, 1);
      p.ellipse(w / 2, h * 0.55, w * 0.25, h * 0.2, FIRE_HOT, false);
    })
    .part('side_front', 'body', 52, 100, 22, 54, (p, w, h) => p.rrect(3, 3, w - 6, h - 6, 4, METAL, '#2a2e36'))
    .part('flame_1', 'flame', -26, 194, 34, 44, flame())
    .part('flame_3', 'flame', 26, 194, 34, 44, flame())
    .part('flame_2', 'flame', 0, 202, 40, 58, flame())
    .anim('idle', { bones: { flame: { scale: scale([[0, 1, 1], [0.15, 1.05, 1.15], [0.3, 0.95, 0.92], [0.45, 1, 1]]) } } })
    .anim('walk', { bones: { body: { rotate: rot(sway(0.6, -3, 3)) }, flame: { scale: scale([[0, 1, 1], [0.15, 1.05, 1.15], [0.3, 0.95, 0.92], [0.45, 1, 1]]) } } })
    .anim('windup', {
      bones: { body: { scale: scale([[0, 1, 1], [1, 1.04, 0.97]]) }, flame: { scale: scale([[0, 1, 1], [1, 1.3, 1.4]]) } },
      slots: { hatch: { attachment: show([[0, 'hatch_open']]) } },
    })
    .anim('attack', { bones: { body: { rotate: rot([[0, 6], [0.3, 0]]) } }, slots: { hatch: { attachment: show([[0, 'hatch_open'], [0.25, 'hatch_closed']]) } } })
    .anim('death', { bones: { body: { rotate: rot([[0, 0], [0.5, -80]]) } }, slots: fade(parts, 0.2, 0.6) })
    .build();
}

// ------------------------------------------------------------------ Burning Skull (l4): skull inside a flame aura

export function buildBurningSkullRig(): RigDef {
  const BONE = '#ece2cc';
  const parts = ['aura', 'skull', 'eyes', 'jaw', 'flame_back_1', 'flame_back_2'];
  return new RigBuilder('burning_skull')
    .bone('skull', 'root', 0, 70)
    .bone('jaw', 'skull', 0, 44)
    .part('flame_back_1', 'skull', -54, 110, 50, 120, flame('#b0200a'))
    .part('flame_back_2', 'skull', 54, 110, 50, 120, flame('#b0200a'))
    .part('aura', 'skull', 0, 90, 170, 190, (p, w, h) => {
      p.glow(w / 2, h * 0.6, w / 2, '#ff5a1a', 0.6);
      p.blob([[w * 0.5, 4], [w * 0.62, h * 0.25], [w * 0.85, h * 0.12], [w - 6, h * 0.6], [w * 0.75, h - 4], [w * 0.25, h - 4], [6, h * 0.6], [w * 0.15, h * 0.12], [w * 0.38, h * 0.25]], '#c8300f', false);
      p.blob([[w * 0.5, h * 0.2], [w * 0.75, h * 0.4], [w * 0.8, h * 0.85], [w * 0.2, h * 0.85], [w * 0.25, h * 0.4]], FIRE, false);
    })
    .part('skull', 'skull', 0, 96, 104, 96, (p, w, h) => {
      p.blob([[w * 0.5, 4], [w - 6, h * 0.35], [w * 0.85, h - 6], [w * 0.15, h - 6], [6, h * 0.35]], BONE, '#3a2a1a');
      p.ellipse(w * 0.3, h * 0.2, 8, 5, '#c8bca4', false);
      p.ellipse(w * 0.75, h * 0.3, 6, 4, '#c8bca4', false);
      p.poly([[w * 0.45, h * 0.66], [w * 0.55, h * 0.66], [w * 0.5, h * 0.78]], '#2a1a10', false);
    })
    .part('eyes', 'skull', 0, 104, 80, 34, (p, w, h) => {
      for (const x of [0.27, 0.73]) {
        p.ellipse(w * x, h * 0.55, 13, 12, '#1a0c08', false);
        p.glow(w * x, h * 0.55, 10, FIRE_HOT, 0.9);
        p.ellipse(w * x, h * 0.55, 4, 4, FIRE_HOT, false);
      }
      p.stroke([[w * 0.1, h * 0.15], [w * 0.4, h * 0.35]], 4, '#3a2a1a');
      p.stroke([[w * 0.9, h * 0.15], [w * 0.6, h * 0.35]], 4, '#3a2a1a');
    })
    .part('jaw', 'jaw', 0, 40, 84, 30, (p, w, h) => {
      p.rrect(3, 3, w - 6, h - 6, 6, BONE, '#3a2a1a');
      for (let i = 0; i < 6; i++) p.stroke([[6 + i * ((w - 12) / 5), 4], [6 + i * ((w - 12) / 5), h - 4]], 2, '#3a2a1a');
    })
    .anim('idle', {
      bones: { skull: { translate: move([[0, 0, 0], [0.9, 0, 8], [1.8, 0, 0]]) } },
      slots: { aura: { rgba: color([[0, 'ffffffff'], [0.45, 'ffffffc0'], [0.9, 'ffffffff'], [1.35, 'ffffffc0'], [1.8, 'ffffffff']]) } },
    })
    .anim('windup', { bones: { jaw: { translate: move([[0, 0, 0], [1, 0, -10]]) }, skull: { rotate: rot([[0, 0], [1, 6]]) } } })
    .anim('breath', { bones: { jaw: { translate: move([[0, 0, -14], [0.1, 0, -12], [0.2, 0, -14]]) } } })
    .anim('death', { bones: { skull: { rotate: rot([[0, 0], [0.5, 120]]), translate: move([[0, 0, 0], [0.5, 0, -40]]) } }, slots: fade(parts, 0.1, 0.5) })
    .build();
}

// ------------------------------------------------------------------ Ashfang (l5): Gravemaw's crazed hound

export function buildAshfangRig(): RigDef {
  const HIDE = '#2e2a2c';
  const HIDE_LIGHT = '#4a4245';
  const leg =
    (front: boolean): PartPaint =>
    (p, w, h) => {
      p.limb(w / 2, 8, w / 2 + (front ? 4 : -2), h - 16, w - 8, w - 14, front ? HIDE_LIGHT : HIDE);
      // claws
      for (let i = 0; i < 3; i++) p.poly([[w * (0.25 + i * 0.22), h - 14], [w * (0.35 + i * 0.22), h - 14], [w * (0.3 + i * 0.22) + 4, h - 2]], '#f0ece4', OUT);
    };
  const parts = ['tail_flame', 'tail_2', 'tail_1', 'leg_hind_back', 'leg_fore_back', 'body', 'cracks', 'mane_1', 'mane_2', 'mane_3', 'leg_hind_front', 'leg_fore_front', 'horn_back', 'head', 'horn_front', 'jaw', 'eye'];
  return new RigBuilder('ashfang')
    .bone('body', 'root', 0, 96)
    .bone('tail_1', 'body', -92, 110)
    .bone('tail_2', 'tail_1', -130, 140)
    .bone('leg_hind_back', 'body', -62, 80)
    .bone('leg_hind_front', 'body', -48, 76)
    .bone('leg_fore_back', 'body', 52, 80)
    .bone('leg_fore_front', 'body', 66, 76)
    .bone('mane', 'body', 0, 140)
    .bone('head', 'body', 110, 120)
    .bone('jaw', 'head', 120, 104)
    .part('tail_flame', 'tail_2', -150, 196, 48, 70, flame())
    .part('tail_2', 'tail_2', -142, 162, 30, 54, (p, w, h) => p.limb(w / 2, h - 6, w / 2, 6, 18, 12, HIDE), { rot: -20 })
    .part('tail_1', 'tail_1', -112, 124, 56, 32, (p, w, h) => p.limb(w - 6, h * 0.6, 6, h * 0.4, 22, 18, HIDE))
    .part('leg_hind_back', 'leg_hind_back', -62, 44, 40, 86, leg(false))
    .part('leg_fore_back', 'leg_fore_back', 52, 44, 40, 86, leg(false))
    .part('body', 'body', 0, 112, 220, 96, (p, w, h) => {
      p.blob([[8, h * 0.5], [w * 0.2, 6], [w * 0.75, 4], [w - 6, h * 0.35], [w - 10, h * 0.8], [w * 0.6, h - 4], [w * 0.2, h - 6]], HIDE, OUT);
      p.blob([[w * 0.25, h * 0.6], [w * 0.7, h * 0.55], [w * 0.65, h - 10], [w * 0.3, h - 12]], HIDE_LIGHT, false);
    })
    .part('cracks', 'body', 0, 112, 220, 96, cracks([[[0.3, 0.35], [0.38, 0.5], [0.32, 0.65]], [[0.55, 0.3], [0.5, 0.48], [0.6, 0.6]], [[0.78, 0.4], [0.74, 0.55]]]))
    .part('mane_1', 'mane', -40, 172, 56, 70, flame())
    .part('mane_2', 'mane', 4, 178, 60, 80, flame())
    .part('mane_3', 'mane', 46, 172, 56, 70, flame())
    .part('leg_hind_front', 'leg_hind_front', -48, 40, 42, 86, leg(true))
    .part('leg_fore_front', 'leg_fore_front', 66, 40, 42, 86, leg(true))
    .part('horn_back', 'head', 100, 176, 30, 60, (p, w, h) => p.poly([[4, h - 4], [w - 4, h - 8], [w * 0.4, 2]], '#3a3436', OUT), { rot: 20 })
    .part('head', 'head', 128, 128, 104, 72, (p, w, h) => {
      p.blob([[4, h * 0.4], [w * 0.4, 4], [w - 6, h * 0.25], [w - 4, h * 0.6], [w * 0.5, h - 4], [8, h * 0.75]], HIDE, OUT);
      // upper teeth
      for (let i = 0; i < 6; i++) p.poly([[w * (0.35 + i * 0.1), h * 0.7], [w * (0.43 + i * 0.1), h * 0.7], [w * (0.39 + i * 0.1), h - 2]], '#f0ece4', OUT);
    })
    .part('horn_front', 'head', 118, 180, 30, 64, (p, w, h) => p.poly([[4, h - 4], [w - 4, h - 8], [w * 0.5, 2]], '#4a4447', OUT), { rot: 15 })
    .part('jaw', 'jaw', 140, 92, 92, 30, (p, w, h) => {
      p.blob([[4, h * 0.3], [w - 4, 4], [w * 0.8, h - 4], [8, h - 6]], '#7a1a14', OUT);
      for (let i = 0; i < 6; i++) p.poly([[w * (0.2 + i * 0.12), 6], [w * (0.28 + i * 0.12), 6], [w * (0.24 + i * 0.12), h * 0.7]], '#f0ece4', OUT);
    })
    .part('eye', 'head', 150, 144, 26, 14, (p, w, h) => {
      p.glow(w / 2, h / 2, w * 0.7, FIRE_HOT, 0.8);
      p.poly([[3, h * 0.3], [w - 3, h * 0.6], [4, h * 0.8]], FIRE_HOT, OUT);
    })
    .anim('idle', {
      bones: {
        body: { scale: scale([[0, 1, 1], [0.6, 1.01, 1.04], [1.2, 1, 1]]) },
        head: { rotate: rot(sway(1.2, 0, -4)) },
        jaw: { rotate: rot(sway(1.2, 0, -6)) },
        tail_1: { rotate: rot(sway(1.2, -8, 8)) },
        tail_2: { rotate: rot(sway(1.2, 10, -10)) },
        mane: { scale: scale([[0, 1, 1], [0.3, 1.05, 1.12], [0.6, 0.97, 0.95], [1.2, 1, 1]]) },
      },
    })
    .anim('run', {
      bones: {
        body: { translate: move([[0, 0, 0], [0.15, 0, 12], [0.3, 0, 0]]), rotate: rot([[0, 4], [0.15, -4], [0.3, 4]]) },
        leg_fore_front: { rotate: rot(sway(0.3, 40, -30)) },
        leg_fore_back: { rotate: rot(sway(0.3, 30, -40)) },
        leg_hind_front: { rotate: rot(sway(0.3, -40, 30)) },
        leg_hind_back: { rotate: rot(sway(0.3, -30, 40)) },
        tail_1: { rotate: rot([[0, 15], [0.3, 15]]) },
        jaw: { rotate: rot([[0, -12], [0.3, -12]]) },
      },
    })
    .anim('crouch', {
      bones: { body: { translate: move([[0, 0, 0], [1, -14, -14]]) }, head: { rotate: rot([[0, 0], [1, -10]]) }, tail_1: { rotate: rot([[0, 0], [1, 20]]) } },
      slots: { eye: { rgba: color([[0, 'ffffffff'], [1, 'ffffa0ff']]) } },
    })
    .anim('leap', {
      bones: {
        body: { rotate: rot([[0, 10], [1, 10]]) },
        leg_fore_front: { rotate: rot([[0, 60], [1, 60]]) },
        leg_fore_back: { rotate: rot([[0, 50], [1, 50]]) },
        leg_hind_front: { rotate: rot([[0, -60], [1, -60]]) },
        leg_hind_back: { rotate: rot([[0, -50], [1, -50]]) },
        jaw: { rotate: rot([[0, -25], [1, -25]]) },
      },
    })
    .anim('bite', { bones: { jaw: { rotate: rot([[0, -40], [0.06, 4], [0.2, 0]]) }, head: { translate: move([[0, 0, 0], [0.06, 20, -6], [0.2, 0, 0]]) } } })
    .anim('breath', { bones: { jaw: { rotate: rot([[0, -45], [0.35, -45]]) }, head: { rotate: rot([[0, -6], [0.35, -6]]) } } })
    .anim('howl', { bones: { head: { rotate: rot([[0, 0], [0.15, 35], [0.5, 35]]) }, jaw: { rotate: rot([[0, 0], [0.15, -35], [0.5, -35]]) }, mane: { scale: scale([[0, 1, 1], [0.15, 1.3, 1.5], [0.5, 1.2, 1.3]]) } } })
    .anim('death', { bones: { root: { rotate: rot([[0, 0], [0.6, -90]]), translate: move([[0, 0, 0], [0.6, 20, 20]]) } }, slots: fade(parts, 1.0, 1.5) })
    .build();
}
