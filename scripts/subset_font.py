"""Rebuild src/assets/seogwan.woff2 from Noto Serif KR Bold (SIL OFL 1.1).

The embedded heading face is a subset. Any syllable missing from it falls back to
the device font, so headings mix serif and sans glyphs on phones without a Korean
serif. This keeps every glyph of the previous subset and adds every Hangul syllable
found anywhere in src/ plus the Hanja of the interface scripts, styles and shell.
Hanja inside reference data and study cards (src/data, src/study, rx-evidence.js)
stay on the device font to bound the file size. Run --check after editing text; it
also refreshes src/assets/seogwan.chars.txt, which the regression test reads.

    pip install fonttools brotli
    python3 scripts/subset_font.py /path/to/NotoSerifKR-Bold.otf          # rebuild
    python3 scripts/subset_font.py --check                                # coverage only

Source: https://github.com/notofonts/noto-cjk (Serif/SubsetOTF/KR/NotoSerifKR-Bold.otf)
"""
import argparse
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
FONT = ROOT / "src" / "assets" / "seogwan.woff2"


def hangul(ch):
    return "가" <= ch <= "힣"


def hanja(ch):
    return "一" <= ch <= "鿿"


CHARS = FONT.with_name("seogwan.chars.txt")
REFERENCE = ("src/data/", "src/study/", "src/rx-evidence.js")


def source_text(interface_only):
    out = []
    for kind in ("*.js", "*.css", "*.html", "*.json"):
        for path in sorted((ROOT / "src").rglob(kind)):
            name = path.relative_to(ROOT).as_posix()
            if interface_only and name.startswith(REFERENCE):
                continue
            out.append(path.read_text(encoding="utf-8"))
    return "".join(out)


def needed():
    return {c for c in source_text(False) if hangul(c)} | {c for c in source_text(True) if hanja(c)}


def missing(have):
    return sorted(c for c in needed() if ord(c) not in have)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("source", nargs="?", help="NotoSerifKR-Bold.otf")
    parser.add_argument("--check", action="store_true", help="report glyphs the game uses but the subset lacks")
    args = parser.parse_args()
    if args.source:
        options = subset.Options()
        options.flavor = "woff2"
        options.layout_features = ["*"]
        options.name_IDs = ["*"]
        options.notdef_outline = True
        font = subset.load_font(args.source, options)
        worker = subset.Subsetter(options)
        available = set(TTFont(args.source).getBestCmap())
        keep = (set(TTFont(FONT).getBestCmap()) | {ord(c) for c in needed()}) & available
        worker.populate(unicodes=sorted(keep))
        worker.subset(font)
        subset.save_font(font, str(FONT), options)
        print(f"{FONT.relative_to(ROOT)}   {FONT.stat().st_size:,} bytes   {len(TTFont(FONT).getBestCmap()):,} characters")
    have = set(TTFont(FONT).getBestCmap())
    covered = "".join(chr(c) for c in sorted(have) if hangul(chr(c)) or hanja(chr(c)))
    CHARS.write_text(covered + "\n", encoding="utf-8")
    gaps = missing(have)
    if gaps:
        print("missing: " + "".join(gaps))
        sys.exit(1)
    print("every Hangul syllable and interface Hanja in src/ is covered")


if __name__ == "__main__":
    main()
