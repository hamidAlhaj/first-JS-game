import { HdPainter } from '../../rig/HdPainter';

/**
 * TEMPORARY HD art for non-character textures (no pixels): bullets, pickups, props, weapons,
 * UI icons and the Forest tiles. Painted in master px (8 per logic unit) like the rig parts;
 * the texture itself is HD_TEXTURE_RES px per logic unit and shown at 1/HD_TEXTURE_RES.
 * Real art replaces an entry by file (manifest `useFile`), at 4 px per logic unit.
 */
export type HdKind =
  | 'orbGold'
  | 'orbMagenta'
  | 'orbRed'
  | 'leafShot'
  | 'seedShot'
  | 'orbGreen'
  | 'dustShot'
  | 'coin'
  | 'ammo'
  | 'potion'
  | 'armorPiece'
  | 'chest'
  | 'portal'
  | 'pistol'
  | 'sword'
  | 'scatterGun'
  | 'iconSkill'
  | 'iconSwap'
  | 'joyBase'
  | 'joyThumb'
  | 'tilesForest'
  | 'tilesIce'
  | 'tilesLava'
  | 'shardShot'
  | 'frostLeafShot'
  | 'arrowShot'
  | 'featherShot'
  | 'orbViolet'
  | 'orbVenom'
  | 'soundShot'
  | 'tilesPyramid';

/** (painter, frame width, frame height, frame index) in master px. */
export type HdDrawer = (p: HdPainter, w: number, h: number, frame: number) => void;

const shade = HdPainter.shade;

const orb =
  (core: string, rim: string): HdDrawer =>
  (p, w, h) => {
    p.glow(w / 2, h / 2, w / 2, rim, 0.9);
    p.ellipse(w / 2, h / 2, w * 0.3, h * 0.3, core, shade(rim, -0.4));
    p.shine(w * 0.42, h * 0.4, w * 0.08, h * 0.06, 0.9);
  };

function grassBlades(p: HdPainter, w: number, h: number, seed: number, col: string, count: number): void {
  let s = seed;
  const rnd = (): number => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < count; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const len = 6 + rnd() * 8;
    p.stroke([[x, y], [x + (rnd() - 0.5) * 6, y - len]], 2.2, col);
  }
}

export const HD_DRAWERS: Readonly<Record<HdKind, HdDrawer>> = {
  orbGold: orb('#fff6c2', '#ffd54a'),
  orbMagenta: orb('#ffe0fb', '#ff3df2'),
  orbRed: orb('#ffe0e0', '#ff2a4a'),
  orbGreen: orb('#eaffd0', '#7cff5a'),
  leafShot: (p, w, h) => {
    p.glow(w / 2, h / 2, w / 2, '#9bff6a', 0.35);
    p.lineWidth = 3;
    p.leaf(6, h / 2, w - 6, h / 2, h * 0.7, '#4fbf3a');
  },
  seedShot: (p, w, h) => {
    p.lineWidth = 3;
    p.glow(w / 2, h / 2, w / 2, '#cfff8a', 0.35);
    p.blob([[w * 0.2, h / 2], [w * 0.5, h * 0.18], [w * 0.85, h / 2], [w * 0.5, h * 0.82]], '#8a5a2a');
    p.leaf(w * 0.5, h * 0.3, w * 0.8, h * 0.08, 7, '#5fbf3a');
  },
  dustShot: (p, w, h) => {
    p.glow(w / 2, h / 2, w / 2, '#c8a070', 0.8);
    p.ellipse(w / 2, h / 2, w * 0.28, h * 0.24, '#9a7048', '#4a3018');
    p.ellipse(w * 0.4, h * 0.42, w * 0.08, h * 0.06, '#d8b890', false);
  },
  coin: (p, w, h) => {
    p.lineWidth = 3;
    p.ellipse(w / 2, h / 2, w * 0.42, h * 0.45, '#ffcc33', '#8a5a10');
    p.ellipse(w / 2, h / 2, w * 0.26, h * 0.3, '#ffe27a', false);
    p.stroke([[w / 2, h * 0.3], [w / 2, h * 0.7]], 3, '#c08a10');
    p.shine(w * 0.36, h * 0.32, 4, 3, 0.9);
  },
  ammo: (p, w, h) => {
    // a small ammo box with three brass bullets on top
    p.glow(w / 2, h / 2, w / 2, '#f0a830', 0.5);
    p.lineWidth = 3;
    for (const x of [0.32, 0.5, 0.68]) {
      p.rrect(w * x - 4, 6, 8, h * 0.45, 4, '#e8b530', '#6a4a10');
      p.ellipse(w * x, 9, 3, 3, '#c8783a', false);
    }
    p.rrect(8, h * 0.42, w - 16, h * 0.46, 4, '#4a5a2a', '#1a2210');
    p.stroke([[12, h * 0.6], [w - 12, h * 0.6]], 2, '#2a3418');
    p.shine(w * 0.3, h * 0.5, 5, 2, 0.6);
  },
  armorPiece: (p, w, h) => {
    // a small steel shield (refills the grey armor bar)
    p.glow(w / 2, h / 2, w / 2, '#c8d0dc', 0.5);
    p.lineWidth = 3;
    p.poly([[10, 8], [w - 10, 8], [w - 12, h * 0.55], [w / 2, h - 6], [12, h * 0.55]], '#b8c2cc', '#33383e');
    p.stroke([[w / 2, 12], [w / 2, h - 12]], 2, '#7a848e');
    p.shine(w * 0.36, h * 0.3, 5, 3, 0.8);
  },
  potion: (p, w, h) => {
    p.lineWidth = 3;
    p.rrect(w * 0.38, 4, w * 0.24, h * 0.22, 3, '#d9d9d9');
    p.ellipse(w / 2, h * 0.62, w * 0.36, h * 0.34, '#e63946', '#5a0a14');
    p.shine(w * 0.38, h * 0.52, 4, 6, 0.8);
  },
  chest: (p, w, h, frame) => {
    p.lineWidth = 4;
    p.rrect(8, h * 0.42, w - 16, h * 0.5, 8, '#8b5a2b');
    p.stroke([[8, h * 0.62], [w - 8, h * 0.62]], 4, '#5a3a18');
    if (frame === 0) {
      p.rrect(6, h * 0.2, w - 12, h * 0.3, 12, '#9b6a35');
      p.rrect(w / 2 - 9, h * 0.38, 18, 18, 4, '#ffcc33');
    } else {
      p.rrect(6, h * 0.08, w - 12, h * 0.2, 10, '#7a4a22');
      p.glow(w / 2, h * 0.45, w * 0.35, '#ffd54a', 0.9);
    }
  },
  portal: (p, w, h) => {
    p.glow(w / 2, h / 2, w / 2, '#8a5cff', 1);
    const c = p.ctx;
    c.save();
    c.translate(w / 2, h / 2);
    for (let i = 0; i < 3; i++) {
      c.rotate((Math.PI * 2) / 3);
      p.stroke([[0, 0], [w * 0.12, -h * 0.1], [w * 0.3, -h * 0.06], [w * 0.4, h * 0.1]], 6, i === 0 ? '#ffffff' : '#d9c7ff');
    }
    c.restore();
    p.ellipse(w / 2, h / 2, w * 0.12, h * 0.12, '#ffffff', false);
  },
  pistol: (p, w, h) => {
    p.lineWidth = 3;
    p.rrect(w * 0.35, h * 0.45, w * 0.22, h * 0.5, 5, '#6b4423');
    p.rrect(w * 0.2, h * 0.18, w * 0.76, h * 0.36, 6, '#7d7f86');
    p.rrect(w * 0.82, h * 0.24, w * 0.14, h * 0.2, 3, '#4a4c52', false);
    p.shine(w * 0.45, h * 0.27, 10, 2, 0.6);
  },
  scatterGun: (p, w, h) => {
    // short, wide double barrel with a wooden stock
    p.lineWidth = 3;
    p.rrect(2, h * 0.4, w * 0.3, h * 0.42, 5, '#6b4423');
    p.rrect(w * 0.28, h * 0.2, w * 0.66, h * 0.22, 4, '#5a5c62');
    p.rrect(w * 0.28, h * 0.42, w * 0.66, h * 0.22, 4, '#7d7f86');
    p.rrect(w * 0.42, h * 0.62, w * 0.12, h * 0.3, 3, '#3a3c42');
    p.shine(w * 0.55, h * 0.27, 10, 2, 0.6);
  },
  sword: (p, w, h) => {
    p.lineWidth = 3;
    p.poly([[w * 0.35, h * 0.38], [w - 6, h * 0.5], [w * 0.35, h * 0.62]], '#dfe6ee', '#4a5560');
    p.stroke([[w * 0.38, h * 0.5], [w - 14, h * 0.5]], 2, '#9aa6b2');
    p.rrect(w * 0.27, h * 0.12, 8, h * 0.76, 3, '#c9a227');
    p.rrect(4, h * 0.38, w * 0.25, h * 0.24, 5, '#6b4423');
  },
  iconSkill: (p, w, h) => {
    p.glow(w / 2, h / 2, w / 2, '#ff9f1c', 0.6);
    p.lineWidth = 6;
    p.poly([[w * 0.58, 16], [w * 0.28, h * 0.55], [w * 0.5, h * 0.55], [w * 0.4, h - 16], [w * 0.74, h * 0.42], [w * 0.52, h * 0.42]], '#ffd54a', '#7a4a00');
  },
  iconSwap: (p, w, h) => {
    p.lineWidth = 6;
    p.poly([[24, h * 0.3], [w * 0.62, h * 0.3], [w * 0.62, h * 0.18], [w - 22, h * 0.38], [w * 0.62, h * 0.58], [w * 0.62, h * 0.46], [24, h * 0.46]], '#e0e0e0', '#2a2a3a');
    p.poly([[w - 24, h * 0.7], [w * 0.38, h * 0.7], [w * 0.38, h * 0.82], [22, h * 0.62], [w * 0.38, h * 0.42 + 8], [w * 0.38, h * 0.54], [w - 24, h * 0.54]], '#bfc6d0', '#2a2a3a');
  },
  joyBase: (p, w, h) => {
    const c = p.ctx;
    c.save();
    c.globalAlpha = 0.35;
    p.ellipse(w / 2, h / 2, w / 2 - 6, h / 2 - 6, '#20242c', '#ffffff');
    c.restore();
    p.stroke([[w / 2, 22], [w / 2, 36]], 5, 'rgba(255,255,255,0.6)');
    p.stroke([[w / 2, h - 22], [w / 2, h - 36]], 5, 'rgba(255,255,255,0.6)');
    p.stroke([[22, h / 2], [36, h / 2]], 5, 'rgba(255,255,255,0.6)');
    p.stroke([[w - 22, h / 2], [w - 36, h / 2]], 5, 'rgba(255,255,255,0.6)');
  },
  joyThumb: (p, w, h) => {
    p.lineWidth = 5;
    p.ellipse(w / 2, h / 2, w / 2 - 6, h / 2 - 6, '#e8ecf2', '#3a3f4a');
    p.shine(w * 0.38, h * 0.34, w * 0.14, h * 0.1, 0.7);
  },
  shardShot: (p, w, h) => {
    p.glow(w / 2, h / 2, w / 2, '#bfeaff', 0.5);
    p.lineWidth = 3;
    p.poly([[6, h / 2], [w * 0.55, h * 0.2], [w - 6, h / 2], [w * 0.55, h * 0.8]], '#9fdcff', '#1f5f8a');
    p.shine(w * 0.5, h * 0.4, 6, 2, 0.9);
  },
  frostLeafShot: (p, w, h) => {
    p.glow(w / 2, h / 2, w / 2, '#9fe8ff', 0.4);
    p.lineWidth = 3;
    // spiky frost leaf (from the Frost Eye sketch)
    p.poly([[4, h / 2], [w * 0.3, h * 0.2], [w * 0.4, h * 0.38], [w * 0.6, h * 0.12], [w * 0.7, h * 0.36], [w - 4, h / 2], [w * 0.7, h * 0.64], [w * 0.6, h * 0.88], [w * 0.4, h * 0.62], [w * 0.3, h * 0.8]], '#8fd8ff', '#1f5f8a');
  },
  // frames: 0 snow floor, 1 snow variant, 2 ice-block wall face, 3 wall top, 4 ice patch (slippery), 5 barrier
  tilesIce: (p, w, h, frame) => {
    const c = p.ctx;
    const fill = (col: string | CanvasGradient): void => {
      c.fillStyle = col;
      c.fillRect(0, 0, w, h);
    };
    switch (frame) {
      case 0:
      case 1: {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#f2f8ff');
        g.addColorStop(1, '#dce9f6');
        fill(g);
        let s = 11 + frame * 29;
        const rnd = (): number => ((s = (s * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < 7; i++) p.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 8, 3 + rnd() * 3, '#c9dced', false);
        if (frame === 1) for (let i = 0; i < 4; i++) p.shine(rnd() * w, rnd() * h, 2, 2, 0.9);
        break;
      }
      case 2: {
        // ice-block wall face: stacked translucent blocks
        fill('#5d8fb8');
        for (let r = 0; r < 2; r++) {
          for (let k = -1; k < 2; k++) {
            const x = k * (w / 2) + (r % 2) * (w / 4);
            p.lineWidth = 3;
            p.rrect(x + 2, r * (h / 2) + 2, w / 2 - 4, h / 2 - 4, 6, '#8ec3e8', '#2f5f86');
            p.shine(x + w / 8, r * (h / 2) + h / 8, 6, 2, 0.7);
          }
        }
        break;
      }
      case 3: {
        fill('#4a7aa3');
        p.lineWidth = 0;
        for (const [x, y, r] of [[0.25, 0.3, 0.3], [0.72, 0.3, 0.28], [0.5, 0.75, 0.32]] as const) {
          p.ellipse(w * x, h * y, w * r, h * r, '#6a9cc6', false);
          p.ellipse(w * x - 4, h * y - 5, w * r * 0.5, h * r * 0.4, '#a9d4f2', false);
        }
        break;
      }
      case 4: {
        // slippery ice patch: glossy blue with streaks
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#bfe8ff');
        g.addColorStop(0.5, '#8fd0f7');
        g.addColorStop(1, '#a9dcfb');
        fill(g);
        p.stroke([[w * 0.1, h * 0.3], [w * 0.5, h * 0.1]], 3, 'rgba(255,255,255,0.8)');
        p.stroke([[w * 0.4, h * 0.9], [w * 0.9, h * 0.55]], 3, 'rgba(255,255,255,0.6)');
        break;
      }
      default: {
        fill('#dce9f6');
        p.lineWidth = 3;
        for (const x of [0.2, 0.5, 0.8]) p.rrect(w * x - 7, 2, 14, h - 4, 6, '#9fdcff', '#2f5f86');
        p.glow(w / 2, h / 2, w * 0.6, '#c9f2ff', 0.4);
      }
    }
  },
  // frames: 0 basalt floor, 1 basalt with glowing lava cracks, 2 obsidian wall face, 3 wall top, 4 lava pool, 5 barrier
  tilesLava: (p, w, h, frame) => {
    const c = p.ctx;
    const fill = (col: string | CanvasGradient): void => {
      c.fillStyle = col;
      c.fillRect(0, 0, w, h);
    };
    const crack = (pts: readonly (readonly [number, number])[]): void => {
      p.stroke(pts, 7, 'rgba(255,90,0,0.35)');
      p.stroke(pts, 3, '#ff8a2a');
      p.stroke(pts, 1.2, '#ffe08a');
    };
    switch (frame) {
      case 0:
      case 1: {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#3a3236');
        g.addColorStop(1, '#2c262a');
        fill(g);
        let s = 7 + frame * 31;
        const rnd = (): number => ((s = (s * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < 6; i++) p.ellipse(rnd() * w, rnd() * h, 8 + rnd() * 10, 5 + rnd() * 6, '#453c40', false);
        if (frame === 1) {
          crack([[4, h * 0.3], [w * 0.35, h * 0.45], [w * 0.5, h * 0.3], [w * 0.8, h * 0.55], [w - 4, h * 0.5]]);
          crack([[w * 0.5, h * 0.3], [w * 0.45, h * 0.05]]);
        }
        break;
      }
      case 2: {
        // obsidian wall face: dark glassy blocks with violet glints
        fill('#17131c');
        for (let r = 0; r < 2; r++) {
          for (let k = -1; k < 2; k++) {
            const x = k * (w / 2) + (r % 2) * (w / 4);
            p.lineWidth = 3;
            p.poly([[x + 4, r * (h / 2) + 4], [x + w / 2 - 6, r * (h / 2) + 2], [x + w / 2 - 2, r * (h / 2) + h / 2 - 4], [x + 2, r * (h / 2) + h / 2 - 2]], '#2a2233', '#0a080d');
            p.stroke([[x + 10, r * (h / 2) + 10], [x + 22, r * (h / 2) + 8]], 2, 'rgba(180,140,255,0.5)');
          }
        }
        break;
      }
      case 3:
        fill('#1e1925');
        for (const [x, y] of [[0.3, 0.3], [0.7, 0.65]] as const) p.ellipse(w * x, h * y, w * 0.25, h * 0.2, '#2a2233', false);
        break;
      case 4: {
        // lava pool: bright, glowing, with darker crust bits
        const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.75);
        g.addColorStop(0, '#ffe08a');
        g.addColorStop(0.45, '#ff8a1c');
        g.addColorStop(1, '#d1400a');
        fill(g);
        p.ellipse(w * 0.25, h * 0.7, 7, 4, '#7a1f0a', false);
        p.ellipse(w * 0.75, h * 0.25, 6, 3, '#7a1f0a', false);
        p.shine(w * 0.6, h * 0.6, 6, 2, 0.6);
        break;
      }
      default: {
        fill('#2c262a');
        p.lineWidth = 3;
        for (const x of [0.2, 0.5, 0.8]) p.rrect(w * x - 7, 2, 14, h - 4, 6, '#5a4a52', '#0a080d');
        p.glow(w / 2, h / 2, w * 0.6, '#ff8a2a', 0.35);
      }
    }
  },
  // frames: 0 floor, 1 floor variant, 2 wall face, 3 wall top, 4 hazard (unused in the forest), 5 barrier
  tilesForest: (p, w, h, frame) => {
    const c = p.ctx;
    p.lineWidth = 0;
    const fillRect = (col: string | CanvasGradient): void => {
      c.fillStyle = col;
      c.fillRect(0, 0, w, h);
    };
    switch (frame) {
      case 0:
      case 1: {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#5a9a44');
        g.addColorStop(1, '#4e8a3c');
        fillRect(g);
        grassBlades(p, w, h, 7 + frame * 13, '#6fb352', 9);
        grassBlades(p, w, h, 3 + frame * 5, '#3f7a30', 6);
        if (frame === 1) {
          p.lineWidth = 2;
          p.ellipse(w * 0.3, h * 0.35, 5, 5, '#fff3b0', '#c9a227');
          p.ellipse(w * 0.7, h * 0.7, 4, 4, '#ffd0e0', '#c06a8a');
        }
        break;
      }
      case 2: {
        // log wall face
        fillRect('#5a3a1e');
        for (let i = 0; i < 4; i++) {
          const y = (i * h) / 4;
          p.lineWidth = 2.5;
          p.rrect(-4, y + 1, w + 8, h / 4 - 2, 10, i % 2 ? '#7a4f2a' : '#6e4524', '#3a2410');
          p.stroke([[w * 0.2, y + h / 8], [w * 0.45, y + h / 8 + 1]], 1.5, '#4a2e14');
        }
        break;
      }
      case 3: {
        // dense hedge seen from above
        fillRect('#24401c');
        for (const [x, y, r] of [[0.25, 0.3, 0.32], [0.75, 0.28, 0.3], [0.5, 0.7, 0.34], [0.05, 0.8, 0.25], [0.95, 0.78, 0.25]] as const) {
          p.lineWidth = 0;
          p.ellipse(w * x, h * y, w * r, h * r, '#2f5a26', false);
          p.ellipse(w * x - 4, h * y - 4, w * r * 0.6, h * r * 0.6, '#3d6e30', false);
        }
        break;
      }
      case 4:
        fillRect('#3a6a2c');
        break;
      default: {
        // magic wooden barrier
        fillRect('#4e8a3c');
        p.lineWidth = 3;
        for (const x of [0.2, 0.5, 0.8]) p.rrect(w * x - 7, 2, 14, h - 4, 6, '#8b5a2b', '#3a2410');
        p.glow(w / 2, h / 2, w * 0.6, '#c9ff8a', 0.35);
      }
    }
  },
  arrowShot: (p, w, h) => {
    p.lineWidth = 2;
    p.stroke([[3, h / 2], [w - 8, h / 2]], 3, '#3a2a1a');
    p.stroke([[3, h / 2], [w - 8, h / 2]], 1.6, '#c89a5a');
    p.poly([[w - 10, h * 0.15], [w - 1, h / 2], [w - 10, h * 0.85]], '#d8dde6', '#2a2a30');
    p.poly([[2, h * 0.1], [10, h / 2], [2, h * 0.9], [6, h / 2]], '#f0f0e6', '#6a6a60');
  },
  featherShot: (p, w, h) => {
    p.glow(w / 2, h / 2, w / 2, '#fff6d0', 0.35);
    p.lineWidth = 2;
    p.blob([[3, h / 2], [w * 0.4, h * 0.12], [w - 3, h / 2], [w * 0.4, h * 0.88]], '#f8f4e6', '#8a7a5a');
    p.stroke([[4, h / 2], [w - 4, h / 2]], 1.4, '#c8a84a');
  },
  orbViolet: orb('#f0d8ff', '#9a4aff'),
  orbVenom: orb('#e0ffc0', '#5ac83a'),
  soundShot: (p, w, h) => {
    // a ring of sound from Hathor's sistrum
    p.glow(w / 2, h / 2, w / 2, '#ffb0d0', 0.4);
    const c = p.ctx;
    c.save();
    c.beginPath();
    c.arc(w / 2, h / 2, w * 0.32, 0, Math.PI * 2);
    c.lineWidth = 7;
    c.strokeStyle = '#7a2a4a';
    c.stroke();
    c.lineWidth = 4;
    c.strokeStyle = '#ffd0e4';
    c.stroke();
    c.restore();
  },
  // frames: 0 sandstone floor, 1 floor with an inlaid glyph, 2 wall face (sandstone blocks + gold trim),
  // 3 wall top, 4 hazard (unused), 5 barrier (golden gate), 6 stairs, 7 wall with hieroglyph paintings, 8 wall with a torch
  tilesPyramid: (p, w, h, frame) => {
    const c = p.ctx;
    const fill = (col: string | CanvasGradient): void => {
      c.fillStyle = col;
      c.fillRect(0, 0, w, h);
    };
    const wallFace = (): void => {
      fill('#a8783a');
      for (let r = 0; r < 3; r++) {
        for (let k = -1; k < 3; k++) {
          const x = k * (w / 2) + (r % 2) * (w / 4);
          p.lineWidth = 2;
          p.rrect(x + 1, 8 + r * ((h - 14) / 3), w / 2 - 2, (h - 14) / 3 - 2, 2, r % 2 ? '#c8974e' : '#bd8c45', '#6a4a1e');
        }
      }
      // gold trim along the top with a lapis band
      p.lineWidth = 2;
      p.rrect(0, 0, w, 8, 0, '#f0c040', '#8a5a10');
      c.fillStyle = '#1f5aa8';
      c.fillRect(0, 3, w, 2);
    };
    switch (frame) {
      case 0:
      case 1: {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#d8b070');
        g.addColorStop(1, '#c89c5c');
        fill(g);
        // big floor slabs
        p.stroke([[0, h / 2], [w, h / 2]], 1.5, 'rgba(110,70,30,0.5)', false);
        p.stroke([[w / 2, 0], [w / 2, h / 2]], 1.5, 'rgba(110,70,30,0.5)', false);
        p.stroke([[w * 0.2, h / 2], [w * 0.2, h]], 1.5, 'rgba(110,70,30,0.5)', false);
        let s = 11 + frame * 37;
        const rnd = (): number => ((s = (s * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < 5; i++) p.ellipse(rnd() * w, rnd() * h, 1.5 + rnd() * 2, 1 + rnd() * 1.5, '#b8884a', false);
        if (frame === 1) {
          // inlaid golden ankh glyph
          p.stroke([[w * 0.62, h * 0.3], [w * 0.62, h * 0.88]], 3, '#e8b530');
          p.stroke([[w * 0.48, h * 0.48], [w * 0.76, h * 0.48]], 3, '#e8b530');
          c.save();
          c.beginPath();
          c.ellipse(w * 0.62, h * 0.2, 5, 7, 0, 0, Math.PI * 2);
          c.lineWidth = 3;
          c.strokeStyle = '#e8b530';
          c.stroke();
          c.restore();
        }
        break;
      }
      case 2:
        wallFace();
        break;
      case 3: {
        fill('#5a3e1c');
        p.lineWidth = 0;
        for (const [x, y] of [[0.3, 0.3], [0.72, 0.68]] as const) p.ellipse(w * x, h * y, w * 0.24, h * 0.18, '#6a4a22', false);
        break;
      }
      case 4:
        fill('#c89c5c');
        break;
      case 6: {
        // stairs going up (north): steps with lit edges and shadowed risers
        fill('#9a6e34');
        for (let i = 0; i < 4; i++) {
          const y = i * (h / 4);
          c.fillStyle = '#d8b070';
          c.fillRect(0, y, w, h / 4 - 4);
          c.fillStyle = '#f0d090';
          c.fillRect(0, y, w, 2);
          c.fillStyle = '#7a5428';
          c.fillRect(0, y + h / 4 - 4, w, 4);
        }
        break;
      }
      case 7: {
        wallFace();
        // painted hieroglyph panel: eye, ankh, bird, wave, in red ochre / lapis / turquoise
        p.lineWidth = 2;
        p.rrect(w * 0.1, h * 0.28, w * 0.8, h * 0.62, 2, '#ead2a0', '#6a4a1e');
        const ink = ['#a83a2a', '#1f5aa8', '#2a8a8a'];
        p.stroke([[w * 0.18, h * 0.45], [w * 0.3, h * 0.4], [w * 0.42, h * 0.45], [w * 0.3, h * 0.5], [w * 0.18, h * 0.45]], 2, ink[1] as string);
        p.ellipse(w * 0.3, h * 0.45, 2.5, 2.5, '#1a1410', false);
        p.stroke([[w * 0.3, h * 0.5], [w * 0.26, h * 0.6]], 2, ink[1] as string);
        p.stroke([[w * 0.6, h * 0.36], [w * 0.6, h * 0.62]], 2.5, ink[0] as string);
        p.stroke([[w * 0.52, h * 0.46], [w * 0.68, h * 0.46]], 2.5, ink[0] as string);
        p.ellipse(w * 0.6, h * 0.33, 3, 4, 'rgba(0,0,0,0)', ink[0] as string);
        p.stroke([[w * 0.18, h * 0.78], [w * 0.28, h * 0.72], [w * 0.38, h * 0.78], [w * 0.48, h * 0.72], [w * 0.58, h * 0.78], [w * 0.68, h * 0.72], [w * 0.8, h * 0.78]], 2, ink[2] as string);
        p.blob([[w * 0.72, h * 0.62], [w * 0.78, h * 0.42], [w * 0.86, h * 0.5], [w * 0.82, h * 0.64]], ink[2] as string, '#1a1410');
        break;
      }
      case 8: {
        wallFace();
        // torch: bracket, flame, warm light on the stone
        p.glow(w / 2, h * 0.42, w * 0.55, '#ffb040', 0.55);
        p.lineWidth = 2;
        p.rrect(w / 2 - 3, h * 0.5, 6, h * 0.3, 2, '#6a4a1e', '#2a1a08');
        p.rrect(w / 2 - 7, h * 0.48, 14, 6, 2, '#e8b530', '#6a4a10');
        p.blob([[w / 2, h * 0.18], [w / 2 + 6, h * 0.38], [w / 2, h * 0.48], [w / 2 - 6, h * 0.38]], '#ff8a1c', false);
        p.blob([[w / 2, h * 0.28], [w / 2 + 3, h * 0.4], [w / 2, h * 0.46], [w / 2 - 3, h * 0.4]], '#ffe08a', false);
        break;
      }
      default: {
        // golden gate (closed door)
        fill('#c89c5c');
        p.lineWidth = 3;
        for (const x of [0.2, 0.5, 0.8]) p.rrect(w * x - 6, 2, 12, h - 4, 3, '#e8b530', '#6a4a10');
        p.glow(w / 2, h / 2, w * 0.6, '#ffe08a', 0.35);
      }
    }
  },
};
