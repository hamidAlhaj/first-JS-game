import type { PlaceholderKind } from '../manifest';
import type { Painter } from './Painter';

/**
 * Placeholder drawings — deliberately simple, original shapes.
 * Characters face RIGHT (the game flips them). Palette order is defined per entry in manifest.ts.
 */
export type Drawer = (p: Painter, frame: number) => void;

const hero: Drawer = (p) => {
  const [o, cloak, hood, skin, goggles, scarf, legs] = [p.c(0), p.c(1), p.c(2), p.c(3), p.c(4), p.c(5), p.c(6)];
  // legs
  p.outlinedRect(o, legs, 6, 20, 2, 3);
  p.outlinedRect(o, legs, 9, 20, 2, 3);
  // cloak body
  p.outlinedRect(o, cloak, 4, 11, 8, 10);
  p.rect(hood, 4, 18, 8, 3);
  // hood
  p.outlinedRect(o, hood, 4, 2, 8, 9);
  p.rect(hood, 3, 4, 1, 6);
  // face + goggles (facing right)
  p.rect(skin, 7, 5, 5, 5);
  p.rect(goggles, 7, 6, 2, 2);
  p.rect(goggles, 10, 6, 2, 2);
  p.pixel('#fff7d6', 8, 6);
  p.pixel('#fff7d6', 11, 6);
  // scarf + trailing tail behind (left)
  p.rect(scarf, 4, 10, 9, 2);
  p.rect(scarf, 1, 11, 3, 2);
  p.rect(scarf, 0, 13, 2, 2);
};

const slime: Drawer = (p) => {
  const [o, body, shine] = [p.c(0), p.c(1), p.c(2)];
  p.outlinedEllipse(o, body, 8, 10, 6, 4);
  p.rect(body, 3, 10, 11, 4);
  p.rect(o, 2, 14, 13, 1);
  p.rect(shine, 5, 8, 2, 1);
  p.rect(o, 9, 9, 1, 2);
  p.rect(o, 12, 9, 1, 2);
};

const bat: Drawer = (p) => {
  const [o, body, eye] = [p.c(0), p.c(1), p.c(2)];
  // wings
  p.rect(o, 0, 5, 6, 5);
  p.rect(body, 1, 6, 4, 3);
  p.rect(o, 10, 5, 6, 5);
  p.rect(body, 11, 6, 4, 3);
  p.rect(o, 0, 9, 2, 2);
  p.rect(o, 14, 9, 2, 2);
  // body
  p.outlinedEllipse(o, body, 8, 8, 3, 3);
  p.pixel(eye, 9, 7);
  p.pixel(eye, 7, 7);
};

const archer: Drawer = (p) => {
  const [o, bone, wood] = [p.c(0), p.c(1), p.c(2)];
  p.outlinedEllipse(o, bone, 11, 6, 4, 4); // skull
  p.rect(o, 12, 5, 1, 2);
  p.rect(o, 14, 5, 1, 2);
  p.outlinedRect(o, bone, 9, 11, 5, 7); // ribs
  p.rect(o, 10, 13, 3, 1);
  p.rect(o, 10, 15, 3, 1);
  p.outlinedRect(o, bone, 9, 19, 1, 4);
  p.outlinedRect(o, bone, 13, 19, 1, 4);
  // bow (right side)
  p.line(wood, 18, 6, 20, 12);
  p.line(wood, 20, 12, 18, 18);
  p.line('#d9d9d9', 18, 6, 18, 18);
};

const beetle: Drawer = (p) => {
  const [o, shell, shield] = [p.c(0), p.c(1), p.c(2)];
  p.outlinedEllipse(o, shell, 10, 13, 8, 6);
  p.line(o, 10, 7, 10, 19);
  p.rect(o, 4, 19, 2, 3);
  p.rect(o, 9, 19, 2, 3);
  p.rect(o, 14, 19, 2, 3);
  // armored front plate (right)
  p.outlinedRect(o, shield, 18, 6, 4, 14);
  p.rect('#ffffff', 19, 8, 1, 4);
};

const wisp: Drawer = (p) => {
  const [o, flame, core] = [p.c(0), p.c(1), p.c(2)];
  p.outlinedEllipse(o, flame, 12, 13, 7, 7);
  p.rect(flame, 9, 3, 2, 4);
  p.rect(flame, 13, 2, 2, 5);
  p.ellipse(core, 12, 13, 4, 4);
  p.rect(o, 12, 11, 1, 2);
  p.rect(o, 15, 11, 1, 2);
};

const drone: Drawer = (p) => {
  const [o, metal, eye] = [p.c(0), p.c(1), p.c(2)];
  p.outlinedRect(o, metal, 5, 8, 14, 9);
  p.outlinedRect(o, '#5d4037', 2, 6, 4, 2);
  p.outlinedRect(o, '#5d4037', 18, 6, 4, 2);
  p.rect('#5d4037', 5, 15, 14, 2);
  p.outlinedEllipse(o, eye, 15, 12, 2, 2);
  p.pixel('#ffffff', 15, 11);
  p.line(o, 8, 17, 6, 21);
  p.line(o, 16, 17, 18, 21);
};

const boss: Drawer = (p) => {
  const [o, iron, rust, furnace, moss] = [p.c(0), p.c(1), p.c(2), p.c(3), p.c(4)];
  // legs
  p.outlinedRect(o, iron, 13, 36, 8, 11);
  p.outlinedRect(o, iron, 27, 36, 8, 11);
  // torso
  p.outlinedRect(o, iron, 9, 14, 30, 24);
  p.rect(rust, 9, 30, 30, 4);
  p.rect(rust, 11, 16, 4, 3);
  // arms with chain bands
  p.outlinedRect(o, iron, 2, 16, 6, 20);
  p.outlinedRect(o, iron, 40, 16, 6, 20);
  for (let y = 19; y < 36; y += 4) {
    p.rect('#b0b0b0', 2, y, 6, 1);
    p.rect('#b0b0b0', 40, y, 6, 1);
  }
  // mossy shoulders
  p.ellipse(moss, 8, 14, 6, 3);
  p.ellipse(moss, 40, 14, 6, 3);
  // head
  p.outlinedRect(o, iron, 17, 4, 14, 10);
  p.rect(furnace, 24, 8, 2, 2);
  p.rect(furnace, 28, 8, 2, 2);
  // chest furnace
  p.outlinedRect(o, '#1a1a1a', 18, 20, 12, 9);
  p.rect(furnace, 20, 22, 8, 5);
  p.rect('#d6ffe0', 22, 23, 4, 2);
};

const pistol: Drawer = (p) => {
  const [o, metal, grip] = [p.c(0), p.c(1), p.c(2)];
  p.outlinedRect(o, metal, 2, 1, 12, 3);
  p.outlinedRect(o, grip, 3, 4, 3, 3);
  p.pixel('#ffffff', 12, 1);
};

const sword: Drawer = (p) => {
  const [o, blade, grip] = [p.c(0), p.c(1), p.c(2)];
  p.outlinedRect(o, grip, 1, 5, 4, 2);
  p.outlinedRect(o, '#c9a227', 5, 3, 2, 6);
  p.outlinedRect(o, blade, 8, 5, 13, 2);
  p.pixel(blade, 22, 6);
  p.rect('#ffffff', 9, 5, 10, 1);
};

const bullet: Drawer = (p) => {
  const r = Math.floor(p.width / 2) - 1;
  const cx = (p.width - 1) / 2;
  p.outlinedEllipse(p.c(0), p.c(1), cx, cx, r, r);
  p.pixel(p.c(2), Math.floor(cx), Math.floor(cx));
};

const coin: Drawer = (p) => {
  p.outlinedEllipse(p.c(0), p.c(1), 3.5, 3.5, 2, 3);
  p.rect(p.c(2), 3, 2, 1, 3);
};

const energyOrb: Drawer = (p) => {
  p.outlinedEllipse(p.c(0), p.c(1), 3.5, 3.5, 2, 2);
  p.pixel(p.c(2), 3, 3);
};

const potion: Drawer = (p) => {
  const [o, liquid, glass] = [p.c(0), p.c(1), p.c(2)];
  p.outlinedRect(o, glass, 3, 1, 2, 2);
  p.outlinedRect(o, liquid, 2, 3, 4, 4);
  p.pixel('#ffffff', 3, 4);
};

const chest: Drawer = (p, frame) => {
  const [o, wood, gold] = [p.c(0), p.c(1), p.c(2)];
  const open = frame === 1;
  p.outlinedRect(o, wood, 2, 8, 12, 7);
  if (open) {
    p.outlinedRect(o, '#3b2412', 2, 3, 12, 4);
    p.rect(gold, 4, 7, 8, 2);
  } else {
    p.outlinedRect(o, wood, 2, 4, 12, 4);
    p.rect(o, 2, 8, 12, 1);
  }
  p.outlinedRect(o, gold, 7, 7, 2, 3);
};

const lightning: Drawer = (p, frame) => {
  const [glow, core, spark] = [p.c(0), p.c(1), p.c(2)];
  const shift = frame * 2;
  let y = 8;
  for (let x = 0; x < p.width; x += 4) {
    const ny = 8 + (((x + shift) / 4) % 2 === 0 ? -4 : 4) * (x % 8 === 0 ? 1 : 0.5);
    p.line(glow, x, y + 1, x + 4, ny + 1);
    p.line(core, x, y, x + 4, ny);
    y = ny;
  }
  p.pixel(spark, (shift * 3) % p.width, 3);
  p.pixel(spark, (shift * 5 + 9) % p.width, 13);
};

type TileStyle = 'crypt' | 'ice' | 'forge';

/**
 * Tileset: one 16x16 tile per frame — floor, floorAlt, wall, wallTop, hazard, barrier.
 * Palette: [floor, floorAlt, wall, wallTop, hazard, barrier, accent, hazardDark].
 * Style per level (GAME_DESIGN palettes): crypt = grey stone + green moss,
 * ice = icy blue + white frost, forge = dark red stone + orange lava cracks.
 */
function tilesetDrawer(style: TileStyle): Drawer {
  return (p, frame) => {
    const base = p.c(frame);
    const accent = p.c(6);
    const hazardDark = p.c(7);
    const s = p.width;
    p.rect(base, 0, 0, s, s);
    switch (frame) {
      case 0:
      case 1: // floor: stone seams
        p.rect('rgba(0,0,0,0.18)', 0, 0, s, 1);
        p.rect('rgba(0,0,0,0.18)', 0, 0, 1, s);
        p.rect('rgba(255,255,255,0.06)', 1, 1, s - 1, 1);
        if (frame === 1) {
          if (style === 'crypt') {
            // moss tufts
            p.rect(accent, 3, 10, 4, 2);
            p.rect(accent, 4, 9, 2, 1);
            p.rect(accent, 10, 4, 3, 2);
          } else if (style === 'ice') {
            // frost glints
            p.rect(accent, 4, 5, 3, 1);
            p.rect(accent, 5, 4, 1, 3);
            p.rect(accent, 11, 11, 2, 1);
          } else {
            // glowing cracks
            p.line(accent, 2, 4, 6, 8);
            p.line(accent, 6, 8, 5, 12);
            p.line(accent, 6, 8, 11, 9);
          }
        }
        break;
      case 2: // wall: bricks
        for (let row = 0; row < 4; row++) {
          p.rect('rgba(0,0,0,0.35)', 0, row * 4 + 3, s, 1);
          const off = row % 2 === 0 ? 0 : 4;
          for (let x = off; x < s; x += 8) p.rect('rgba(0,0,0,0.35)', x, row * 4, 1, 3);
        }
        if (style === 'crypt') p.rect(accent, 0, 15, 5, 1); // moss creeping on the bricks
        if (style === 'ice') p.rect(accent, 0, 0, s, 1); // snow on the ledge
        break;
      case 3: // wall top
        p.rect('rgba(255,255,255,0.15)', 0, 0, s, 2);
        p.rect('rgba(0,0,0,0.35)', 0, s - 2, s, 2);
        break;
      case 4: // hazard: moss (unused) / ice sheet / lava
        if (style === 'ice') {
          p.rect('rgba(255,255,255,0.55)', 2, 3, 6, 1);
          p.rect('rgba(255,255,255,0.55)', 3, 4, 2, 1);
          p.rect('rgba(255,255,255,0.4)', 9, 10, 5, 1);
          p.rect(hazardDark, 0, s - 1, s, 1);
        } else if (style === 'forge') {
          // molten: dark crust islands on bright lava
          p.rect(hazardDark, 1, 2, 5, 3);
          p.rect(hazardDark, 9, 7, 5, 4);
          p.rect(hazardDark, 3, 11, 3, 3);
          p.rect('#ffe08a', 7, 3, 2, 1);
          p.rect('#ffe08a', 12, 13, 2, 1);
        } else {
          p.rect('rgba(255,255,255,0.25)', 3, 3, 4, 2);
          p.rect('rgba(0,0,0,0.2)', 6, 12, 3, 1);
        }
        break;
      case 5: // barrier (closed door)
        p.rect('rgba(0,0,0,0.4)', 0, 0, s, s);
        for (let x = 2; x < s; x += 4) p.rect(base, x, 1, 2, s - 2);
        break;
    }
  };
}

const iconSkill: Drawer = (p) => {
  const [o, core, glow] = [p.c(0), p.c(1), p.c(2)];
  const bolt: readonly (readonly [number, number])[] = [
    [18, 3], [9, 17], [15, 17], [12, 29], [24, 13], [17, 13], [21, 3],
  ];
  // thick outlined lightning bolt
  for (let i = 0; i < bolt.length - 1; i++) {
    const a = bolt[i];
    const b = bolt[i + 1];
    if (!a || !b) continue;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) p.line(o, a[0] + dx, a[1] + dy, b[0] + dx, b[1] + dy);
  }
  for (let i = 0; i < bolt.length - 1; i++) {
    const a = bolt[i];
    const b = bolt[i + 1];
    if (!a || !b) continue;
    p.line(glow, a[0], a[1], b[0], b[1]);
  }
  p.rect(core, 14, 10, 4, 6);
  p.rect(core, 13, 16, 6, 2);
  p.rect(core, 13, 18, 3, 6);
};

const iconSwap: Drawer = (p) => {
  const [o, arrow] = [p.c(0), p.c(1)];
  p.outlinedRect(o, arrow, 6, 10, 16, 3);
  p.outlinedRect(o, arrow, 20, 7, 2, 9);
  p.outlinedRect(o, arrow, 22, 9, 2, 5);
  p.outlinedRect(o, arrow, 10, 19, 16, 3);
  p.outlinedRect(o, arrow, 10, 16, 2, 9);
  p.outlinedRect(o, arrow, 8, 18, 2, 5);
};

const joystickBase: Drawer = (p) => {
  const c = (p.width - 1) / 2;
  p.ellipse('rgba(0,0,0,0.35)', c, c, c, c);
  p.ring('rgba(255,255,255,0.55)', c, c, Math.floor(c), 2);
};

const joystickThumb: Drawer = (p) => {
  const c = (p.width - 1) / 2;
  p.ellipse('rgba(255,255,255,0.75)', c, c, c, c);
  p.ring('rgba(0,0,0,0.4)', c, c, Math.floor(c), 1);
};

/** Fallback only: the real Pyre Fiend art is loaded from file. Drawn at 48×48 (2× scale). */
const pyreFiend: Drawer = (p) => {
  const [o, body, flame, flameDark, eye, leg] = [p.c(0), p.c(1), p.c(2), p.c(3), p.c(4), p.c(5)];
  const k = p.width / 24;
  const r = (c: string, x: number, y: number, w: number, h: number): void => p.rect(c, x * k, y * k, w * k, h * k);
  r(flameDark, 3, 3, 18, 11); // mane
  r(flame, 5, 1, 3, 6);
  r(flame, 11, 0, 2, 6);
  r(flame, 16, 1, 3, 6);
  r(o, 5, 5, 14, 12);
  r(body, 6, 6, 12, 10); // body
  r(eye, 8, 8, 2, 2);
  r(eye, 11, 8, 2, 2);
  r(eye, 14, 8, 2, 2);
  r(o, 8, 11, 8, 2); // teeth
  r(leg, 4, 16, 3, 6); // three legs
  r(leg, 11, 17, 2, 6);
  r(leg, 17, 16, 3, 6);
};

const arrow: Drawer = (p) => {
  const [o, shaft, tip] = [p.c(0), p.c(1), p.c(2)];
  p.rect(o, 0, 1, 10, 2);
  p.rect(shaft, 0, 1, 8, 1);
  p.rect(tip, 7, 0, 3, 4); // bright head (points right; the game rotates it)
  p.pixel(o, 0, 0);
  p.pixel(o, 0, 3);
};

const portal: Drawer = (p) => {
  const [dark, mid, light, core] = [p.c(0), p.c(1), p.c(2), p.c(3)];
  const c = (p.width - 1) / 2;
  p.ellipse(dark, c, c, 11, 11);
  p.ring(mid, c, c, 11, 2);
  // spiral arms (rotation makes them swirl)
  for (let i = 0; i < 3; i++) {
    const a0 = (i / 3) * Math.PI * 2;
    for (let t = 0; t < 1; t += 0.08) {
      const a = a0 + t * 3.2;
      const r = 2 + t * 8;
      p.pixel(t > 0.5 ? mid : light, Math.round(c + Math.cos(a) * r), Math.round(c + Math.sin(a) * r));
    }
  }
  p.ellipse(core, c, c, 1.5, 1.5);
};

export const DRAWERS: Record<PlaceholderKind, Drawer> = {
  portal,
  pyreFiend,
  arrow,
  hero,
  slime,
  bat,
  archer,
  beetle,
  wisp,
  drone,
  boss,
  pistol,
  sword,
  bullet,
  coin,
  energyOrb,
  potion,
  chest,
  lightning,
  tilesetCrypt: tilesetDrawer('crypt'),
  tilesetIce: tilesetDrawer('ice'),
  tilesetForge: tilesetDrawer('forge'),
  iconSkill,
  iconSwap,
  joystickBase,
  joystickThumb,
};
