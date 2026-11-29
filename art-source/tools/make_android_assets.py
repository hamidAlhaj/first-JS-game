"""
Placeholder Android launcher icon + splash screen for "Alaa".

Inputs : art-source/app/alaa_sprite.png (16x24 hero placeholder, exported from the game)
Outputs: apps/client/android/app/src/main/res/mipmap-*/ic_launcher*.png  (legacy + round + adaptive foreground)
         apps/client/android/app/src/main/res/values/ic_launcher_background.xml
         apps/client/android/app/src/main/res/drawable*/splash.png      (every existing splash, same size)
         art-source/app/icon_512.png, splash_preview.png                (previews / store icon)

Run from the repo root:  python art-source/tools/make_android_assets.py
Replace with real art later: overwrite the same files (or use Android Studio's Image Asset tool).
"""
import glob
import os

from PIL import Image, ImageDraw

RES = 'apps/client/android/app/src/main/res'
HERO = Image.open('art-source/app/alaa_sprite.png').convert('RGBA')
BG_TOP = (18, 64, 72)       # teal (Alaa's cloak)
BG_BOTTOM = (11, 11, 18)    # game background
GOLD = (255, 213, 74)
AMBER = (255, 159, 28)

DENSITY = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}


def gradient(w: int, h: int) -> Image.Image:
    im = Image.new('RGBA', (w, h))
    px = im.load()
    for y in range(h):
        t = y / max(1, h - 1)
        c = tuple(round(BG_TOP[i] * (1 - t) + BG_BOTTOM[i] * t) for i in range(3))
        for x in range(w):
            px[x, y] = (*c, 255)
    return im


def bolt(size: int) -> Image.Image:
    """Gold Golden-Surge lightning bolt (amber glow behind a gold core)."""
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pts = [(0.62, 0.02), (0.22, 0.56), (0.47, 0.56), (0.36, 0.98), (0.80, 0.40), (0.55, 0.40), (0.68, 0.02)]
    poly = [(x * size, y * size) for x, y in pts]
    d.polygon(poly, fill=AMBER)
    inner = [(0.5 + (x - 0.5) * 0.78, 0.5 + (y - 0.5) * 0.86) for x, y in pts]
    d.polygon([(x * size, y * size) for x, y in inner], fill=GOLD)
    return im


def hero_layer(canvas: int, hero_height_frac: float, with_bolt: bool) -> Image.Image:
    """Transparent layer: bolt behind, pixel-art hero (whole-number scale) on top, centred."""
    layer = Image.new('RGBA', (canvas, canvas), (0, 0, 0, 0))
    if with_bolt:
        b = bolt(round(canvas * hero_height_frac * 0.95))
        layer.alpha_composite(b, ((canvas - b.width) // 2 + round(canvas * 0.08), (canvas - b.height) // 2))
    scale = max(1, int(canvas * hero_height_frac / HERO.height))
    h = HERO.resize((HERO.width * scale, HERO.height * scale), Image.NEAREST)
    layer.alpha_composite(h, ((canvas - h.width) // 2, (canvas - h.height) // 2))
    return layer


def legacy_icon(size: int, round_mask: bool) -> Image.Image:
    im = gradient(size, size)
    im.alpha_composite(hero_layer(size, 0.72, True))
    mask = Image.new('L', (size, size), 0)
    md = ImageDraw.Draw(mask)
    if round_mask:
        md.ellipse((0, 0, size - 1, size - 1), fill=255)
    else:
        md.rounded_rectangle((0, 0, size - 1, size - 1), radius=round(size * 0.18), fill=255)
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


def main() -> None:
    os.makedirs('art-source/app', exist_ok=True)
    for name, k in DENSITY.items():
        folder = f'{RES}/mipmap-{name}'
        os.makedirs(folder, exist_ok=True)
        legacy = round(48 * k)
        legacy_icon(legacy, False).save(f'{folder}/ic_launcher.png')
        legacy_icon(legacy, True).save(f'{folder}/ic_launcher_round.png')
        # adaptive icon foreground: 108dp canvas, art inside the 66dp safe zone (~61%)
        fg = round(108 * k)
        hero_layer(fg, 0.5, True).save(f'{folder}/ic_launcher_foreground.png')

    with open(f'{RES}/values/ic_launcher_background.xml', 'w', encoding='utf-8') as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
                '    <color name="ic_launcher_background">#12404A</color>\n</resources>\n')

    splashes = glob.glob(f'{RES}/drawable*/splash.png')
    for path in splashes:
        w, h = Image.open(path).size
        im = gradient(w, h)
        side = min(w, h)
        layer = hero_layer(side, 0.42, True)
        im.alpha_composite(layer, ((w - side) // 2, (h - side) // 2))
        im.convert('RGB').save(path)

    legacy_icon(512, False).save('art-source/app/icon_512.png')
    prev = gradient(800, 450)
    prev.alpha_composite(hero_layer(450, 0.42, True), (175, 0))
    prev.save('art-source/app/splash_preview.png')
    print(f'icons: {len(DENSITY)} densities, splashes: {len(splashes)}')


if __name__ == '__main__':
    main()
