"""Bundle the game, its reference data and artwork into one offline HTML file."""
import argparse
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src"
OUTPUT = ROOT / "dist" / "index.html"
DIRECTIVE = re.compile(r"@@(text|base64|json|actors)\((src/[a-z0-9./-]+)\)@@")


def render(path, parents=()):
    if path in parents:
        raise ValueError(f"Circular source include at {path}")

    def include(match):
        kind, name = match.groups()
        child = (ROOT / name).resolve()
        if SOURCE not in child.parents:
            raise ValueError(f"Include must stay in src: {name}")
        if kind == "text":
            return render(child, (*parents, path))
        if kind == "base64":
            return base64.b64encode(child.read_bytes()).decode("ascii")
        data = json.loads(child.read_text(encoding="utf-8"))
        if kind == "actors":
            actors = {}
            for entry in data:
                if entry["group"] == "herb":
                    continue
                sprite = (ROOT / entry["path"]).resolve()
                if SOURCE not in sprite.parents or sprite.suffix != ".webp":
                    raise ValueError(f"Invalid actor asset {sprite}")
                actors[entry["id"]] = "data:image/webp;base64," + base64.b64encode(sprite.read_bytes()).decode("ascii")
            data = actors
        # JSON is embedded inside a script element; a record may contain HTML text.
        return json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")

    return DIRECTIVE.sub(include, path.read_text(encoding="utf-8"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify the committed offline release")
    args = parser.parse_args()
    result = render(SOURCE / "shell.html").encode("utf-8")
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_bytes() != result:
            parser.exit(1, "dist/index.html differs from source. Run python3 scripts/build.py.\n")
    else:
        OUTPUT.parent.mkdir(exist_ok=True)
        OUTPUT.write_bytes(result)
    print(f"{OUTPUT.relative_to(ROOT)}   {len(result):,} bytes")


if __name__ == "__main__":
    main()
