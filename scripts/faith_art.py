"""Repaint the sorcery props on the 1024px masters: the officer's paper charm becomes a small Bible,
the final boss's fan becomes the ledger of names she sold and her bells become wooden name tags.

    python3 scripts/faith_art.py <folder with the original masters>
    for i in exorcist mudang-1 mudang-2 mudang-3; do python3 scripts/prepare_sprite_art.py --only $i; done

The originals are the masters as of commit d34cffa (git show d34cffa:art-source/sprites/...).
Coordinates are read off those files, so run it on them and never on its own output.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "art-source/sprites"
Z = 4
INK = (27, 28, 27)
RNG = np.random.default_rng(1821)


class Brush:
    """Draws one prop at four times size, gives it the paper grain of the originals and lays it on the figure."""

    def __init__(self, image):
        self.image = image
        self.layer = Image.new("RGBA", (image.width * Z, image.height * Z))
        self.d = ImageDraw.Draw(self.layer)

    def pts(self, points):
        return [(x * Z, y * Z) for x, y in points]

    def shape(self, points, fill, edge=5.5):
        p = self.pts(points)
        self.d.polygon(p, fill=fill + (255,))
        if edge:
            self.line(points + points[:1], INK, edge)

    def line(self, points, color, width):
        p, w = self.pts(points), width * Z
        self.d.line(p, fill=color + (255,), width=int(w), joint="curve")
        for x, y in p:
            self.d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=color + (255,))

    def done(self):
        layer = np.asarray(self.layer.resize(self.image.size, Image.Resampling.LANCZOS)).astype(np.float32)
        noise = Image.fromarray((RNG.random(layer.shape[:2]) * 255).astype(np.uint8))
        fine = np.asarray(noise.filter(ImageFilter.GaussianBlur(.8))).astype(np.float32) / 127.5 - 1
        wash = np.asarray(noise.filter(ImageFilter.GaussianBlur(9))).astype(np.float32) / 127.5 - 1
        layer[..., :3] *= (1 + .22 * fine + 1.6 * wash)[..., None]
        self.image.alpha_composite(Image.fromarray(np.clip(layer, 0, 255).astype(np.uint8), "RGBA"))


def keep(image, original, points):
    """Puts the painted fingers back over the new prop."""
    mask = Image.new("L", (image.width * Z, image.height * Z))
    ImageDraw.Draw(mask).polygon([(x * Z, y * Z) for x, y in points], fill=255)
    image.paste(original, (0, 0), mask.resize(image.size, Image.Resampling.LANCZOS))


def mix(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def bible(image):
    original, b = image.copy(), Brush(image)
    tl, tr, br, bl = (194, 430), (296, 401), (290, 563), (184, 572)
    # The page block shows along the fore edge and the foot.
    b.shape([tl, (tr[0] + 15, tr[1] + 7), (br[0] + 15, br[1] + 3), (bl[0] + 8, bl[1] + 7)], (232, 214, 176))
    for i in (5, 9):
        b.line([(tr[0] + i, tr[1] + 12), (br[0] + i, br[1] - 3)], (176, 152, 112), 1.4)
    b.shape([tl, tr, br, bl], (74, 50, 40))
    b.line([mix(tl, tr, .1), mix(bl, br, .1)], (48, 32, 27), 4)
    b.line([(tl[0] + 22, tl[1] + 3), (tr[0] - 9, tr[1] + 13)], (112, 80, 60), 2.6)
    top, foot = mix(tl, tr, .56), mix(bl, br, .56)
    b.line([mix(top, foot, .17), mix(top, foot, .66)], (222, 178, 88), 10)
    left, right = mix(tl, bl, .335), mix(tr, br, .335)
    b.line([mix(left, right, .31), mix(left, right, .81)], (222, 178, 88), 10)
    b.done()
    keep(image, original, [(194, 576), (203, 557), (213, 541), (226, 534), (250, 534), (262, 541), (264, 556),
                           (259, 564), (268, 580), (240, 600), (200, 600)])


def ledger(image, dx, dy, grey):
    original, b = image.copy(), Brush(image)
    at = lambda *ps: [(x + dx, y + dy) for x, y in ps]
    paper, shade = ((196, 190, 182), (156, 151, 144)) if grey else ((234, 222, 200), (196, 180, 155))
    cover = (72, 72, 68) if grey else (104, 44, 42)
    script = (92, 92, 88) if grey else (74, 62, 54)
    strike = (120, 134, 118) if grey else (190, 62, 54)
    b.shape(at((520, 474), (550, 474), (552, 506), (517, 506)), (38, 35, 38), 0)   # the fan's handle
    b.shape(at((460, 312), (548, 326), (650, 304), (660, 408), (542, 453), (458, 427)), cover)
    lt, st, rt = (468, 309), (549, 322), (643, 300)
    lb, sb, rb = (466, 416), (542, 443), (651, 399)
    b.shape(at(lt, mix(lt, st, .5), st, sb, mix(lb, sb, .5), lb), paper, 4)
    b.shape(at(st, mix(st, rt, .5), rt, rb, mix(sb, rb, .5), sb), paper, 4)
    for t in (.045, .09):
        b.line(at(mix(st, lt, t), mix(sb, lb, t)), shade, 3)
        b.line(at(mix(st, rt, t), mix(sb, rb, t)), shade, 3)
    # Columns of names, some of them struck out.
    for (t0, t1, b0, b1), n in (((st, lt, sb, lb), 4), ((st, rt, sb, rb), 5)):
        for i in range(n):
            t = .22 + .68 * i / (n - 1)
            head, foot = mix(t0, t1, t), mix(b0, b1, t)
            v = .12
            while v < .8:
                step = .07 + .05 * RNG.random()
                b.line(at(mix(head, foot, v), mix(head, foot, v + step)), script, 4.6)
                v += step + .075
            if i % 2:
                b.line(at(mix(head, foot, .1), mix(head, foot, .86)), strike, 3)
    b.done()
    keep(image, original, at((515, 460), (520, 449), (538, 438), (556, 444), (562, 456), (561, 470), (569, 488), (560, 494),
                             (545, 484), (520, 482)))


def tag(image, x, y, tilt, grey):
    b = Brush(image)
    c, s = np.cos(tilt), np.sin(tilt)
    at = lambda *ps: [(x + px * c - py * s, y + px * s + py * c) for px, py in ps]
    wood, dark = ((150, 147, 140), (104, 102, 97)) if grey else ((184, 146, 98), (134, 98, 62))
    b.shape(at((-13, -27), (13, -27), (20, -19), (20, 32), (-20, 32), (-20, -19)), wood, 5)
    b.line(at((14, -16), (14, 26)), dark, 4)
    b.line(at((-3, -18), (3, -18)), INK, 5)
    for y0, x0, x1 in ((-7, -9, 6), (1, -5, 7), (9, -9, 3), (17, -7, 6), (24, -9, 1)):   # a name, brushed small
        b.line(at((x0, y0), (x1, y0 + 1)), INK, 3.6)
    b.done()


def lock(image, x, y, tilt):
    """The contract chain keeps its locks; the charm script on them becomes a keyhole."""
    b = Brush(image)
    c, s = np.cos(tilt), np.sin(tilt)
    at = lambda *ps: [(x + px * c - py * s, y + px * s + py * c) for px, py in ps]
    b.shape(at((-17, -18), (17, -18), (17, 18), (-17, 18)), (150, 78, 158), 0)
    b.line(at((0, -5), (0, -4.5)), (250, 214, 252), 13)
    b.line(at((0, -4), (0, 11)), (250, 214, 252), 6)
    b.done()


BELLS = {
    "mudang-1": [(520, 214), (553, 200), (388, 538), (310, 618), (491, 611), (546, 714), (643, 665)],
    "mudang-2": [(517, 214), (551, 200), (384, 538), (306, 617), (487, 612), (543, 714), (642, 666)],
    "mudang-3": [(420, 248), (459, 228), (364, 584), (309, 684), (479, 667), (537, 764), (622, 693)],
}


def main():
    source = Path(sys.argv[1])
    load = lambda name: Image.open(source / name).convert("RGBA")
    officer = load("exorcist.png")
    bible(officer)
    officer.save(OUT / "ally/exorcist.png", compress_level=8)
    for name, (dx, dy) in (("mudang-1", (0, 0)), ("mudang-2", (-4, 0)), ("mudang-3", (-80, 21))):
        image, grey = load(name + ".png"), name == "mudang-3"
        ledger(image, dx, dy, grey)
        for i, (x, y) in enumerate(BELLS[name]):
            tag(image, x, y + 3, (.16, -.12, .2, .22, -.05, -.14, .1)[i], grey)
        if name == "mudang-2":
            for x, y, tilt in ((482, 514, .3), (362, 608, -.13)):
                lock(image, x, y, tilt)
        image.save(OUT / "final" / (name + ".png"), compress_level=8)


if __name__ == "__main__":
    main()
