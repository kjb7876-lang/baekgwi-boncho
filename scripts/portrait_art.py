"""Cut the large pictures of the foes that speak (src/boss-scene.js) out of the painted masters.
The battle uses 192-240 px figures; the entrance scene fills the width of a phone, so it needs its own copy.
Pillow is only needed when changing artwork:  python3 scripts/portrait_art.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MASTERS = ROOT / "art-source/sprites"
OUT = ROOT / "src/assets/portraits"
SIDE = 600
WHO = ["foe/h04-giheo", "foe/h05-hyeolheo", "foe/h06-dameum", "foe/h08-hwayeol", "foe/h09-bulmyeon", "foe/h10-hanri",
       "boss/h20-geomeun-sangyeo", "boss/h21-hyeolgoe-daejang", "boss/h22-hanbing-goewang", "boss/h23-gudam-gwimo", "boss/h24-sinsa-goejil-daegwi",
       "campaign/gwiyaksu-danggwi", "campaign/gwiyaksu-hwangryeon", "campaign/gwiyaksu-insam", "campaign/sigeun-gwi", "campaign/yunghap-gwi", "final/mudang-1", "final/mudang-2", "final/mudang-3"]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    for name in WHO:
        with Image.open(MASTERS / (name + ".png")) as master:
            figure = master.convert("RGBA")
        figure = figure.crop(figure.getchannel("A").point(lambda v: 255 if v >= 8 else 0).getbbox())
        figure.thumbnail((SIDE, SIDE), Image.Resampling.LANCZOS)
        path = OUT / (name.split("/")[1] + ".webp")
        figure.save(path, "WEBP", quality=72, alpha_quality=80, method=6)
        total += path.stat().st_size
        print(f"{path.relative_to(ROOT)}  {figure.width}x{figure.height}  {path.stat().st_size:,}")
    print(f"{total:,} bytes")


if __name__ == "__main__":
    main()
