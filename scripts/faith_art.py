"""Repaint the 1024px masters so the two sides read at a glance: the defenders carry the Bible, the cross and
a doctor's bag, and the ghosts wear the paper charms of the sorceress who raised them.

    python3 scripts/faith_art.py <folder with the original masters>
    python3 scripts/prepare_sprite_art.py --only <each id printed>

The originals are the masters as of commit d34cffa (git show d34cffa:art-source/sprites/...), all in one folder.
Coordinates are read off those files, so run it on them and never on its own output.
"""
import json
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

    def done(self, settle=False, burn=0.0, opacity=1.0):
        """settle: the prop takes the figure's light and shade and casts a soft shadow on it, so it reads as
        something worn rather than a sticker. burn: browns the paper towards its edges, like old paper."""
        layer = np.asarray(self.layer.resize(self.image.size, Image.Resampling.LANCZOS)).astype(np.float32)
        noise = Image.fromarray((RNG.random(layer.shape[:2]) * 255).astype(np.uint8))
        fine = np.asarray(noise.filter(ImageFilter.GaussianBlur(.8))).astype(np.float32) / 127.5 - 1
        wash = np.asarray(noise.filter(ImageFilter.GaussianBlur(9))).astype(np.float32) / 127.5 - 1
        layer[..., :3] *= (1 + .22 * fine + 1.6 * wash)[..., None]
        alpha = layer[..., 3] / 255
        if burn:
            inner = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(7))
            edge = np.clip(alpha - np.asarray(inner, np.float32) / 255, 0, 1) * burn
            layer[..., :3] = layer[..., :3] * (1 - edge[..., None]) + np.array([118, 74, 38], np.float32) * edge[..., None]
        if settle:
            base = np.asarray(self.image).astype(np.float32)
            body = base[..., 3] / 255
            light = base[..., :3].mean(-1) * body
            # Broad light and shade of the figure under the prop, relative to its own average there.
            soft = lambda a, r: np.asarray(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)
            area = alpha > .05
            mean = light[area].mean() if area.any() else 128
            shade = soft(light, 16) / max(mean, 1)
            layer[..., :3] *= np.clip(.74 + .3 * shade, .62, 1.08)[..., None]
            # The figure's colour of light tints the prop a little.
            tint = base[..., :3][area & (body > .5)].mean(0) if (area & (body > .5)).any() else np.array([128, 128, 128])
            layer[..., :3] = layer[..., :3] * .88 + layer[..., :3] * (tint / max(tint.mean(), 1)) * .12
            # Contact shadow on the figure, down and to the right.
            cast = np.roll(np.roll(soft(alpha * 255, 5) / 255, 7, 0), 4, 1) * (1 - alpha) * body
            base[..., :3] *= (1 - .38 * cast)[..., None]
            self.image.paste(Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGBA"))
        layer[..., 3] *= opacity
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
    b.done(settle=True)
    keep(image, original, [(194, 576), (203, 557), (213, 541), (226, 534), (250, 534), (262, 541), (264, 556),
                           (259, 564), (268, 580), (240, 600), (200, 600)])


def cross(b, x, y, r, color, tilt=0, width=None):
    c, s = np.cos(tilt), np.sin(tilt)
    at = lambda *ps: [(x + px * c - py * s, y + px * s + py * c) for px, py in ps]
    w = width or r * .36
    b.line(at((0, -r), (0, r)), color, w)
    b.line(at((-r * .68, -r * .28), (r * .68, -r * .28)), color, w)


def badge(image, x, y, r, tilt=0):
    """A round of white cloth with a plain cross: the mark of the shop's own people."""
    b = Brush(image)
    ring = [(x + r * np.cos(a), y + r * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 28, endpoint=False)]
    b.shape(ring, (226, 214, 186), 4.5)
    cross(b, x, y + r * .06, r * .62, (52, 92, 84), tilt)
    b.done(settle=True, burn=.25)


def shield_cross(image, x, y, r, tilt):
    b = Brush(image)
    cross(b, x, y, r + 4, (52, 38, 28), tilt, r * .36 + 9)
    cross(b, x, y, r, (224, 206, 164), tilt)
    b.done(settle=True)


def charm(image, x, y, tilt, scale=.8, opacity=1.0):
    """A sorcerer's paper with red brush marks that are no real letters, tied on with a cord. Old, curled at the
    foot, browned at the edges and lit like the cloth under it, so it sits on the ghost instead of floating."""
    b = Brush(image)
    c, s = np.cos(tilt) * scale, np.sin(tilt) * scale
    at = lambda *ps: [(x + px * c - py * s, y + px * s + py * c) for px, py in ps]
    red = (150, 42, 32)
    # The cord it hangs from, then the paper with a torn, curling foot.
    b.line(at((-6, -80), (-2, -104), (8, -116)), INK, 5 * scale)
    b.line(at((-6, -80), (-2, -104), (8, -116)), (120, 86, 52), 2.4 * scale)
    b.shape(at((-34, -80), (34, -80), (36, 50), (28, 64), (16, 58), (6, 72), (-8, 62), (-20, 74), (-35, 60)),
            (220, 190, 120), 5 * scale)
    b.line(at((24, -78), (26, 52)), (186, 150, 86), 5 * scale)
    b.line(at((-26, -68), (-26, 52)), (200, 166, 98), 3 * scale)
    b.line(at((-19, -58), (19, -60)), red, 8 * scale)
    b.line(at((0, -58), (1, -30), (-17, -15), (17, -5), (-15, 10), (0, 18), (1, 44)), red, 7.5 * scale)
    b.line(at((-18, 32), (18, 36)), red, 7 * scale)
    b.done(settle=True, burn=.5, opacity=opacity)


def missionary(image):
    """The Western missionary doctor, painted over the pastor: tan coat, sandy beard, a lamp and a doctor's bag."""
    a = np.asarray(image).astype(np.float32)
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    # The shining cross above the hand goes; the hand itself stays.
    hand = Image.new("L", image.size)
    ImageDraw.Draw(hand).polygon([(700, 346), (720, 330), (731, 292), (746, 260), (760, 252), (775, 254), (779, 264),
                                  (777, 288), (768, 326), (786, 314), (802, 314), (814, 326), (808, 346)], fill=255)
    a[..., 3][(xx > 690) & (yy < 346) & (np.asarray(hand) == 0)] = 0
    rgb = a[..., :3]
    light = rgb.mean(-1)
    spread = rgb.max(-1) - rgb.min(-1)
    fade = lambda lo, hi: np.clip((light - lo) / (hi - lo), 0, 1)
    hair = (xx > 285) & (xx < 600) & (yy > 215) & (yy < 400) & (spread > 20) & (light < 135)
    cloth = (spread <= 30) & ~hair & ~((xx > 455) & (xx < 515) & (yy > 385) & (yy < 430))
    hat = cloth & (yy < 385) & ~((xx > 480) & (yy > 330)) & (xx < 690)
    coat = cloth & ~hat
    for mask, dark, pale, top in ((hair, (46, 28, 18), (226, 160, 88), 130), (hat, (38, 30, 26), (150, 122, 92), 125),
                                  (coat, (44, 33, 26), (188, 150, 104), 135)):
        t = np.clip(light / top, 0, 1.12)[..., None]
        painted = np.array(dark) + (np.array(pale) - np.array(dark)) * t
        w = (mask * fade(26, 52) * (1 if mask is hair else 1 - fade(165, 190)))[..., None]
        rgb[:] = rgb * (1 - w) + painted * w
    image = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")

    halo = Image.new("RGBA", image.size)
    d = ImageDraw.Draw(halo)
    d.ellipse((696, 352, 916, 582), fill=(255, 214, 120, 120))
    under = halo.filter(ImageFilter.GaussianBlur(24))
    under.alpha_composite(image)
    image, original = under, under.copy()
    b = Brush(image)
    b.line([(782, 330), (788, 362), (806, 384), (820, 360), (812, 322), (796, 304), (782, 330)], INK, 7)
    b.shape([(772, 404), (840, 404), (824, 382), (788, 382)], (116, 88, 52))
    b.shape([(770, 404), (842, 404), (848, 512), (764, 512)], (255, 226, 140))
    b.line([(806, 440), (800, 474), (806, 488), (813, 474), (806, 440)], (255, 250, 226), 12)
    b.line([(794, 406), (791, 510)], (92, 68, 42), 5)
    b.line([(818, 406), (821, 510)], (92, 68, 42), 5)
    b.shape([(758, 512), (854, 512), (848, 532), (764, 532)], (116, 88, 52))
    b.done()
    keep(image, original, [(690, 300), (735, 250), (779, 250), (772, 322), (800, 312), (816, 328), (800, 350), (770, 376), (690, 420)])

    b = Brush(image)
    b.line([(300, 640), (352, 520), (398, 436)], INK, 25)
    b.line([(300, 640), (352, 520), (398, 436)], (112, 66, 38), 14)
    b.shape([(236, 640), (398, 652), (408, 776), (228, 764)], (134, 80, 46))
    b.shape([(236, 640), (398, 652), (396, 694), (318, 712), (234, 682)], (158, 98, 58))
    b.done(settle=True, burn=.2)
    badge(image, 318, 716, 37, .06)
    b = Brush(image)
    cross(b, 446, 500, 21, (222, 178, 88), -.12)
    b.done(settle=True)
    return image


CHARMS = {   # id: x, y, tilt (and size) of the paper on each ghost
    # h24 goes without: the title picture is cut from it.
    "h01-eohyeol": (400, 640, .08), "h02-heoro": (580, 700, -.1), "h03-punghan": (440, 505, -.35), "h04-giheo": (560, 690, .1),
    "h05-hyeolheo": (640, 470, .12), "h06-dameum": (650, 600, -.1), "h07-seupche": (600, 500, .16), "h08-hwayeol": (470, 610, .1),
    "h09-bulmyeon": (490, 520, -.06), "h10-hanri": (450, 610, .08), "h11-angae-dorong": (590, 560, -.14), "h12-deungjan-dokkaebi": (400, 710, .1),
    "h13-gyeoptal": (400, 690, .06), "h14-maedeup": (600, 510, .14), "h15-binseom": (430, 570, .12), "h16-munteok": (370, 560, .03),
    "h17-gitbal": (430, 690, .08), "h18-wolsik": (470, 620, .06),
    "gwiyaksu-danggwi": (490, 610, .1), "gwiyaksu-hwangryeon": (540, 600, .1), "gwiyaksu-insam": (560, 660, .06),
    "sigeun-gwi": (520, 500, -.2), "yunghap-gwi": (480, 620, .06),
    "h20-geomeun-sangyeo": (640, 590, .05), "h21-hyeolgoe-daejang": (330, 545, .08), "h22-hanbing-goewang": (350, 640, .06),
    "h23-gudam-gwimo": (440, 560, .12),
}
# Ghosts with see-through bodies: the paper shows the body through it a little.
GLASSY = {"h05-hyeolheo": .82, "h22-hanbing-goewang": .9}
BADGES = {"cannon": (330, 560, 36, .05), "gunner": (222, 690, 34, 0), "hunter": (350, 640, 36, .1), "marksman": (250, 640, 32, .1),
          "swordsman": (385, 440, 34, .1), "healer": (356, 722, 44, .06)}


def main():
    source = Path(sys.argv[1])
    group = {e["id"]: e["group"] for e in json.loads((ROOT / "src/data/sprite-art.json").read_text(encoding="utf-8"))}
    load = lambda name: Image.open(source / (name + ".png")).convert("RGBA")
    done = {}
    done["exorcist"] = load("exorcist")
    bible(done["exorcist"])
    done["guard"] = load("guard")
    shield_cross(done["guard"], 604, 540, 66, .07)
    done["missionary"] = missionary(load("pastor"))
    for name, at in BADGES.items():
        done[name] = load(name)
        badge(done[name], *at)
    for name, at in CHARMS.items():
        done[name] = load(name)
        charm(done[name], *at[:3], opacity=GLASSY.get(name, 1.0))
    for name, image in done.items():
        image.save(OUT / group[name] / (name + ".png"), compress_level=8)
        print(name)


if __name__ == "__main__":
    main()
