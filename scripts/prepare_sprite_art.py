"""Align a new PNG to the battle baseline and export the catalog's mobile images.
Pillow is only needed when changing artwork. The regular offline build uses the standard library.
"""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
CATALOG = json.loads((ROOT / "src/data/sprite-art.json").read_text(encoding="utf-8"))
MASTERS = ROOT / "art-source/sprites"
FOOT_X = ROOT / "src/data/actor-foot-x.json"
SIDE = 1024
BASELINE = 960


def master_path(entry):
    return MASTERS / entry["group"] / (entry["id"] + ".png")


def align(raw, herb=False):
    with Image.open(raw) as source:
        image = source.convert("RGBA")
    alpha = image.getchannel("A")
    # Only accept real transparency or a flat chroma-key background.
    if alpha.getextrema()[0] == 255:
        red, green, blue, _ = image.split()
        key = ImageChops.multiply(red.point(lambda v: 255 if v >= 235 else 0),
                                  blue.point(lambda v: 255 if v >= 235 else 0))
        key = ImageChops.multiply(key, green.point(lambda v: 255 if v <= 30 else 0))
        if not all(key.getpixel(p) for p in ((0, 0), (0, image.height-1), (image.width-1, 0), (image.width-1, image.height-1))):
            raise ValueError(f"{raw} has no transparent or keyed background")
        alpha = ImageChops.invert(key)
        image.putalpha(alpha)
    bbox = alpha.point(lambda v: 255 if v >= 8 else 0).getbbox()
    if not bbox:
        raise ValueError(f"{raw} is empty")
    crop = image.crop(bbox)
    crop.thumbnail((832, 832) if herb else (872, 880), Image.Resampling.LANCZOS)
    result = Image.new("RGBA", (SIDE, SIDE))
    y = (SIDE - crop.height) // 2 if herb else BASELINE - crop.height
    result.alpha_composite(crop, ((SIDE - crop.width) // 2, y))
    return result


def foot_x(master):
    # Median opaque x in the lowest part of the figure anchors wide rifles, robes and tails.
    alpha = master.getchannel("A")
    _, top, _, bottom = alpha.getbbox()
    region = alpha.crop((0, bottom - max(1, int((bottom-top)*.14)), SIDE, bottom)).resize((SIDE, 1), Image.Resampling.BOX)
    mass = region.tobytes()
    half = sum(mass) / 2
    total = 0
    for x, weight in enumerate(mass):
        total += weight
        if total >= half:
            return round(x / SIDE, 4)
    return .5


def export(entry, import_dir=None):
    path = master_path(entry)
    if import_dir:
        image = align(import_dir / (entry["id"] + ".png"), entry["group"] == "herb")
        path.parent.mkdir(parents=True, exist_ok=True)
        image.save(path, compress_level=8)
    else:
        with Image.open(path) as file:
            image = file.convert("RGBA")
    if image.size != (SIDE, SIDE):
        raise ValueError(f"{path} must be {SIDE}px square")
    small = image.resize((entry["size"],)*2, Image.Resampling.LANCZOS)
    target = ROOT / entry["path"]
    target.parent.mkdir(parents=True, exist_ok=True)
    small.save(target, format="WEBP", quality=85, method=6, alpha_quality=100)
    return foot_x(image) if entry["group"] != "herb" else None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--import-from", type=Path, help="folder containing incoming PNGs named by catalog ID")
    parser.add_argument("--only", choices=[e["id"] for e in CATALOG], help="replace or re-export one sprite")
    args = parser.parse_args()
    anchors = json.loads(FOOT_X.read_text()) if args.only and FOOT_X.exists() else {}
    for entry in CATALOG:
        if args.only and entry["id"] != args.only:
            continue
        anchor = export(entry, args.import_from)
        if anchor is not None:
            anchors[entry["id"]] = anchor
    FOOT_X.write_text(json.dumps(anchors, sort_keys=True, indent=2) + "\n")


if __name__ == "__main__":
    main()
