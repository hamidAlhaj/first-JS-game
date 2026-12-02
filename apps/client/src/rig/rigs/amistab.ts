import type { HdPainter } from '../HdPainter';
import { RigBuilder, color, move, rot, scale, show, sway } from '../RigBuilder';
import type { PartPaint, RigDef } from '../RigBuilder';

/**
 * Amistab, the Pharaoh of Africa (docs/ART_PIPELINE_2D.md §6.9b) — original design in a sharp
 * anime / mecha style (direction from the owner's reference: angular gold plates over a dark teal
 * under-suit, glowing cyan lines and visor, a crescent khopesh-scythe, a violet orb of power).
 *  - `amistab_human`: his human form — a sorcerer-king in light golden armor, Alaa's size.
 *  - `amistab_armor`: the GOLDEN ARMOR — a giant Egyptian war-mech, the biggest thing in the game:
 *    nemes helmet with a glowing visor, pyramid chest with the ANKH CORE (opens: `core_open`),
 *    scarab shoulders, khopesh arm blade, orb cannon.
 * Master px, feet at (0,0), facing right, y up.
 */
const OUT = '#0a0806';
const GOLD = '#f0b82a';
const GOLD_LIGHT = '#ffe07a';
const GOLD_DARK = '#9a6a10';
const TEAL = '#0f3a40';
const TEAL_LIGHT = '#1d5a60';
const CYAN = '#38f0ff';
const VIOLET = '#9a4aff';

/** An angular gold plate (polygon) with a cyan inlay line and a hard rim light. */
function plate(p: HdPainter, pts: readonly (readonly [number, number])[], col = GOLD, inlay?: readonly (readonly [number, number])[]): void {
  p.poly(pts, col, OUT);
  const top = pts.slice(0, 2);
  if (top.length === 2) p.stroke(top.map(([x, y]) => [x, y + 3] as const), 3, GOLD_LIGHT, false);
  if (inlay) {
    p.stroke(inlay, 7, 'rgba(56,240,255,0.35)', false);
    p.stroke(inlay, 3, CYAN, false);
  }
}

/** Crescent scythe-khopesh blade: white edge with a cyan glow, curving forward from the grip. */
function crescent(p: HdPainter, cx: number, cy: number, r: number, thick: number): void {
  const c = p.ctx;
  c.save();
  c.beginPath();
  c.arc(cx, cy, r, Math.PI * 0.95, Math.PI * 2.25);
  c.arc(cx + thick * 0.45, cy - thick * 0.25, r - thick, Math.PI * 2.25, Math.PI * 0.95, true);
  c.closePath();
  const g = c.createLinearGradient(cx - r, cy, cx + r, cy);
  g.addColorStop(0, '#f6f8ff');
  g.addColorStop(0.7, '#d8e4f0');
  g.addColorStop(1, CYAN);
  c.fillStyle = g;
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = OUT;
  c.stroke();
  c.restore();
  p.ctx.save();
  p.ctx.beginPath();
  p.ctx.arc(cx + thick * 0.45, cy - thick * 0.25, r - thick + 3, Math.PI * 1.05, Math.PI * 2.15);
  p.ctx.lineWidth = 3;
  p.ctx.strokeStyle = CYAN;
  p.ctx.shadowColor = CYAN;
  p.ctx.shadowBlur = 12;
  p.ctx.stroke();
  p.ctx.restore();
}

function orb(p: HdPainter, cx: number, cy: number, r: number): void {
  p.glow(cx, cy, r * 2, VIOLET, 0.7);
  p.ellipse(cx, cy, r, r, VIOLET, '#2a0a50');
  p.ellipse(cx, cy, r * 0.55, r * 0.55, '#d8a8ff', false);
  p.shine(cx - r * 0.3, cy - r * 0.3, r * 0.2, r * 0.15, 0.9);
}

// ------------------------------------------------------------------ human form (Alaa's size)

export function buildAmistabHumanRig(): RigDef {
  const limb =
    (col: string): PartPaint =>
    (p, w, h) => {
      p.limb(w / 2, 6, w / 2, h - 6, w - 6, w - 8, TEAL);
      plate(p, [[3, 6], [w - 3, 4], [w - 4, h * 0.6], [4, h * 0.62]], col, [[w / 2, 10], [w / 2, h * 0.5]]);
    };
  const all = ['orb', 'arm_upper_back', 'arm_lower_back', 'hand_back', 'cape', 'thigh_back', 'shin_back', 'foot_back', 'pelvis', 'thigh_front', 'shin_front', 'foot_front', 'kilt', 'torso', 'collar', 'neck', 'head', 'visor', 'arm_upper_front', 'arm_lower_front', 'hand_front', 'scythe'];
  return new RigBuilder('amistab_human')
    .bone('pelvis', 'root', 0, 72)
    .bone('torso', 'pelvis', 0, 80)
    .bone('neck', 'torso', 2, 138)
    .bone('head', 'neck', 2, 146)
    .bone('arm_upper_back', 'torso', -14, 130)
    .bone('arm_lower_back', 'arm_upper_back', -15, 102)
    .bone('hand_back', 'arm_lower_back', -15, 76)
    .bone('arm_upper_front', 'torso', 14, 128)
    .bone('arm_lower_front', 'arm_upper_front', 15, 100)
    .bone('hand_front', 'arm_lower_front', 16, 74)
    .bone('thigh_back', 'pelvis', -9, 68)
    .bone('shin_back', 'thigh_back', -9, 38)
    .bone('foot_back', 'shin_back', -9, 8)
    .bone('thigh_front', 'pelvis', 9, 66)
    .bone('shin_front', 'thigh_front', 9, 36)
    .bone('foot_front', 'shin_front', 9, 6)
    .part('orb', 'hand_back', -22, 70, 44, 44, (p, w, h) => orb(p, w / 2, h / 2, w * 0.28))
    .part('arm_upper_back', 'arm_upper_back', -15, 116, 18, 34, limb(GOLD_DARK))
    .part('arm_lower_back', 'arm_lower_back', -15, 89, 16, 32, limb(GOLD_DARK))
    .part('hand_back', 'hand_back', -15, 72, 15, 15, (p, w, h) => p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, TEAL))
    .part('cape', 'torso', -14, 92, 40, 100, (p, w, h) => {
      p.poly([[w * 0.6, 4], [w - 4, 6], [w * 0.7, h - 4], [4, h - 10]], TEAL, OUT);
      p.stroke([[w * 0.75, 10], [w * 0.5, h - 12]], 2, CYAN, false);
    })
    .part('thigh_back', 'thigh_back', -9, 53, 20, 38, limb(GOLD_DARK))
    .part('shin_back', 'shin_back', -9, 22, 20, 38, limb(GOLD_DARK))
    .part('foot_back', 'foot_back', -5, 5, 28, 12, (p, w, h) => plate(p, [[2, h - 2], [4, 2], [w - 8, 2], [w - 2, h - 2]], GOLD_DARK))
    .part('pelvis', 'pelvis', 0, 72, 44, 22, (p, w, h) => plate(p, [[3, 3], [w - 3, 3], [w - 5, h - 3], [5, h - 3]], GOLD))
    .part('thigh_front', 'thigh_front', 9, 51, 20, 38, limb(GOLD))
    .part('shin_front', 'shin_front', 9, 20, 20, 38, limb(GOLD))
    .part('foot_front', 'foot_front', 13, 3, 28, 12, (p, w, h) => plate(p, [[2, h - 2], [4, 2], [w - 8, 2], [w - 2, h - 2]], GOLD))
    .part('kilt', 'pelvis', 2, 52, 52, 40, (p, w, h) => {
      p.poly([[4, 4], [w - 4, 4], [w - 2, h - 6], [w / 2, h - 2], [2, h - 6]], '#3a1a5a', OUT); // violet shendyt
      plate(p, [[w * 0.36, 4], [w * 0.64, 4], [w * 0.6, h - 4], [w * 0.4, h - 4]], GOLD, [[w / 2, 8], [w / 2, h - 10]]);
    })
    .part('torso', 'torso', 0, 110, 52, 62, (p, w, h) => {
      p.poly([[4, 6], [w - 4, 6], [w - 10, h - 4], [10, h - 4]], TEAL, OUT);
      plate(p, [[6, 6], [w - 6, 6], [w * 0.7, h * 0.65], [w * 0.3, h * 0.65]], GOLD, [[w * 0.3, h * 0.2], [w * 0.5, h * 0.5], [w * 0.7, h * 0.2]]);
      p.glow(w / 2, h * 0.32, 8, CYAN, 0.8);
      p.ellipse(w / 2, h * 0.32, 4, 4, CYAN, OUT);
      p.rrect(8, h - 14, w - 16, 9, 2, GOLD);
    })
    .part('collar', 'torso', 2, 134, 54, 20, (p, w, h) => {
      for (let i = 0; i < 3; i++) p.stroke([[4 + i * 2, 4 + i * 4], [w / 2, h - 3 - i * 3], [w - 4 - i * 2, 4 + i * 4]], 4, i === 1 ? CYAN : GOLD, false);
    })
    .part('neck', 'neck', 2, 142, 16, 16, (p, w, h) => p.rrect(3, 2, w - 6, h - 4, 5, TEAL))
    .part('head', 'head', 4, 172, 66, 74, (p, w, h) => {
      // nemes war-helmet: striped lappets, angular faceplate, crest
      plate(p, [[w * 0.12, h * 0.95], [w * 0.15, h * 0.35], [w * 0.5, h * 0.1], [w * 0.85, h * 0.3], [w * 0.95, h * 0.95]], GOLD);
      for (let i = 0; i < 4; i++) p.stroke([[w * 0.16, h * (0.45 + i * 0.12)], [w * 0.35, h * (0.48 + i * 0.12)]], 3, TEAL_LIGHT, false);
      plate(p, [[w * 0.42, h * 0.38], [w * 0.92, h * 0.36], [w * 0.94, h * 0.75], [w * 0.7, h * 0.92], [w * 0.45, h * 0.78]], GOLD_LIGHT);
      p.poly([[w * 0.45, h * 0.12], [w * 0.55, -2 + 4], [w * 0.62, h * 0.14]], CYAN, OUT); // crest gem
      p.stroke([[w * 0.68, h * 0.82], [w * 0.86, h * 0.8]], 2.5, OUT, false);
    })
    .part('visor', 'head', 16, 176, 40, 18, (p, w, h) => {
      // glowing cyan eyes in the mask
      p.glow(w / 2, h / 2, w / 2, CYAN, 0.7);
      p.poly([[2, h * 0.55], [w * 0.4, h * 0.25], [w * 0.42, h * 0.7]], CYAN, OUT);
      p.poly([[w * 0.55, h * 0.3], [w - 2, h * 0.2], [w * 0.95, h * 0.62], [w * 0.58, h * 0.72]], CYAN, OUT);
    })
    .part('arm_upper_front', 'arm_upper_front', 15, 114, 18, 34, limb(GOLD))
    .part('arm_lower_front', 'arm_lower_front', 15, 87, 16, 32, limb(GOLD))
    .part('hand_front', 'hand_front', 16, 70, 16, 16, (p, w, h) => p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, TEAL))
    .part('scythe', 'hand_front', 18, 98, 64, 170, (p, w, h) => {
      p.limb(w * 0.4, h * 0.18, w * 0.4, h - 6, 7, 7, '#1a1410');
      p.rrect(w * 0.4 - 6, h * 0.55, 12, 10, 3, GOLD);
      crescent(p, w * 0.52, h * 0.2, 26, 13);
    })
    .anim('idle', {
      bones: { torso: { scale: scale([[0, 1, 1], [0.9, 1.012, 1.03], [1.8, 1, 1]]) }, head: { rotate: rot(sway(1.8, 0, 2)) }, arm_upper_back: { rotate: rot(sway(1.8, 0, -5)) } },
      slots: { visor: { rgba: color([[0, 'ffffffff'], [0.9, 'ffffff90'], [1.8, 'ffffffff']]) }, orb: { rgba: color([[0, 'ffffffff'], [0.9, 'ffffffb0'], [1.8, 'ffffffff']]) } },
    })
    .anim('walk', {
      bones: {
        pelvis: { translate: move([[0, 0, 0], [0.18, 0, 4], [0.36, 0, 0], [0.54, 0, 4], [0.72, 0, 0]]) },
        thigh_front: { rotate: rot(sway(0.72, 26, -22)) },
        shin_front: { rotate: rot([[0, -6], [0.18, -34], [0.36, -4], [0.54, -10], [0.72, -6]]) },
        thigh_back: { rotate: rot(sway(0.72, -22, 26)) },
        shin_back: { rotate: rot([[0, -4], [0.18, -10], [0.36, -6], [0.54, -34], [0.72, -4]]) },
        arm_upper_back: { rotate: rot(sway(0.72, -18, 18)) },
        cape: { rotate: rot(sway(0.72, 4, -6)) },
      },
    })
    .anim('windup', {
      bones: { arm_upper_front: { rotate: rot([[0, 0], [1, 150]]) }, arm_lower_front: { rotate: rot([[0, 0], [1, 30]]) }, torso: { rotate: rot([[0, 0], [1, 10]]) } },
      slots: { visor: { rgba: color([[0, 'ffffffff'], [1, 'ffffffff']]) } },
    })
    .anim('attack', {
      bones: { arm_upper_front: { rotate: rot([[0, 150], [0.08, -50], [0.3, 0]]) }, arm_lower_front: { rotate: rot([[0, 30], [0.08, -10], [0.3, 0]]) }, torso: { rotate: rot([[0, 10], [0.08, -14], [0.3, 0]]) } },
    })
    .anim('cast', {
      bones: { arm_upper_back: { rotate: rot([[0, 0], [1, -150]]) }, arm_lower_back: { rotate: rot([[0, 0], [1, -20]]) }, head: { rotate: rot([[0, 0], [1, 6]]) } },
      slots: { orb: { rgba: color([[0, 'ffffffff'], [1, 'ffffffff']]) } },
    })
    // the hand that stops the crowd (level 11) and the laugh before the choice
    .anim('raise', { bones: { arm_upper_back: { rotate: rot([[0, 0], [0.3, -170]]) }, arm_lower_back: { rotate: rot([[0, 0], [0.3, -10]]) } } })
    .anim('laugh', { bones: { torso: { rotate: rot([[0, 0], [0.15, -8], [0.3, 0], [0.45, -8], [0.6, 0]]) }, head: { rotate: rot([[0, 0], [0.15, 14], [0.3, 4], [0.45, 14], [0.6, 4]]) } } })
    .anim('death', {
      bones: {
        pelvis: { translate: move([[0, 0, 0], [0.5, 0, -32]]) },
        thigh_front: { rotate: rot([[0, 0], [0.5, 70]]) },
        shin_front: { rotate: rot([[0, 0], [0.5, -100]]) },
        thigh_back: { rotate: rot([[0, 0], [0.5, 50]]) },
        shin_back: { rotate: rot([[0, 0], [0.5, -90]]) },
        torso: { rotate: rot([[0, 0], [0.5, 12], [1.2, -70]]) },
      },
      slots: Object.fromEntries(all.map((n) => [n, { rgba: color([[1.2, 'ffffffff'], [2, 'ffffff00']]) }])),
    })
    .build();
}

// ------------------------------------------------------------------ the GOLDEN ARMOR (war-mech)

export function buildAmistabArmorRig(): RigDef {
  const all = ['aura', 'cannon', 'arm_back', 'forearm_back', 'shoulder_back', 'tasset_back', 'thigh_back', 'shin_back', 'foot_back', 'pelvis', 'loincloth', 'thigh_front', 'shin_front', 'foot_front', 'torso', 'core', 'head', 'visor', 'shoulder_front', 'arm_front', 'forearm_front', 'blade', 'tasset_front'];
  const armPlate =
    (col: string, glowLine = true): PartPaint =>
    (p, w, h) => {
      p.limb(w / 2, 8, w / 2, h - 8, w - 14, w - 18, TEAL);
      plate(p, [[4, 10], [w - 4, 6], [w - 8, h - 10], [8, h - 6]], col, glowLine ? [[w / 2, 18], [w / 2, h - 22]] : undefined);
    };
  const legPlate =
    (col: string): PartPaint =>
    (p, w, h) => {
      p.limb(w / 2, 8, w / 2, h - 8, w - 16, w - 20, TEAL);
      plate(p, [[4, 8], [w - 4, 8], [w - 10, h - 8], [10, h - 8]], col, [[w * 0.3, h * 0.3], [w / 2, h * 0.55], [w * 0.7, h * 0.3]]);
      p.glow(w / 2, h * 0.7, 10, CYAN, 0.8);
      p.ellipse(w / 2, h * 0.7, 6, 6, CYAN, OUT);
    };
  return new RigBuilder('amistab_armor')
    .bone('pelvis', 'root', 0, 210)
    .bone('torso', 'pelvis', 0, 230)
    .bone('head', 'torso', 6, 430)
    .bone('shoulder_back', 'torso', -78, 390)
    .bone('arm_back', 'shoulder_back', -84, 380)
    .bone('forearm_back', 'arm_back', -88, 300)
    .bone('cannon', 'forearm_back', -90, 222)
    .bone('shoulder_front', 'torso', 84, 386)
    .bone('arm_front', 'shoulder_front', 90, 376)
    .bone('forearm_front', 'arm_front', 94, 296)
    .bone('blade', 'forearm_front', 98, 220)
    .bone('thigh_back', 'pelvis', -36, 200)
    .bone('shin_back', 'thigh_back', -38, 118)
    .bone('foot_back', 'shin_back', -40, 30)
    .bone('thigh_front', 'pelvis', 36, 196)
    .bone('shin_front', 'thigh_front', 38, 114)
    .bone('foot_front', 'shin_front', 40, 26)
    // ---- a dark aura of power behind the armor (it should feel like the final boss)
    .part('aura', 'torso', 0, 300, 420, 520, (p, w, h) => {
      p.glow(w / 2, h * 0.45, w * 0.5, '#3a0a6a', 0.75);
      p.glow(w / 2, h * 0.3, w * 0.3, VIOLET, 0.35);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        p.stroke([[w / 2 + Math.cos(a) * w * 0.28, h * 0.45 + Math.sin(a) * h * 0.3], [w / 2 + Math.cos(a) * w * 0.46, h * 0.45 + Math.sin(a) * h * 0.44]], 3, 'rgba(56,240,255,0.35)', false);
      }
    })
    .part('cannon', 'cannon', -92, 200, 110, 110, (p, w, h) => {
      plate(p, [[w * 0.2, h * 0.1], [w * 0.8, h * 0.1], [w * 0.9, h * 0.5], [w * 0.5, h * 0.95], [w * 0.1, h * 0.5]], GOLD_DARK);
      orb(p, w / 2, h * 0.45, w * 0.24);
    })
    .part('arm_back', 'arm_back', -86, 340, 54, 100, armPlate(GOLD_DARK))
    .part('forearm_back', 'forearm_back', -89, 262, 56, 96, armPlate(GOLD_DARK))
    .part('shoulder_back', 'shoulder_back', -84, 398, 110, 90, (p, w, h) => plate(p, [[8, h * 0.7], [w * 0.2, 6], [w * 0.8, 6], [w - 8, h * 0.7], [w / 2, h - 4]], GOLD_DARK))
    .part('tasset_back', 'pelvis', -40, 170, 70, 110, (p, w, h) => plate(p, [[6, 4], [w - 6, 4], [w * 0.7, h - 4], [w * 0.2, h * 0.8]], GOLD_DARK))
    .part('thigh_back', 'thigh_back', -37, 160, 66, 100, legPlate(GOLD_DARK))
    .part('shin_back', 'shin_back', -39, 74, 70, 104, legPlate(GOLD_DARK))
    .part('foot_back', 'foot_back', -30, 18, 100, 40, (p, w, h) => plate(p, [[4, h - 4], [12, 6], [w * 0.7, 4], [w - 4, h - 4]], GOLD_DARK))
    // ---- body
    .part('pelvis', 'pelvis', 0, 208, 130, 60, (p, w, h) => plate(p, [[6, 6], [w - 6, 6], [w - 14, h - 6], [14, h - 6]], GOLD, [[20, h / 2], [w - 20, h / 2]]))
    .part('loincloth', 'pelvis', 4, 140, 70, 130, (p, w, h) => {
      p.poly([[6, 4], [w - 6, 4], [w * 0.62, h - 4], [w * 0.38, h - 4]], TEAL, OUT);
      p.stroke([[w * 0.5, 10], [w * 0.5, h - 14]], 8, 'rgba(56,240,255,0.3)', false);
      p.stroke([[w * 0.5, 10], [w * 0.5, h - 14]], 3, CYAN, false);
      p.poly([[w * 0.3, h * 0.7], [w * 0.5, h * 0.95], [w * 0.7, h * 0.7]], CYAN, OUT);
    })
    .part('thigh_front', 'thigh_front', 37, 156, 70, 100, legPlate(GOLD))
    .part('shin_front', 'shin_front', 39, 70, 74, 104, legPlate(GOLD))
    .part('foot_front', 'foot_front', 50, 14, 104, 40, (p, w, h) => plate(p, [[4, h - 4], [12, 6], [w * 0.7, 4], [w - 4, h - 4]], GOLD))
    .part('torso', 'torso', 0, 330, 200, 210, (p, w, h) => {
      // pyramid chest over a teal frame
      p.poly([[10, 20], [w - 10, 20], [w - 30, h - 8], [30, h - 8]], TEAL, OUT);
      plate(p, [[w / 2, 6], [w - 8, h * 0.78], [8, h * 0.78]], GOLD, [[w * 0.2, h * 0.7], [w / 2, h * 0.12], [w * 0.8, h * 0.7]]);
      for (let i = 1; i < 4; i++) p.stroke([[w * (0.5 - i * 0.09), h * (0.2 + i * 0.15)], [w * (0.5 + i * 0.09), h * (0.2 + i * 0.15)]], 3, GOLD_DARK, false);
      plate(p, [[30, h * 0.8], [w - 30, h * 0.8], [w - 36, h - 8], [36, h - 8]], GOLD_DARK, [[46, h * 0.88], [w - 46, h * 0.88]]);
    })
    // the ANKH CORE: closed plate / open glowing ankh (level 15: only it takes damage)
    .part('core', 'torso', 0, 330, 70, 90, (p, w, h) => {
      plate(p, [[w * 0.2, 6], [w * 0.8, 6], [w - 6, h * 0.5], [w * 0.5, h - 6], [6, h * 0.5]], GOLD_DARK);
      p.stroke([[w * 0.5, 14], [w * 0.5, h - 16]], 3, OUT, false);
    }, { image: 'core_closed' })
    .alt('core_open', 0, 330, 70, 90, (p, w, h) => {
      p.glow(w / 2, h / 2, w * 0.7, CYAN, 0.9);
      const c = p.ctx;
      c.save();
      c.beginPath();
      c.ellipse(w / 2, h * 0.3, 12, 15, 0, 0, Math.PI * 2);
      c.lineWidth = 12;
      c.strokeStyle = OUT;
      c.stroke();
      c.lineWidth = 7;
      c.strokeStyle = '#eaffff';
      c.stroke();
      c.restore();
      p.limb(w / 2, h * 0.45, w / 2, h - 8, 9, 9, '#eaffff');
      p.limb(w * 0.22, h * 0.5, w * 0.78, h * 0.5, 9, 9, '#eaffff');
    })
    .part('head', 'head', 8, 470, 130, 120, (p, w, h) => {
      // nemes helmet (striped lappets), angular face mask, uraeus crest
      plate(p, [[w * 0.06, h - 4], [w * 0.14, h * 0.3], [w * 0.5, 6], [w * 0.86, h * 0.3], [w * 0.94, h - 4]], GOLD);
      for (let i = 0; i < 5; i++) {
        p.stroke([[w * 0.1, h * (0.42 + i * 0.11)], [w * 0.28, h * (0.44 + i * 0.11)]], 5, TEAL_LIGHT, false);
        p.stroke([[w * 0.72, h * (0.44 + i * 0.11)], [w * 0.9, h * (0.42 + i * 0.11)]], 5, TEAL_LIGHT, false);
      }
      plate(p, [[w * 0.28, h * 0.3], [w * 0.72, h * 0.3], [w * 0.74, h * 0.78], [w * 0.5, h - 6], [w * 0.26, h * 0.78]], GOLD_LIGHT);
      p.poly([[w * 0.3, h * 0.44], [w * 0.7, h * 0.44], [w * 0.66, h * 0.58], [w * 0.34, h * 0.58]], '#05141a', OUT); // visor slot
      p.stroke([[w * 0.5, h * 0.62], [w * 0.5, h * 0.88]], 4, GOLD_DARK, false);
      p.glow(w / 2, h * 0.08, 14, CYAN, 0.8);
      p.poly([[w * 0.44, h * 0.16], [w * 0.5, -4 + 6], [w * 0.56, h * 0.16]], '#38a060', OUT);
    })
    .part('visor', 'head', 8, 467, 60, 20, (p, w, h) => {
      p.glow(w / 2, h / 2, w * 0.6, CYAN, 0.8);
      p.poly([[3, h * 0.3], [w * 0.45, h * 0.2], [w * 0.42, h * 0.8], [6, h * 0.7]], CYAN, false);
      p.poly([[w * 0.55, h * 0.2], [w - 3, h * 0.3], [w - 6, h * 0.7], [w * 0.58, h * 0.8]], CYAN, false);
    })
    // ---- front side
    .part('shoulder_front', 'shoulder_front', 88, 394, 120, 96, (p, w, h) => {
      // scarab pauldron
      plate(p, [[8, h * 0.72], [w * 0.2, 6], [w * 0.8, 6], [w - 8, h * 0.72], [w / 2, h - 4]], GOLD, [[w * 0.5, 12], [w * 0.5, h - 18]]);
      p.ellipse(w / 2, h * 0.42, 14, 14, CYAN, OUT);
      p.glow(w / 2, h * 0.42, 22, CYAN, 0.6);
    })
    .part('arm_front', 'arm_front', 92, 336, 56, 100, armPlate(GOLD))
    .part('forearm_front', 'forearm_front', 96, 258, 60, 100, armPlate(GOLD))
    .part('blade', 'blade', 130, 210, 200, 200, (p, w, h) => {
      p.rrect(w * 0.12, h * 0.48, 40, 26, 6, GOLD);
      crescent(p, w * 0.5, h * 0.52, w * 0.4, w * 0.16);
    })
    .part('tasset_front', 'pelvis', 40, 166, 74, 112, (p, w, h) => plate(p, [[6, 4], [w - 6, 4], [w * 0.8, h * 0.8], [w * 0.3, h - 4]], GOLD, [[w * 0.3, 14], [w * 0.6, h * 0.7]]))
    .anim('idle', {
      bones: {
        torso: { scale: scale([[0, 1, 1], [1.2, 1.01, 1.02], [2.4, 1, 1]]) },
        head: { rotate: rot(sway(2.4, 0, 2)) },
        arm_back: { rotate: rot(sway(2.4, 0, -4)) },
        arm_front: { rotate: rot(sway(2.4, 0, 4)) },
      },
      slots: { visor: { rgba: color([[0, 'ffffffff'], [1.2, 'ffffff80'], [2.4, 'ffffffff']]) }, aura: { rgba: color([[0, 'ffffffc0'], [1.2, 'ffffff70'], [2.4, 'ffffffc0']]) } },
    })
    .anim('walk', {
      bones: {
        pelvis: { translate: move([[0, 0, 0], [0.35, 0, 10], [0.7, 0, 0], [1.05, 0, 10], [1.4, 0, 0]]) },
        thigh_front: { rotate: rot(sway(1.4, 18, -16)) },
        shin_front: { rotate: rot([[0, -4], [0.35, -22], [0.7, -2], [1.05, -8], [1.4, -4]]) },
        thigh_back: { rotate: rot(sway(1.4, -16, 18)) },
        shin_back: { rotate: rot([[0, -2], [0.35, -8], [0.7, -4], [1.05, -22], [1.4, -2]]) },
        torso: { rotate: rot(sway(1.4, -2, 2)) },
        arm_back: { rotate: rot(sway(1.4, -10, 10)) },
      },
    })
    .anim('windup', {
      bones: { arm_front: { rotate: rot([[0, 0], [1, 140]]) }, forearm_front: { rotate: rot([[0, 0], [1, 30]]) }, torso: { rotate: rot([[0, 0], [1, 8]]) }, pelvis: { translate: move([[0, 0, 0], [1, -8, -14]]) } },
      slots: { visor: { rgba: color([[0, 'ffffffff'], [1, 'ffffffff']]) } },
    })
    .anim('attack', {
      bones: { arm_front: { rotate: rot([[0, 140], [0.1, -50], [0.4, 0]]) }, forearm_front: { rotate: rot([[0, 30], [0.1, -10], [0.4, 0]]) }, torso: { rotate: rot([[0, 8], [0.1, -10], [0.4, 0]]) }, pelvis: { translate: move([[0, -8, -14], [0.1, 14, 0], [0.4, 0, 0]]) } },
    })
    .anim('slam_windup', {
      bones: {
        arm_front: { rotate: rot([[0, 0], [1, 170]]) },
        arm_back: { rotate: rot([[0, 0], [1, -170]]) },
        torso: { rotate: rot([[0, 0], [1, -6]]) },
        pelvis: { translate: move([[0, 0, 0], [1, 0, 20]]) },
      },
    })
    .anim('slam', {
      bones: {
        arm_front: { rotate: rot([[0, 170], [0.1, -20], [0.5, 0]]) },
        arm_back: { rotate: rot([[0, -170], [0.1, 20], [0.5, 0]]) },
        torso: { rotate: rot([[0, -6], [0.1, 14], [0.5, 0]]) },
        pelvis: { translate: move([[0, 0, 20], [0.1, 0, -28], [0.5, 0, 0]]) },
      },
    })
    .anim('cast', {
      bones: { arm_back: { rotate: rot([[0, 0], [1, -80]]) }, forearm_back: { rotate: rot([[0, 0], [1, -30]]) } },
      slots: { cannon: { rgba: color([[0, 'ffffffff'], [1, 'ffd8ffff']]) } },
    })
    .anim('core_open', { slots: { core: { attachment: show([[0, 'core_open']]) } } })
    // putting the armor on: plates slam in around him with a flash
    .anim('arm', {
      bones: { root: { scale: scale([[0, 0.3, 0.3], [0.9, 1.1, 1.1], [1.2, 1, 1]]) } },
      slots: Object.fromEntries(all.map((n) => [n, { rgba: color([[0, 'ffffff00'], [0.6, 'ffffffff']]) }])),
    })
    // level 15: the armor breaks apart
    .anim('break', {
      bones: {
        head: { translate: move([[0, 0, 0], [1, 60, 120]]), rotate: rot([[0, 0], [1, -60]]) },
        shoulder_front: { translate: move([[0, 0, 0], [1, 140, 40]]), rotate: rot([[0, 0], [1, -90]]) },
        shoulder_back: { translate: move([[0, 0, 0], [1, -140, 40]]), rotate: rot([[0, 0], [1, 90]]) },
        arm_front: { translate: move([[0, 0, 0], [1, 120, -60]]) },
        arm_back: { translate: move([[0, 0, 0], [1, -120, -60]]) },
        torso: { scale: scale([[0, 1, 1], [1, 1.2, 0.6]]) },
      },
      slots: Object.fromEntries(all.map((n) => [n, { rgba: color([[0.4, 'ffffffff'], [1.4, 'ffffff00']]) }])),
    })
    .build();
}
