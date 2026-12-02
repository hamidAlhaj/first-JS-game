import { HdPainter } from '../HdPainter';
import { RigBuilder, color, move, rot, scale, show, sway } from '../RigBuilder';
import type { PartPaint, RigDef } from '../RigBuilder';

/**
 * The Ice monsters (docs/ART_PIPELINE_2D.md §6.9+), drawn close to the artist's sketches in
 * art-source/sketches/ice/ (colours: art-source/enemies/ice/, reference only).
 * Master px, feet at (0,0), facing right, y up.
 *
 * Guardians (level 6 arena) use the same rigs with their own look — dark violet "black ice",
 * gold runes and a spiked crown — so they never look like the level 4–5 monsters.
 */
const OUT = '#14223a';
const shade = HdPainter.shade;

interface Palette {
  ice: string;
  iceLight: string;
  glow: string;
  guardian: boolean;
}
const NORMAL: Palette = { ice: '#7fc4f0', iceLight: '#cdeeff', glow: '#bfeaff', guardian: false };
const GUARD: Palette = { ice: '#5b4a9e', iceLight: '#a89be0', glow: '#ffd54a', guardian: true };

const fade = (slots: readonly string[], from = 0, to = 0.5): Record<string, { rgba: ReturnType<typeof color> }> =>
  Object.fromEntries(slots.map((s) => [s, { rgba: color([[from, 'ffffffff'], [to, 'ffffff00']]) }]));

/** Gold rune + spiked crown for guardians (drawn over the body). */
function guardianMarks(p: HdPainter, w: number, h: number): void {
  p.lineWidth = 3;
  p.poly([[w * 0.3, h * 0.2], [w * 0.36, 2], [w * 0.44, h * 0.16], [w * 0.5, 0], [w * 0.56, h * 0.16], [w * 0.64, 2], [w * 0.7, h * 0.2]], '#ffd54a', '#7a5a10');
  p.glow(w * 0.5, h * 0.55, w * 0.22, '#ffd54a', 0.35);
}

// ------------------------------------------------------------------ Ice Pebble

export function buildIcePebbleRig(): RigDef {
  const rock = '#b9cde3';
  const parts = ['body', 'eye_back', 'eye_front', 'mouth', 'crack'];
  return new RigBuilder('ice_pebble')
    .bone('body', 'root', 0, 40)
    .part('body', 'body', 0, 40, 82, 76, (p, w, h) => {
      // rough octagon
      p.poly([[w * 0.3, 4], [w * 0.7, 4], [w - 4, h * 0.3], [w - 4, h * 0.7], [w * 0.7, h - 4], [w * 0.3, h - 4], [4, h * 0.7], [4, h * 0.3]], rock, OUT);
      p.shine(w * 0.3, h * 0.28, 8, 5, 0.5);
    })
    .part('crack', 'body', 24, 62, 20, 20, (p, w, h) => {
      p.stroke([[3, h - 3], [w * 0.5, h * 0.5], [w - 3, 3]], 3, '#5a8ab8');
      p.stroke([[w * 0.5, h * 0.5], [w - 4, h * 0.6]], 2, '#5a8ab8');
    })
    .part('eye_back', 'body', -12, 46, 12, 14, (p, w, h) => p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, '#1a2a44', false))
    .part('eye_front', 'body', 12, 46, 12, 14, (p, w, h) => p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, '#1a2a44', false))
    .part('mouth', 'body', 0, 28, 12, 14, (p, w, h) => p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, '#1a2a44', false))
    .anim('idle', { bones: { body: { scale: scale([[0, 1, 1], [0.5, 1.04, 0.96], [1, 1, 1]]) } } })
    .anim('move', {
      bones: {
        body: { rotate: rot([[0, -10], [0.15, 10], [0.3, -10]], 'linear'), translate: move([[0, 0, 0], [0.075, 0, 5], [0.15, 0, 0], [0.225, 0, 5], [0.3, 0, 0]]) },
      },
    })
    .anim('death', { bones: { body: { scale: scale([[0, 1, 1], [0.3, 1.4, 0.3]]) } }, slots: fade(parts, 0, 0.35) })
    .build();
}

// ------------------------------------------------------------------ Snow Puff

export function buildSnowPuffRig(): RigDef {
  const snow = '#f4f9ff';
  const parts = ['aura', 'body', 'eye_back', 'eye_front', 'nose', 'mouth'];
  const almond: PartPaint = (p, w, h) => {
    p.lineWidth = 3;
    p.poly([[w / 2, 2], [w - 3, h / 2], [w / 2, h - 2], [3, h / 2]], '#1a2a44', false);
    p.ellipse(w / 2, h * 0.4, w * 0.15, h * 0.12, '#ffffff', false);
  };
  return new RigBuilder('snow_puff')
    .bone('body', 'root', 0, 60)
    .bone('aura', 'root', 0, 60)
    .part('aura', 'aura', 0, 60, 640, 640, (p, w, h) => {
      // frost aura = the slow zone (radius 40 logic = 320 master px)
      p.glow(w / 2, h / 2, w / 2, '#cfeeff', 0.25);
      p.ctx.setLineDash([14, 10]);
      p.stroke([[w / 2 + (w / 2 - 6), h / 2], [w / 2 + (w / 2 - 6), h / 2 + 0.1]], 1, '#ffffff');
      p.ctx.beginPath();
      p.ctx.arc(w / 2, h / 2, w / 2 - 6, 0, Math.PI * 2);
      p.ctx.lineWidth = 4;
      p.ctx.strokeStyle = 'rgba(200,236,255,0.9)';
      p.ctx.stroke();
      p.ctx.setLineDash([]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const x = w / 2 + Math.cos(a) * (w / 2 - 20);
        const y = h / 2 + Math.sin(a) * (h / 2 - 20);
        for (let k = 0; k < 3; k++) {
          const b = (k / 3) * Math.PI;
          p.stroke([[x - Math.cos(b) * 7, y - Math.sin(b) * 7], [x + Math.cos(b) * 7, y + Math.sin(b) * 7]], 2.5, '#e8f7ff', false);
        }
      }
    })
    .part('body', 'body', 0, 60, 124, 104, (p, w, h) => {
      // fluffy blob: bumpy outline
      const pts: [number, number][] = [];
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        const r = i % 2 === 0 ? 1 : 0.9;
        pts.push([w / 2 + Math.cos(a) * (w / 2 - 6) * r, h / 2 + Math.sin(a) * (h / 2 - 6) * r]);
      }
      p.blob(pts, snow, '#7aa7cf');
    })
    .part('eye_back', 'body', -20, 72, 16, 26, almond)
    .part('eye_front', 'body', 20, 72, 16, 26, almond)
    .part('nose', 'body', 0, 60, 14, 14, (p, w, h) => p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, '#dce9f6', '#1a2a44'))
    .part('mouth', 'body', 0, 40, 72, 26, (p, w, h) => {
      // wide grin
      p.blob([[4, 4], [w - 4, 4], [w * 0.75, h - 3], [w * 0.25, h - 3]], '#3a5a8a', OUT);
      p.ellipse(w / 2, h * 0.7, w * 0.25, h * 0.15, '#7fb0e0', false);
    })
    .anim('idle', {
      bones: {
        body: { translate: move([[0, 0, 0], [0.9, 0, 10], [1.8, 0, 0]]), scale: scale([[0, 1, 1], [0.9, 1.04, 0.97], [1.8, 1, 1]]) },
        aura: { rotate: rot([[0, 0], [1.8, -60]], 'linear'), scale: scale([[0, 1, 1], [0.9, 1.04, 1.04], [1.8, 1, 1]]) },
      },
    })
    .anim('death', { bones: { body: { scale: scale([[0, 1, 1], [0.4, 1.4, 1.4]]) } }, slots: fade(parts, 0, 0.4) })
    .build();
}

// ------------------------------------------------------------------ Ice Crystal

export function buildIceCrystalRig(pal: Palette = NORMAL): RigDef {
  const name = pal.guardian ? 'ice_crystal_guardian' : 'ice_crystal';
  const parts = ['shard_1', 'shard_2', 'shard_3', 'crystal', 'rune'];
  const shard: PartPaint = (p, w, h) => {
    p.lineWidth = 3;
    p.poly([[2, h - 2], [w - 2, h * 0.4], [w * 0.4, 2]], pal.iceLight, OUT);
  };
  const b = new RigBuilder(name)
    .bone('crystal', 'root', 0, 70)
    .bone('shards', 'crystal', 0, 18)
    .part('shard_1', 'shards', -26, 14, 22, 20, shard)
    .part('shard_2', 'shards', 0, 6, 22, 20, shard)
    .part('shard_3', 'shards', 26, 14, 22, 20, shard)
    .part('crystal', 'crystal', 0, 76, 84, 116, (p, w, h) => {
      p.lineWidth = 4;
      p.poly([[w / 2, 3], [w - 3, h / 2], [w / 2, h - 3], [3, h / 2]], pal.ice, OUT);
      p.poly([[w / 2, h * 0.22], [w * 0.75, h / 2], [w / 2, h * 0.78], [w * 0.25, h / 2]], pal.iceLight, shade(pal.ice, -0.4));
      p.shine(w * 0.38, h * 0.3, 5, 10, 0.8);
    });
  b.part('rune', 'crystal', 0, 80, 84, 116, (p, w, h) => {
    if (pal.guardian) guardianMarks(p, w, h);
  });
  return b
    .anim('idle', {
      bones: {
        crystal: { translate: move([[0, 0, 0], [0.8, 0, 8], [1.6, 0, 0]]), scale: scale([[0, 1, 1], [0.4, 0.85, 1], [0.8, 1, 1], [1.2, 0.85, 1], [1.6, 1, 1]]) },
        shards: { rotate: rot(sway(1.6, -8, 8)) },
      },
    })
    .anim('windup', { bones: { crystal: { scale: scale([[0, 1, 1], [1, 0.7, 1.25]]) }, shards: { scale: scale([[0, 1, 1], [1, 0.6, 0.6]]) } } })
    .anim('dash', { bones: { crystal: { rotate: rot([[0, -90], [1, -90]]), scale: scale([[0, 0.8, 1.3], [1, 0.8, 1.3]]) } } })
    .anim('death', { bones: { crystal: { scale: scale([[0, 1, 1], [0.3, 1.5, 0.2]]) } }, slots: fade(parts, 0, 0.35) })
    .build();
}

// ------------------------------------------------------------------ Ice Cube

export function buildIceCubeRig(pal: Palette = NORMAL): RigDef {
  const name = pal.guardian ? 'ice_cube_guardian' : 'ice_cube';
  const parts = ['cube', 'rune'];
  return new RigBuilder(name)
    .bone('cube', 'root', 0, 0)
    .part('cube', 'cube', 0, 54, 124, 108, (p, w, h) => {
      p.lineWidth = 4;
      // square with a notch on its LEFT side (no face)
      p.poly([[3, 3], [w - 3, 3], [w - 3, h - 3], [3, h - 3], [3, h * 0.66], [16, h * 0.66], [16, h * 0.34], [3, h * 0.34]], pal.ice, OUT);
      p.rrect(22, 12, w - 36, h - 26, 6, pal.iceLight, false);
      p.stroke([[30, 30], [30, 20], [42, 20]], 4, '#ffffff');
      p.shine(w * 0.82, h * 0.82, 4, 3, 0.9);
    })
    .part('rune', 'cube', 0, 54, 124, 108, (p, w, h) => {
      if (pal.guardian) guardianMarks(p, w, h);
    })
    .anim('idle', { bones: { cube: { scale: scale([[0, 1, 1], [1, 1.02, 0.98], [2, 1, 1]]) } } })
    .anim('move', { bones: { cube: { rotate: rot(sway(0.8, -3, 3)) } } })
    .anim('windup', { bones: { cube: { rotate: rot([[0, 0], [1, 10]]), scale: scale([[0, 1, 1], [1, 0.9, 1.08]]) } } })
    .anim('charge', { bones: { cube: { rotate: rot([[0, -6], [1, -6]]), scale: scale([[0, 1.12, 0.92], [1, 1.12, 0.92]]) } } })
    .anim('stunned', { bones: { cube: { rotate: rot([[0, -8], [0.15, 8], [0.3, -8]], 'linear') } } })
    .anim('death', { bones: { cube: { scale: scale([[0, 1, 1], [0.35, 1.3, 0.1]]) } }, slots: fade(parts, 0, 0.4) })
    .build();
}

// ------------------------------------------------------------------ Rolling Snowball

export function buildRollingSnowballRig(): RigDef {
  const parts = ['ball', 'face', 'nose'];
  return new RigBuilder('rolling_snowball')
    .bone('ball', 'root', 0, 56)
    .bone('face', 'ball', 6, 60)
    .part('ball', 'ball', 0, 56, 112, 112, (p, w, h) => {
      p.ellipse(w / 2, h / 2, w / 2 - 3, h / 2 - 3, '#f4f9ff', '#7aa7cf');
      p.ellipse(w / 2, h * 0.78, w * 0.4, h * 0.14, '#dce9f6', false);
      p.stroke([[w * 0.2, h * 0.3], [w * 0.3, h * 0.18]], 3, '#9fc0dc');
    })
    .part('face', 'face', 6, 62, 70, 50, (p, w, h) => {
      p.ellipse(w * 0.3, h * 0.25, 5, 6, '#1a2a44', false);
      p.ellipse(w * 0.62, h * 0.25, 5, 6, '#1a2a44', false);
      for (let i = 0; i < 4; i++) p.ellipse(w * (0.3 + i * 0.12), h * 0.85, 2.5, 2.5, '#1a2a44', false);
    })
    .part('nose', 'face', 34, 54, 46, 14, (p, w, h) => {
      p.lineWidth = 3;
      p.poly([[3, 3], [w - 3, h / 2], [3, h - 3]], '#ff8a1c', '#7a3a00');
    })
    .anim('idle', { bones: { ball: { scale: scale([[0, 1, 1], [0.5, 1.03, 0.97], [1, 1, 1]]) } } })
    .anim('move', {
      bones: {
        ball: { translate: move([[0, 0, 0], [0.1, 0, 4], [0.2, 0, 0]]), scale: scale([[0, 1.04, 0.96], [0.1, 0.98, 1.02], [0.2, 1.04, 0.96]]) },
        face: { translate: move([[0, 0, 0], [0.1, 3, -2], [0.2, 0, 0]]) },
      },
    })
    .anim('death', { bones: { ball: { scale: scale([[0, 1, 1], [0.4, 1.5, 0.2]]) } }, slots: fade(parts, 0, 0.4) })
    .build();
}

// ------------------------------------------------------------------ Frost Eye (one big eye + toothy mouth)

export function buildFrostEyeRig(pal: Palette = NORMAL): RigDef {
  const name = pal.guardian ? 'frost_eye_guardian' : 'frost_eye';
  const leafColor = pal.guardian ? '#8a7ad0' : '#8fd8ff';
  const leaf: PartPaint = (p, w, h) => {
    p.lineWidth = 3;
    p.poly([[w * 0.1, h * 0.5], [w * 0.4, h * 0.15], [w * 0.5, h * 0.35], [w * 0.75, 4], [w * 0.8, h * 0.4], [w - 3, h * 0.55], [w * 0.6, h * 0.65], [w * 0.55, h - 4], [w * 0.35, h * 0.7]], leafColor, OUT);
  };
  const leaves = [1, 2, 3, 4, 5, 6].map((i) => `frost_leaf_${i}`);
  const parts = [...leaves, 'shell', 'eye', 'mouth', 'rune'];
  const b = new RigBuilder(name).bone('shell', 'root', 0, 90).bone('eye', 'shell', 0, 110).bone('mouth', 'shell', 0, 58);
  [[-72, 150], [-82, 100], [-72, 50], [72, 150], [82, 100], [72, 50]].forEach(([x, y], i) => {
    b.bone(`frost_leaf_${i + 1}`, 'shell', x as number, y as number);
    b.part(`frost_leaf_${i + 1}`, `frost_leaf_${i + 1}`, x as number, y as number, 40, 34, leaf, { rot: (x as number) < 0 ? 180 : 0 });
  });
  return b
    .part('shell', 'shell', 0, 100, 130, 196, (p, w, h) => {
      p.lineWidth = 5;
      // crown / shield shape with a spiky top
      p.poly(
        [[w * 0.5, 2], [w * 0.62, h * 0.18], [w * 0.8, h * 0.06], [w * 0.82, h * 0.26], [w - 4, h * 0.3], [w - 6, h * 0.6], [w * 0.5, h - 4], [6, h * 0.6], [4, h * 0.3], [w * 0.18, h * 0.26], [w * 0.2, h * 0.06], [w * 0.38, h * 0.18]],
        pal.ice,
        OUT,
      );
      p.poly([[w * 0.5, h * 0.2], [w * 0.8, h * 0.36], [w * 0.75, h * 0.58], [w * 0.5, h * 0.86], [w * 0.25, h * 0.58], [w * 0.2, h * 0.36]], shade(pal.ice, 0.2), false);
    })
    .part('eye', 'eye', 0, 110, 44, 64, (p, w, h) => {
      // closed: a slit
      p.stroke([[4, h / 2], [w / 2, h / 2 + 4], [w - 4, h / 2]], 4, OUT);
    }, { image: 'eye_closed' })
    .alt('eye_open', 0, 110, 44, 64, (p, w, h) => {
      p.blob([[w / 2, 3], [w - 3, h / 2], [w / 2, h - 3], [3, h / 2]], '#f4fbff', OUT);
      p.ellipse(w / 2, h / 2, w * 0.18, h * 0.32, pal.guardian ? '#ffb000' : '#1f3f8a', false);
      p.ellipse(w / 2, h / 2, w * 0.08, h * 0.2, '#0a1428', false);
      p.shine(w * 0.42, h * 0.36, 3, 4, 0.9);
    })
    .part('mouth', 'mouth', 0, 58, 64, 22, (p, w, h) => {
      p.rrect(3, 3, w - 6, h - 6, 5, '#14223a', OUT);
      for (let i = 0; i < 6; i++) {
        const x = 6 + i * ((w - 12) / 6);
        p.poly([[x, 4], [x + (w - 12) / 6, 4], [x + (w - 12) / 12, h * 0.6]], '#f4fbff', false);
      }
    })
    .part('rune', 'shell', 0, 100, 130, 196, (p, w, h) => {
      if (pal.guardian) guardianMarks(p, w, h);
    })
    .anim('idle', {
      bones: Object.fromEntries([...leaves.map((l, i) => [l, { rotate: rot(sway(2, i % 2 ? -6 : 6, i % 2 ? 6 : -6)) }]), ['shell', { scale: scale([[0, 1, 1], [1, 1.02, 1.02], [2, 1, 1]]) }]]),
    })
    .anim('windup', {
      bones: { shell: { scale: scale([[0, 1, 1], [1, 1.08, 1.08]]) } },
      slots: { eye: { attachment: show([[0, 'eye_open']]) } },
    })
    .anim('attack', { bones: { shell: { scale: scale([[0, 1.08, 1.08], [0.08, 0.92, 0.95], [0.3, 1, 1]]) } }, slots: { eye: { attachment: show([[0, 'eye_open']]) } } })
    .anim('death', { bones: { shell: { rotate: rot([[0, 0], [0.5, -60]]) } }, slots: fade(parts, 0.2, 0.6) })
    .build();
}

// ------------------------------------------------------------------ Snowman

export function buildSnowmanRig(): RigDef {
  const snow = '#f4f9ff';
  const parts = ['arm_back', 'ball_bottom', 'ball_middle', 'bowtie', 'head', 'nose', 'arm_front', 'snowball_held'];
  const arm: PartPaint = (p, w, h) => {
    p.lineWidth = 3;
    p.limb(4, h - 4, w - 6, 6, 8, 5, '#6b4423');
    p.limb(w * 0.65, h * 0.4, w - 2, h * 0.55, 4, 3, '#6b4423');
  };
  return new RigBuilder('snowman')
    .bone('ball_bottom', 'root', 0, 0)
    .bone('ball_middle', 'ball_bottom', 0, 96)
    .bone('head', 'ball_middle', 0, 150)
    .bone('arm_back', 'ball_middle', -30, 130)
    .bone('arm_front', 'ball_middle', 30, 130)
    .part('arm_back', 'arm_back', -50, 146, 44, 40, (p, w, h) => {
      p.lineWidth = 3;
      p.limb(w - 4, h - 4, 6, 6, 8, 5, '#6b4423');
    })
    .part('ball_bottom', 'ball_bottom', 0, 50, 124, 104, (p, w, h) => {
      p.ellipse(w / 2, h / 2, w / 2 - 3, h / 2 - 3, snow, '#7aa7cf');
      p.ellipse(w / 2, h * 0.82, w * 0.4, h * 0.12, '#dce9f6', false);
      for (const y of [0.25, 0.5]) p.ellipse(w * 0.5, h * y, 4, 4, '#1a2a44', false);
    })
    .part('ball_middle', 'ball_middle', 0, 122, 92, 80, (p, w, h) => {
      p.ellipse(w / 2, h / 2, w / 2 - 3, h / 2 - 3, snow, '#7aa7cf');
      for (const y of [0.35, 0.6, 0.85]) p.ellipse(w * 0.5, h * y, 4, 4, '#1a2a44', false);
    })
    .part('bowtie', 'ball_middle', 0, 156, 30, 14, (p, w, h) => {
      p.lineWidth = 2;
      p.poly([[3, 2], [w / 2, h / 2], [3, h - 2]], '#e63946', '#5a0a14');
      p.poly([[w - 3, 2], [w / 2, h / 2], [w - 3, h - 2]], '#e63946', '#5a0a14');
    })
    .part('head', 'head', 0, 184, 70, 64, (p, w, h) => {
      p.ellipse(w / 2, h / 2, w / 2 - 3, h / 2 - 3, snow, '#7aa7cf');
      p.ellipse(w * 0.4, h * 0.4, 4, 5, '#1a2a44', false);
      p.ellipse(w * 0.66, h * 0.4, 4, 5, '#1a2a44', false);
      for (let i = 0; i < 4; i++) p.ellipse(w * (0.4 + i * 0.08), h * 0.75 - Math.abs(i - 1.5) * -2, 2, 2, '#1a2a44', false);
    })
    .part('nose', 'head', 26, 176, 40, 12, (p, w, h) => {
      p.lineWidth = 2;
      p.poly([[3, 2], [w - 3, h / 2], [3, h - 2]], '#ff8a1c', '#7a3a00');
    })
    .part('arm_front', 'arm_front', 50, 146, 44, 40, arm)
    .part('snowball_held', 'arm_front', 74, 168, 24, 24, (p, w, h) => p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, snow, '#7aa7cf'), { hidden: true })
    .anim('idle', {
      bones: { ball_middle: { rotate: rot(sway(2, -2, 2)) }, head: { rotate: rot(sway(2, 2, -2)) }, arm_back: { rotate: rot(sway(2, 0, 8)) }, arm_front: { rotate: rot(sway(2, 0, -8)) } },
    })
    .anim('walk', { bones: { ball_bottom: { rotate: rot(sway(0.8, -5, 5)) }, ball_middle: { rotate: rot(sway(0.8, 4, -4)) } } })
    .anim('windup', {
      bones: { arm_front: { rotate: rot([[0, 0], [1, 70]]) }, ball_middle: { rotate: rot([[0, 0], [1, 8]]) } },
      slots: { snowball_held: { attachment: show([[0, 'snowball_held']]) } },
    })
    .anim('attack', { bones: { arm_front: { rotate: rot([[0, 70], [0.08, -50], [0.3, 0]]) }, ball_middle: { rotate: rot([[0, 8], [0.08, -8], [0.3, 0]]) } } })
    .anim('death', { bones: { head: { translate: move([[0, 0, 0], [0.5, 20, -120]]) }, ball_middle: { scale: scale([[0, 1, 1], [0.5, 1.2, 0.6]]) } }, slots: fade(parts, 0.2, 0.6) })
    .build();
}

// ------------------------------------------------------------------ Frost Acolyte (weak human mage)

const SKIN = '#f0c9a0';
const SUIT = '#4a5a9e';
const SUIT_DARK = '#34407a';
const HAIR = '#4a2e1a';

const suitLimb =
  (c: string): PartPaint =>
  (p, w, h) => {
    p.lineWidth = 3;
    p.limb(w / 2, 5, w / 2, h - 5, w - 4, w - 7, c);
  };

/** Same bone names as Alaa (arm_upper_front, weapon_grip...) so the aim code works the same way. */
export function buildAcolyteRig(): RigDef {
  const all = ['spell', 'arm_upper_back', 'arm_lower_back', 'hand_back', 'thigh_back', 'shin_back', 'foot_back', 'pelvis', 'thigh_front', 'shin_front', 'foot_front', 'torso', 'neck', 'head', 'hair', 'arm_upper_front', 'arm_lower_front', 'hand_front'];
  return new RigBuilder('frost_acolyte')
    .bone('pelvis', 'root', 0, 70)
    .bone('torso', 'pelvis', 0, 78)
    .bone('neck', 'torso', 2, 132)
    .bone('head', 'neck', 2, 140)
    .bone('arm_upper_back', 'torso', -12, 124)
    .bone('arm_lower_back', 'arm_upper_back', -13, 98)
    .bone('hand_back', 'arm_lower_back', -13, 74)
    .bone('spell', 'hand_back', -13, 64)
    .bone('arm_upper_front', 'torso', 12, 122)
    .bone('arm_lower_front', 'arm_upper_front', 13, 96)
    .bone('hand_front', 'arm_lower_front', 14, 72)
    .bone('weapon_grip', 'hand_front', 14, 68)
    .bone('thigh_back', 'pelvis', -8, 68)
    .bone('shin_back', 'thigh_back', -8, 38)
    .bone('foot_back', 'shin_back', -8, 10)
    .bone('thigh_front', 'pelvis', 8, 66)
    .bone('shin_front', 'thigh_front', 8, 36)
    .bone('foot_front', 'shin_front', 8, 8)
    .part('spell', 'spell', -14, 58, 34, 34, (p, w, h) => {
      // frost swirl from the sketch
      p.glow(w / 2, h / 2, w / 2, '#8fd8ff', 0.6);
      p.stroke([[w / 2, h / 2], [w * 0.62, h * 0.42], [w * 0.6, h * 0.62], [w * 0.36, h * 0.6], [w * 0.32, h * 0.34], [w * 0.6, h * 0.2], [w * 0.82, h * 0.42]], 3, '#ffffff');
    })
    .part('arm_upper_back', 'arm_upper_back', -13, 111, 16, 32, suitLimb(SUIT_DARK))
    .part('arm_lower_back', 'arm_lower_back', -13, 86, 14, 30, suitLimb(SUIT_DARK))
    .part('hand_back', 'hand_back', -13, 70, 14, 14, (p, w, h) => p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, SKIN))
    .part('thigh_back', 'thigh_back', -8, 53, 20, 38, suitLimb(SUIT_DARK))
    .part('shin_back', 'shin_back', -8, 24, 18, 36, suitLimb(SUIT_DARK))
    .part('foot_back', 'foot_back', -4, 6, 26, 12, (p, w, h) => p.rrect(2, 2, w - 4, h - 4, 5, '#20243a'))
    .part('pelvis', 'pelvis', 0, 70, 40, 22, (p, w, h) => p.rrect(3, 3, w - 6, h - 6, 7, SUIT))
    .part('thigh_front', 'thigh_front', 8, 51, 20, 38, suitLimb(SUIT))
    .part('shin_front', 'shin_front', 8, 22, 18, 36, suitLimb(SUIT))
    .part('foot_front', 'foot_front', 12, 4, 26, 12, (p, w, h) => p.rrect(2, 2, w - 4, h - 4, 5, '#20243a'))
    .part('torso', 'torso', 0, 104, 46, 60, (p, w, h) => {
      p.rrect(3, 3, w - 6, h - 6, 12, SUIT);
      p.stroke([[w / 2, 6], [w / 2, h - 6]], 2, SUIT_DARK); // jumpsuit zip
    })
    .part('neck', 'neck', 2, 136, 16, 16, (p, w, h) => p.rrect(3, 2, w - 6, h - 4, 5, SKIN))
    .part('head', 'head', 4, 162, 54, 56, (p, w, h) => {
      p.ellipse(w / 2, h / 2, w / 2 - 3, h / 2 - 3, SKIN);
      p.eye(w * 0.48, h * 0.52, 6, '#1a2a44', 0.4);
      p.eye(w * 0.74, h * 0.52, 6, '#1a2a44', 0.4);
      p.stroke([[w * 0.55, h * 0.8], [w * 0.72, h * 0.8]], 2.5, '#7a4a3a');
    })
    .part('hair', 'head', 0, 178, 58, 30, (p, w, h) => {
      p.blob([[3, h - 3], [w * 0.1, h * 0.25], [w * 0.5, 3], [w * 0.9, h * 0.25], [w - 3, h * 0.7], [w * 0.6, h * 0.55], [w * 0.25, h * 0.7]], HAIR);
    })
    .part('arm_upper_front', 'arm_upper_front', 13, 109, 16, 32, suitLimb(SUIT))
    .part('arm_lower_front', 'arm_lower_front', 13, 84, 14, 30, suitLimb(SUIT))
    .part('hand_front', 'hand_front', 14, 68, 16, 16, (p, w, h) => p.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, SKIN))
    .anim('idle', {
      bones: { torso: { scale: scale([[0, 1, 1], [0.8, 1.01, 1.025], [1.6, 1, 1]]) }, head: { rotate: rot(sway(1.6, 0, 3)) }, spell: { rotate: rot([[0, 0], [1.6, -360]], 'linear') } },
    })
    .anim('run', {
      bones: {
        pelvis: { translate: move([[0, 0, 0], [0.12, 0, 5], [0.24, 0, 0], [0.36, 0, 5], [0.48, 0, 0]]) },
        torso: { rotate: rot([[0, -10], [0.48, -10]]) },
        thigh_front: { rotate: rot(sway(0.48, 34, -30)) },
        shin_front: { rotate: rot([[0, -10], [0.12, -42], [0.24, -6], [0.36, -15], [0.48, -10]]) },
        thigh_back: { rotate: rot(sway(0.48, -30, 34)) },
        shin_back: { rotate: rot([[0, -6], [0.12, -15], [0.24, -10], [0.36, -42], [0.48, -6]]) },
        arm_upper_back: { rotate: rot(sway(0.48, -30, 30)) },
        spell: { rotate: rot([[0, 0], [0.48, -360]], 'linear') },
      },
    })
    .anim('hit', { bones: { torso: { rotate: rot([[0, 0], [0.06, 12], [0.25, 0]]) } } })
    .anim('caught', {
      bones: {
        pelvis: { translate: move([[0, 0, 0], [0.4, 0, -24]]) },
        thigh_front: { rotate: rot([[0, 0], [0.4, 70]]) },
        shin_front: { rotate: rot([[0, 0], [0.4, -100]]) },
        thigh_back: { rotate: rot([[0, 0], [0.4, 50]]) },
        shin_back: { rotate: rot([[0, 0], [0.4, -90]]) },
        head: { rotate: rot([[0, 0], [0.4, -15]]) },
        arm_upper_back: { rotate: rot([[0, 0], [0.4, -20]]) },
      },
      slots: { spell: { rgba: color([[0, 'ffffffff'], [0.4, 'ffffff00']]) } },
    })
    .anim('death', {
      bones: { root: { rotate: rot([[0, 0], [0.5, 88], [0.9, 88]]), translate: move([[0, 0, 0], [0.5, -10, 6]]) } },
      slots: fade(all, 0.6, 1.0),
    })
    .build();
}

export const buildGuardianEyeRig = (): RigDef => buildFrostEyeRig(GUARD);
export const buildGuardianCrystalRig = (): RigDef => buildIceCrystalRig(GUARD);
export const buildGuardianCubeRig = (): RigDef => buildIceCubeRig(GUARD);
