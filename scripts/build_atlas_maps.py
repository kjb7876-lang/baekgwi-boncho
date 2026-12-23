"""Draw the two sheets of the travel atlas and write src/campaign/atlas-maps.js.

Everything is original vector art. Coastlines and the northern border come from Natural Earth
1:10m (public domain); rivers, ridges, roads and towns are entered below as longitude/latitude.
Two old Korean maps set the manner of drawing, nothing is traced from their scans:
  land  해좌전도(海左全圖), 19th-century woodblock print, National Library of Korea and others:
        blue wash along the coast, linked mountain ridges, single-line roads, coloured town circles
        per province, islands tied to the mainland by a sea-route line, a boxed title.
  sea   천하여지도(天下輿地圖), 17th century, Seoul Museum of History, Treasure:
        ochre land, separate green mountains, coloured name slips, lozenge waves.
The ridges follow the 백두대간 and 정맥 of 산경표. The Yellow River keeps its course before 1855.

    npm i world-atlas@2.0.2 @expo-google-fonts/noto-serif-kr      # in any scratch folder
    pip install shapely fonttools
    python3 scripts/build_atlas_maps.py <scratch>/node_modules

The generated file is committed, so the game build needs none of this.
"""
import json
import math
import sys
from pathlib import Path

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box, shape
from shapely.ops import linemerge, unary_union

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src" / "campaign" / "atlas-maps.js"

EM = 72  # grid of one Hanja outline; atlas.js scales by size / EM
LAND = dict(w=320, h=352, lon=121.0, lat=43.25, k=34.0, mid=38)
SEA = dict(w=320, h=280, lon=100.5, lat=46.0, k=8.6, mid=30)


def project(view, lon, lat):
    return ((lon - view["lon"]) * view["k"] * math.cos(math.radians(view["mid"])), (view["lat"] - lat) * view["k"])


def num(v):
    s = f"{v:.1f}".rstrip("0").rstrip(".")
    s = "0" if s in ("-0", "") else s
    return s.replace("0.", ".", 1) if s.startswith(("0.", "-0.")) else s


def rel(points, close=False):
    """Relative path data on a 0.1 grid; rounding never accumulates."""
    grid = [(round(x * 10), round(y * 10)) for x, y in points]
    out, (px, py) = ["M" + num(grid[0][0] / 10) + " " + num(grid[0][1] / 10) + "l"], grid[0]
    first = True
    for x, y in grid[1:]:
        if (x, y) == (px, py):
            continue
        a, b = num((x - px) / 10), num((y - py) / 10)
        out.append(("" if first or a.startswith("-") else " ") + a + ("" if b.startswith("-") else " ") + b)
        px, py, first = x, y, False
    return "".join(out) + ("z" if close else "")


def smooth(points, step=3.0):
    """Catmull-Rom through the given points, resampled about every `step` units."""
    if len(points) < 3:
        return points
    pts = [points[0], *points, points[-1]]
    out = [points[0]]
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1:i + 3]
        n = max(1, round(math.dist(p1, p2) / step))
        for j in range(1, n + 1):
            t = j / n
            out.append(tuple(
                .5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t
                      + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3) for a in (0, 1)))
    return out


def line(view, coords, step=3.0):
    return smooth([project(view, *c) for c in coords], step)


# ---------------------------------------------------------------- Natural Earth
def topo(path):
    data = json.loads(Path(path).read_text())
    (sx, sy), (tx, ty) = data["transform"]["scale"], data["transform"]["translate"]
    arcs = []
    for arc in data["arcs"]:
        x = y = 0
        pts = []
        for dx, dy in arc:
            x, y = x + dx, y + dy
            pts.append((x * sx + tx, y * sy + ty))
        arcs.append(pts)

    def ring(ids):
        pts = []
        for i in ids:
            seg = arcs[i] if i >= 0 else arcs[~i][::-1]
            pts += seg[1:] if pts else seg
        return pts

    def geom(g):
        polys = [g["arcs"]] if g["type"] == "Polygon" else g["arcs"]
        return unary_union([Polygon(ring(p[0]), [ring(h) for h in p[1:]]).buffer(0) for p in polys])
    return {str(g.get("id")): geom(g) for g in data["objects"]["countries"]["geometries"] if str(g.get("id")) in WANTED}


WANTED = {"408", "410", "156", "392", "158", "643", "496", "704", "418", "116", "764", "104", "608", "356", "050", "398", "417"}


def polygons(geom):
    return list(geom.geoms) if isinstance(geom, MultiPolygon) else [geom] if isinstance(geom, Polygon) else [g for g in getattr(geom, "geoms", []) if isinstance(g, Polygon)]


def coast(view, geom, tolerance, smallest):
    frame = box(-8, -8, view["w"] + 8, view["h"] + 8)
    flat = unary_union([Polygon([project(view, *c) for c in p.exterior.coords]).buffer(0) for p in polygons(geom)])
    # Closing the narrow inlets keeps the brush line readable at phone size.
    keep = [p for p in polygons(flat.intersection(frame).buffer(.7).buffer(-.7).simplify(tolerance)) if p.area >= smallest]
    keep.sort(key=lambda p: -p.area)
    return "".join(rel(list(p.exterior.coords)[:-1], True) for p in keep), unary_union(keep)


# ---------------------------------------------------------------- mountains
def ridge(points, size, seed):
    """연맥식: one brush hump after another along the ridge, each a little different."""
    path = LineString(points)
    gap = 4.3 * size
    humps, n = [], max(1, int(path.length / gap))
    for i in range(n + 1):
        p = path.interpolate(i * path.length / n)
        r = math.sin(seed * 12.9 + i * 78.233) * 43758.5453
        r -= math.floor(r)
        humps.append((p.x, p.y, size * (.82 + .42 * r), r))
    return humps


def hump(x, y, s, r):
    lean = (r - .5) * 1.1
    return ("M" + num(x - 2.7 * s) + " " + num(y + 1.5 * s) + "q" + num((1.3 + lean) * s) + " " + num(-4.3 * s) + " " + num((2.6 + lean) * s) + " " + num(-4.6 * s)
            + "q" + num(1.7 * s) + " " + num(.7 * s) + " " + num((2.9 - lean) * s) + " " + num(4.7 * s))


# ---------------------------------------------------------------- Hanja as outlines
class Hanja:
    def __init__(self, file):
        font = TTFont(file)
        self.glyphs, self.cmap, self.upm = font.getGlyphSet(), font.getBestCmap(), font["head"].unitsPerEm
        self.used = {}

    def outline(self, ch):
        if ch not in self.used:
            pen = DecomposingRecordingPen(self.glyphs)
            self.glyphs[self.cmap[ord(ch)]].draw(pen)
            f = EM / self.upm
            at = lambda p: (round(p[0] * f), round(EM * .88 - p[1] * f))
            out, cur = [], (0, 0)

            def put(cmd, pts):
                nonlocal cur
                vals = []
                for x, y in pts:
                    vals += [x - cur[0], y - cur[1]]
                body = "".join(("" if i == 0 or v < 0 else " ") + str(v) for i, v in enumerate(vals))
                out.append(cmd + body)
                cur = pts[-1]
            for op, args in pen.value:
                if op == "moveTo":
                    p = at(args[0])
                    out.append(f"M{p[0]} {p[1]}")
                    cur = start = p
                elif op == "lineTo":
                    if at(args[0]) != cur:
                        put("l", [at(args[0])])
                elif op == "qCurveTo":
                    pts = [at(a) for a in args]
                    for i, c in enumerate(pts[:-1]):
                        end = pts[-1] if i == len(pts) - 2 else ((c[0] + pts[i + 1][0]) // 2, (c[1] + pts[i + 1][1]) // 2)
                        put("q", [c, end])
                elif op == "curveTo":
                    put("c", [at(a) for a in args])
                elif op in ("closePath", "endPath"):
                    out.append("z")
                    cur = start
            self.used[ch] = "".join(out)
        return self.used[ch]

    def label(self, text, x, y, size, vertical=False):
        """(x, y) is the middle of the word."""
        n, items = len(text), []
        for ch in text:
            self.outline(ch)
        for i, ch in enumerate(text):
            off = (i - (n - 1) / 2) * size * 1.03
            items.append([ch, round(x + (0 if vertical else off) - size / 2, 1), round(y + (off if vertical else 0) - size / 2, 1)])
        return [size, items]


# ---------------------------------------------------------------- the peninsula (lon, lat)
DAEGAN = [(128.08, 42.0), (128.45, 41.7), (128.3, 41.35), (128.05, 41.0), (127.6, 40.75), (127.2, 40.45), (126.95, 40.2), (126.85, 39.75),
          (126.75, 39.35), (127.0, 39.0), (127.35, 38.75), (127.75, 38.75), (128.12, 38.62), (128.3, 38.35), (128.46, 38.12), (128.55, 37.8), (128.75, 37.45),
          (128.95, 37.1), (128.5, 36.95), (128.1, 36.8), (127.87, 36.54), (128.0, 36.2), (127.75, 35.86), (127.6, 35.55), (127.73, 35.33)]
SPURS = [
    [(128.45, 41.7), (128.95, 41.75), (129.15, 41.9), (129.4, 42.1), (129.75, 42.2), (130.1, 42.4), (130.4, 42.35)],                    # 장백정간
    [(126.95, 40.2), (126.5, 40.45), (126.0, 40.4), (125.5, 40.35), (125.1, 40.25), (124.75, 40.12)],                                  # 청북정맥
    [(126.85, 39.85), (126.4, 39.8), (126.1, 39.45), (125.75, 39.35), (125.4, 39.15)],                                                  # 청남정맥
    [(126.85, 39.1), (126.55, 38.85), (126.25, 38.6), (125.95, 38.4), (125.6, 38.3), (125.2, 38.15)],                                   # 해서정맥
    [(127.35, 38.75), (127.45, 38.35), (127.4, 38.05), (127.15, 37.85), (126.98, 37.68)],                                               # 한북정맥
    [(127.87, 36.54), (127.6, 36.75), (127.45, 36.95), (127.2, 37.1), (127.0, 37.3)],                                                   # 한남금북·한남정맥
    [(127.2, 36.95), (126.95, 36.7), (126.7, 36.6), (126.6, 36.75)],                                                                    # 금북정맥
    [(128.95, 37.1), (129.15, 36.8), (129.2, 36.4), (129.15, 36.05), (129.0, 35.75), (129.08, 35.45), (129.05, 35.25)],                 # 낙동정맥
    [(127.62, 35.7), (127.35, 35.75), (127.1, 35.6), (126.9, 35.45), (126.98, 35.12), (126.95, 34.85), (127.25, 34.95), (127.55, 35.1)],  # 호남정맥
    [(127.73, 35.33), (127.95, 35.2), (128.3, 35.2), (128.65, 35.25)],                                                                  # 낙남정맥
]
RIVERS = [
    [(126.95, 40.35), (126.55, 40.2), (126.25, 40.12), (125.95, 39.85), (125.65, 39.62), (125.4, 39.58)],                               # 청천강
    [(125.35, 40.3), (125.45, 40.05), (125.55, 39.78), (125.55, 39.62)],                                                                # 대령강
    [(126.75, 39.95), (126.6, 39.65), (126.2, 39.45), (126.05, 39.2), (125.75, 39.02), (125.55, 38.8), (125.2, 38.7)],                  # 대동강
    [(126.75, 38.65), (126.6, 38.35), (126.5, 38.05), (126.45, 37.85)],                                                                 # 예성강
    [(127.1, 38.65), (127.0, 38.3), (127.0, 38.0), (126.7, 37.9), (126.6, 37.77)],                                                      # 임진강
    [(128.9, 37.35), (128.5, 37.15), (128.1, 37.0), (127.75, 37.2), (127.55, 37.45), (127.3, 37.53), (127.0, 37.52), (126.8, 37.6), (126.6, 37.77)],  # 남한강·한강
    [(128.15, 38.4), (127.95, 38.1), (127.7, 37.88), (127.5, 37.68), (127.3, 37.53)],                                                   # 북한강
    [(127.55, 35.75), (127.6, 36.05), (127.7, 36.25), (127.5, 36.45), (127.15, 36.47), (126.9, 36.27), (126.95, 36.1), (126.72, 36.0)],  # 금강
    [(128.95, 36.95), (128.9, 36.7), (128.6, 36.55), (128.25, 36.5), (128.25, 36.2), (128.4, 35.9), (128.4, 35.55), (128.55, 35.38), (128.85, 35.38), (128.95, 35.1)],  # 낙동강
    [(127.4, 35.65), (127.2, 35.45), (127.4, 35.3), (127.6, 35.15), (127.77, 34.98)],                                                   # 섬진강
    [(126.95, 35.35), (126.75, 35.1), (126.65, 34.95), (126.45, 34.8)],                                                                 # 영산강
]
SEOUL = (126.98, 37.57)
ROADS = [
    [(124.53, 40.2), (124.9, 39.85), (125.2, 39.69), (125.6, 39.72), (125.7, 39.58), (125.75, 39.02), (125.78, 38.67), (126.23, 38.43), (126.55, 37.97), SEOUL],  # 의주로
    [SEOUL, (127.2, 38.2), (127.55, 38.7), (127.5, 39.05), (127.27, 39.55), (127.53, 39.92), (128.3, 40.22), (128.9, 40.46), (129.33, 40.95), (129.6, 41.58), (129.9, 42.0), (130.3, 42.6)],  # 경흥로
    [SEOUL, (127.5, 37.5), (127.95, 37.36), (128.4, 37.4), (128.9, 37.75)],                                                              # 관동로
    [SEOUL, (127.25, 37.35), (127.93, 36.97), (128.07, 36.78), (128.2, 36.4), (128.6, 35.87), (128.75, 35.5), (129.08, 35.2)],           # 영남로
    [SEOUL, (127.01, 37.28), (127.15, 36.8), (127.12, 36.45), (127.15, 35.82), (126.8, 35.45), (126.72, 35.03), (126.6, 34.57)],         # 삼남로
]
TOWNS = {
    "p": [(124.53, 40.2), (125.2, 39.69), (126.6, 40.97), (125.8, 39.82), (126.2, 39.25), (125.3, 38.8), (125.05, 40.42), (125.8, 40.8), (126.27, 40.17), (124.95, 39.83), (126.6, 39.78), (125.45, 39.3), (125.95, 38.95), (126.2, 40.65), (125.3, 40.5)],
    "h": [(127.53, 39.92), (127.5, 39.05), (127.25, 39.55), (128.28, 40.25), (128.88, 40.46), (129.33, 40.95), (129.6, 41.58), (129.75, 42.42), (129.95, 42.88), (128.2, 41.05), (127.9, 41.4), (129.2, 42.2), (130.25, 42.65), (127.3, 40.95), (129.25, 41.25)],
    "w": [(125.78, 38.67), (126.23, 38.43), (125.4, 37.98), (125.15, 38.28), (125.5, 38.5), (126.67, 38.77), (126.15, 37.95), (126.5, 38.5), (125.95, 38.2)],
    "g": [(126.55, 37.97), (127.01, 37.28), (127.25, 37.4), (127.64, 37.3), (127.07, 37.8), (126.83, 37.85), (127.27, 37.02), (127.3, 37.95), (126.85, 37.05), (127.5, 37.52)],
    "k": [(127.95, 37.34), (128.85, 37.72), (127.73, 37.88), (127.2, 38.2), (127.6, 38.62), (128.58, 38.07), (129.1, 37.44), (127.9, 38.9), (128.39, 37.37), (128.42, 38.35), (128.15, 37.65), (129.3, 36.95)],
    "c": [(127.12, 36.45), (127.49, 36.64), (127.93, 36.97), (126.66, 36.62), (127.15, 36.8), (126.5, 36.78), (126.91, 36.28), (127.57, 36.3), (128.35, 36.98), (126.62, 36.35), (127.75, 36.8)],
    "y": [(128.6, 35.87), (129.21, 35.84), (128.16, 36.41), (128.73, 36.57), (128.08, 35.17), (129.08, 35.2), (128.75, 35.5), (128.28, 35.95), (129.28, 35.55), (129.33, 36.5), (128.4, 34.98), (127.91, 35.69), (128.62, 36.8), (128.16, 35.57), (128.85, 36.2), (129.25, 36.1), (128.5, 35.3)],
    "j": [(127.15, 35.82), (126.72, 35.03), (126.9, 35.15), (127.39, 35.41), (127.49, 34.95), (126.77, 35.95), (126.75, 35.6), (126.6, 34.57), (126.9, 34.68), (126.55, 35.28), (127.45, 36.1), (127.63, 35.98), (127.3, 34.75), (127.05, 35.35)],
    "z": [(126.53, 33.47), (126.25, 33.35), (126.85, 33.35)],
}
PLACES = dict(soljae=(125.05, 40.02), ferry=(125.56, 39.74), pyeongyang=(125.75, 39.02), hwanghae=(125.71, 38.06), hanyang=SEOUL, peninsula=(128.07, 36.79))
LAND_EDGES = [
    ["soljae", "ferry", [(125.25, 39.82)]],
    ["ferry", "pyeongyang", [(125.7, 39.45)]],
    ["pyeongyang", "hwanghae", [(125.78, 38.67), (125.85, 38.3)]],
    ["hwanghae", "hanyang", [(126.15, 38.0), (126.55, 37.97)]],
    ["hanyang", "peninsula", [(127.25, 37.35), (127.93, 36.97)]],
]

# ---------------------------------------------------------------- the seas around it (lon, lat)
EAST_RIVERS = [
    # 황하, 1855년에 물길을 바꾸기 전: 개봉, 서주, 회안을 지나 황해로 든다.
    [(100.5, 36.2), (103.8, 36.1), (105.5, 37.6), (106.6, 39.2), (108.2, 40.75), (110.9, 40.4), (110.8, 38.6), (110.4, 36.4), (110.3, 34.65), (112.5, 34.85), (114.35, 34.9), (115.9, 34.55), (117.2, 34.25), (118.9, 33.65), (120.25, 34.3)],
    [(100.5, 27.4), (102.8, 27.0), (104.6, 28.75), (106.55, 29.55), (108.4, 30.8), (111.3, 30.7), (112.9, 29.6), (114.3, 30.6), (116.0, 29.75), (117.8, 31.0), (118.8, 32.1), (120.4, 31.95), (121.8, 31.45)],
    [(103.0, 24.8), (106.5, 25.0), (108.6, 23.2), (110.6, 23.4), (112.5, 23.1), (113.5, 22.75)],
    [(102.5, 24.0), (104.0, 22.5), (105.8, 21.05), (106.55, 20.3)],
    [(123.9, 45.6), (123.4, 43.4), (122.6, 42.0), (122.2, 40.75)],
]
WALL = [(103.0, 37.6), (105.0, 37.5), (106.8, 38.3), (108.0, 37.6), (110.0, 38.7), (111.4, 39.6), (113.3, 40.3), (115.0, 40.75), (116.6, 40.6), (118.2, 40.4), (119.75, 40.0)]
EAST_PEAKS = [(101.6, 34.6), (101.9, 31.6), (102.6, 29.4), (103.4, 33.4), (104.2, 26.2), (105.9, 33.9), (108.6, 33.9), (110.0, 31.6), (109.3, 27.6), (111.6, 25.6), (113.7, 25.1), (112.7, 27.3), (113.6, 38.4), (114.0, 36.2),
              (117.1, 36.25), (118.2, 30.1), (117.6, 27.6), (119.3, 28.2), (107.6, 24.4), (103.4, 21.9), (106.8, 18.3), (107.6, 15.3), (108.2, 14.2), (101.4, 18.6), (102.2, 40.6), (109.5, 42.0), (113.0, 43.2), (118.6, 43.2),
              (122.0, 44.6), (126.6, 44.3), (129.8, 44.6), (134.2, 45.2), (137.7, 35.95), (138.75, 35.4), (140.2, 38.6), (140.6, 40.2), (133.5, 35.2), (131.0, 32.9), (142.7, 43.4), (121.0, 23.5), (120.9, 16.8)]
EAST_SLIPS = [  # 천하여지도처럼 도마다 색을 달리한 이름 쪽지
    ["r", "山西", 112.2, 37.3], ["b", "山東", 118.6, 35.9], ["g", "陝西", 108.6, 35.4], ["r", "四川", 104.6, 30.9], ["g", "湖廣", 112.4, 31.85],
    ["b", "江南", 118.0, 32.55], ["r", "江西", 115.4, 27.4], ["g", "福建", 118.2, 25.75], ["b", "廣東", 113.6, 23.95], ["g", "雲南", 103.0, 25.4],
    ["b", "盛京", 123.6, 42.0], ["r", "江戶", 139.9, 36.55], ["b", "京都", 135.2, 36.2], ["g", "長崎", 128.3, 32.3],
]
EAST_PLACES = dict(qing=(116.4, 39.9), japan=(135.77, 35.0), ryukyu=(127.7, 26.2), vietnam=(108.33, 15.88), baekdu=(128.08, 42.0), peninsula=SEOUL)
EAST_EDGES = [
    ["peninsula", "qing", [(126.2, 37.3), (124.3, 37.7), (121.5, 38.3), (118.8, 38.75), (117.4, 39.2)]],
    ["peninsula", "japan", [(127.9, 36.6), (129.1, 35.1), (130.0, 34.3), (131.2, 34.25), (133.5, 34.25), (135.2, 34.5)]],
    ["japan", "ryukyu", [(135.1, 33.6), (133.0, 32.0), (131.0, 29.6), (129.3, 27.6)]],
    ["qing", "vietnam", [(118.4, 38.6), (121.4, 38.1), (123.2, 36.9), (122.9, 32.5), (122.2, 28.5), (119.4, 24.2), (116.2, 21.8), (112.0, 18.0), (109.6, 16.3)]],
    ["japan", "baekdu", [(135.6, 36.4), (133.8, 38.2), (131.4, 40.2), (129.6, 41.3)]],
    ["qing", "baekdu", [(119.7, 40.1), (121.5, 41.2), (123.5, 41.85), (125.8, 41.9)]],
    ["ryukyu", "baekdu", [(127.4, 28.5), (127.9, 32.0), (129.6, 34.9), (130.6, 37.2), (130.3, 39.6), (129.3, 41.0)]],
    ["vietnam", "baekdu", [(110.6, 16.0), (114.2, 18.6), (118.4, 22.0), (121.2, 25.9), (123.9, 30.0), (124.6, 34.0), (124.6, 37.0), (124.1, 39.6), (125.3, 40.9), (126.9, 41.7)]],
]


def edges(view, places, rows):
    return [[a, b, rel(line(view, [places[a], *mid, places[b]]))] for a, b, mid in rows]


def dots(view, rows, r):
    c = lambda x, y: "M" + num(x - r) + " " + num(y) + f"a{num(r)} {num(r)} 0 1 0 {num(2 * r)} 0a{num(r)} {num(r)} 0 1 0-{num(2 * r)} 0"
    return "".join(c(*project(view, *p)) for p in rows)


def main():
    modules = Path(sys.argv[1])
    world = topo(modules / "world-atlas" / "countries-10m.json")
    hanja = Hanja(next((modules / "@expo-google-fonts" / "noto-serif-kr").glob("700Bold/*.ttf")))
    korea = unary_union([world["408"], world["410"]]).buffer(1e-6)

    L = LAND
    # 울릉도와 우산도(독도)는 작아서 atlas.js가 옛 지도처럼 동그랗게 그린다.
    land, land_shape = coast(L, korea.difference(box(130.5, 37.0, 132.2, 37.8)), .4, 3.2)
    tsushima, _ = coast(L, world["392"].intersection(box(129.1, 34.0, 129.6, 34.8)), .4, .8)
    border = linemerge([g for g in getattr(world["408"].boundary.intersection(world["156"].boundary), "geoms", []) if isinstance(g, LineString)])
    border = [border] if isinstance(border, LineString) else sorted(border.geoms, key=lambda g: -g.length)
    # A stretch of the modern border crosses Baekdu itself; the two rivers start on either side of it.
    frontier = "".join(rel(list(LineString([project(L, *c) for c in g.coords]).simplify(.5).coords)) for g in border if g.length > .05)
    humps = ridge(line(L, DAEGAN), 1.12, 1)
    for i, spur in enumerate(SPURS):
        humps += ridge(line(L, spur), .74, i + 3)
    humps = sorted((h for h in humps if land_shape.contains(Point(h[0], h[1]))), key=lambda h: h[1])
    lab = hanja.label
    P = lambda lon, lat: project(L, lon, lat)
    land_labels = [
        lab("平安", *P(126.4, 40.68), 9.5), lab("咸鏡", *P(128.8, 41.2), 9.5), lab("黃海", *P(125.42, 38.45), 8.5), lab("京畿", *P(127.5, 38.12), 8.5),
        lab("江原", *P(128.3, 37.72), 9.5), lab("忠淸", *P(127.0, 36.6), 9), lab("慶尙", *P(128.68, 36.12), 9.5), lab("全羅", *P(126.98, 35.38), 9.5),
        lab("白頭山", *P(128.1, 42.45), 8.5), lab("鬱陵島", *P(130.87, 37.98), 7.5), lab("于山島", *P(131.9, 36.8), 7.5), lab("對馬島", *P(129.95, 34.05), 7.5),
        lab("濟州", *P(127.35, 33.38), 8), lab("東海", *P(131.2, 39.55), 12, True), lab("平壤", *P(126.25, 39.02), 7), lab("漢陽", *P(127.42, 37.72), 7),
    ]
    # Town circles and small humps give way to the names and to the six places of the story.
    taken = [box(min(c[1] for c in chars) - 1, min(c[2] for c in chars) - 1, max(c[1] for c in chars) + size + 1, max(c[2] for c in chars) + size + 1) for size, chars in land_labels]
    taken += [Point(P(*c)).buffer(4.6) for c in PLACES.values()]
    taken = unary_union(taken)
    humps = [h for h in humps if h[2] > .95 or not taken.contains(Point(h[0], h[1]))]
    towns = {k: [t for t in v if not taken.intersects(Point(P(*t)).buffer(1.4))] for k, v in TOWNS.items()}
    title_land = lab("圖全域八鮮朝", 53, 21, 12.5)
    ulleung, usan = P(130.87, 37.5), P(131.87, 37.24)
    sea_ways = "".join([rel(line(L, [(129.16, 37.3), (129.9, 37.45), (130.72, 37.5)])), rel(line(L, [(129.08, 35.12), (129.2, 34.9), (129.35, 34.7)])), rel(line(L, [(126.55, 34.3), (126.5, 33.95), (126.52, 33.58)]))])

    E = SEA
    around = unary_union([g for k, g in world.items() if k not in ("408", "410")])
    # Close the seams between neighbours so that only coastlines remain.
    east, _ = coast(E, around.buffer(.02).buffer(-.02), .55, 1.6)
    joseon, _ = coast(E, korea, .35, 1.2)
    wall = LineString(line(E, WALL))
    steps = int(wall.length / 1.9)
    crenel, up = [], False
    for i in range(steps + 1):
        a = wall.interpolate(i * wall.length / steps)
        crenel += [(a.x, a.y - (1.3 if up else 0)), (a.x, a.y - (0 if up else 1.3))]
        up = not up
    east_humps = [(*project(E, *p), 1.55 + .35 * math.sin(i * 7.1), (i * .37) % 1) for i, p in enumerate(EAST_PEAKS)]
    spine = [h for h in ridge(line(E, DAEGAN), .46, 2)]
    Q = lambda lon, lat: project(E, lon, lat)
    slips = []
    for tone, text, lon, lat in EAST_SLIPS:
        x, y = Q(lon, lat)
        slips.append([tone, round(x, 1), round(y, 1), lab(text, x, y, 6.4)])
    east_labels = [lab("琉球", *Q(130.0, 26.9), 7), lab("臺灣", *Q(123.05, 22.9), 6.6), lab("安南", *Q(104.3, 19.9), 6.8), lab("東海", *Q(137.9, 40.7), 7.5, True)]
    title_sea = lab("圖路海方東", 52, 17.5, 12.5)

    data = {
        "land": {
            "view": [L["w"], L["h"]], "coast": land, "tsushima": tsushima, "frontier": frontier,
            "rivers": "".join(rel(line(L, r)) for r in RIVERS), "roads": "".join(rel(line(L, r, 6)) for r in ROADS),
            "ridge": "".join(hump(*h) for h in humps), "ways": sea_ways,
            "towns": {k: dots(L, v, 1.55) for k, v in towns.items()},
            "usan": [round(v, 1) for v in usan], "ulleung": [round(v, 1) for v in ulleung],
            "peak": [round(v, 1) for v in P(128.08, 42.0)],
            "labels": land_labels, "title": title_land,
            "places": {k: [round(v, 1) for v in P(*c)] for k, c in PLACES.items()}, "edges": edges(L, PLACES, LAND_EDGES),
        },
        "sea": {
            "view": [E["w"], E["h"]], "coast": east, "joseon": joseon, "rivers": "".join(rel(line(E, r)) for r in EAST_RIVERS),
            "wall": rel(crenel), "ridge": "".join(hump(*h) for h in sorted(east_humps, key=lambda h: h[1])), "spine": "".join(hump(*h) for h in spine),
            "slips": slips, "labels": east_labels, "title": title_sea,
            "places": {k: [round(v, 1) for v in Q(*c)] for k, c in EAST_PLACES.items()}, "edges": edges(E, EAST_PLACES, EAST_EDGES),
        },
    }
    # Hanja are keyed by code point so that the file adds no characters to the heading font.
    code = lambda ch: f"{ord(ch):x}"
    fix = lambda label: [label[0], [[code(c), x, y] for c, x, y in label[1]]]
    for sheet in data.values():
        sheet["labels"] = [fix(v) for v in sheet["labels"]]
        sheet["title"] = fix(sheet["title"])
    data["sea"]["slips"] = [[t, x, y, fix(v)] for t, x, y, v in data["sea"]["slips"]]
    data["glyphs"] = {code(c): d for c, d in sorted(hanja.used.items())}
    body = json.dumps(data, separators=(",", ":"), ensure_ascii=True)
    OUT.write_text("/* Generated by scripts/build_atlas_maps.py: do not edit by hand. Coastlines: Natural Earth 1:10m (public domain).\n"
                   "   Hanja outlines: Noto Serif KR Bold (SIL OFL 1.1). Drawn after 해좌전도 and 천하여지도, not traced from them. */\n"
                   "const AtlasMaps=" + body + ";\n", encoding="utf-8")
    print(f"{OUT.relative_to(ROOT)}   {OUT.stat().st_size:,} bytes   {len(hanja.used)} Hanja")
    for name in ("land", "sea"):
        print(name, {k: len(json.dumps(v)) for k, v in data[name].items()}, data[name]["places"])


if __name__ == "__main__":
    main()
