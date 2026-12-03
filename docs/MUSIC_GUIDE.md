# Music & sound guide (دليل الموسيقى والأصوات)

Everything you hear is **made in code** today (a small chiptune synth, no audio files).
You can change it in two ways: edit the notes, or (for sound effects) drop in real files.

## 1. Where things are

| What | File |
|---|---|
| Music tracks (notes, speed, drums) | `apps/client/src/audio/music.ts` → `MUSIC` |
| Which track plays where | `apps/client/src/config/levelArt.ts` → `BIOME_MUSIC` (forest `level1`, ice `level2`, lava `level3`, pyramid `boss`); the menu plays `menu` |
| Sound effects (shoot, hit, coin…) | `apps/client/src/audio/soundBank.ts` → `SOUND_BANK` |
| Which event plays which sound | `apps/client/src/audio/SoundDirector.ts` |
| Volume settings | Settings screen (saved per player) |

## 2. Edit a music track (no tools needed, just a text editor)

A track looks like this:

```ts
level1: {
  bpm: 104,          // speed (beats per minute)
  root: 0,           // key: semitones from A4 (0 = A, -9 = C, -5 = E)
  lanes: [
    // one lane = one instrument line; it loops on its own
    { wave: 'triangle', octave: -2, length: 2, volume: 0.24, notes: [0, _, 0, _, 7, _, ...] },
  ],
  drums: 'k...s...k.k.s...', // per 16th note: k = kick, s = snare, h = hi-hat, . = rest
  drumVolume: 0.08,
},
```

- **notes**: one entry per 16th note. A number = semitones above `root` (0 = root, 3 = minor third,
  7 = fifth, 12 = one octave up, negative = lower). `_` = silence.
- **wave**: `'square'` (sharp, 8-bit), `'triangle'` (soft bass), `'sine'` (very soft), `'saw'` (buzzy), `'noise'` (hiss).
- **octave**: move the whole lane up/down (-2 = two octaves down → bass).
- **length**: how many 16ths each note lasts.
- **volume**: keep lanes between 0.05 and 0.3 (they add up).
- Lanes of different lengths loop independently — that gives variation for free.

To add a NEW track: add its id to `MusicTrackId` (top of `music.ts`), add the track to `MUSIC`, and
use it in `levelArt.ts` (e.g. give the pyramid its own track instead of `boss`).

Test: `pnpm dev`, open http://localhost:5173 (`?level=10` starts on level 10). The page reloads by itself when you save.

## 3. Use real audio files

- **Sound effects** already support files: put the file in `apps/client/public/assets/audio/`
  (e.g. `coin.ogg`) and set `file: 'audio/coin.ogg'` on that entry in `soundBank.ts`. Files are loaded
  first; entries without a file stay synthesized. Use `.ogg` or `.mp3`, short and normalised.
- **Music files** (mp3/ogg): put them in `apps/client/public/assets/audio/music/` named after the
  track id — `menu.ogg`, `level1.ogg` (Forest), `level2.ogg` (Ice), `level3.ogg` (Lava), `boss.ogg`
  (Pyramid and bosses). `.ogg` is tried first, then `.mp3`. The file loops; a track without a file keeps
  playing its code version. Make the loop seamless (the end flows into the start).

## 4. Rules

- Only original music, or music you have the rights to (no songs from other games or artists).
- Keep the files small (the game is also an Android APK): music ~1–3 MB per track, effects < 100 KB.
