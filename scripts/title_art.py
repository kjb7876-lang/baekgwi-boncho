"""Compose the title screen layers from the paintings and characters already in this repository.

    python3 scripts/title_art.py <NotoSerifKR-Bold.otf> [layer ...]     write src/assets/title/*.webp

Nothing new is painted by hand and nothing is downloaded: the fortress painting, the character sources in
art-source/sprites and the bundled heading typeface are relit, layered and lettered here, so every layer can be
made again. The layers share one 1440 x 2340 stage; the middle 1080 px are what a phone always shows.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src/assets/title"
CAST = ROOT / "art-source/sprites"
W, H, MID = 1440, 2340, 720
BASE = 1590  # stage row of the gate's foot
ZOOM = 2.6
RNG = np.random.default_rng(37)


def noise(w, h, cells, seed=0, octaves=4):
    """Smooth cloud-like field in 0..1."""
    rng = np.random.default_rng(1000 + seed)
    total, weight = np.zeros((h, w), np.float32), 0.0
    for o in range(octaves):
        cw, ch = max(2, int(cells[0] * 2**o)), max(2, int(cells[1] * 2**o))
        grid = Image.fromarray((rng.random((ch, cw)) * 255).astype(np.uint8))
        total += np.asarray(grid.resize((w, h), Image.BICUBIC), np.float32) / 255 / 2**o
        weight += 1 / 2**o
    total /= weight
    return np.clip((total - total.min()) / (np.ptp(total) + 1e-6), 0, 1)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grade(rgb, mul, add=(0, 0, 0), sat=1.0):
    g = rgb @ np.array([.3, .59, .11], np.float32)
    rgb = g[..., None] + (rgb - g[..., None]) * sat
    return rgb * np.array(mul, np.float32) + np.array(add, np.float32)


def upscale(im, size):
    """Enlarge a painting in small steps, sharpening the ink lines a little after each one."""
    while im.width * 1.7 < size[0]:
        im = im.resize((int(im.width * 1.6), int(im.height * 1.6)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 70, 2))
    return im.resize(size, Image.LANCZOS).filter(ImageFilter.UnsharpMask(2.4, 90, 2))


def painting():
    """The fortress painting on the stage, gate in the middle. Returns rgb and the stage row of its top edge."""
    src = Image.open(ROOT / "src/assets/fortress-outpost.webp").convert("RGB")
    half = W / ZOOM / 2
    crop = src.crop((round(1001 - half), 0, round(1001 + half), src.height))
    big = upscale(crop, (W, round(src.height * ZOOM)))
    return np.asarray(big, np.float32) / 255, BASE - round(240 * ZOOM)


def sky():
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    v = y / 1560
    top, mid, low = (np.array(c, np.float32) / 255 for c in ((9, 14, 24), (38, 30, 44), (132, 66, 52)))
    base = np.where(v[..., None] < .5, top + (mid - top) * smooth(0, .5, v)[..., None], mid + (low - mid) * smooth(.5, 1.0, v)[..., None])
    cloud = noise(W, H, (3, 9), 1, 5)
    streak = noise(W, H, (2, 22), 2, 4)
    glow = np.exp(-(((x - 800) / 620) ** 2 + ((y - 840) / 520) ** 2))
    base = base * (.72 + .5 * cloud)[..., None]
    base += glow[..., None] * np.array([.34, .12, .07], np.float32)
    lit = smooth(.56, .86, streak) * (.25 + glow) * smooth(200, 700, y)
    base += lit[..., None] * np.array([.36, .15, .10], np.float32)
    # The moon the ghost stands against.
    mx, my, r = 800, 850, 330
    d = np.hypot(x - mx, y - my)
    seas = noise(W, H, (7, 11), 3, 4)
    face = np.stack([np.full_like(d, .97), .53 + .13 * (my + r - y) / (2 * r), .33 + .12 * (my + r - y) / (2 * r)], -1)
    face *= (.8 + .28 * seas)[..., None]
    face *= (1 - .34 * smooth(.62, 1, d / r))[..., None]
    disc = 1 - smooth(r - 3, r + 3, d)
    veil = smooth(.45, .8, noise(W, H, (3, 26), 5, 4))
    disc *= 1 - .55 * veil * smooth(my - 60, my + r, y)
    base = base * (1 - disc[..., None]) + face * disc[..., None]
    halo = np.exp(-np.clip(d - r, 0, None) / 120) * (d > r - 2)
    base += halo[..., None] * np.array([.46, .17, .09], np.float32) * .8
    # Stars near the top.
    stars = Image.new("L", (W, H))
    pen = ImageDraw.Draw(stars)
    for _ in range(150):
        sx, sy = RNG.integers(0, W), int(RNG.random() ** 1.6 * 620)
        s = RNG.random()
        pen.ellipse((sx, sy, sx + 1 + 2 * s, sy + 1 + 2 * s), fill=int(70 + 150 * s))
    base += (np.asarray(stars, np.float32) / 255 * (1 - cloud))[..., None] * np.array([.8, .82, .9], np.float32)
    art, oy = painting()
    # The painting's own mountains and evening clouds come in under the new sky.
    far = grade(art, (.62, .5, .54), (.02, .012, .02), .9)
    rows = np.arange(art.shape[0], dtype=np.float32)
    mask = smooth(10, 190, rows)[:, None] * np.ones((1, W), np.float32)
    lum = art @ np.array([.3, .59, .11], np.float32)
    keep = np.clip(1.25 - lum * 1.35, 0, 1)  # dark ridges cover the moon, bright haze lets it through
    mask *= .35 + .65 * keep
    end = min(H, oy + art.shape[0])
    part = slice(oy, end)
    base[part] = base[part] * (1 - mask[: end - oy, :, None]) + far[: end - oy] * mask[: end - oy, :, None]
    return base[:1500]


GATE = [(911, 128), (915, 121), (921, 119), (932, 118), (942, 110), (946, 103), (953, 99), (947, 97), (941, 95), (936, 92),
        (911, 97), (909, 93), (921, 90), (937, 87), (949, 81), (952, 76), (956, 80), (975, 81), (1000, 81), (1025, 81), (1046, 80), (1049, 76),
        (1053, 81), (1064, 87), (1080, 91), (1093, 93), (1092, 97), (1070, 104), (1066, 111), (1071, 118), (1086, 119), (1099, 122),
        (1098, 128), (1083, 137), (1080, 160), (922, 160), (920, 137)]


def gate():
    art, oy = painting()
    h = min(art.shape[0], H - oy)
    art = art[:h]
    y, x = np.mgrid[0:h, 0:W].astype(np.float32)
    # Houses and pines behind the wall stand in mist, so their upper edge fades; the gate tower is cut out by hand.
    mist = noise(W, h, (6, 5), 7, 4)
    edge = (128 + 16 * (mist - .5)) * ZOOM
    alpha = smooth(edge - 60, edge + 34, y)
    tower = Image.new("L", (W * 2, h * 2))
    ImageDraw.Draw(tower).polygon([((px - 1001) * ZOOM * 2 + W, py * ZOOM * 2) for px, py in GATE], fill=255)
    tower = np.asarray(tower.resize((W, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.8)), np.float32) / 255
    alpha = np.maximum(alpha, tower)
    rgb = grade(art, (.66, .55, .56), (.0, .002, .012), .86)
    # Lit windows and the open gateway keep their fire.
    warm = smooth(.14, .34, art[..., 0] - art[..., 2]) * smooth(.45, .72, art[..., 0]) * (y > 108 * ZOOM)
    rgb = rgb * (1 - warm[..., None]) + art * np.array([1.12, .86, .58], np.float32) * warm[..., None]
    bloom = np.asarray(Image.fromarray((np.clip(warm, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(26)), np.float32) / 255
    rgb += bloom[..., None] * np.array([.50, .24, .08], np.float32)
    # Rim of moonlight along the tower's ridges.
    shift = np.roll(tower, 5, 0)
    rim = np.clip(tower - shift, 0, 1)
    rgb += rim[..., None] * np.array([.52, .22, .12], np.float32)
    # Ground: darker toward the viewer, so the soldiers stand out and the buttons sit on calm paint.
    g = smooth(240 * ZOOM - 20, 330 * ZOOM, y)
    dark = np.array([.035, .046, .050], np.float32)
    turf = noise(W, h, (26, 60), 11, 4)
    rgb = rgb * (1 - .80 * g[..., None]) + dark * (.80 * g[..., None])
    rgb += (g * (turf - .5) * .055)[..., None] * np.array([1.0, .9, .8], np.float32)
    pool = np.exp(-(((x - MID) / 430) ** 2 + ((y - 268 * ZOOM) / 92) ** 2))
    rgb += (pool * (.75 + .5 * turf))[..., None] * np.array([.27, .135, .06], np.float32)
    end = smooth(330 * ZOOM, 430 * ZOOM, y)
    rgb = rgb * (1 - end[..., None]) + np.array([.030, .042, .046], np.float32) * end[..., None]
    return np.dstack([np.clip(rgb, 0, 1), alpha]), oy


def figure(name, height, flip=False):
    im = Image.open(CAST / name).convert("RGBA")
    im = im.crop(im.getbbox())
    im = im.resize((round(im.width * height / im.height), height), Image.LANCZOS)
    return im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im


def relight(im, mul, rim, rim_dir, width=5, strength=1.0, sat=.92, lift=(0, 0, 0)):
    """Evening paint over a daylight figure: tint, then a rim of light just inside the ink outline."""
    a = np.asarray(im, np.float32) / 255
    rgb, alpha = a[..., :3], a[..., 3]
    rgb = grade(rgb, mul, lift, sat)
    solid = Image.fromarray((alpha * 255).astype(np.uint8))
    inner = solid.filter(ImageFilter.MinFilter(2 * max(1, width // 3) + 1))
    moved = ImageChops.offset(inner, round(rim_dir[0] * width * 1.7), round(rim_dir[1] * width * 1.7))
    edge = ImageChops.subtract(inner, moved).filter(ImageFilter.GaussianBlur(width * .34))
    edge = np.asarray(edge, np.float32) / 255 * strength
    rgb += edge[..., None] * np.array(rim, np.float32)
    return np.dstack([np.clip(rgb, 0, 1), alpha])


def over(dst, src, x, y):
    h, w = src.shape[:2]
    x0, y0, x1, y1 = max(0, x), max(0, y), min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]
    d = dst[y0:y1, x0:x1]
    sa, da = s[..., 3:4], d[..., 3:4]
    oa = sa + da * (1 - sa)
    d[..., :3] = np.where(oa > 0, (s[..., :3] * sa + d[..., :3] * da * (1 - sa)) / np.maximum(oa, 1e-6), 0)
    d[..., 3:4] = oa


# Centre, half length, half height and tilt of each eye on the 1020 px tall ghost.
EYES = [(197, 242, 21, 5.5, -.62), (268, 182, 14, 4, -.16), (316, 171, 14, 4, -.12), (377, 175, 11, 4, .42), (411, 195, 11, 4, .5)]


def ghost():
    im = figure("boss/h24-sinsa-goejil-daegwi.png", 1020)
    raw = np.asarray(im, np.float32) / 255
    lit = relight(im, (.60, .42, .47), (1.0, .46, .26), (-.15, 1), 8, .9, .8, (-.055, -.052, -.036))
    rgb, alpha = lit[..., :3], lit[..., 3]
    # The burning side keeps its embers, the frozen side its cold breath.
    ember = smooth(.22, .5, raw[..., 0] - raw[..., 2]) * smooth(.4, .8, raw[..., 0])
    rgb = rgb * (1 - ember[..., None]) + np.array([1.0, .40, .16], np.float32) * (raw[..., :1] * 1.05) * ember[..., None]
    cold = smooth(.72, .95, raw[..., 2]) * (1 - ember)
    rgb += cold[..., None] * np.array([.10, .13, .19], np.float32)
    h, w = alpha.shape
    y = np.arange(h, dtype=np.float32)[:, None]
    mist = noise(w, h, (4, 5), 9, 4)
    fade = 1 - smooth(h * .60, h * .90, y + 90 * (mist - .5))
    bloom = np.asarray(Image.fromarray((np.clip(ember * alpha, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14)), np.float32) / 255
    rgb += bloom[..., None] * np.array([.55, .18, .05], np.float32)
    # Eyes of the three faces.
    fire = Image.new("L", (w, h))
    for ex, ey, half, tall, tilt in EYES:
        t = np.linspace(-1, 1, 17)
        lens = [(half * v, -tall * (1 - v * v)) for v in t] + [(half * v, tall * .8 * (1 - v * v)) for v in t[::-1]]
        c, s = np.cos(tilt), np.sin(tilt)
        ImageDraw.Draw(fire).polygon([(ex + px * c - py * s, ey + px * s + py * c) for px, py in lens], fill=255)
    core = np.asarray(fire.filter(ImageFilter.GaussianBlur(1.1)), np.float32) / 255
    aura = np.asarray(fire.filter(ImageFilter.GaussianBlur(13)), np.float32) / 255
    rgb = rgb * (1 - core[..., None]) + np.array([1.0, .86, .52], np.float32) * core[..., None]
    rgb += np.clip(aura * 3.2, 0, 1)[..., None] * np.array([.85, .26, .06], np.float32) * .8
    return np.dstack([np.clip(rgb, 0, 1), alpha * fade])


def troop(cast, h):
    """A row of soldiers on a 1080 px wide strip. cast: file, height, centre x, foot y, mirrored."""
    strip = np.zeros((h, 1080, 4), np.float32)
    for name, height, cx, foot, flip, light in cast:
        im = figure("ally/" + name + ".png", height, flip)
        lit = relight(im, light, (1.0, .56, .32), (.25 if flip else -.25, 1), max(3, height // 105), .8, .98, (.01, .006, .012))
        shade = Image.new("L", (1080, h))
        ImageDraw.Draw(shade).ellipse((cx - height * .36, foot - height * .055, cx + height * .36, foot + height * .045), fill=190)
        shade = np.asarray(shade.filter(ImageFilter.GaussianBlur(9)), np.float32) / 255
        over(strip, np.dstack([np.zeros((h, 1080, 3), np.float32) + .02, shade]), 0, 0)
        over(strip, lit, round(cx - im.width / 2), foot - height)
    return strip


def logo(font_path):
    """한약 BANG! 2, cut like a gilded signboard over one stroke of red ink."""
    w, h = 1040, 600
    canvas = np.zeros((h, w, 4), np.float32)
    # Ink stroke with dry-brush edges.
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    hair = noise(w, h, (3, 60), 21, 3)
    lane = (y - 412 + 26 * np.sin(x / 210)) / 92
    body = 1 - smooth(.62, 1.05, np.abs(lane) + .5 * (hair - .5) + .35 * smooth(760, 1020, x) + .5 * smooth(130, 20, x))
    dry = smooth(.30, .62, hair + .55 * (1 - smooth(420, 1010, x))) * smooth(6, 120, x) * (1 - smooth(w - 150, w - 8, x))
    ink = body * dry
    canvas[..., :3] = np.array([.60, .125, .085], np.float32) * (.72 + .5 * hair)[..., None]
    canvas[..., 3] = np.clip(ink, 0, 1) * .96

    def letters(text, size, cx, cy, slant=0.0, squeeze=1.0):
        font = ImageFont.truetype(font_path, size)
        box = font.getbbox(text)
        tw, th = box[2] - box[0], box[3] - box[1]
        pad = 60
        im = Image.new("L", (tw + pad * 2, th + pad * 2))
        ImageDraw.Draw(im).text((pad - box[0], pad - box[1]), text, font=font, fill=255, stroke_width=max(1, size // 60), stroke_fill=255)
        if slant:
            im = im.transform(im.size, Image.AFFINE, (1, slant, -slant * im.height / 2, 0, 1, 0), Image.BICUBIC)
        if squeeze != 1:
            im = im.resize((round(im.width * squeeze), im.height), Image.LANCZOS)
        full = Image.new("L", (w, h))
        full.paste(im, (round(cx - im.width / 2), round(cy - im.height / 2)))
        return full

    def gild(mask, top, low, edge, deep=9):
        solid = np.asarray(mask, np.float32) / 255
        fat = mask.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(1.4))
        drop = np.asarray(ImageChops.offset(fat, 0, deep).filter(ImageFilter.GaussianBlur(7)), np.float32) / 255
        over(canvas, np.dstack([np.zeros((h, w, 3), np.float32) + np.array([.02, .012, .01], np.float32), drop * .85]), 0, 0)
        over(canvas, np.dstack([np.zeros((h, w, 3), np.float32) + np.array(edge, np.float32), np.asarray(fat, np.float32) / 255]), 0, 0)
        rows = np.where(solid.max(1) > .2)[0]
        t = np.clip((y - rows[0]) / max(1, rows[-1] - rows[0]), 0, 1)
        metal = np.array(top, np.float32) + (np.array(low, np.float32) - np.array(top, np.float32)) * smooth(.12, .95, t)[..., None]
        metal *= (.93 + .14 * noise(w, h, (40, 12), 23, 3))[..., None]
        sheen = np.exp(-((t - .42 - .06 * np.sin(x / 70)) / .055) ** 2)
        metal += sheen[..., None] * np.array([.10, .08, .04], np.float32)
        lightup = np.clip(solid - np.asarray(ImageChops.offset(mask, 0, 4).filter(ImageFilter.GaussianBlur(1)), np.float32) / 255, 0, 1)
        shadow = np.clip(solid - np.asarray(ImageChops.offset(mask, 0, -5).filter(ImageFilter.GaussianBlur(1.5)), np.float32) / 255, 0, 1)
        metal += lightup[..., None] * .30 - shadow[..., None] * np.array([.30, .30, .22], np.float32)
        over(canvas, np.dstack([np.clip(metal, 0, 1), solid]), 0, 0)

    gild(letters("한약", 318, 420, 168, 0, 1.04), (1.0, .93, .72), (.86, .56, .22), (.11, .055, .035))
    gild(letters("BANG!", 186, 430, 440, .20, 1.06), (1.0, .98, .90), (.98, .80, .47), (.15, .035, .025), 7)
    gild(letters("2", 400, 872, 300, .06, 1.0), (1.0, .70, .42), (.74, .16, .09), (.10, .03, .025))
    return canvas


def mist(w=1200, h=300):
    """A bank of mist that repeats sideways, so it can drift for ever."""
    total, weight = np.zeros((h, w), np.float32), 0
    rng = np.random.default_rng(5)
    for o in range(5):
        cw, ch = 3 * 2**o, max(2, 2**o)
        grid = (rng.random((ch, cw)) * 255).astype(np.uint8)
        grid = np.concatenate([grid, grid, grid], 1)  # wrap by drawing three copies and keeping the middle
        big = Image.fromarray(grid).resize((w * 3, h), Image.BICUBIC).crop((w, 0, w * 2, h))
        total += np.asarray(big, np.float32) / 255 / 1.7**o
        weight += 1 / 1.7**o
    total /= weight
    y = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    alpha = smooth(.40, .80, total) * smooth(0, .45, y) * (1 - smooth(.55, 1, y))
    return np.dstack([np.ones((h, w, 3), np.float32) * np.array([.86, .62, .54], np.float32), alpha * .9])


def grain(rgb, amount=.022):
    return rgb + (RNG.random(rgb.shape[:2]).astype(np.float32)[..., None] - .5) * amount * 2


def save(name, arr, quality):
    arr = np.clip(arr, 0, 1)
    mode = "RGBA" if arr.shape[2] == 4 else "RGB"
    im = Image.fromarray((arr * 255 + .5).astype(np.uint8), mode)
    path = OUT / name
    im.save(path, quality=quality, method=6)
    print(f"{path.relative_to(ROOT)}   {im.width} x {im.height}   {path.stat().st_size:,} bytes")


BACK = [("marksman", 350, 372, 430, True, (.52, .45, .5)), ("hunter", 372, 150, 520, True, (.62, .54, .58)),
        ("gunner", 380, 930, 520, False, (.62, .54, .58))]
FRONT = [("guard", 452, 226, 560, True, (.84, .74, .76)), ("exorcist", 456, 880, 560, False, (.84, .74, .76)),
         ("missionary", 484, 690, 586, False, (.90, .80, .8)), ("healer", 452, 474, 602, False, (.94, .84, .84))]


def main():
    font = sys.argv[1]
    only = sys.argv[2:]
    OUT.mkdir(parents=True, exist_ok=True)
    layers = {
        "sky": lambda: save("sky.webp", grain(sky()), 74),
        "ghost": lambda: save("ghost.webp", ghost(), 80),
        "gate": lambda: save("gate.webp", (lambda w: np.dstack([grain(w[..., :3], .018), w[..., 3]]))(gate()[0]), 74),
        "back": lambda: save("back.webp", troop(BACK, 560), 80),
        "front": lambda: save("front.webp", troop(FRONT, 640), 84),
        "mist": lambda: save("mist.webp", mist(), 60),
        "logo": lambda: save("logo.webp", logo(font), 88),
    }
    for name, make in layers.items():
        if not only or name in only:
            make()


if __name__ == "__main__":
    main()
