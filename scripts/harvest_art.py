#!/usr/bin/env python3
"""수확 화면의 뒷산(src/assets/harvest/valley.webp)을 전장 원화에서 만든다.

art-source/battle-landscape.png의 하늘을 투명하게 도려내고 붉은 해를 지운다. 하늘빛과 해는 화면이 직접 그려서
수확 시간이 흐르는 만큼 해가 산 너머로 진다. 새로 내려받거나 생성한 그림은 없다.

    python3 scripts/harvest_art.py
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SUN = (800, 890)          # columns the painted sun covers
SHORE = 318               # the painting is cut just under the shoreline
LEFT = 176                # the pine and the pharmacy roof stand left of this column
BIRDS = ((576, 640, 101), (762, 800, 96))   # columns with birds in front of the sky, and the row to look below


def ridge_line(lum):
    """First row of each column where the sky ends: the haze brightens downwards, a ridge is a lasting drop."""
    h, w = lum.shape
    line = np.zeros(w)
    start = {x: y for a, b, y in BIRDS for x in range(a, b)}
    for x in range(w):
        col, best, found = lum[:, x], 0.0, h - 1
        for y in range(start.get(x, 6), h - 12):
            best = max(best, col[max(0, y - 4):y + 1].mean())
            if col[y:y + 9].mean() < best - 9 and col[y] < best - 7:
                found = y
                break
        line[x] = found
    a, b = SUN
    line[a:b] = np.interp(np.arange(a, b), [a - 1, b], [line[a - 2], line[b + 1]])
    smooth = line.copy()
    for x in range(LEFT, w):                       # a stray cloud stroke must not cut a notch into a hill
        near = line[max(LEFT, x - 5):x + 6]
        if abs(line[x] - np.median(near)) > 7:
            smooth[x] = np.median(near)
    return smooth


def main():
    art = Image.open(ROOT / 'art-source/battle-landscape.png').convert('RGB')
    px = np.asarray(art)[:SHORE].astype(np.float32)
    lum = px @ np.array([.3, .59, .11], np.float32)
    h, w = lum.shape
    line = ridge_line(lum)
    rows = np.arange(h)[:, None]
    alpha = np.clip(rows - line[None, :] + .5, 0, 1)
    # Pine needles and the eaves let the sky through: there the ink itself is the mask.
    sky = np.interp(np.arange(h), [0, 110, h], [176, 206, 206])[:, None]
    ink = np.clip((sky - lum - 16) / 46, 0, 1)
    solid = np.clip((rows - 118) / 34, 0, 1)       # the haze behind the trunk thickens towards the ground
    alpha[:, :LEFT] = np.where(rows < 150, np.maximum(ink[:, :LEFT], alpha[:, :LEFT] * solid), alpha[:, :LEFT])
    # The hills behind the sun take their colour from the slopes on either side.
    a, b = SUN
    for y in range(h):
        k = np.linspace(0, 1, b - a)[:, None]
        if y < 128:
            px[y, a:b] = px[y, a - 6] * (1 - k) + px[y, b + 5] * k
    fade = np.clip((h - rows) / 26, 0, 1)          # melts into the field below
    out = np.dstack([px, 255 * alpha * fade]).clip(0, 255).astype(np.uint8)
    picture = Image.fromarray(out, 'RGBA')
    dest = ROOT / 'src/assets/harvest'
    dest.mkdir(parents=True, exist_ok=True)
    picture.save(dest / 'valley.webp', quality=82, method=6, alpha_quality=88)
    print('valley.webp', picture.size, (dest / 'valley.webp').stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
