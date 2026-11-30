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
  | 'energy'
  | 'potion'
  | 'chest'
  | 'portal'
  | 'pistol'
  | 'sword'
  | 'iconSkill'
  | 'iconSwap'
  | 'joyBase'
  | 'joyThumb'
  | 'tilesForest';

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
  energy: (p, w, h) => {
    p.glow(w / 2, h / 2, w / 2, '#3d8bff', 0.9);
    p.lineWidth = 3;
    p.poly([[w / 2, 6], [w - 10, h / 2], [w / 2, h - 6], [10, h / 2]], '#7ab8ff', '#123a80');
    p.shine(w * 0.42, h * 0.35, 4, 3, 0.9);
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
};
