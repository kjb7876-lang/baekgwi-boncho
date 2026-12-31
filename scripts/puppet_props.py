"""Pieces the great foes' own pictures do not hold, made for their skills. See boss_puppets.py.

Some are painted here, some are put together from strokes of the game's other masters (a skull, a clawed arm, mist).
Every piece is drawn on the masters' scale (1024 to a figure) round the point it is held by, with the masters' means:
a thick uneven ink contour, watercolour that pools and thins, a lit edge and the grain of paper. Original drawings.
"""
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

MASTERS = Path(__file__).resolve().parents[1] / "art-source" / "sprites"
N = 1024
INK = (10, 12, 14)


def smooth(points, closed=True, steps=14):
    """A curve through the points (Catmull-Rom). A point given as (x, y, 0) is a corner."""
    pts = [tuple(p) for p in points]
    n, line = len(pts), []
    for i in range(n if closed else n - 1):
        p0, p1, p2, p3 = (pts[(i - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]) if closed else \
            (pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, n - 1)])
        m1 = (0, 0) if len(p1) > 2 else ((p2[0] - p0[0]) / 2, (p2[1] - p0[1]) / 2)
        m2 = (0, 0) if len(p2) > 2 else ((p3[0] - p1[0]) / 2, (p3[1] - p1[1]) / 2)
        for s in range(steps):
            t = s / steps
            a, b, c, d = 2 * t**3 - 3 * t**2 + 1, t**3 - 2 * t**2 + t, -2 * t**3 + 3 * t**2, t**3 - t**2
            line.append((a * p1[0] + b * m1[0] + c * p2[0] + d * m2[0], a * p1[1] + b * m1[1] + c * p2[1] + d * m2[1]))
    if not closed:
        line.append(pts[-1][:2])
    return line


def cloud(cells, seed):
    small = np.random.default_rng(seed).normal(size=(cells, cells)).astype(np.float32)
    image = np.asarray(Image.fromarray(small).resize((N, N), Image.BICUBIC), float)
    return image / image.std()


class Sheet:
    def __init__(self, x, y, seed=1):
        self.at = (x, y)
        self.rgb = np.zeros((N, N, 3))
        self.a = np.zeros((N, N))
        self.seed = seed
        self.fine, self.wide, self.pool = cloud(400, seed), cloud(16, seed + 1), cloud(60, seed + 2)

    def mask(self, points, soft=.8):
        image = Image.new("L", (N * 2, N * 2))
        ImageDraw.Draw(image).polygon([((x + self.at[0]) * 2, (y + self.at[1]) * 2) for x, y in points], fill=255)
        return np.asarray(image.resize((N, N), Image.LANCZOS).filter(ImageFilter.GaussianBlur(soft)), float) / 255

    def lay(self, alpha, colour):
        alpha = np.clip(alpha, 0, 1)
        out = alpha + self.a * (1 - alpha)
        self.rgb = (np.asarray(colour, float) * alpha[..., None] + self.rgb * (self.a * (1 - alpha))[..., None]) / np.maximum(out, 1e-6)[..., None]
        self.a = out

    def wash(self, low, high, towards=(0, 1), span=300, blot=.12):
        """Watercolour running from one tone to the other along a direction."""
        y, x = np.mgrid[0:N, 0:N]
        d = math.hypot(*towards)
        k = ((x - self.at[0]) * towards[0] + (y - self.at[1]) * towards[1]) / d / span
        k = np.clip(k + self.wide * .14, 0, 1)[..., None]
        tone = np.asarray(low, float) * (1 - k) + np.asarray(high, float) * k
        return np.clip(tone * (1 + self.fine * .035 + np.maximum(self.pool, -.3) * blot)[..., None], 0, 255)

    def shape(self, points, low, high=None, towards=(0, 1), span=300, ink=9, corners=False, blot=.12, lit=None, alpha=1):
        line = [p[:2] for p in points] if corners else smooth(points)
        body = self.mask(line)
        if ink:
            size = max(1, int(ink))
            ring = Image.fromarray(np.uint8(body * 255)).filter(ImageFilter.MaxFilter(2 * size + 1)).filter(ImageFilter.GaussianBlur(1.1))
            self.lay(np.asarray(ring, float) / 255 * alpha, INK)
        self.lay(body * alpha, self.wash(low, high or low, towards, span, blot))
        # Colour pools darker along the inside of the contour, as wet paint does.
        inner = np.asarray(Image.fromarray(np.uint8(body * 255)).filter(ImageFilter.GaussianBlur(11)), float) / 255
        self.lay(body * np.clip(1.15 - inner * 1.25, 0, .55) * alpha, np.asarray(low, float) * .45)
        if lit:
            colour, dx, dy, wide = lit
            moved = np.roll(np.roll(body, int(dx * wide), 1), int(dy * wide), 0)
            self.lay(np.clip(body - moved, 0, 1) * .9 * alpha, colour)
        return body

    def stroke(self, points, width, colour, alpha=1, within=None):
        """One pressed brush line, thin at both ends unless width is a pair (from, to)."""
        line = smooth(points, closed=False) if len(points) > 2 else [p[:2] for p in points]
        left, right = [], []
        for i, (x, y) in enumerate(line):
            t = i / max(1, len(line) - 1)
            w = width * math.sin(math.pi * min(1, .08 + t * .92)) ** .7 if not isinstance(width, tuple) else width[0] + (width[1] - width[0]) * t
            x0, y0 = line[max(0, i - 1)]
            x1, y1 = line[min(len(line) - 1, i + 1)]
            d = math.hypot(x1 - x0, y1 - y0) or 1
            nx, ny = -(y1 - y0) / d * w / 2, (x1 - x0) / d * w / 2
            left.append((x + nx, y + ny))
            right.append((x - nx, y - ny))
        m = self.mask(left + right[::-1], .7)
        self.lay((m if within is None else m * within) * alpha, colour)

    def dot(self, x, y, rx, ry, colour, turn=0, alpha=1, within=None):
        c, s = math.cos(turn), math.sin(turn)
        ring = [(x + c * rx * math.cos(a) - s * ry * math.sin(a), y + s * rx * math.cos(a) + c * ry * math.sin(a)) for a in np.linspace(0, math.tau, 40)[:-1]]
        m = self.mask(ring)
        self.lay((m if within is None else m * within) * alpha, colour)
        return m

    def lift(self, path, points, x, y, k=1., angle=0., flip=False, tint=None, alpha=1., keep=None, fade=None):
        """Take a piece out of another master, about the middle of its outline, and lay it on (x, y).

        tint: (dark, light) recolours it by its lightness. keep: a test on the colours. fade: (dx, dy) dies away that way."""
        art = np.asarray(Image.open(MASTERS / path).convert("RGBA"), float)
        image = Image.new("L", (N, N))
        ImageDraw.Draw(image).polygon([tuple(q) for q in points], fill=255)
        cut = np.asarray(image.filter(ImageFilter.GaussianBlur(1.5)), float) / 255 * art[..., 3] / 255
        colour = art[..., :3]
        if keep:
            cut = cut * keep(colour)
        xs, ys = [q[0] for q in points], [q[1] for q in points]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        if fade:
            gy, gx = np.mgrid[0:N, 0:N]
            span = max(max(xs) - min(xs), max(ys) - min(ys)) / 2
            cut = cut * np.clip(1.1 - ((gx - cx) * fade[0] + (gy - cy) * fade[1]) / span * 1.1, 0, 1)
        if tint:
            light = np.clip(colour @ np.array([.3, .59, .11]) / 225, 0, 1)[..., None]
            ink = np.clip((light - .13) / .14, 0, 1)
            colour = (np.asarray(tint[0], float) * (1 - light) + np.asarray(tint[1], float) * light) * ink + np.asarray(INK, float) * (1 - ink)
        layer = np.concatenate([colour * cut[..., None], cut[..., None] * 255], -1)
        c, z, side = math.cos(angle) / k, math.sin(angle) / k, -1 if flip else 1
        # Where each point of the sheet lies in the master.
        ox, oy = x + self.at[0], y + self.at[1]
        back = (side * c, side * z, cx - side * (c * ox + z * oy), -z, c, cy - (-z * ox + c * oy))
        moved = np.stack([np.asarray(Image.fromarray(layer[..., i].astype(np.float32)).transform((N, N), Image.AFFINE, back, Image.BICUBIC)) for i in range(4)], -1)
        a = np.clip(moved[..., 3] / 255, 0, 1)
        self.lay(a * alpha, np.clip(moved[..., :3] / np.maximum(a, 1e-3)[..., None], 0, 255))

    def done(self):
        return np.concatenate([np.clip(self.rgb, 0, 255), self.a[..., None] * 255], -1), self.at


def turned(points, angle, x=0, y=0, k=1):
    c, s = math.cos(angle) * k, math.sin(angle) * k
    return [(x + c * p[0] - s * p[1], y + s * p[0] + c * p[1], *p[2:]) for p in points]


# ---- 혈괴대장: blood that hardens ----
def blade():
    """A blade of clotted blood that grows on past the fist, pointing down."""
    p = Sheet(400, 200, 3)
    edge = [(-52, -34), (-74, 70), (-84, 190), (-62, 330), (-14, 470), (52, 590, 0), (60, 470), (52, 400, 0), (84, 372, 0), (58, 300), (56, 250, 0), (92, 214, 0), (62, 150), (58, 90, 0), (86, 56, 0), (52, -34)]
    body = p.shape(edge, (96, 14, 20), (206, 38, 42), (-.2, 1), 520, ink=11, lit=((255, 128, 96), 1, 0, 9))
    p.stroke([(-18, -10), (-30, 130), (-22, 290), (8, 420), (40, 540)], 26, (62, 6, 12), .75, body)
    p.stroke([(-58, 60), (-66, 190), (-46, 320), (-6, 440)], 13, (255, 170, 150), .85, body)
    p.stroke([(10, 40), (4, 170), (18, 300)], 7, (240, 96, 84), .6, body)
    for x, y, r in ((-30, 372, 10), (24, 214, 9), (-52, 118, 8), (30, 120, 6)):
        p.dot(x, y, r, r * 1.3, (255, 206, 190), .3, .5, body)
    for x, y, h in ((-84, 216, 58), (-34, 420, 44)):
        p.shape([(x - 9, y), (x - 10, y + h * .6), (x, y + h), (x + 10, y + h * .6), (x + 9, y)], (150, 18, 26), (200, 34, 40), ink=6)
    return p.done()


def spikes():
    """Blood bursting out of the plates on every side."""
    p = Sheet(512, 560, 5)
    rng = np.random.default_rng(12)
    fan = [(-2.95, 330), (-2.62, 430), (-2.3, 360), (-2.02, 470), (-1.74, 400), (-1.46, 500), (-1.16, 410), (-.86, 470), (-.56, 360), (-.26, 420), (.04, 310)]
    for i, (a, r) in sorted(enumerate(fan), key=lambda item: -item[1][1]):
        w, bend = 34 + 9 * (i % 3), (rng.random() - .5) * 60
        thorn = [(40, -w), (r * .45, -w * .72 + bend * .4), (r * .78, -w * .3 + bend * .8), (r, bend, 0), (r * .74, w * .34 + bend * .7), (r * .42, w * .8 + bend * .3), (40, w)]
        body = p.shape(turned(thorn, a), (104, 10, 18), (222, 44, 46), (math.cos(a), math.sin(a)), r, ink=9, lit=((255, 140, 104), 1, -.6, 7))
        p.stroke(turned([(90, -w * .3), (r * .5, -w * .28 + bend * .4), (r * .86, bend * .85)], a), 10, (255, 176, 156), .7, body)
    for i in range(16):
        a, r = -3.1 + 3.2 * rng.random(), 300 + 190 * rng.random()
        x, y, s = math.cos(a) * r, math.sin(a) * r, 7 + 12 * rng.random()
        p.shape(turned([(-s, 0), (0, -s * .8), (s * 1.6, 0), (0, s * .8)], a, x, y), (150, 16, 24), (214, 40, 44), ink=5)
    return p.done()


# ---- 한빙괴왕: ice of a thousand years ----
def crystal(p, x, y, angle, length, width, seed=0):
    """A faceted splinter standing on (x, y)."""
    w, l = width / 2, length
    lean = .18 * ((seed % 3) - 1)
    whole = [(-w * .7, 0), (-w, -l * .62), (w * lean, -l), (w, -l * .55), (w * .75, 0)]
    turn = lambda pts: turned(pts, angle, x, y)
    p.shape(turn(whole), (52, 92, 116), (156, 200, 216), (0, -1), 700, ink=9, corners=True, blot=.07)
    ridge = [(w * .1, 0), (w * .02, -l * .5), (w * lean, -l)]
    left = p.mask([q[:2] for q in turn([(-w * .7, 0), (-w, -l * .62), (w * lean, -l), (w * .02, -l * .5), (w * .1, 0)])])
    p.lay(left * .42, (206, 232, 240))
    right = p.mask([q[:2] for q in turn([(w * .1, 0), (w * .02, -l * .5), (w * lean, -l), (w, -l * .55), (w * .75, 0)])])
    p.lay(right * .45, (44, 84, 112))
    p.stroke(turn(ridge), 5, (250, 255, 255), .9)
    p.stroke(turn([(-w * .55, -l * .16), (-w * .72, -l * .56)]), 6, (255, 255, 255), .8)
    p.stroke(turn([(w * .5, -l * .1), (w * .1, -l * .26)]), 3, (40, 80, 104), .6)


def lance():
    """A spear grown of ice, held at the middle, its long head pointing down: splinters, no turned shaft."""
    p = Sheet(420, 400, 8)
    crystal(p, 0, 30, 0, 360, 52, 5)
    for x, y, a, l, w in ((-6, -150, -.34, 120, 30), (8, -90, .42, 96, 26), (-10, -20, -.3, 150, 34), (12, 20, .26, 170, 36)):
        crystal(p, x, y, a, l, w, int(l))
    for x, y, a, l, w in ((-14, 120, 2.72, 210, 46), (16, 90, -2.8, 250, 50), (-10, 40, 2.92, 330, 52)):
        crystal(p, x, y, a, l, w, int(l))
    crystal(p, 0, -20, math.pi, 610, 84, 4)
    return p.done()


def shards():
    """A wall of ice standing up behind the king."""
    p = Sheet(512, 960, 9)
    for i, (x, a, l, w) in enumerate(((-300, -.55, 420, 96), (300, .55, 440, 98), (-210, -.36, 590, 110), (220, .34, 620, 116), (-110, -.17, 730, 124), (120, .16, 760, 126), (0, 0, 900, 136),
                                      (-250, -.62, 250, 70), (256, .62, 260, 72), (-60, -.26, 380, 84), (76, .24, 360, 86))):
        crystal(p, x, 0, a, l, w, i)
    return p.done()


# ---- 상여, 백귀무당: the dead ----
MIST = [(690, 590), (706, 560), (764, 536), (800, 511), (850, 501), (900, 560), (884, 596), (824, 580), (856, 624), (784, 650), (760, 696), (706, 710), (650, 698), (640, 668), (670, 640)]
SKULL = [(82, 440), (84, 400), (108, 345), (134, 296), (200, 252), (262, 240), (336, 272), (352, 312), (350, 384), (300, 424), (262, 452), (244, 486), (238, 530), (190, 592), (160, 578), (140, 526), (114, 504), (100, 470)]
ARM = [(72, 660), (92, 610), (140, 590), (230, 545), (300, 520), (352, 512), (380, 560), (340, 612), (280, 640), (262, 700), (226, 748), (190, 744), (200, 786), (150, 780), (120, 740), (92, 734), (74, 720)]


def misty(colour):
    return np.clip((colour @ np.array([.3, .59, .11]) - 84) / 30, 0, 1)


def wraith():
    """What is carried in the bier: it rises out of it with both hands out."""
    p = Sheet(560, 860, 14)
    dead, dim = ((58, 84, 102), (226, 236, 232)), ((26, 40, 54), (122, 150, 164))
    p.lift("campaign/yunghap-gwi.png", ARM, -150, -500, 1.45, .3, tint=((44, 66, 84), (176, 194, 198)))
    for x, y, k, a, flip in ((150, -520, 1.2, 1.1, False), (180, -330, 1.5, 1.35, False), (60, -260, 1.6, 1.8, True), (120, -90, 1.5, 1.5, True), (20, -60, 1.3, 1.6, False), (80, -420, 1.7, 1.4, False)):
        p.lift("boss/h22-hanbing-goewang.png", MIST, x, y, k, a, flip, dim, keep=misty)
    p.lift("campaign/sigeun-gwi.png", SKULL, -20, -520, 1.42, -.1, tint=dead)
    p.lift("campaign/yunghap-gwi.png", ARM, -110, -190, 1.7, -.02, tint=dead)
    return p.done()


def grasp(low, high):
    """An arm that comes up out of the ground, open, to drag somebody down."""
    def work():
        p = Sheet(512, 900, 21)
        p.lift("campaign/yunghap-gwi.png", ARM, 0, -190, 1.62, 2.16, tint=(low, high))
        return p.done()
    return work


def maw():
    """The dark behind a jaw that has dropped too far."""
    p = Sheet(512, 512, 15)
    p.shape([(-52, -50), (6, -62), (56, -40), (62, 20), (40, 84), (-6, 104), (-46, 78), (-60, 10)], (14, 6, 10), (60, 14, 20), (0, 1), 130, ink=5)
    p.stroke([(-34, 10), (-2, 34), (36, 14)], 14, (120, 30, 36), .55)
    for x in (-30, -10, 12, 34):
        p.shape([(x - 8, -48), (x + 8, -48), (x, -18 - (x % 3) * 4)], (190, 182, 160), (226, 218, 196), ink=2)
    return p.done()


# ---- 구담귀모: mud and slime ----
SLIME = ((66, 76, 34), (146, 154, 82))


def drips(p, spots, low=SLIME[0], high=SLIME[1]):
    for x, y, w, h in spots:
        p.shape([(x - w, y - 12), (x - w * .7, y + h * .5), (x - w * .9, y + h * .82), (x, y + h), (x + w * .9, y + h * .82), (x + w * .7, y + h * .5), (x + w, y - 12)], low, high, (0, 1), h, ink=6)
        p.dot(x - w * .3, y + h * .8, w * .22, w * .4, (240, 244, 206), 0, .8)


def crest():
    """A wave of slime that rears over the line and curls to fall."""
    p = Sheet(560, 860, 31)
    body = p.shape([(-190, 60), (-150, -90), (-120, -240), (-160, -390), (-280, -470), (-400, -440), (-452, -350, 0), (-470, -480), (-380, -620), (-220, -690), (-40, -650), (110, -530), (210, -350), (270, -150), (340, 60)], SLIME[0], SLIME[1], (-.4, -1), 760, ink=12, lit=((255, 140, 84), -1, .5, 8))
    p.stroke([(230, 0), (150, -260), (20, -470), (-160, -590), (-330, -560)], 60, (176, 184, 110), .5, body)
    p.stroke([(120, 20), (60, -220), (-60, -420), (-220, -520), (-370, -480)], 34, (54, 64, 26), .6, body)
    p.stroke([(-40, 20), (-50, -180), (-110, -350)], 26, (54, 64, 26), .55, body)
    p.stroke([(180, -330), (60, -520), (-110, -622)], 14, (232, 236, 196), .8, body)
    drips(p, [(-430, -350, 20, 110), (-356, -420, 17, 84), (-288, -452, 21, 140), (-216, -420, 15, 90), (-160, -350, 18, 120)])
    for x, y, r in ((-20, -560, 22), (90, -420, 16), (-250, -610, 13), (180, -210, 18), (10, -300, 14)):
        p.dot(x, y, r, r * .8, (232, 238, 170), .4, .7, body)
    # Eyes of the swallowed ones look out of the wave.
    for x, y, r in ((-120, -520, 30), (20, -400, 26), (110, -240, 28), (-10, -170, 24)):
        p.dot(x, y, r, r * .72, (40, 48, 20), .1, .75, body)
        p.dot(x - r * .2, y, r * .32, r * .3, (244, 246, 214), 0, .9, body)
    return p.done()


def gape():
    """The belly opens into one great mouth."""
    p = Sheet(512, 512, 33)
    p.shape([(-250, -30), (-170, -190), (0, -246), (180, -196), (256, -30), (190, 170), (20, 246), (-160, 190)], SLIME[0], SLIME[1], (-.3, -1), 420, ink=11)
    hole = p.shape([(-206, -20), (-140, -146), (0, -194), (146, -150), (208, -24), (150, 128), (12, 190), (-130, 140)], (30, 8, 12), (84, 20, 26), (0, 1), 330, ink=7)
    p.shape([(-110, 120), (-60, 50), (20, 36), (100, 60), (126, 120), (20, 172)], (92, 26, 34), (142, 54, 58), (0, -1), 160, ink=5)
    p.stroke([(12, 56), (14, 104), (12, 150)], 10, (90, 18, 28), .7, hole)
    teeth = [(-150, -124, .5, 62), (-104, -156, .3, 78), (-50, -180, .12, 62), (6, -186, 0, 88), (62, -178, -.14, 64), (112, -156, -.3, 80), (158, -122, -.5, 58)]
    for x, y, a, h in teeth:
        p.shape(turned([(-24, -8), (24, -8), (15, h * .55), (0, h), (-14, h * .5)], a, x, y), (150, 142, 112), (206, 198, 170), (0, 1), h, ink=5)
    for x, y, a, h in ((-134, 124, 2.7, 56), (-84, 152, 2.9, 70), (-26, 174, 3.1, 54), (40, 178, 3.2, 74), (94, 156, 3.4, 56), (138, 122, 3.6, 62)):
        p.shape(turned([(-22, -8), (22, -8), (14, h * .55), (0, h), (-13, h * .5)], a, x, y), (144, 136, 106), (198, 190, 160), (0, 1), h, ink=5)
    for x, y0, y1, w in ((-76, -150, 130, 12), (30, -150, 150, 15), (98, -140, 120, 10)):
        p.stroke([(x, y0), (x + 8, (y0 + y1) / 2), (x - 4, y1)], (w * 1.5, w * .8), (132, 142, 70), .85)
    drips(p, [(-196, 90, 15, 90), (-70, 214, 17, 90), (96, 212, 16, 110), (206, 70, 14, 80)])
    return p.done()


# ---- 신사괴질대귀: the breath ----
WAIL = [(446, 240), (490, 226), (536, 268), (548, 330), (522, 398), (478, 382), (450, 330), (438, 280)]
WEEP = [(330, 262), (440, 226), (462, 250), (452, 330), (400, 372), (346, 340)]


def plume():
    """The breath of the sickness: it runs left from the mouth, and those it took cry in it."""
    p = Sheet(880, 512, 41)
    sick = ((52, 34, 30), (206, 170, 112))
    for x, y, k, a, flip, shown in ((-600, -90, 1.9, .3, True, .8), (-620, 110, 1.7, -.4, True, .8), (-440, 100, 2, -.2, True, .9), (-400, -90, 1.9, .2, True, .9), (-240, 30, 1.7, -.1, True, 1), (-120, 0, 1.1, 0, True, 1)):
        p.lift("boss/h22-hanbing-goewang.png", MIST, x, y, k, a, flip, sick, shown, misty)
    p.lift("foe/h13-gyeoptal.png", WAIL, -520, -16, 1.75, .3, tint=((60, 36, 30), (255, 240, 208)), alpha=.96)
    p.lift("foe/h13-gyeoptal.png", WEEP, -330, 24, 1.3, -.2, tint=((60, 36, 30), (240, 214, 168)), alpha=.85)
    p.lift("foe/h13-gyeoptal.png", WAIL, -650, 110, 1.05, -.4, tint=((60, 36, 30), (232, 206, 160)), alpha=.75)
    p.lift("boss/h22-hanbing-goewang.png", MIST, -470, 150, 1.1, .2, True, sick, .7, misty)
    return p.done()


def flare():
    """Fire that stands up from a palm."""
    p = Sheet(512, 760, 43)
    fire = lambda c: np.clip((c[..., 0] - c[..., 2] - 70) / 40, 0, 1)
    tongues = [(400, 300), (396, 226), (470, 186), (530, 196), (560, 210), (604, 214), (600, 262), (560, 292), (520, 330), (480, 366), (420, 400)]
    curl = [(610, 420), (640, 392), (690, 380), (700, 330), (740, 312), (816, 316), (770, 350), (766, 400), (710, 440), (640, 448)]
    hot, deep = ((190, 58, 18), (255, 236, 160)), ((140, 32, 14), (248, 176, 86))
    p.lift("foe/h08-hwayeol.png", curl, 60, -190, 1.9, -1.25, tint=deep, keep=fire)
    p.lift("foe/h08-hwayeol.png", curl, -56, -170, 1.6, -1.4, True, deep, keep=fire)
    p.lift("foe/h08-hwayeol.png", tongues, 0, -110, 1.7, -.5, tint=hot, keep=fire)
    p.lift("foe/h08-hwayeol.png", tongues, 6, -80, 1.2, .3, True, ((220, 96, 30), (255, 250, 206)), keep=fire)
    return p.done()


# ---- 백귀무당 ----
def charms():
    """Three paper charms held like a hand of cards."""
    p = Sheet(512, 600, 53)
    slip = [(318, 486), (334, 450), (350, 450), (346, 482), (368, 486), (364, 606), (290, 604), (300, 480)]
    for a in (-.62, .62, 0):
        p.lift("boss/h21-hyeolgoe-daejang.png", slip, math.sin(a) * 170, -math.cos(a) * 170, 1.9, a)
    return p.done()


def rattle(brass=(150, 108, 44), light=(222, 182, 98), cloth=(206, 70, 62)):
    """The shaman's cluster of seven bells on a handle, held at the grip, standing up."""
    def work():
        p = Sheet(512, 640, 51)
        for x, s in ((-34, -1), (30, 1)):
            p.shape([(x * .3, 40), (x * 1.4, 110), (x * 1.1, 190), (x * 2.4, 280), (x * 3, 262), (x * 2, 180), (x * 2.3, 110), (x * .9, 30)], [v * .55 for v in cloth], cloth, (0, 1), 260, ink=6)
        p.shape([(-13, 90), (-15, -110), (14, -110), (12, 90)], (70, 42, 30), (120, 78, 50), ink=7)
        dark = [v * .5 for v in brass]
        spots = [(0, -300), (-74, -268), (74, -264), (-108, -194), (106, -190), (-52, -164), (52, -160)]
        for x, y in spots:
            p.stroke([(0, -110), (x * .5, (y - 110) / 2 - 20), (x, y)], 9, INK)
        for x, y in spots:
            ring = [(x + 42 * math.cos(a), y + 42 * math.sin(a)) for a in np.linspace(0, math.tau, 13)[:-1]]
            body = p.shape(ring, dark, light, (-.6, -1), 130, ink=8, blot=.05)
            p.stroke([(x - 30, y + 14), (x, y + 22), (x + 30, y + 12)], 6, INK)
            p.dot(x, y + 24, 6, 9, INK)
            p.dot(x - 14, y - 16, 10, 7, (255, 250, 226), -.6, .9, body)
        return p.done()
    return work


DREAD = [(162, 300), (186, 236), (256, 186), (320, 124), (420, 112), (480, 126), (550, 112), (596, 146), (560, 172), (690, 150), (640, 204), (560, 228), (540, 254), (506, 262), (548, 330), (510, 424), (446, 476), (380, 486), (330, 474), (292, 470), (250, 506), (211, 474), (211, 430), (186, 404), (164, 362)]


def spirit(low, high, glow):
    """The one that comes down on her, many times her size and already going to pieces behind."""
    def work():
        p = Sheet(470, 540, 61)
        p.lift("campaign/yunghap-gwi.png", DREAD, 60, 90, 1.5, .14, tint=([v * .7 for v in low], [v * .8 for v in high]), alpha=.55, fade=(.9, .3))
        p.lift("campaign/yunghap-gwi.png", DREAD, 0, 0, 1.75, 0, tint=(low, high), fade=(.8, .25))
        x, y = (268 - 429) * 1.75, (302 - 309) * 1.75
        p.dot(x, y, 34, 17, glow, -.35, .9)
        p.dot(x, y, 17, 9, (255, 246, 240), -.35)
        return p.done()
    return work


VIOLET = ((112, 66, 132), (226, 190, 232), (255, 120, 214))
ASH = ((84, 84, 86), (206, 204, 198), (255, 148, 90))
PIECES = {
    "h20-geomeun-sangyeo": {"wraith": wraith, "maw": maw, "grasp": grasp((70, 92, 108), (226, 234, 228))},
    "h21-hyeolgoe-daejang": {"blade": blade, "spikes": spikes},
    "h22-hanbing-goewang": {"lance": lance, "shards": shards},
    "h23-gudam-gwimo": {"crest": crest, "gape": gape, "maw": maw},
    "h24-sinsa-goejil-daegwi": {"plume": plume, "flare": flare},
    "mudang-1": {"charms": charms, "rattle": rattle(), "spirit": spirit(*VIOLET), "grasp": grasp((92, 58, 108), (232, 200, 232))},
    "mudang-2": {"charms": charms, "rattle": rattle(), "spirit": spirit(*VIOLET), "grasp": grasp((92, 58, 108), (232, 200, 232))},
    "mudang-3": {"charms": charms, "rattle": rattle((132, 128, 120), (226, 220, 206), (120, 134, 120)), "spirit": spirit(*ASH), "grasp": grasp((66, 64, 66), (206, 200, 190))},
}


def paint(key):
    return {name: work() for name, work in PIECES.get(key, {}).items()}
