"""Cut the great foes' master pictures into jointed parts, so each of their skills can have movements of its own.

    python3 scripts/boss_puppets.py                 rebuild every figure
    python3 scripts/boss_puppets.py --only h21-hyeolgoe-daejang --look /tmp/look

Input   art-source/sprites/*/<id>.png (1024 x 1024, transparent) and the outlines in art-source/puppets/<id>.json
Output  src/assets/sprites/puppet/<id>.webp (the parts, packed) and src/data/puppets.json (where each part lies and what it hangs from)

A part is taken out of the picture along its outline. What it covered is painted in: colours run in from the
edges of the hole, darkened as if in the shadow of the part, with fresh ink where the hole meets the open air.
The night light is painted on before cutting, so at rest the parts add up to the picture the battle shows.
New pieces no picture holds (a blade of blood, an ice lance, a crying mouth) are painted by puppet_props.py.
"""
import argparse
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import puppet_props  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
SPECS = ROOT / "art-source" / "puppets"
OUT = ROOT / "src" / "assets" / "sprites" / "puppet"
DATA = ROOT / "src" / "data" / "puppets.json"
N = 1024
SCALE = .36
INK = np.array([7, 11, 13], float)


def master(key):
    image = Image.open(next((ROOT / "art-source" / "sprites").glob(f"*/{key}.png"))).convert("RGBA")
    return np.asarray(image, float)


def blur(mask, radius):
    return np.asarray(Image.fromarray(np.uint8(np.clip(mask, 0, 1) * 255)).filter(ImageFilter.GaussianBlur(radius)), float) / 255


def grow(mask, size):
    kind = ImageFilter.MaxFilter if size > 0 else ImageFilter.MinFilter
    image = Image.fromarray(np.uint8(np.clip(mask, 0, 1) * 255))
    for _ in range(abs(size) // 4):
        image = image.filter(kind(9))
    if abs(size) % 4:
        image = image.filter(kind(2 * (abs(size) % 4) + 1))
    return np.asarray(image, float) / 255


def over(top, base):
    """Straight-alpha compositing of two float RGBA pictures."""
    a, b = top[..., 3:] / 255, base[..., 3:] / 255
    alpha = a + b * (1 - a)
    colour = (top[..., :3] * a + base[..., :3] * b * (1 - a)) / np.maximum(alpha, 1e-6)
    return np.concatenate([colour, alpha * 255], -1)


def flat(alpha, colour):
    return np.concatenate([np.broadcast_to(np.asarray(colour, float), alpha.shape + (3,)), alpha[..., None] * 255], -1)


def night(picture):
    """The same light as lamplight() in src/combat-sprites.js: cold body, a rim of fire from behind, a dark contour."""
    k = N / 192
    alpha = picture[..., 3] / 255
    body = picture.copy()
    body[..., :3] *= np.array([0x93, 0x9c, 0xb4]) / 255
    side = np.interp(np.linspace(0, 1, N), [.2, .72, 1], [.04, .75, 1])[None, :]

    def rim(width):
        dx, dy = round(width * k), round(-.6 * width * k)
        moved = np.zeros_like(alpha)
        moved[max(0, -dy):N - max(0, dy), max(0, -dx) + 0:N - max(0, dx)] = \
            alpha[max(0, dy):N - max(0, -dy), max(0, dx):N - max(0, -dx)]
        return np.clip(alpha - np.roll(np.roll(alpha, -dx, 1), -dy, 0), 0, 1) * side

    out = over(body, flat(blur(grow(alpha, 10), 1.2), INK))
    out = over(flat(rim(6) * .285, (0xff, 0x74, 0x43)), out)
    return over(flat(rim(1.9) * .95, (0xff, 0x74, 0x43)), out)


def outline(points, soft=1.4):
    image = Image.new("L", (N * 2, N * 2))
    ImageDraw.Draw(image).polygon([(x * 2, y * 2) for x, y in points], fill=255)
    image = image.resize((N, N), Image.LANCZOS)
    return np.asarray(image.filter(ImageFilter.GaussianBlur(soft)), float) / 255


def rounded(points):
    """An area nobody drew an edge for: its corners are worn off."""
    return blur(np.where(outline(points, 13) > .5, 1., 0.), 1.4)


def tidy(picture, least=60):
    """Drop the slivers of contour that hang on where two parts were cut apart, and the specks that lie about."""
    solid = np.where(picture[..., 3] > 60, 1., 0.)
    keep = grow(solid, -7)
    cells = keep.reshape(N // 4, 4, N // 4, 4).max((1, 3)) > 0
    left = set(map(tuple, np.argwhere(cells)))
    speck = np.zeros_like(cells)
    while left:
        pile = [left.pop()]
        for y, x in pile:
            for q in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if q in left:
                    left.remove(q)
                    pile.append(q)
        if len(pile) < least:
            speck[tuple(np.array(pile).T)] = True
    keep = keep * (1 - np.kron(speck, np.ones((4, 4))))
    picture[..., 3] *= blur(grow(keep, 13), 1)
    return picture


def run_in(colour, weight):
    """Fill what has no weight with colours from around it, coarse to fine."""
    if min(weight.shape) <= 2 or weight.min() > .98:
        total = max(weight.sum(), 1e-6)
        mean = (colour * weight[..., None]).sum((0, 1)) / total
        return colour * weight[..., None] + mean * (1 - weight[..., None])
    h, w = weight.shape
    ph, pw = h % 2, w % 2
    c = np.pad(colour * weight[..., None], ((0, ph), (0, pw), (0, 0)))
    v = np.pad(weight, ((0, ph), (0, pw)))
    c2 = c[::2, ::2] + c[1::2, ::2] + c[::2, 1::2] + c[1::2, 1::2]
    v2 = v[::2, ::2] + v[1::2, ::2] + v[::2, 1::2] + v[1::2, 1::2]
    low = run_in(c2 / np.maximum(v2, 1e-6)[..., None], np.clip(v2, 0, 1))
    image = np.stack([np.asarray(Image.fromarray(low[..., i].astype(np.float32)).resize((w, h), Image.BILINEAR)) for i in range(3)], -1)
    return colour * weight[..., None] + image * (1 - weight[..., None])


def grain(seed):
    roll = np.random.default_rng(seed)

    def cloud(cells):
        small = roll.normal(size=(cells, cells)).astype(np.float32)
        image = np.asarray(Image.fromarray(small).resize((N, N), Image.BICUBIC), float)
        return image / image.std()

    return cloud(420) * .035 + cloud(44) * .07


def paint_in(picture, hole, where, shade, seed):
    """Paint `where` of a hole; the rest of the hole is left open."""
    alpha = picture[..., 3] / 255
    keep = np.clip(alpha * (1 - grow(hole, 5)), 0, 1)
    keep = np.where(keep > .9, 1., 0.)
    colour = run_in(picture[..., :3], keep) * (shade + 0)
    colour *= (1 + grain(seed))[..., None]
    out = picture.copy()
    out[..., 3] *= 1 - hole
    fill = hole * where
    whole = np.clip(out[..., 3] / 255 + fill, 0, 1)
    # Fresh ink where the filled patch ends in the open.
    inner = grow(whole, -9)
    ink = blur(np.clip(whole - inner, 0, 1), 1.2) * grow(fill, 6)
    colour = colour * (1 - ink[..., None]) + INK * ink[..., None]
    return over(flat_colour(colour, fill), out), ink


def flat_colour(colour, alpha):
    return np.concatenate([np.clip(colour, 0, 255), alpha[..., None] * 255], -1)


def cut(key, spec):
    day = master(key)
    rest = night(day)
    whole = rest.copy()
    # The dark contour lies outside the painted figure; a part takes along the stretch that runs round it.
    rim = 1 - grow(np.where(day[..., 3] > 128, 1., 0.), 1)
    parts = {}
    # Front to back, so a part never carries a piece of what lies over it.
    for i, part in enumerate(spec["cut"]):
        mask = outline(part["poly"])
        for hole in part.get("minus", []):
            mask = mask * (1 - outline(hole))
        mask = np.maximum(mask, blur(grow(np.where(mask > .5, 1., 0.), 17), 1) * rim)
        piece = rest.copy()
        piece[..., 3] *= mask
        if part.get("grow"):
            # The end that lay hidden under another part.
            extra = np.clip(rounded(part["grow"]) - mask, 0, 1)
            keep = np.where(piece[..., 3] > 235, 1., 0.) * grow(mask, -5)
            colour = run_in(piece[..., :3], keep) * part.get("shade", .8) * (1 + grain(i + 40))[..., None]
            piece = over(piece, flat_colour(colour, extra))
        parts[part["name"]] = tidy(piece, part.get("least", 60))
        where = np.zeros((N, N))
        for area in part.get("under", []):
            where = np.maximum(where, rounded(area))
        solid = np.clip(mask, 0, 1)
        rest, _ = paint_in(rest, solid, where, part.get("shade", .62), i + 3)
        if part.get("bare"):
            rest[..., 3] *= 1 - grow(mask, 3) * (1 - where)
    parts["body"] = tidy(rest, spec.get("least", 60))
    return whole, parts


def bounds(picture, pad=3):
    ys, xs = np.where(picture[..., 3] > 3)
    return (max(0, int(xs.min()) - pad), max(0, int(ys.min()) - pad),
            min(picture.shape[1], int(xs.max()) + pad + 1), min(picture.shape[0], int(ys.max()) + pad + 1))


def shrink(picture, box, scale):
    x0, y0, x1, y1 = box
    piece = picture[y0:y1, x0:x1]
    a = piece[..., 3:] / 255
    pre = np.concatenate([piece[..., :3] * a, a * 255], -1)
    w, h = max(1, round((x1 - x0) * scale)), max(1, round((y1 - y0) * scale))
    small = np.stack([np.asarray(Image.fromarray(pre[..., i].astype(np.float32)).resize((w, h), Image.LANCZOS)) for i in range(4)], -1)
    alpha = np.clip(small[..., 3:], 0, 255)
    colour = np.where(alpha > .5, small[..., :3] / np.maximum(alpha / 255, 1e-3), 0)
    return np.uint8(np.clip(np.concatenate([colour, alpha], -1), 0, 255).round())


def pack(pieces, width):
    """Shelves, tallest first."""
    x = y = shelf = 0
    spots = {}
    for name, image in sorted(pieces.items(), key=lambda item: -item[1].shape[0]):
        h, w = image.shape[:2]
        if x + w > width:
            x, y, shelf = 0, y + shelf + 2, 0
        spots[name] = (x, y)
        x += w + 2
        shelf = max(shelf, h)
    sheet = np.zeros((y + shelf, width, 4), np.uint8)
    for name, image in pieces.items():
        x, y = spots[name]
        sheet[y:y + image.shape[0], x:x + image.shape[1]] = image
    return sheet, spots


def build(key, look=None):
    spec = json.loads((SPECS / f"{key}.json").read_text(encoding="utf-8"))
    whole, parts = cut(key, spec)
    scale = spec.get("scale", SCALE)
    pieces, boxes = {}, {}
    for name, picture in parts.items():
        box = bounds(picture)
        boxes[name] = box[:2]
        pieces[name] = shrink(picture, box, scale)
    for name, (picture, (ax, ay)) in puppet_props.paint(key).items():
        box = bounds(picture)
        # A painted piece is placed by the point it is held at.
        boxes[name] = (box[0] - ax, box[1] - ay)
        pieces[name] = shrink(picture, box, scale)
    area = sum(image.shape[0] * image.shape[1] for image in pieces.values())
    width = max(max(image.shape[1] for image in pieces.values()), int((area * 1.15) ** .5))
    sheet, spots = pack(pieces, width)
    OUT.mkdir(parents=True, exist_ok=True)
    Image.fromarray(sheet).save(OUT / f"{key}.webp", quality=84, alpha_quality=90, method=6)
    data = {"path": f"src/assets/sprites/puppet/{key}.webp", "scale": scale,
            "parts": {name: [*spots[name], image.shape[1], image.shape[0], round(boxes[name][0], 1), round(boxes[name][1], 1)] for name, image in pieces.items()},
            "order": spec["order"], "bones": spec["bones"], **({"tip": spec["tip"]} if "tip" in spec else {})}
    art = {spec["bones"].get(name, {}).get("art", name) for name in [*spec["order"], *spec["bones"]]}
    lost = art - set(pieces) - {"root"}
    if look:
        print("  not painted yet:", sorted(lost)); lost = None
    if lost:
        raise SystemExit(f"{key}: no picture for {sorted(lost)}")
    if look:
        look = Path(look)
        look.mkdir(parents=True, exist_ok=True)
        ground = Image.new("RGBA", sheet.shape[1::-1], (74, 84, 82, 255))
        ground.alpha_composite(Image.fromarray(sheet))
        ground.convert("RGB").save(look / f"{key}-parts.jpg", quality=90)
        Image.fromarray(np.uint8(np.clip(whole, 0, 255))).save(look / f"{key}-whole.png")
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--only", action="append")
    parser.add_argument("--look")
    options = parser.parse_args()
    data = json.loads(DATA.read_text(encoding="utf-8")) if DATA.exists() else {}
    keys = [path.stem for path in sorted(SPECS.glob("*.json")) if not options.only or path.stem in options.only]
    with ProcessPoolExecutor() as pool:
        for key, made in zip(keys, pool.map(build, keys, [options.look] * len(keys))):
            data[key] = made
            print(f"{key}: {len(made['parts'])} parts, {(OUT / f'{key}.webp').stat().st_size / 1024:.0f} KB")
    rows = [f'"{key}":' + json.dumps(value, ensure_ascii=False, separators=(",", ":")) for key, value in sorted(data.items())]
    DATA.write_text("{\n" + ",\n".join(rows) + "\n}\n", encoding="utf-8")


if __name__ == "__main__":
    main()
