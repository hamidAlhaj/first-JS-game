import { HdPainter } from '../HdPainter';
import { RigBuilder, color, move, rot, scale, sway } from '../RigBuilder';
import type { PartPaint, RigDef } from '../RigBuilder';
import type { BoneTimelines } from '../SpineJson';

/**
 * Pyramid Palace mini-bosses and helpers (docs/ART_PIPELINE_2D.md §6.9). ORIGINAL designs based on
 * ancient Egyptian mythology (public domain); the artist's pixel sheets in
 * art-source/enemies/pyramid/ are colour/idea references only. Drawn in a sharp, cel-shaded
 * "anime" style: hard dark outlines, almond eyes with glowing irises, gold trims with rim light.
 * All 20 gods share ONE skeleton (same bones, same part names) — only the painted parts differ.
 * Master px, feet at (0,0), facing right, y up.
 */
const OUT = '#120c08';
const GOLD = '#e8b530';
const GOLD_DARK = '#a8741a';
const LAPIS = '#1f5aa8';
const TURQ = '#2fb3b0';
const LINEN = '#efe6cf';
const SKIN = '#c98a55';
const shade = HdPainter.shade;

export type HeadKind = 'human' | 'cat' | 'jackal' | 'falcon' | 'ibis' | 'croc' | 'lion' | 'setbeast' | 'cobra';
export type Crown = 'none' | 'nemes' | 'sun' | 'red' | 'plumes' | 'atef' | 'star' | 'feather' | 'horns' | 'cobras' | 'uraeus' | 'moon' | 'stars';
export type Item = 'none' | 'ankh' | 'was' | 'spear' | 'crook' | 'flail' | 'trident' | 'bow' | 'moonstaff' | 'khopesh' | 'sistrum' | 'scales' | 'feather' | 'snakestaff' | 'scroll' | 'orb';

export interface GodSpec {
  readonly id: string;
  readonly head: HeadKind;
  /** Head fur / feathers / scales (animal heads) or skin (human). */
  readonly headColor: string;
  readonly skin?: string;
  readonly eye: string;
  readonly hair?: string;
  readonly crown: Crown;
  readonly crownColor?: string;
  readonly robe: string;
  readonly trim?: string;
  /** Long dress (goddesses) or a short kilt. */
  readonly dress: boolean;
  readonly item: Item;
  readonly offhand: Item;
  readonly wings?: string;
  /** Circle of power behind (air, sand, hidden). */
  readonly aura?: string;
  /** Bandaged body (Osiris). */
  readonly wrapped?: boolean;
}

// ------------------------------------------------------------------ painting helpers

/** Sharp anime eye (3/4 view): almond white, big glowing iris, heavy upper lash + kohl wing. */
function animeEye(p: HdPainter, cx: number, cy: number, s: number, iris: string, far = false): void {
  const k = far ? 0.75 : 1;
  p.lineWidth = 2;
  p.poly([[cx - s * k, cy + s * 0.05], [cx - s * 0.2 * k, cy - s * 0.6], [cx + s * 0.95 * k, cy - s * 0.32], [cx + s * 0.7 * k, cy + s * 0.32], [cx - s * 0.1 * k, cy + s * 0.5]], '#fbf6ea', OUT);
  p.glow(cx + s * 0.15 * k, cy, s * 0.9, iris, 0.35);
  p.ellipse(cx + s * 0.15 * k, cy - s * 0.02, s * 0.42 * k, s * 0.5, iris, shade(iris, -0.6));
  p.ellipse(cx + s * 0.18 * k, cy, s * 0.16 * k, s * 0.3, OUT, false);
  p.shine(cx, cy - s * 0.22, s * 0.14, s * 0.14, 0.95);
  p.stroke([[cx - s * 1.08 * k, cy + s * 0.02], [cx - s * 0.25 * k, cy - s * 0.66], [cx + s * 1.02 * k, cy - s * 0.36]], s * 0.26, OUT, false);
  p.stroke([[cx + s * 0.98 * k, cy - s * 0.34], [cx + s * 1.55 * k, cy - s * 0.05]], s * 0.16, OUT, false);
  p.lineWidth = 4;
}

/** Glowing slit eye for animal heads (profile). */
function beastEye(p: HdPainter, cx: number, cy: number, s: number, iris: string): void {
  p.glow(cx, cy, s * 1.8, iris, 0.55);
  p.lineWidth = 2;
  p.poly([[cx - s, cy + s * 0.1], [cx - s * 0.1, cy - s * 0.55], [cx + s * 1.1, cy - s * 0.15], [cx + s * 0.2, cy + s * 0.45]], shade(iris, 0.4), OUT);
  p.ellipse(cx + s * 0.1, cy - s * 0.02, s * 0.12, s * 0.38, OUT, false);
  p.stroke([[cx + s * 1.05, cy - s * 0.15], [cx + s * 1.9, cy + s * 0.35]], s * 0.25, OUT, false); // kohl line
  p.lineWidth = 4;
}

/** Usekh broad collar: rows of gold / lapis / turquoise beads. */
function collar(p: HdPainter, w: number, h: number): void {
  const rows = [GOLD, LAPIS, GOLD, TURQ];
  rows.forEach((c, i) => {
    const r = h - 4 - i * (h / 5);
    p.ctx.save();
    p.ctx.beginPath();
    p.ctx.ellipse(w / 2, 4, w / 2 - 3 - i, r, 0, 0, Math.PI);
    p.ctx.lineWidth = h / 5 + 1;
    p.ctx.strokeStyle = c;
    p.ctx.stroke();
    p.ctx.restore();
  });
  p.stroke([[3, 4], [w / 2, h - 2], [w - 3, 4]], 2, OUT);
}

/** A gold-trimmed limb (sharp rim light on top). */
const limbPaint =
  (col: string, band?: string): PartPaint =>
  (p, w, h) => {
    p.limb(w / 2, 6, w / 2, h - 6, w - 6, w - 8, col);
    p.stroke([[w * 0.32, 8], [w * 0.32, h - 10]], 2, shade(col, 0.35));
    if (band) p.rrect(3, h * 0.62, w - 6, 6, 2, band);
  };

// ------------------------------------------------------------------ heads (60×64, facing right)

function paintHead(s: GodSpec): PartPaint {
  return (p, w, h) => {
    const c = s.headColor;
    switch (s.head) {
      case 'human':
      case 'cobra': {
        // face (3/4), sharp chin
        p.poly([[w * 0.2, h * 0.3], [w * 0.55, h * 0.12], [w * 0.86, h * 0.3], [w * 0.92, h * 0.62], [w * 0.7, h * 0.92], [w * 0.4, h * 0.88], [w * 0.2, h * 0.65]], c, shade(c, -0.6));
        p.stroke([[w * 0.88, h * 0.56], [w * 0.96, h * 0.64], [w * 0.88, h * 0.68]], 2, shade(c, -0.5)); // nose
        animeEye(p, w * 0.5, h * 0.5, 7, s.eye, true);
        animeEye(p, w * 0.76, h * 0.5, 8, s.eye);
        p.stroke([[w * 0.66, h * 0.8], [w * 0.8, h * 0.79]], 2, '#5a2a1a');
        if (s.hair) p.blob([[w * 0.14, h * 0.62], [w * 0.1, h * 0.2], [w * 0.5, h * 0.04], [w * 0.92, h * 0.2], [w * 0.84, h * 0.34], [w * 0.5, h * 0.28], [w * 0.3, h * 0.42]], s.hair, OUT);
        break;
      }
      case 'cat':
      case 'lion': {
        if (s.head === 'lion') p.blob([[w * 0.05, h * 0.9], [w * 0.02, h * 0.3], [w * 0.4, h * 0.02], [w * 0.75, h * 0.12], [w * 0.7, h * 0.95]], '#c8842a', OUT); // mane
        else {
          p.poly([[w * 0.28, h * 0.32], [w * 0.3, h * 0.0], [w * 0.5, h * 0.28]], c, OUT); // ears
          p.poly([[w * 0.55, h * 0.28], [w * 0.72, h * 0.0], [w * 0.8, h * 0.34]], c, OUT);
        }
        p.blob([[w * 0.2, h * 0.5], [w * 0.4, h * 0.22], [w * 0.75, h * 0.25], [w * 0.95, h * 0.55], [w * 0.88, h * 0.82], [w * 0.5, h * 0.92], [w * 0.25, h * 0.78]], c, OUT);
        p.ellipse(w * 0.86, h * 0.62, w * 0.12, h * 0.1, shade(c, 0.2), OUT); // muzzle
        p.poly([[w * 0.92, h * 0.55], [w * 0.98, h * 0.56], [w * 0.94, h * 0.62]], '#2a1410', false);
        beastEye(p, w * 0.64, h * 0.46, 7, s.eye);
        p.ellipse(w * 0.42, h * 0.72, 3, 4, GOLD, OUT); // earring
        break;
      }
      case 'jackal':
      case 'setbeast': {
        const set = s.head === 'setbeast';
        // tall ears (Set: square-tipped), long snout
        p.poly(set ? [[w * 0.25, h * 0.35], [w * 0.22, h * 0.02], [w * 0.36, h * 0.02], [w * 0.4, h * 0.32]] : [[w * 0.22, h * 0.38], [w * 0.3, h * 0.0], [w * 0.46, h * 0.32]], c, OUT);
        p.poly(set ? [[w * 0.42, h * 0.32], [w * 0.45, h * 0.0], [w * 0.58, h * 0.0], [w * 0.55, h * 0.3]] : [[w * 0.42, h * 0.32], [w * 0.55, h * 0.0], [w * 0.6, h * 0.34]], c, OUT);
        p.poly([[w * 0.15, h * 0.55], [w * 0.3, h * 0.3], [w * 0.6, h * 0.3], [w * 1.0, h * 0.58], [w * 0.98, h * 0.7], [w * 0.6, h * 0.72], [w * 0.4, h * 0.9], [w * 0.18, h * 0.8]], c, OUT);
        if (set) p.stroke([[w * 0.62, h * 0.4], [w * 0.85, h * 0.45], [w * 0.98, h * 0.6]], 3, shade(c, -0.4));
        p.ellipse(w * 0.97, h * 0.62, 3, 3, OUT, false);
        p.stroke([[w * 0.55, h * 0.68], [w * 0.92, h * 0.68]], 2, OUT);
        beastEye(p, w * 0.5, h * 0.45, 6, s.eye);
        break;
      }
      case 'falcon': {
        p.blob([[w * 0.15, h * 0.85], [w * 0.12, h * 0.35], [w * 0.45, h * 0.12], [w * 0.78, h * 0.3], [w * 0.8, h * 0.85]], c, OUT);
        p.poly([[w * 0.72, h * 0.36], [w * 1.0, h * 0.48], [w * 0.92, h * 0.66], [w * 0.74, h * 0.6]], '#f0c040', OUT); // hooked beak
        p.blob([[w * 0.35, h * 0.55], [w * 0.55, h * 0.45], [w * 0.7, h * 0.55], [w * 0.55, h * 0.85]], '#f4f0e6', false); // white cheek
        p.stroke([[w * 0.56, h * 0.52], [w * 0.5, h * 0.72], [w * 0.42, h * 0.84]], 3, OUT); // eye-of-falcon marking
        beastEye(p, w * 0.58, h * 0.44, 6, s.eye);
        break;
      }
      case 'ibis': {
        p.blob([[w * 0.15, h * 0.85], [w * 0.12, h * 0.35], [w * 0.45, h * 0.15], [w * 0.7, h * 0.35], [w * 0.65, h * 0.85]], c, OUT);
        p.stroke([[w * 0.62, h * 0.42], [w * 0.85, h * 0.5], [w * 0.98, h * 0.75]], 6, OUT, true); // long curved beak
        p.stroke([[w * 0.62, h * 0.42], [w * 0.85, h * 0.5], [w * 0.98, h * 0.75]], 3.5, '#2a2622', true);
        beastEye(p, w * 0.48, h * 0.42, 6, s.eye);
        break;
      }
      case 'croc': {
        p.poly([[w * 0.12, h * 0.75], [w * 0.15, h * 0.35], [w * 0.45, h * 0.25], [w * 1.0, h * 0.5], [w * 1.0, h * 0.68], [w * 0.45, h * 0.78], [w * 0.3, h * 0.92]], c, OUT);
        for (let i = 0; i < 6; i++) p.poly([[w * (0.5 + i * 0.08), h * 0.62], [w * (0.54 + i * 0.08), h * 0.7], [w * (0.58 + i * 0.08), h * 0.62]], '#fbf6ea', false); // teeth
        p.stroke([[w * 0.45, h * 0.62], [w * 0.98, h * 0.6]], 2, OUT);
        for (let i = 0; i < 3; i++) p.ellipse(w * (0.3 + i * 0.12), h * 0.36, 3, 2, shade(c, -0.25), false); // scutes
        beastEye(p, w * 0.42, h * 0.38, 6, s.eye);
        break;
      }
    }
  };
}

/** Back hair / nemes cloth behind the head (drawn behind the neck). */
function paintHairBack(s: GodSpec): PartPaint {
  return (p, w, h) => {
    if (s.crown === 'nemes') {
      p.poly([[w * 0.1, 4], [w * 0.9, 4], [w - 2, h - 2], [2, h - 2]], GOLD, OUT);
      for (let i = 1; i < 6; i++) p.stroke([[w * 0.1, (h / 6) * i], [w * 0.9, (h / 6) * i]], 3, LAPIS);
      return;
    }
    if (s.hair) p.poly([[w * 0.2, 4], [w * 0.85, 4], [w * 0.92, h - 4], [w * 0.1, h - 4]], s.hair, OUT);
  };
}

function paintCrown(s: GodSpec): PartPaint {
  return (p, w, h) => {
    const cc = s.crownColor ?? GOLD;
    switch (s.crown) {
      case 'nemes':
        p.poly([[w * 0.12, h - 4], [w * 0.2, h * 0.35], [w * 0.8, h * 0.35], [w * 0.92, h - 4]], GOLD, OUT);
        for (let i = 0; i < 3; i++) p.stroke([[w * 0.2, h * (0.5 + i * 0.15)], [w * 0.85, h * (0.5 + i * 0.15)]], 3, LAPIS);
        p.blob([[w * 0.78, h * 0.5], [w * 0.86, h * 0.2], [w * 0.92, h * 0.5]], cc, OUT); // uraeus
        break;
      case 'sun':
        p.glow(w / 2, h * 0.45, w * 0.55, '#ff6a2a', 0.5);
        p.ellipse(w / 2, h * 0.45, w * 0.3, w * 0.3, cc === GOLD ? '#ff4a1a' : cc, OUT);
        p.shine(w * 0.42, h * 0.35, 5, 3, 0.6);
        p.blob([[w * 0.5, h - 3], [w * 0.56, h * 0.72], [w * 0.62, h - 3]], GOLD, OUT);
        break;
      case 'red':
        p.poly([[w * 0.2, h - 3], [w * 0.2, h * 0.35], [w * 0.55, h * 0.35], [w * 0.62, h * 0.1], [w * 0.78, h * 0.1], [w * 0.8, h - 3]], '#c8282a', OUT);
        p.stroke([[w * 0.7, h * 0.35], [w * 0.92, h * 0.12]], 3, GOLD);
        break;
      case 'plumes':
        p.poly([[w * 0.3, h - 3], [w * 0.36, 2], [w * 0.5, h - 3]], cc, OUT);
        p.poly([[w * 0.5, h - 3], [w * 0.62, 2], [w * 0.72, h - 3]], cc, OUT);
        p.rrect(w * 0.22, h * 0.82, w * 0.56, h * 0.16, 3, GOLD);
        break;
      case 'atef':
        p.blob([[w * 0.32, h - 3], [w * 0.38, h * 0.15], [w * 0.5, 3], [w * 0.62, h * 0.15], [w * 0.68, h - 3]], LINEN, OUT);
        p.poly([[w * 0.18, h - 3], [w * 0.22, h * 0.2], [w * 0.32, h - 3]], '#f4f0e6', OUT);
        p.poly([[w * 0.68, h - 3], [w * 0.78, h * 0.2], [w * 0.82, h - 3]], '#f4f0e6', OUT);
        break;
      case 'star':
        star(p, w / 2, h * 0.4, w * 0.3, cc);
        p.stroke([[w / 2, h * 0.6], [w / 2, h - 3]], 4, GOLD);
        break;
      case 'stars':
        p.rrect(w * 0.15, h * 0.7, w * 0.7, h * 0.2, 4, LAPIS);
        for (const x of [0.25, 0.5, 0.75]) star(p, w * x, h * 0.42, w * 0.12, '#fff2a0');
        break;
      case 'feather':
        p.blob([[w * 0.45, h - 3], [w * 0.38, h * 0.4], [w * 0.52, 3], [w * 0.62, h * 0.45], [w * 0.55, h - 3]], '#f4f0e6', OUT);
        p.stroke([[w * 0.5, h - 3], [w * 0.52, h * 0.12]], 2, '#b0a890');
        p.rrect(w * 0.2, h * 0.84, w * 0.6, h * 0.14, 3, GOLD);
        break;
      case 'horns':
        p.stroke([[w * 0.15, h * 0.85], [w * 0.05, h * 0.4], [w * 0.3, h * 0.15]], 7, OUT);
        p.stroke([[w * 0.85, h * 0.85], [w * 0.95, h * 0.4], [w * 0.7, h * 0.15]], 7, OUT);
        p.stroke([[w * 0.15, h * 0.85], [w * 0.05, h * 0.4], [w * 0.3, h * 0.15]], 4, '#f4f0e6');
        p.stroke([[w * 0.85, h * 0.85], [w * 0.95, h * 0.4], [w * 0.7, h * 0.15]], 4, '#f4f0e6');
        if (s.crownColor) {
          p.glow(w / 2, h * 0.45, w * 0.3, s.crownColor, 0.6);
          p.ellipse(w / 2, h * 0.45, w * 0.2, w * 0.2, s.crownColor, OUT);
        }
        break;
      case 'cobras':
        for (const x of [0.2, 0.5, 0.8]) {
          p.stroke([[w * x, h - 3], [w * x - 4, h * 0.55], [w * x + 3, h * 0.3]], 6, OUT);
          p.stroke([[w * x, h - 3], [w * x - 4, h * 0.55], [w * x + 3, h * 0.3]], 3.5, '#3c8a3a');
          p.ellipse(w * x + 3, h * 0.24, 5, 4, '#3c8a3a', OUT);
        }
        break;
      case 'uraeus':
        p.rrect(w * 0.15, h * 0.72, w * 0.7, h * 0.18, 4, GOLD);
        p.stroke([[w * 0.7, h * 0.75], [w * 0.68, h * 0.4], [w * 0.76, h * 0.22]], 6, OUT);
        p.stroke([[w * 0.7, h * 0.75], [w * 0.68, h * 0.4], [w * 0.76, h * 0.22]], 3.5, cc === GOLD ? '#3c8a3a' : cc);
        p.ellipse(w * 0.77, h * 0.18, 5, 4, cc === GOLD ? '#3c8a3a' : cc, OUT);
        break;
      case 'moon':
        p.ellipse(w / 2, h * 0.4, w * 0.3, w * 0.3, '#e8eef8', OUT);
        p.ellipse(w * 0.58, h * 0.34, w * 0.24, w * 0.24, s.robe, false);
        break;
      default:
        break;
    }
  };
}

function star(p: HdPainter, cx: number, cy: number, r: number, col: string): void {
  const pts: [number, number][] = [];
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 7;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  p.glow(cx, cy, r * 1.6, col, 0.5);
  p.poly(pts, col, OUT);
}

/** Held items, drawn vertically: grip near the image's lower middle (the hand), tip at the top. */
export function paintItem(item: Item, accent: string): PartPaint {
  return (p, w, h) => {
    const cx = w / 2;
    const pole = (top: number, bottom: number, col = GOLD_DARK): void => {
      p.limb(cx, top, cx, bottom, 6, 6, col);
    };
    switch (item) {
      case 'ankh':
        pole(h * 0.32, h - 4);
        p.limb(cx - 16, h * 0.36, cx + 16, h * 0.36, 7, 7, GOLD);
        p.ctx.save();
        p.ctx.beginPath();
        p.ctx.ellipse(cx, h * 0.18, 10, 14, 0, 0, Math.PI * 2);
        p.ctx.lineWidth = 9;
        p.ctx.strokeStyle = OUT;
        p.ctx.stroke();
        p.ctx.lineWidth = 5;
        p.ctx.strokeStyle = GOLD;
        p.ctx.stroke();
        p.ctx.restore();
        break;
      case 'was':
        pole(h * 0.08, h - 8);
        p.poly([[cx - 2, h * 0.04], [cx + 14, h * 0.0], [cx + 10, h * 0.08], [cx + 2, h * 0.1]], GOLD, OUT);
        p.poly([[cx - 8, h - 2], [cx, h - 14], [cx + 8, h - 2], [cx, h - 8]], GOLD, OUT);
        break;
      case 'spear':
        pole(h * 0.16, h - 4);
        p.poly([[cx, 2], [cx + 8, h * 0.18], [cx, h * 0.22], [cx - 8, h * 0.18]], '#d8dde6', OUT);
        break;
      case 'trident':
        pole(h * 0.2, h - 4);
        for (const dx of [-12, 0, 12]) p.limb(cx + dx, 4, cx + dx, h * 0.22, 5, 5, '#5a9a90');
        p.limb(cx - 12, h * 0.22, cx + 12, h * 0.22, 5, 5, '#5a9a90');
        break;
      case 'crook':
        pole(h * 0.18, h - 4);
        p.stroke([[cx, h * 0.2], [cx, h * 0.08], [cx + 10, 4], [cx + 18, h * 0.08], [cx + 16, h * 0.16]], 8, OUT);
        p.stroke([[cx, h * 0.2], [cx, h * 0.08], [cx + 10, 4], [cx + 18, h * 0.08], [cx + 16, h * 0.16]], 5, '#d8dde6');
        for (let i = 0; i < 4; i++) p.stroke([[cx - 3, h * (0.3 + i * 0.15)], [cx + 3, h * (0.36 + i * 0.15)]], 3, LAPIS);
        break;
      case 'flail':
        pole(h * 0.45, h - 4);
        for (const dx of [-8, 0, 8]) p.stroke([[cx, h * 0.45], [cx + dx, h * 0.2], [cx + dx * 1.4, h * 0.05]], 4, GOLD);
        break;
      case 'bow':
        p.stroke([[cx - 2, 4], [cx + 14, h * 0.5], [cx - 2, h - 4]], 7, OUT);
        p.stroke([[cx - 2, 4], [cx + 14, h * 0.5], [cx - 2, h - 4]], 4, '#8a5a2a');
        p.stroke([[cx - 2, 4], [cx - 2, h - 4]], 1.5, '#f4f0e6', false);
        break;
      case 'moonstaff':
        pole(h * 0.22, h - 4);
        p.ctx.save();
        p.ctx.beginPath();
        p.ctx.arc(cx, h * 0.12, 13, Math.PI * 0.1, Math.PI * 0.9, true);
        p.ctx.lineWidth = 8;
        p.ctx.strokeStyle = OUT;
        p.ctx.stroke();
        p.ctx.lineWidth = 5;
        p.ctx.strokeStyle = '#e8eef8';
        p.ctx.stroke();
        p.ctx.restore();
        p.glow(cx, h * 0.12, 16, accent, 0.5);
        break;
      case 'khopesh':
        p.limb(cx, h * 0.62, cx, h - 4, 7, 7, '#3a2a1a');
        p.ctx.save();
        p.ctx.beginPath();
        p.ctx.moveTo(cx - 3, h * 0.64);
        p.ctx.lineTo(cx - 3, h * 0.34);
        p.ctx.quadraticCurveTo(cx - 2, h * 0.02, cx + 18, h * 0.08);
        p.ctx.quadraticCurveTo(cx + 6, h * 0.18, cx + 5, h * 0.36);
        p.ctx.lineTo(cx + 4, h * 0.64);
        p.ctx.closePath();
        p.ctx.fillStyle = '#d8dde6';
        p.ctx.fill();
        p.ctx.lineWidth = 3;
        p.ctx.strokeStyle = OUT;
        p.ctx.stroke();
        p.ctx.restore();
        p.stroke([[cx + 2, h * 0.36], [cx + 4, h * 0.12], [cx + 14, h * 0.09]], 2, accent);
        break;
      case 'sistrum':
        pole(h * 0.45, h - 4);
        p.ctx.save();
        p.ctx.beginPath();
        p.ctx.ellipse(cx, h * 0.26, 11, h * 0.2, 0, 0, Math.PI * 2);
        p.ctx.lineWidth = 8;
        p.ctx.strokeStyle = OUT;
        p.ctx.stroke();
        p.ctx.lineWidth = 5;
        p.ctx.strokeStyle = GOLD;
        p.ctx.stroke();
        p.ctx.restore();
        for (let i = 0; i < 3; i++) p.stroke([[cx - 10, h * (0.18 + i * 0.08)], [cx + 10, h * (0.18 + i * 0.08)]], 2, GOLD_DARK);
        break;
      case 'scales':
        pole(h * 0.15, h - 4);
        p.limb(cx - 18, h * 0.15, cx + 18, h * 0.15, 5, 5, GOLD);
        for (const dx of [-18, 18]) {
          p.stroke([[cx + dx, h * 0.15], [cx + dx - 7, h * 0.32]], 1.5, GOLD_DARK);
          p.stroke([[cx + dx, h * 0.15], [cx + dx + 7, h * 0.32]], 1.5, GOLD_DARK);
          p.ellipse(cx + dx, h * 0.33, 9, 3, GOLD, OUT);
        }
        break;
      case 'feather':
        p.blob([[cx, h - 4], [cx - 9, h * 0.5], [cx + 2, 4], [cx + 10, h * 0.45]], '#f4f0e6', OUT);
        p.stroke([[cx, h - 4], [cx + 2, h * 0.1]], 2, '#b0a890');
        break;
      case 'snakestaff':
        pole(h * 0.2, h - 4, '#3a5a2a');
        p.stroke([[cx, h * 0.85], [cx - 8, h * 0.65], [cx + 8, h * 0.45], [cx - 6, h * 0.28], [cx + 4, h * 0.1]], 7, OUT);
        p.stroke([[cx, h * 0.85], [cx - 8, h * 0.65], [cx + 8, h * 0.45], [cx - 6, h * 0.28], [cx + 4, h * 0.1]], 4, '#4ea83a');
        p.ellipse(cx + 5, h * 0.07, 7, 5, '#4ea83a', OUT);
        p.ellipse(cx + 7, h * 0.06, 1.5, 1.5, '#ff3a2a', false);
        break;
      case 'scroll':
        p.rrect(cx - 12, h * 0.3, 24, h * 0.5, 4, LINEN);
        for (let i = 0; i < 4; i++) p.stroke([[cx - 6, h * (0.4 + i * 0.09)], [cx + 6, h * (0.4 + i * 0.09)]], 2, '#a83a2a');
        p.limb(cx - 14, h * 0.3, cx + 14, h * 0.3, 6, 6, '#8a5a2a');
        p.limb(cx - 14, h * 0.8, cx + 14, h * 0.8, 6, 6, '#8a5a2a');
        break;
      case 'orb':
        p.glow(cx, h / 2, w * 0.6, accent, 0.7);
        p.ellipse(cx, h / 2, w * 0.3, w * 0.3, accent, shade(accent, -0.6));
        p.shine(cx - 4, h / 2 - 4, 4, 3, 0.8);
        break;
      default:
        break;
    }
  };
}

function paintWing(col: string): PartPaint {
  return (p, w, h) => {
    // layered feathers fanning out from the shoulder (bottom-right of the image)
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.95 + i * 0.09);
      const len = w * (0.95 - i * 0.07);
      const x0 = w - 8;
      const y0 = h * 0.25;
      p.leaf(x0, y0, x0 + Math.cos(a) * len, y0 - Math.sin(a) * len * 0.75 + h * 0.4, 18 - i, i % 2 ? col : shade(col, 0.2));
    }
    p.blob([[w - 4, h * 0.15], [w * 0.4, h * 0.05], [w * 0.15, h * 0.3], [w * 0.55, h * 0.45], [w - 4, h * 0.4]], GOLD, OUT);
    for (let i = 0; i < 3; i++) p.stroke([[w * (0.3 + i * 0.2), h * 0.15], [w * (0.35 + i * 0.2), h * 0.38]], 2, LAPIS);
  };
}

// ------------------------------------------------------------------ the shared god skeleton

const BODY_ANIMS = (rb: RigBuilder, s: GodSpec, all: string[]): RigBuilder => {
  const fly = s.wings !== undefined;
  const wingFlap: Record<string, BoneTimelines> = fly ? { wing_back: { rotate: rot(sway(0.6, -12, 18)) }, wing_front: { rotate: rot(sway(0.6, 12, -18)) } } : {};
  return rb
    .anim('idle', {
      bones: {
        torso: { scale: scale([[0, 1, 1], [0.9, 1.012, 1.03], [1.8, 1, 1]]) },
        head: { rotate: rot(sway(1.8, 0, 3)) },
        arm_upper_back: { rotate: rot(sway(1.8, 0, -4)) },
        arm_upper_front: { rotate: rot(sway(1.8, 0, 4)) },
        aura: { rotate: rot([[0, 0], [1.8, -360]], 'linear') },
        ...wingFlap,
      },
      slots: { aura: { rgba: color([[0, 'ffffffb0'], [0.9, 'ffffff60'], [1.8, 'ffffffb0']]) } },
    })
    .anim('walk', {
      bones: {
        pelvis: { translate: move([[0, 0, 0], [0.2, 0, 4], [0.4, 0, 0], [0.6, 0, 4], [0.8, 0, 0]]) },
        thigh_front: { rotate: rot(sway(0.8, 22, -20)) },
        shin_front: { rotate: rot([[0, -6], [0.2, -30], [0.4, -4], [0.6, -10], [0.8, -6]]) },
        thigh_back: { rotate: rot(sway(0.8, -20, 22)) },
        shin_back: { rotate: rot([[0, -4], [0.2, -10], [0.4, -6], [0.6, -30], [0.8, -4]]) },
        arm_upper_back: { rotate: rot(sway(0.8, -16, 16)) },
        arm_upper_front: { rotate: rot(sway(0.8, 10, -10)) },
        aura: { rotate: rot([[0, 0], [0.8, -180]], 'linear') },
        ...wingFlap,
      },
    })
    // telegraph: the weapon arm draws back, the body leans in, eyes and item glow
    .anim('windup', {
      bones: {
        arm_upper_front: { rotate: rot([[0, 0], [1, 150]]) },
        arm_lower_front: { rotate: rot([[0, 0], [1, 30]]) },
        torso: { rotate: rot([[0, 0], [1, 10]]) },
        pelvis: { translate: move([[0, 0, 0], [1, -4, -6]]) },
        ...wingFlap,
      },
      slots: { glow: { rgba: color([[0, 'ffffff00'], [1, 'ffffffff']]) } },
    })
    .anim('attack', {
      bones: {
        arm_upper_front: { rotate: rot([[0, 150], [0.08, -40], [0.3, 0]]) },
        arm_lower_front: { rotate: rot([[0, 30], [0.08, -10], [0.3, 0]]) },
        torso: { rotate: rot([[0, 10], [0.08, -14], [0.3, 0]]) },
        pelvis: { translate: move([[0, -4, -6], [0.08, 8, 0], [0.3, 0, 0]]) },
      },
      slots: { glow: { rgba: color([[0, 'ffffffff'], [0.3, 'ffffff00']]) } },
    })
    // spells: both arms up, the item raised, a glow over the head
    .anim('cast', {
      bones: {
        arm_upper_front: { rotate: rot([[0, 0], [1, 160]]) },
        arm_upper_back: { rotate: rot([[0, 0], [1, -160]]) },
        head: { rotate: rot([[0, 0], [1, 8]]) },
        torso: { scale: scale([[0, 1, 1], [1, 0.98, 1.04]]) },
        ...wingFlap,
      },
      slots: { glow: { rgba: color([[0, 'ffffff00'], [1, 'ffffffff']]) } },
    })
    .anim('death', {
      bones: {
        pelvis: { translate: move([[0, 0, 0], [0.4, 0, -30]]) },
        thigh_front: { rotate: rot([[0, 0], [0.4, 70]]) },
        shin_front: { rotate: rot([[0, 0], [0.4, -100]]) },
        thigh_back: { rotate: rot([[0, 0], [0.4, 50]]) },
        shin_back: { rotate: rot([[0, 0], [0.4, -90]]) },
        torso: { rotate: rot([[0, 0], [0.4, 10], [0.9, -70]]) },
        head: { rotate: rot([[0, 0], [0.4, -25]]) },
      },
      slots: Object.fromEntries(all.map((n) => [n, { rgba: color([[0.7, 'ffffffff'], [1.3, 'ffffff00']]) }])),
    });
};

/** One god / goddess / king on the shared skeleton. */
export function buildGodRig(s: GodSpec): RigDef {
  const skin = s.skin ?? SKIN;
  const trim = s.trim ?? GOLD;
  const robe = s.robe;
  const wrapped = s.wrapped === true;
  const limbCol = wrapped ? LINEN : skin;
  const legCol = s.dress ? robe : limbCol;
  const all = ['aura', 'wing_back', 'item_back', 'arm_upper_back', 'arm_lower_back', 'hand_back', 'hair_back', 'thigh_back', 'shin_back', 'foot_back', 'pelvis', 'thigh_front', 'shin_front', 'foot_front', 'skirt', 'torso', 'collar', 'neck', 'head', 'crown', 'glow', 'arm_upper_front', 'arm_lower_front', 'hand_front', 'item_front', 'wing_front'];
  const rb = new RigBuilder(s.id)
    .bone('aura', 'root', 0, 110)
    .bone('pelvis', 'root', 0, 74)
    .bone('torso', 'pelvis', 0, 82)
    .bone('wing_back', 'torso', -14, 132)
    .bone('wing_front', 'torso', -6, 132)
    .bone('neck', 'torso', 2, 140)
    .bone('head', 'neck', 2, 148)
    .bone('arm_upper_back', 'torso', -14, 132)
    .bone('arm_lower_back', 'arm_upper_back', -15, 104)
    .bone('hand_back', 'arm_lower_back', -15, 78)
    .bone('arm_upper_front', 'torso', 14, 130)
    .bone('arm_lower_front', 'arm_upper_front', 15, 102)
    .bone('hand_front', 'arm_lower_front', 16, 76)
    .bone('thigh_back', 'pelvis', -9, 70)
    .bone('shin_back', 'thigh_back', -9, 40)
    .bone('foot_back', 'shin_back', -9, 10)
    .bone('thigh_front', 'pelvis', 9, 68)
    .bone('shin_front', 'thigh_front', 9, 38)
    .bone('foot_front', 'shin_front', 9, 8)
    .part('aura', 'aura', 0, 110, 230, 230, (p, w, h) => {
      if (!s.aura) return;
      p.ctx.save();
      p.ctx.setLineDash([16, 10]);
      p.ctx.beginPath();
      p.ctx.arc(w / 2, h / 2, w / 2 - 6, 0, Math.PI * 2);
      p.ctx.lineWidth = 5;
      p.ctx.strokeStyle = s.aura;
      p.ctx.stroke();
      p.ctx.restore();
      p.glow(w / 2, h / 2, w / 2, s.aura, 0.15);
    })
    .part('wing_back', 'wing_back', -70, 150, 130, 110, s.wings ? paintWing(shade(s.wings, -0.25)) : () => undefined)
    .part('item_back', 'hand_back', -15, 92, 44, 150, paintItem(s.offhand, s.eye))
    .part('arm_upper_back', 'arm_upper_back', -15, 118, 18, 34, limbPaint(shade(limbCol, -0.2), GOLD))
    .part('arm_lower_back', 'arm_lower_back', -15, 91, 16, 32, limbPaint(shade(limbCol, -0.2), GOLD))
    .part('hand_back', 'hand_back', -15, 74, 15, 15, (p, w, h) => p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, shade(limbCol, -0.2)))
    .part('hair_back', 'head', -6, 150, 50, 60, paintHairBack(s))
    .part('thigh_back', 'thigh_back', -9, 55, 20, 38, limbPaint(shade(legCol, -0.2)))
    .part('shin_back', 'shin_back', -9, 26, 18, 36, limbPaint(shade(legCol, -0.2), s.dress ? undefined : GOLD))
    .part('foot_back', 'foot_back', -5, 6, 26, 12, (p, w, h) => p.rrect(2, 2, w - 4, h - 4, 5, GOLD_DARK))
    .part('pelvis', 'pelvis', 0, 74, 44, 22, (p, w, h) => p.rrect(3, 3, w - 6, h - 6, 6, trim))
    .part('thigh_front', 'thigh_front', 9, 53, 20, 38, limbPaint(legCol))
    .part('shin_front', 'shin_front', 9, 24, 18, 36, limbPaint(legCol, s.dress ? undefined : GOLD))
    .part('foot_front', 'foot_front', 13, 4, 26, 12, (p, w, h) => p.rrect(2, 2, w - 4, h - 4, 5, GOLD))
    .part('skirt', 'pelvis', 2, s.dress ? 44 : 58, s.dress ? 58 : 50, s.dress ? 84 : 36, (p, w, h) => {
      if (s.dress) {
        p.poly([[w * 0.22, 4], [w * 0.78, 4], [w - 3, h - 4], [3, h - 4]], robe, OUT);
        p.stroke([[w * 0.5, 8], [w * 0.5, h - 8]], 3, shade(robe, -0.3));
        p.rrect(3, h - 12, w - 6, 8, 3, trim);
      } else {
        // pleated shendyt kilt with a gold apron
        p.poly([[w * 0.1, 4], [w * 0.9, 4], [w - 3, h - 4], [3, h - 4]], wrapped ? LINEN : LINEN, OUT);
        for (let i = 1; i < 5; i++) p.stroke([[w * (0.15 + i * 0.15), 6], [w * (0.1 + i * 0.17), h - 6]], 1.5, '#c8bea4');
        p.poly([[w * 0.4, 4], [w * 0.62, 4], [w * 0.66, h - 4], [w * 0.36, h - 4]], robe, OUT);
      }
    })
    .part('torso', 'torso', 0, 112, 50, 64, (p, w, h) => {
      p.poly([[5, 6], [w - 5, 6], [w - 9, h - 4], [9, h - 4]], s.dress ? robe : skin, OUT);
      if (wrapped) for (let i = 1; i < 7; i++) p.stroke([[6, (h / 7) * i], [w - 6, (h / 7) * i - 4]], 2, '#c8bea4');
      if (!s.dress && !wrapped) p.stroke([[w * 0.5, h * 0.35], [w * 0.5, h * 0.8]], 1.5, shade(skin, -0.25)); // chest line
      p.stroke([[w - 8, 10], [w - 11, h - 8]], 3, shade(s.dress ? robe : skin, 0.35)); // rim light
      p.rrect(6, h - 14, w - 12, 9, 3, trim);
    })
    .part('collar', 'torso', 2, 136, 52, 22, (p, w, h) => collar(p, w, h))
    .part('neck', 'neck', 2, 144, 16, 16, (p, w, h) => p.rrect(3, 2, w - 6, h - 4, 5, s.head === 'human' || s.head === 'cobra' ? skin : s.headColor))
    .part('head', 'head', 6, 170, 62, 66, paintHead(s))
    .part('crown', 'head', 6, 214, 56, 48, paintCrown(s))
    .part('glow', 'head', 26, 168, 48, 48, (p, w, h) => p.glow(w / 2, h / 2, w / 2, s.eye, 0.9))
    .part('arm_upper_front', 'arm_upper_front', 15, 116, 18, 34, limbPaint(limbCol, GOLD))
    .part('arm_lower_front', 'arm_lower_front', 15, 89, 16, 32, limbPaint(limbCol, GOLD))
    .part('hand_front', 'hand_front', 16, 72, 16, 16, (p, w, h) => p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, limbCol))
    .part('item_front', 'hand_front', 16, 92, 48, 156, paintItem(s.item, s.eye))
    .part('wing_front', 'wing_front', -60, 146, 130, 110, s.wings ? paintWing(s.wings) : () => undefined, { hidden: !s.wings });
  return BODY_ANIMS(rb, s, all).build();
}

// ------------------------------------------------------------------ the twenty

export const GOD_SPECS: readonly GodSpec[] = [
  // level 10
  { id: 'bastet', head: 'cat', headColor: '#22202a', eye: '#5cff7a', crown: 'uraeus', robe: '#22408a', dress: true, item: 'sistrum', offhand: 'ankh' },
  { id: 'wepwawet', head: 'jackal', headColor: '#7a7a82', eye: '#ffd23f', crown: 'nemes', robe: '#5a5a66', dress: false, item: 'spear', offhand: 'was' },
  { id: 'shu', head: 'human', headColor: SKIN, eye: '#8fe0ff', hair: '#1a1410', crown: 'feather', robe: '#e8e2d0', dress: false, item: 'feather', offhand: 'ankh', aura: '#9fe0ff' },
  { id: 'seshat', head: 'human', headColor: SKIN, eye: '#ffd23f', hair: '#14101a', crown: 'star', robe: '#1c2448', dress: true, item: 'moonstaff', offhand: 'scroll' },
  // level 11
  { id: 'wadjet', head: 'cobra', headColor: SKIN, eye: '#7aff5a', hair: '#141014', crown: 'cobras', robe: '#2f7a3a', dress: true, item: 'snakestaff', offhand: 'ankh' },
  { id: 'anubis', head: 'jackal', headColor: '#16141a', eye: '#ffd23f', crown: 'nemes', robe: '#1a1a22', dress: false, item: 'crook', offhand: 'flail' },
  { id: 'neith', head: 'human', headColor: SKIN, eye: '#ff9a3a', hair: '#141014', crown: 'horns', robe: '#a82a2a', dress: true, item: 'bow', offhand: 'spear' },
  { id: 'hathor', head: 'human', headColor: SKIN, eye: '#ff6a9a', hair: '#141014', crown: 'horns', crownColor: '#ff4a2a', robe: '#8a2440', dress: true, item: 'sistrum', offhand: 'ankh', wings: '#c8442a' },
  // level 12
  { id: 'sobek', head: 'croc', headColor: '#3c7a3a', eye: '#ffe05a', crown: 'nemes', robe: '#1e5a50', dress: false, item: 'trident', offhand: 'ankh' },
  { id: 'thoth', head: 'ibis', headColor: '#1a1a1e', eye: '#8fe0ff', crown: 'moon', robe: '#e8e2d0', dress: false, item: 'moonstaff', offhand: 'scroll' },
  { id: 'red_king', head: 'human', headColor: SKIN, eye: '#ff5a3a', crown: 'red', robe: '#a82a2a', dress: false, item: 'khopesh', offhand: 'crook' },
  { id: 'apep_priest', head: 'human', headColor: SKIN, eye: '#b05aff', crown: 'uraeus', crownColor: '#5a3a8a', robe: '#3a1a40', dress: true, item: 'snakestaff', offhand: 'snakestaff' },
  // level 13
  { id: 'nut', head: 'human', headColor: '#3a5aa8', skin: '#3a5aa8', eye: '#fff2a0', hair: '#0e1430', crown: 'stars', robe: '#141c50', dress: true, item: 'orb', offhand: 'none', trim: '#fff2a0' },
  { id: 'maat', head: 'human', headColor: SKIN, eye: '#ffe05a', hair: '#141014', crown: 'feather', robe: '#22222a', dress: true, item: 'scales', offhand: 'feather' },
  { id: 'set', head: 'setbeast', headColor: '#a8402a', eye: '#ff3a2a', crown: 'none', robe: '#6a1a14', dress: false, item: 'khopesh', offhand: 'was', aura: '#d8a050' },
  { id: 'sekhmet', head: 'lion', headColor: '#d8a040', eye: '#ff5a2a', crown: 'sun', robe: '#a82424', dress: true, item: 'khopesh', offhand: 'ankh' },
  // level 14
  { id: 'horus', head: 'falcon', headColor: '#2a4a8a', eye: '#ffd23f', crown: 'nemes', robe: '#1a2a5a', dress: false, item: 'spear', offhand: 'ankh', wings: '#2a4a8a' },
  { id: 'ra', head: 'falcon', headColor: '#c87a2a', eye: '#ffe05a', crown: 'sun', robe: '#c85a1a', dress: false, item: 'was', offhand: 'ankh', wings: '#e08a2a' },
  { id: 'osiris', head: 'human', headColor: '#3a8a5a', skin: '#3a8a5a', eye: '#a0ffb0', crown: 'atef', robe: LINEN, dress: true, item: 'crook', offhand: 'flail', wrapped: true },
  { id: 'amun', head: 'human', headColor: '#3a6ac8', skin: '#3a6ac8', eye: '#9fe0ff', crown: 'plumes', crownColor: '#c8282a', robe: '#1a3a8a', dress: false, item: 'was', offhand: 'ankh', aura: '#9fb0ff' },
];

export const GOD_BUILDERS: Readonly<Record<string, () => RigDef>> = Object.fromEntries(GOD_SPECS.map((s) => [s.id, () => buildGodRig(s)]));

// ------------------------------------------------------------------ helpers (summons)

const smallAnims = (rb: RigBuilder, parts: string[]): RigDef =>
  rb
    .anim('idle', { bones: { body: { scale: scale([[0, 1, 1], [0.5, 1.04, 0.97], [1, 1, 1]]) } } })
    .anim('move', { bones: { body: { rotate: rot(sway(0.4, -6, 6)), translate: move([[0, 0, 0], [0.1, 0, 4], [0.2, 0, 0], [0.3, 0, 4], [0.4, 0, 0]]) } } })
    .anim('walk', { bones: { body: { rotate: rot(sway(0.8, -5, 5)), translate: move([[0, 0, 0], [0.2, 0, 3], [0.4, 0, 0], [0.6, 0, 3], [0.8, 0, 0]]) } } })
    .anim('windup', { bones: { body: { scale: scale([[0, 1, 1], [1, 1.15, 0.85]]) } } })
    .anim('hop', { bones: { root: { translate: move([[0, 0, 0], [0.5, 0, 24], [1, 0, 0]]) }, body: { scale: scale([[0, 0.85, 1.15], [1, 1, 1]]) } } })
    .anim('attack', { bones: { body: { scale: scale([[0, 1.1, 0.9], [0.1, 0.9, 1.15], [0.3, 1, 1]]) } } })
    .anim('death', { bones: { body: { scale: scale([[0, 1, 1], [0.4, 1.3, 0.2]]) } }, slots: Object.fromEntries(parts.map((n) => [n, { rgba: color([[0, 'ffffffff'], [0.4, 'ffffff00']]) }])) })
    .build();

export function buildShadowCatRig(): RigDef {
  return smallAnims(
    new RigBuilder('shadow_cat').bone('body', 'root', 0, 0).part('body', 'body', 0, 30, 80, 60, (p, w, h) => {
      p.glow(w / 2, h / 2, w / 2, '#5a3a8a', 0.4);
      p.blob([[6, h - 4], [w * 0.2, h * 0.45], [w * 0.55, h * 0.4], [w * 0.8, h * 0.2], [w - 6, h * 0.45], [w * 0.85, h - 4]], '#1a1622', OUT);
      p.poly([[w * 0.72, h * 0.25], [w * 0.75, 2], [w * 0.84, h * 0.2]], '#1a1622', OUT);
      p.poly([[w * 0.85, h * 0.24], [w * 0.92, 4], [w * 0.95, h * 0.3]], '#1a1622', OUT);
      p.stroke([[8, h * 0.6], [-2 + 6, h * 0.2]], 5, '#1a1622');
      beastEye(p, w * 0.84, h * 0.36, 5, '#5cff7a');
    }),
    ['body'],
  );
}

export function buildCobraRig(): RigDef {
  return smallAnims(
    new RigBuilder('cobra').bone('body', 'root', 0, 0).part('body', 'body', 0, 36, 60, 72, (p, w, h) => {
      p.ellipse(w * 0.45, h - 10, w * 0.4, 8, '#2f7a3a', OUT); // coil
      p.stroke([[w * 0.4, h - 12], [w * 0.5, h * 0.5], [w * 0.55, h * 0.3]], 12, OUT);
      p.stroke([[w * 0.4, h - 12], [w * 0.5, h * 0.5], [w * 0.55, h * 0.3]], 8, '#3c8a3a');
      p.blob([[w * 0.35, h * 0.32], [w * 0.55, 6], [w * 0.78, h * 0.3], [w * 0.55, h * 0.45]], '#3c8a3a', OUT); // hood
      p.ellipse(w * 0.6, h * 0.16, 5, 3, '#ffe05a', false);
    }),
    ['body'],
  );
}

const mummyRig = (id: string, shield: boolean): RigDef =>
  smallAnims(
    new RigBuilder(id).bone('body', 'root', 0, 0).part('body', 'body', 0, 46, 64, 92, (p, w, h) => {
      p.rrect(w * 0.22, h * 0.2, w * 0.56, h * 0.78, 12, LINEN, '#5a5040');
      for (let i = 0; i < 8; i++) p.stroke([[w * 0.24, h * (0.25 + i * 0.09)], [w * 0.76, h * (0.22 + i * 0.09)]], 2, '#b8ae94');
      p.ellipse(w * 0.5, h * 0.18, w * 0.24, h * 0.14, LINEN, '#5a5040');
      p.ellipse(w * 0.44, h * 0.17, 3, 2, '#ff3a2a', false);
      p.ellipse(w * 0.6, h * 0.17, 3, 2, '#ff3a2a', false);
      if (shield) {
        p.rrect(w * 0.55, h * 0.3, w * 0.42, h * 0.5, 10, '#8a5a2a', OUT);
        p.ellipse(w * 0.76, h * 0.55, 6, 6, GOLD, OUT);
      }
    }),
    ['body'],
  );

export const buildMummyRig = (): RigDef => mummyRig('mummy', false);
export const buildMummySoldierRig = (): RigDef => mummyRig('mummy_soldier', true);

export function buildScarabSwarmRig(): RigDef {
  return smallAnims(
    new RigBuilder('scarab_swarm').bone('body', 'root', 0, 0).part('body', 'body', 0, 22, 70, 44, (p, w, h) => {
      for (const [x, y] of [[0.25, 0.6], [0.55, 0.45], [0.75, 0.7], [0.4, 0.8]] as const) {
        p.ellipse(w * x, h * y, 10, 8, '#1e5a6a', OUT);
        p.stroke([[w * x, h * y - 7], [w * x, h * y + 7]], 1.5, OUT);
        p.shine(w * x - 3, h * y - 3, 3, 2, 0.6);
      }
    }),
    ['body'],
  );
}

export function buildSandDevilRig(): RigDef {
  return smallAnims(
    new RigBuilder('sand_devil').bone('body', 'root', 0, 0).part('body', 'body', 0, 46, 70, 92, (p, w, h) => {
      for (let i = 0; i < 6; i++) {
        const y = h * (0.15 + i * 0.14);
        const rx = w * (0.45 - i * 0.06);
        p.ellipse(w / 2 + (i % 2 ? 4 : -4), y, rx, 7, i % 2 ? '#d8a860' : '#c89040', '#6a4a1a');
      }
      p.ellipse(w * 0.45, h * 0.2, 3, 3, '#ff3a2a', false);
      p.ellipse(w * 0.58, h * 0.2, 3, 3, '#ff3a2a', false);
    }),
    ['body'],
  );
}

export const PYRAMID_HELPER_BUILDERS: Readonly<Record<string, () => RigDef>> = {
  shadow_cat: buildShadowCatRig,
  cobra: buildCobraRig,
  mummy: buildMummyRig,
  mummy_soldier: buildMummySoldierRig,
  scarab_swarm: buildScarabSwarmRig,
  sand_devil: buildSandDevilRig,
};
