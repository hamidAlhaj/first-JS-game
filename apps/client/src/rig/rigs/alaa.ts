import { HdPainter } from '../HdPainter';
import { RigBuilder, move, rot, scale, sway } from '../RigBuilder';
import type { PartPaint, RigDef } from '../RigBuilder';

/**
 * Alaa — hooded wanderer (docs/ART_PIPELINE_2D.md §6.1). Master figure 128×192, feet at (0,0),
 * facing right, y up. Part names, parents and pivots follow the table exactly.
 */
const C = {
  cloak: '#2a9d8f',
  cloakDark: '#1f776d',
  skin: '#e9c49a',
  bronze: '#c08a3e',
  glass: '#9fe8ff',
  scarf: '#ffb703',
  boot: '#3d2c2e',
  pants: '#4a3b3f',
  belt: '#6b4423',
};

const shin: PartPaint = (p, w, h) => {
  p.limb(w / 2, 4, w / 2, h - 4, w - 6, w - 8, C.pants);
};
const thigh: PartPaint = (p, w, h) => {
  p.limb(w / 2, 5, w / 2, h - 4, w - 4, w - 7, C.pants);
};
const foot: PartPaint = (p, w, h) => {
  p.blob(
    [
      [4, h - 2],
      [2, 4],
      [w * 0.45, 1],
      [w - 4, h * 0.45],
      [w - 2, h - 2],
    ],
    C.boot,
  );
  p.stroke([[5, h - 4], [w - 4, h - 4]], 2, HdPainter.shade(C.boot, 0.3));
};
const upperArm: PartPaint = (p, w, h) => {
  p.limb(w / 2, 6, w / 2, h - 5, w - 2, w - 6, C.cloak);
};
const lowerArm: PartPaint = (p, w, h) => {
  p.limb(w / 2, 4, w / 2, h - 4, w - 4, w - 7, C.cloakDark);
  p.stroke([[3, h - 8], [w - 3, h - 8]], 3, C.bronze); // cuff
};
const hand: PartPaint = (p, w, h) => {
  p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, C.skin);
};

const scarfTail =
  (taper: number): PartPaint =>
  (p, w, h) => {
    p.blob(
      [
        [w - 2, h * 0.2],
        [w * 0.5, h * 0.12],
        [3, h * (0.5 - taper * 0.2)],
        [w * 0.5, h * 0.9],
        [w - 2, h * 0.82],
      ],
      C.scarf,
    );
    p.stroke([[w * 0.3, h * 0.45], [w - 6, h * 0.5]], 2, HdPainter.shade(C.scarf, -0.3));
  };

export function buildAlaaRig(): RigDef {
  const b = new RigBuilder('alaa')
    // bones (absolute rest-pose pivots)
    .bone('pelvis', 'root', 0, 70)
    .bone('torso', 'pelvis', 0, 78)
    .bone('neck', 'torso', 2, 132)
    .bone('head', 'neck', 4, 140)
    .bone('goggles', 'head', 14, 164)
    .bone('scarf_tail_1', 'neck', -8, 136)
    .bone('scarf_tail_2', 'scarf_tail_1', -30, 132)
    .bone('scarf_tail_3', 'scarf_tail_2', -48, 128)
    .bone('cloak_back', 'torso', -4, 126)
    .bone('cloak_front', 'torso', 6, 122)
    .bone('arm_upper_back', 'torso', -10, 124)
    .bone('arm_lower_back', 'arm_upper_back', -11, 98)
    .bone('hand_back', 'arm_lower_back', -11, 74)
    .bone('arm_upper_front', 'torso', 10, 122)
    .bone('arm_lower_front', 'arm_upper_front', 11, 96)
    .bone('hand_front', 'arm_lower_front', 12, 72)
    .bone('weapon_grip', 'hand_front', 12, 68)
    .bone('thigh_back', 'pelvis', -8, 68)
    .bone('shin_back', 'thigh_back', -8, 38)
    .bone('foot_back', 'shin_back', -8, 10)
    .bone('thigh_front', 'pelvis', 8, 66)
    .bone('shin_front', 'thigh_front', 8, 36)
    .bone('foot_front', 'shin_front', 8, 8);

  // slots, back to front
  b.part('scarf_tail_3', 'scarf_tail_3', -56, 126, 26, 14, scarfTail(1))
    .part('scarf_tail_2', 'scarf_tail_2', -40, 130, 30, 16, scarfTail(0.6))
    .part('scarf_tail_1', 'scarf_tail_1', -20, 134, 30, 18, scarfTail(0.2))
    .part('hood_back', 'head', -2, 166, 62, 60, (p, w, h) => {
      p.blob(
        [
          [w * 0.55, 3],
          [w - 4, h * 0.4],
          [w * 0.75, h - 3],
          [5, h * 0.8],
          [3, h * 0.25],
        ],
        C.cloakDark,
      );
    })
    .part('arm_upper_back', 'arm_upper_back', -11, 111, 18, 34, upperArm)
    .part('arm_lower_back', 'arm_lower_back', -11, 86, 16, 32, lowerArm)
    .part('hand_back', 'hand_back', -11, 70, 16, 16, hand)
    .part('thigh_back', 'thigh_back', -8, 53, 22, 38, thigh)
    .part('shin_back', 'shin_back', -8, 24, 20, 36, shin)
    .part('foot_back', 'foot_back', -2, 6, 30, 14, foot)
    .part('cloak_back', 'cloak_back', -8, 102, 60, 66, (p, w, h) => {
      p.blob(
        [
          [w * 0.6, 2],
          [w - 6, h * 0.35],
          [w * 0.7, h - 2],
          [w * 0.35, h - 6],
          [3, h - 2],
          [w * 0.2, h * 0.3],
        ],
        C.cloakDark,
      );
    })
    .part('pelvis', 'pelvis', 0, 70, 46, 24, (p, w, h) => {
      p.rrect(3, 3, w - 6, h - 6, 8, C.pants);
      p.rrect(3, 4, w - 6, 8, 3, C.belt);
      p.rrect(w / 2 - 5, 3, 10, 10, 2, C.bronze);
    })
    .part('thigh_front', 'thigh_front', 8, 51, 22, 38, thigh)
    .part('shin_front', 'shin_front', 8, 22, 20, 36, shin)
    .part('foot_front', 'foot_front', 14, 4, 30, 14, foot)
    .part('torso', 'torso', 0, 104, 54, 60, (p, w, h) => {
      p.blob(
        [
          [w * 0.2, 4],
          [w * 0.8, 4],
          [w - 3, h * 0.5],
          [w * 0.85, h - 3],
          [w * 0.15, h - 3],
          [3, h * 0.5],
        ],
        C.cloak,
      );
      p.stroke([[w * 0.5, 8], [w * 0.52, h - 6]], 2.5, C.cloakDark);
      p.shine(w * 0.3, h * 0.3, 7, 12, 0.25);
    })
    .part('cloak_front', 'cloak_front', 8, 100, 44, 50, (p, w, h) => {
      p.blob(
        [
          [4, 3],
          [w - 6, 4],
          [w - 3, h * 0.6],
          [w * 0.55, h - 2],
          [w * 0.3, h * 0.7],
        ],
        C.cloak,
      );
      p.stroke([[w * 0.2, h * 0.2], [w * 0.5, h * 0.85]], 2, C.cloakDark);
    })
    .part('neck', 'neck', 2, 136, 20, 20, (p, w, h) => {
      p.rrect(3, 2, w - 6, h - 4, 6, C.skin);
    })
    .part('scarf_neck', 'neck', 4, 134, 50, 22, (p, w, h) => {
      p.rrect(3, 3, w - 6, h - 6, 10, C.scarf);
      p.stroke([[8, h / 2], [w - 8, h / 2 + 1]], 2, HdPainter.shade(C.scarf, -0.25));
    })
    .part('head', 'head', 8, 164, 60, 60, (p, w, h) => {
      // hood front
      p.blob(
        [
          [w * 0.35, 3],
          [w * 0.85, 8],
          [w - 3, h * 0.45],
          [w * 0.86, h - 4],
          [w * 0.2, h - 3],
          [4, h * 0.45],
        ],
        C.cloak,
      );
      // face opening
      p.ellipse(w * 0.62, h * 0.58, w * 0.26, h * 0.28, C.skin);
      p.ellipse(w * 0.84, h * 0.62, 3, 3, HdPainter.shade(C.skin, -0.2), false); // nose tip
      p.stroke([[w * 0.62, h * 0.8], [w * 0.74, h * 0.79]], 2, '#7a4a3a'); // mouth
      p.stroke([[w * 0.2, h * 0.15], [w * 0.55, h * 0.12]], 2.5, C.cloakDark); // hood fold
    })
    .part('goggles', 'goggles', 16, 166, 40, 16, (p, w, h) => {
      p.rrect(2, h * 0.35, w - 4, h * 0.3, 3, '#3a2a20', false);
      p.ellipse(w * 0.42, h / 2, h * 0.42, h * 0.42, C.bronze);
      p.ellipse(w * 0.42, h / 2, h * 0.26, h * 0.26, C.glass, false);
      p.ellipse(w * 0.8, h / 2, h * 0.38, h * 0.38, C.bronze);
      p.ellipse(w * 0.8, h / 2, h * 0.22, h * 0.22, C.glass, false);
      p.shine(w * 0.38, h * 0.38, 2.5, 2, 0.9);
    })
    .part('arm_upper_front', 'arm_upper_front', 11, 109, 18, 34, upperArm)
    .part('arm_lower_front', 'arm_lower_front', 11, 84, 16, 32, lowerArm)
    .part('hand_front', 'hand_front', 12, 68, 18, 18, hand);

  const arms = (t: number, a: number): ReturnType<typeof rot> => rot(sway(t, a, -a));
  return b
    .anim('idle', {
      bones: {
        torso: { scale: scale([[0, 1, 1], [0.8, 1.01, 1.025], [1.6, 1, 1]]) },
        head: { rotate: rot(sway(1.6, 0, 2)) },
        arm_upper_back: { rotate: arms(1.6, 3) },
        scarf_tail_1: { rotate: rot(sway(1.6, 0, -6)) },
        scarf_tail_2: { rotate: rot(sway(1.6, 0, -8)) },
        scarf_tail_3: { rotate: rot(sway(1.6, 0, -10)) },
        cloak_back: { rotate: rot(sway(1.6, 0, -2)) },
      },
    })
    .anim('run', {
      bones: {
        pelvis: { translate: move([[0, 0, 0], [0.125, 0, 5], [0.25, 0, 0], [0.375, 0, 5], [0.5, 0, 0]]) },
        torso: { rotate: rot([[0, -8], [0.5, -8]]) },
        thigh_front: { rotate: rot(sway(0.5, 32, -30)) },
        shin_front: { rotate: rot([[0, -10], [0.125, -40], [0.25, -6], [0.375, -15], [0.5, -10]]) },
        thigh_back: { rotate: rot(sway(0.5, -30, 32)) },
        shin_back: { rotate: rot([[0, -6], [0.125, -15], [0.25, -10], [0.375, -40], [0.5, -6]]) },
        arm_upper_back: { rotate: rot(sway(0.5, -28, 26)) },
        arm_lower_back: { rotate: rot([[0, 20], [0.5, 20]]) },
        scarf_tail_1: { rotate: rot(sway(0.25, -10, -18)) },
        scarf_tail_2: { rotate: rot(sway(0.25, -8, -22)) },
        scarf_tail_3: { rotate: rot(sway(0.25, -4, -26)) },
        cloak_back: { rotate: rot(sway(0.25, -6, -12)) },
        head: { rotate: rot([[0, 4], [0.5, 4]]) },
      },
    })
    .anim('dash', {
      bones: {
        torso: { rotate: rot([[0, -22], [0.2, -22]]) },
        thigh_front: { rotate: rot([[0, 40], [0.2, 40]]) },
        thigh_back: { rotate: rot([[0, -38], [0.2, -38]]) },
        shin_back: { rotate: rot([[0, -30], [0.2, -30]]) },
        arm_upper_back: { rotate: rot([[0, -60], [0.2, -60]]) },
        scarf_tail_1: { rotate: rot([[0, -30], [0.2, -30]]) },
        scarf_tail_2: { rotate: rot([[0, -10], [0.2, -10]]) },
        cloak_back: { rotate: rot([[0, -20], [0.2, -20]]) },
      },
    })
    .anim('hit', {
      bones: {
        torso: { rotate: rot([[0, 0], [0.06, 12], [0.25, 0]]) },
        head: { rotate: rot([[0, 0], [0.06, 10], [0.25, 0]]) },
      },
    })
    .anim('death', {
      bones: {
        root: {
          rotate: rot([[0, 0], [0.15, 20], [0.5, 88], [0.9, 88]]),
          translate: move([[0, 0, 0], [0.5, -10, 6], [0.9, -10, 6]]),
        },
        head: { rotate: rot([[0, 0], [0.5, 15], [0.9, 15]]) },
        arm_upper_back: { rotate: rot([[0, 0], [0.5, 60], [0.9, 60]]) },
      },
    })
    .build();
}
