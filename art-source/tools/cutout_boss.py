"""
Cut the Gravemaw boss out of its source art and export a game sprite.

The source (art-source/bosses/crimson_boss_source.png) has a checkerboard *painted into* the
image instead of real transparency. Background = near-grey pixels brighter than 200 that are
connected to the image edge (the dark outline protects the white hair), plus one enclosed
checker pocket between the left flame and the arm.

Usage:  python art-source/tools/cutout_boss.py <size> [nearest|box]
  size    output square size in px (48 or 96)
  method  nearest = nearest-neighbor (default), box = area-average then hard alpha
Writes apps/client/public/assets/bosses/crimson_boss.png
"""
import sys
from collections import deque

from PIL import Image

SRC = 'art-source/bosses/crimson_boss_source.png'
OUT = 'apps/client/public/assets/bosses/crimson_boss.png'
POCKET_SEED = (234, 390)  # inside the enclosed checker pocket


def is_bg(c):
    return min(c) >= 200 and max(c) - min(c) <= 14


def cutout() -> Image.Image:
    im = Image.open(SRC).convert('RGB')
    px = im.load()
    w, h = im.size
    seen = bytearray(w * h)
    q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
    q.append(POCKET_SEED)
    while q:
        x, y = q.popleft()
        if not (0 <= x < w and 0 <= y < h):
            continue
        i = y * w + x
        if seen[i] or not is_bg(px[x, y]):
            continue
        seen[i] = 1
        q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    rgba = im.convert('RGBA')
    rp = rgba.load()
    for y in range(h):
        for x in range(w):
            if seen[y * w + x]:
                rp[x, y] = (0, 0, 0, 0)
    return rgba.crop(rgba.getbbox())


def fit(fig: Image.Image, size: int, method: str) -> Image.Image:
    fw, fh = fig.size
    s = size / max(fw, fh)
    nw, nh = max(1, round(fw * s)), max(1, round(fh * s))
    if method == 'box':
        # area-average on premultiplied colour, then a hard alpha cut (keeps pixel-art edges)
        small = fig.resize((nw, nh), Image.BOX, reducing_gap=None)
        sp = small.load()
        for y in range(nh):
            for x in range(nw):
                r, g, b, a = sp[x, y]
                sp[x, y] = (r, g, b, 255) if a >= 128 else (0, 0, 0, 0)
    else:
        small = fig.resize((nw, nh), Image.NEAREST)
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    out.paste(small, ((size - nw) // 2, size - nh), small)
    return out


if __name__ == '__main__':
    size = int(sys.argv[1]) if len(sys.argv) > 1 else 48
    method = sys.argv[2] if len(sys.argv) > 2 else 'nearest'
    fit(cutout(), size, method).save(OUT)
    print(f'wrote {OUT} ({size}x{size}, {method})')
