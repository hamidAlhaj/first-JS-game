import { HdPainter } from '../HdPainter';
import { RigBuilder, color, move, rot, scale, show, sway } from '../RigBuilder';
import type { PartPaint, RigDef } from '../RigBuilder';

/**
 * Banana Ape — level 3 boss (docs/ART_PIPELINE_2D.md §6.7). Master 384×384, feet at (0,0),
 * facing right, y up. Phase 1: banana on his back (`banana_back`); phase 2: in his front hand
 * (`banana_held`). Colours from art-source/enemies/forest/boss_ape_*.png (reference only).
 */
const FUR = '#4a2e1a';
const FUR_LIGHT = '#6a4428';
const SKIN = '#c79a6a';
const CHEST = '#9a6a44';
const BANANA = '#ffd23f';
const OUT = '#1a100a';
const shade = HdPainter.shade;

const furLimb =
  (w1: number, w2: number): PartPaint =>
  (p, w, h) => {
    p.limb(w / 2, 8, w / 2, h - 8, Math.min(w - 4, w1), Math.min(w - 4, w2), FUR);
    p.stroke([[w * 0.35, h * 0.3], [w * 0.45, h * 0.5]], 3, FUR_LIGHT);
  };

const fist: PartPaint = (p, w, h) => {
  p.blob([[6, h * 0.3], [w * 0.4, 4], [w - 6, h * 0.2], [w - 4, h * 0.75], [w * 0.5, h - 4], [8, h * 0.8]], SKIN);
  for (const y of [0.35, 0.55, 0.75]) p.stroke([[w * 0.3, h * y], [w - 10, h * y]], 3, shade(SKIN, -0.4));
};

const legPaint: PartPaint = (p, w, h) => {
  p.limb(w / 2, 10, w / 2, h - 8, w - 8, w - 18, FUR);
};

const footPaint: PartPaint = (p, w, h) => {
  p.blob([[6, h - 4], [8, h * 0.3], [w * 0.5, 4], [w - 6, h * 0.4], [w - 4, h - 4]], SKIN);
  for (const x of [0.55, 0.72, 0.88]) p.stroke([[w * x, h - 5], [w * x, h - 14]], 3, shade(SKIN, -0.4));
};

const bananaPaint: PartPaint = (p, w, h) => {
  // curved banana, stem at the bottom, tip at the top
  p.blob(
    [
      [w * 0.45, h - 6],
      [w * 0.2, h * 0.7],
      [w * 0.18, h * 0.35],
      [w * 0.45, 6],
      [w * 0.6, h * 0.1],
      [w * 0.55, h * 0.4],
      [w * 0.62, h * 0.72],
      [w * 0.7, h - 8],
    ],
    BANANA,
    '#7a5a10',
  );
  p.stroke([[w * 0.35, h * 0.75], [w * 0.32, h * 0.3]], 3, shade(BANANA, -0.25));
  p.rrect(w * 0.42, h - 16, w * 0.22, 14, 4, '#6a4a20');
  p.ellipse(w * 0.5, 8, 5, 5, '#5a3a10', false);
  p.shine(w * 0.3, h * 0.45, 4, 20, 0.35);
};

export function buildApeRig(): RigDef {
  const visible = [
    'tail', 'banana_back', 'arm_upper_back', 'arm_lower_back', 'fist_back', 'leg_back', 'foot_back', 'pelvis', 'torso', 'chest',
    'leg_front', 'foot_front', 'head', 'face', 'arm_upper_front', 'arm_lower_front', 'fist_front', 'banana_held',
  ];
  return new RigBuilder('banana_ape')
    .bone('pelvis', 'root', 0, 110)
    .bone('torso', 'pelvis', 0, 120)
    .bone('head', 'torso', 0, 250)
    .bone('tail', 'pelvis', -70, 120)
    .bone('banana_back', 'torso', -50, 230)
    .bone('arm_upper_back', 'torso', -80, 222)
    .bone('arm_lower_back', 'arm_upper_back', -104, 162)
    .bone('fist_back', 'arm_lower_back', -108, 104)
    .bone('leg_back', 'pelvis', -40, 110)
    .bone('foot_back', 'leg_back', -44, 30)
    .bone('leg_front', 'pelvis', 40, 108)
    .bone('foot_front', 'leg_front', 44, 28)
    .bone('arm_upper_front', 'torso', 80, 220)
    .bone('arm_lower_front', 'arm_upper_front', 104, 160)
    .bone('fist_front', 'arm_lower_front', 110, 102)
    .part('tail', 'tail', -112, 152, 70, 84, (p, w, h) => {
      p.stroke([[w - 6, h - 10], [w * 0.3, h * 0.8], [8, h * 0.4], [w * 0.4, 10], [w * 0.65, h * 0.3]], 14, OUT, true);
      p.stroke([[w - 6, h - 10], [w * 0.3, h * 0.8], [8, h * 0.4], [w * 0.4, 10], [w * 0.65, h * 0.3]], 9, FUR_LIGHT, true);
    })
    .part('banana_back', 'banana_back', -60, 290, 50, 130, bananaPaint, { rot: 22 })
    .part('arm_upper_back', 'arm_upper_back', -92, 194, 64, 80, furLimb(56, 44))
    .part('arm_lower_back', 'arm_lower_back', -106, 134, 56, 76, furLimb(46, 40))
    .part('fist_back', 'fist_back', -108, 90, 66, 62, fist)
    .part('leg_back', 'leg_back', -42, 72, 64, 86, legPaint)
    .part('foot_back', 'foot_back', -36, 22, 82, 44, footPaint)
    .part('pelvis', 'pelvis', 0, 112, 156, 64, (p, w, h) => {
      p.blob([[6, h * 0.2], [w - 6, h * 0.2], [w - 10, h * 0.7], [w * 0.75, h - 4], [w * 0.5, h * 0.75], [w * 0.25, h - 4], [10, h * 0.7]], shade(FUR, -0.15));
    })
    .part('torso', 'torso', 0, 184, 206, 166, (p, w, h) => {
      p.blob([[w * 0.2, 10], [w * 0.8, 10], [w - 6, h * 0.35], [w - 12, h * 0.8], [w * 0.7, h - 6], [w * 0.3, h - 6], [12, h * 0.8], [6, h * 0.35]], FUR);
      for (const [x, y] of [[0.15, 0.3], [0.85, 0.3], [0.2, 0.6], [0.8, 0.6]] as const) p.ellipse(w * x, h * y, 14, 12, FUR_LIGHT, false);
    })
    .part('chest', 'torso', 6, 178, 120, 104, (p, w, h) => {
      p.blob([[8, 10], [w - 8, 10], [w - 4, h * 0.6], [w * 0.5, h - 4], [4, h * 0.6]], CHEST);
      p.stroke([[w * 0.5, 14], [w * 0.5, h - 12]], 3, shade(CHEST, -0.35));
      p.stroke([[12, h * 0.42], [w * 0.5, h * 0.48], [w - 12, h * 0.42]], 3, shade(CHEST, -0.35));
      for (const y of [0.62, 0.76]) p.stroke([[w * 0.3, h * y], [w * 0.7, h * y]], 2.5, shade(CHEST, -0.3));
    })
    .part('leg_front', 'leg_front', 42, 70, 64, 86, legPaint)
    .part('foot_front', 'foot_front', 52, 20, 82, 44, footPaint)
    .part('head', 'head', 0, 300, 156, 136, (p, w, h) => {
      const pts: [number, number][] = [];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const r = i % 2 === 0 ? 1 : 0.88;
        pts.push([w / 2 + Math.cos(a) * (w / 2 - 6) * r, h / 2 + Math.sin(a) * (h / 2 - 6) * r]);
      }
      p.blob(pts, FUR);
    })
    .part('face', 'head', 10, 288, 96, 86, (p, w, h) => {
      p.blob([[w * 0.1, h * 0.2], [w * 0.9, h * 0.2], [w - 4, h * 0.65], [w * 0.5, h - 4], [4, h * 0.65]], SKIN);
      p.stroke([[w * 0.18, h * 0.26], [w * 0.45, h * 0.34]], 5, OUT);
      p.stroke([[w * 0.82, h * 0.26], [w * 0.55, h * 0.34]], 5, OUT);
      p.ellipse(w * 0.32, h * 0.38, 7, 6, '#ff3b2f', OUT);
      p.ellipse(w * 0.68, h * 0.38, 7, 6, '#ff3b2f', OUT);
      p.ellipse(w * 0.42, h * 0.55, 4, 3, OUT, false);
      p.ellipse(w * 0.58, h * 0.55, 4, 3, OUT, false);
      p.rrect(w * 0.25, h * 0.66, w * 0.5, h * 0.16, 5, '#f4f0e6', OUT);
    }, { image: 'face_calm' })
    .alt('face_roar', 10, 284, 96, 96, (p, w, h) => {
      p.blob([[w * 0.1, h * 0.18], [w * 0.9, h * 0.18], [w - 4, h * 0.6], [w * 0.5, h - 4], [4, h * 0.6]], SKIN);
      p.stroke([[w * 0.16, h * 0.2], [w * 0.46, h * 0.32]], 6, OUT);
      p.stroke([[w * 0.84, h * 0.2], [w * 0.54, h * 0.32]], 6, OUT);
      p.glow(w * 0.32, h * 0.34, 14, '#ff3b2f');
      p.glow(w * 0.68, h * 0.34, 14, '#ff3b2f');
      p.ellipse(w * 0.32, h * 0.34, 7, 6, '#ffe0a0', OUT);
      p.ellipse(w * 0.68, h * 0.34, 7, 6, '#ffe0a0', OUT);
      p.rrect(w * 0.22, h * 0.56, w * 0.56, h * 0.34, 10, '#5a141a', OUT);
      for (let i = 0; i < 5; i++) {
        const x = w * (0.27 + i * 0.115);
        p.poly([[x, h * 0.57], [x + w * 0.05, h * 0.57], [x + w * 0.025, h * 0.66]], '#f4f0e6', false);
        p.poly([[x, h * 0.89], [x + w * 0.05, h * 0.89], [x + w * 0.025, h * 0.8]], '#f4f0e6', false);
      }
    })
    .part('arm_upper_front', 'arm_upper_front', 92, 192, 64, 80, furLimb(56, 44))
    .part('arm_lower_front', 'arm_lower_front', 106, 132, 56, 76, furLimb(46, 40))
    .part('banana_held', 'fist_front', 120, 160, 56, 150, bananaPaint, { hidden: true, rot: -8 })
    .part('fist_front', 'fist_front', 110, 92, 66, 62, fist)
    .anim('idle', {
      bones: {
        torso: { scale: scale([[0, 1, 1], [1, 1.02, 1.03], [2, 1, 1]]) },
        head: { rotate: rot(sway(2, 0, -3)), translate: move([[0, 0, 0], [1, 0, -3], [2, 0, 0]]) },
        arm_upper_back: { rotate: rot(sway(2, 0, -4)) },
        arm_upper_front: { rotate: rot(sway(2, 0, 4)) },
        tail: { rotate: rot(sway(2, -6, 8)) },
      },
    })
    .anim('walk', {
      bones: {
        pelvis: { translate: move([[0, 0, 0], [0.25, 0, 10], [0.5, 0, 0], [0.75, 0, 10], [1, 0, 0]]) },
        leg_front: { rotate: rot(sway(1, 22, -22)) },
        leg_back: { rotate: rot(sway(1, -22, 22)) },
        arm_upper_front: { rotate: rot(sway(1, -18, 18)) },
        arm_upper_back: { rotate: rot(sway(1, 18, -18)) },
        torso: { rotate: rot(sway(1, -3, 3)) },
        tail: { rotate: rot(sway(0.5, -8, 8)) },
      },
    })
    .anim('punch_windup', {
      bones: {
        arm_upper_front: { rotate: rot([[0, 0], [1, -45]]) },
        arm_lower_front: { rotate: rot([[0, 0], [1, 70]]) },
        fist_front: { scale: scale([[0, 1, 1], [1, 1.25, 1.25]]) },
        torso: { rotate: rot([[0, 0], [1, 8]]) },
      },
      slots: { face: { attachment: show([[0, 'face_roar']]) } },
    })
    .anim('punch', {
      bones: {
        arm_upper_front: { rotate: rot([[0, -45], [0.06, 88], [0.3, 0]]) },
        arm_lower_front: { rotate: rot([[0, 70], [0.06, 0], [0.3, 0]]) },
        fist_front: { scale: scale([[0, 1.25, 1.25], [0.06, 1.35, 1.35], [0.3, 1, 1]]) },
        torso: { rotate: rot([[0, 8], [0.06, -10], [0.3, 0]]) },
      },
      slots: { face: { attachment: show([[0, 'face_roar']]) } },
    })
    .anim('pound_air', {
      bones: {
        root: { translate: move([[0, 0, -6], [0.15, 0, -14], [0.45, 0, 120], [0.85, 0, 110], [1, 0, 0]]) },
        arm_upper_front: { rotate: rot([[0, 0], [0.4, 160], [1, 150]]) },
        arm_upper_back: { rotate: rot([[0, 0], [0.4, -160], [1, -150]]) },
        leg_front: { rotate: rot([[0, 0], [0.45, 30], [1, 10]]) },
        leg_back: { rotate: rot([[0, 0], [0.45, -30], [1, -10]]) },
      },
      slots: { face: { attachment: show([[0, 'face_roar']]) } },
    })
    .anim('pound_land', {
      bones: {
        torso: { scale: scale([[0, 1.15, 0.8], [0.35, 1, 1]]) },
        pelvis: { translate: move([[0, 0, -16], [0.35, 0, 0]]) },
        arm_upper_front: { rotate: rot([[0, 40], [0.35, 0]]) },
        arm_upper_back: { rotate: rot([[0, -40], [0.35, 0]]) },
      },
    })
    .anim('banana_draw', {
      bones: {
        arm_upper_front: { rotate: rot([[0, 0], [0.4, 170], [0.6, 175], [1.0, 60], [1.2, 0]]) },
        arm_lower_front: { rotate: rot([[0, 0], [0.4, 40], [0.6, 40], [1.2, 0]]) },
        head: { rotate: rot([[0, 0], [0.6, 12], [0.9, -10], [1.2, 0]]) },
        torso: { scale: scale([[0, 1, 1], [0.9, 1.08, 1.08], [1.2, 1, 1]]) },
      },
      slots: {
        banana_back: { attachment: show([[0, 'banana_back'], [0.55, null]]) },
        banana_held: { attachment: show([[0, null], [0.55, 'banana_held']]) },
        face: { attachment: show([[0, 'face_calm'], [0.7, 'face_roar']]) },
      },
    })
    .anim('swing_windup', {
      bones: {
        arm_upper_front: { rotate: rot([[0, 0], [1, 150]]) },
        arm_lower_front: { rotate: rot([[0, 0], [1, 20]]) },
        torso: { rotate: rot([[0, 0], [1, 12]]) },
      },
      slots: { face: { attachment: show([[0, 'face_roar']]) } },
    })
    .anim('swing', {
      bones: {
        arm_upper_front: { rotate: rot([[0, 150], [0.12, -40], [0.4, 0]]) },
        arm_lower_front: { rotate: rot([[0, 20], [0.12, 0]]) },
        torso: { rotate: rot([[0, 12], [0.12, -16], [0.4, 0]]) },
      },
      slots: { face: { attachment: show([[0, 'face_roar']]) } },
    })
    .anim('death', {
      bones: {
        root: { rotate: rot([[0, 0], [0.3, 8], [0.9, 84]]), translate: move([[0, 0, 0], [0.9, -30, 10]]) },
        arm_upper_front: { rotate: rot([[0, 0], [0.9, 120]]) },
      },
      slots: {
        ...Object.fromEntries(visible.map((s) => [s, { rgba: color([[0, 'ffffffff'], [1.2, 'ffffffff'], [1.6, 'ffffff00']]) }])),
        face: { attachment: show([[0, 'face_roar']]), rgba: color([[0, 'ffffffff'], [1.2, 'ffffffff'], [1.6, 'ffffff00']]) },
      },
    })
    .build();
}
