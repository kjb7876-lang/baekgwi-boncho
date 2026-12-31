"""Bundle the game for the web (small HTML plus lazily loaded artwork) or as one offline HTML file.

    python3 scripts/build.py                       write dist/index.html, dist/sw.js and dist/assets/
    python3 scripts/build.py --check               verify the committed web release
    python3 scripts/build.py --single FILE.html    write everything into one file that runs from disk

Comments that fill whole lines of a script or stylesheet, and the indentation of every line, stay in src/;
the player does not download them. A template literal over several lines loses its indentation too, so use
one only for markup or styles, where leading spaces mean nothing.

Source directives:
    @@text(src/x.js)@@       include another source file
    @@json(src/x.json)@@     compact JSON
    @@table(src/x.json)@@    a long list of flat records stored by column, which compresses a third smaller
    @@recipes(src/x.json)@@  the formula list: ingredients as short lines of text, no record ids, nothing a record only repeats
    @@base64(src/x.bin)@@    raw base64, always inline
    @@svg(src/x.svg)@@       data: URI of a small drawing kept as text, which compresses far better than base64
    @@asset(src/x.webp)@@    a URL: assets/x.<hash>.webp on the web, a data: URI in the single file
    @@actors(src/x.json)@@   sprite catalogue as {id: URL}
    @@puppets(src/x.json)@@  the jointed foes: where each part lies on its sheet, and the sheet's URL
    @@late(src/x.js)@@       a whole script element for something no first screen needs: on the web its own file, run once the page
                             stands, so readers of its globals ask "typeof X" first; in the single file it stays inline
"""
import argparse
import base64
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src"
ASSETS = SOURCE / "assets"
DIST = ROOT / "dist"
OUTPUT = DIST / "index.html"
WORKER = SOURCE / "sw.js"
DIRECTIVE = re.compile(r"@@(text|base64|json|table|recipes|actors|asset|late|puppets|svg)\((src/[a-z0-9./-]+)\)@@")
MIME = {".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2",
        ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".m4a": "audio/mp4", ".wav": "audio/wav", ".pack": "application/octet-stream"}
# Whole lines only, so a "//" or "/*" inside a string or after code is never touched.
NOTE = re.compile(r"^[ \t]*(?://[^\n]*|/\*(?:(?!\*/)[\s\S])*\*/[ \t]*)\n", re.M)
LICENCE = re.compile(r"OFL|licen[cs]e|copyright", re.I)


def without_notes(text):
    """Drop indentation and comment lines, except a comment that carries a licence notice."""
    text = NOTE.sub(lambda note: note[0] if LICENCE.search(note[0]) else "", text)
    return re.sub(r"^[ \t]+", "", text, flags=re.M)


def joined(js):
    """Close up the lines that end inside a statement list. A line with "//" keeps its end: that may be where a note stops."""
    return re.sub(r"^(?!.*//)(.*[;{,])\n", r"\1", js, flags=re.M)


def packed(css):
    """Close up the gaps of a style sheet: line ends, the last semicolon of a rule and the spaces round its braces."""
    css = re.sub(r"(?<=[,;{}])\n+", "", css.strip())
    return re.sub(r"\s*([{}])\s*", r"\1", re.sub(r";\s*}", "}", css)) + "\n"


def drawing(text):
    """An SVG as a data: URI that may stand inside double quotes in HTML, CSS or JavaScript."""
    text = re.sub(r"\s+", " ", re.sub(r">\s+<", "><", text.strip())).replace('"', "'")
    return "data:image/svg+xml," + re.sub(r"[%#<>&\\]", lambda sign: f"%{ord(sign[0]):02X}", text)


def by_column(records):
    """Store flat records column by column; a column that only repeats another one becomes a rule.

    `src/shell.html` turns the result back into the records. No value may be null: null means "not there".
    """
    names = list(dict.fromkeys(name for record in records for name in record))
    # Shorter columns first, so that a label made from an id is seen to repeat it.
    names.sort(key=lambda name: sum(len(str(record.get(name, ''))) for record in records))
    if any(value is None for record in records for value in record.values()):
        raise ValueError("A table record may leave a field out, but not set it to null")
    columns, same = {}, {}
    for name in names:
        for other in columns:
            sample = next((r for r in records if name in r), None)
            if sample is None or other not in sample or not isinstance(sample[name], str) or not sample[name].endswith(str(sample[other])):
                continue
            prefix = sample[name][:len(sample[name]) - len(str(sample[other]))]
            if all((r.get(name) == prefix + str(r[other])) if other in r else name not in r for r in records):
                same[name] = [other, prefix]
                break
        else:
            columns[name] = [record.get(name) for record in records]
    return {"rows": len(records), "columns": columns, "same": same}


def as_lines(node):
    """Write each plain ingredient list as "name|amount|unit|original;..." so the field names are not repeated.

    `src/shell.html` turns the text back into the same records. A list with any other field stays as it is.
    """
    if isinstance(node, list):
        return [as_lines(item) for item in node]
    if not isinstance(node, dict):
        return node
    fields = ("name", "amount", "unit", "original")
    packed = {}
    for key, value in node.items():
        plain = key == "ingredients" and value and all(
            tuple(row) in (fields[:1], fields[:3], fields) and all(isinstance(v, str) and not set(v) & set("|;") for v in row.values())
            for row in value)
        packed[key] = ";".join("|".join(row.values()) for row in value) if plain else as_lines(value)
    return packed


def without_ids(records):
    """Leave out ids that only repeat the hash of the record's key: nothing in the game reads them, and hashes do not compress."""
    for record in records:
        if record["id"] != "p-" + hashlib.sha256(record["key"].encode()).hexdigest()[:16]:
            raise ValueError(f"{record['key']}: this id is not the hash of the key, so it cannot be left out")
    return [{name: value for name, value in record.items() if name != "id"} for record in records]


def without_echoes(records):
    """Leave out empty lists, a key equal to the name, and in a nested record the values it shares with the record around it.

    Only a field that every record of its kind has may be left out; "empty" and "echo" name those fields for each kind,
    and `src/shell.html` puts them back. The formulas themselves then go column by column, which compresses better.
    """
    kinds = {"": [({"key": record["name"]}, record) for record in records]}
    for record in records:
        for name, value in record.items():
            if isinstance(value, list) and value and all(isinstance(row, dict) for row in value):
                kinds.setdefault(name, []).extend((record, row) for row in value)
    empty, echo, left_out = {}, {}, {}
    for kind, pairs in kinds.items():
        always = [name for name in pairs[0][1] if all(name in row for _, row in pairs)]
        empty[kind] = [name for name in always if any(row[name] == [] for _, row in pairs)]
        echo[kind] = [name for name in always if name not in empty[kind] and any(name in around and around[name] == row[name] for around, row in pairs)]
        for around, row in pairs:
            left_out[id(row)] = {name for name in empty[kind] if row[name] == []} | {name for name in echo[kind] if name in around and around[name] == row[name]}

    def lean(row):
        return {name: [lean(child) if isinstance(child, dict) and id(child) in left_out else child for child in value] if isinstance(value, list) else value
                for name, value in row.items() if name not in left_out[id(row)]}

    return {"rows": by_column([lean(record) for record in records]), "empty": empty, "echo": echo}


class Bundle:
    def __init__(self, single):
        self.single = single
        self.files = {}  # path below dist/ -> bytes

    def asset(self, path):
        if SOURCE not in path.parents or path.suffix not in MIME:
            raise ValueError(f"Invalid asset {path}")
        data = path.read_bytes()
        if self.single:
            return f"data:{MIME[path.suffix]};base64," + base64.b64encode(data).decode("ascii")
        # The content hash lets the service worker keep a picture forever and still pick up a repaint.
        inside = path.relative_to(ASSETS) if ASSETS in path.parents else Path(path.name)
        name = (Path("assets") / inside).with_suffix(f".{hashlib.sha256(data).hexdigest()[:10]}{path.suffix}").as_posix()
        self.files[name] = data
        return name

    def render(self, path, parents=()):
        if path in parents:
            raise ValueError(f"Circular source include at {path}")

        def include(match):
            kind, name = match.groups()
            child = (ROOT / name).resolve()
            if SOURCE not in child.parents:
                raise ValueError(f"Include must stay in src: {name}")
            if kind == "text":
                text = self.render(child, (*parents, path))
                if child.suffix == ".css":
                    return packed(without_notes(text))
                return joined(without_notes(text)) if child.suffix == ".js" else text
            if kind == "late":
                code = joined(without_notes(self.render(child, (*parents, path))))
                if self.single:
                    return f"<script>{code}</script>"
                data = code.encode("utf-8")
                name = f"assets/{child.stem}.{hashlib.sha256(data).hexdigest()[:10]}.js"
                self.files[name] = data
                return f'<script defer src="{name}"></script>'
            if kind == "base64":
                return base64.b64encode(child.read_bytes()).decode("ascii")
            if kind == "svg":
                return drawing(child.read_text(encoding="utf-8"))
            if kind == "asset":
                return self.asset(child)
            data = json.loads(child.read_text(encoding="utf-8"))
            if kind == "table":
                data = by_column(data)
            if kind == "recipes":
                data = as_lines(without_echoes(without_ids(data)))
            if kind == "actors":
                data = {entry["id"]: self.asset((ROOT / entry["path"]).resolve()) for entry in data if entry["group"] != "herb"}
            if kind == "puppets":
                data = {key: {"src": self.asset((ROOT / one["path"]).resolve()), **{k: v for k, v in one.items() if k != "path"}} for key, one in data.items()}
            # JSON is embedded inside a script element; a record may contain HTML text.
            return json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")

        return DIRECTIVE.sub(include, path.read_text(encoding="utf-8"))

    def build(self):
        page = self.render(SOURCE / "shell.html").encode("utf-8")
        if self.single:
            return {"index.html": page}
        art = sorted(self.files)
        stamp = hashlib.sha256(page + "\n".join(art).encode()).hexdigest()[:12]
        manifest = json.dumps({"version": stamp, "assets": art}, separators=(",", ":"))
        worker = WORKER.read_text(encoding="utf-8").replace("@@release@@", manifest).encode("utf-8")
        # A public privacy policy page for the app stores; it is plain HTML with no game code.
        privacy = (SOURCE / "privacy.html").read_bytes()
        # Full licence texts of the bundled font and the Android libraries; the credits panel opens them.
        licenses = (SOURCE / "licenses.txt").read_bytes()
        return {"index.html": page, "sw.js": worker, "privacy.html": privacy, "licenses.txt": licenses, **self.files}


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check", action="store_true", help="verify the committed web release")
    parser.add_argument("--single", metavar="FILE", type=Path, help="write one self-contained offline HTML file")
    args = parser.parse_args()
    release = Bundle(bool(args.single)).build()
    page = release["index.html"]
    if args.single:
        args.single.parent.mkdir(parents=True, exist_ok=True)
        args.single.write_bytes(page)
        print(f"{args.single}   {len(page):,} bytes")
        return
    kept = {p.relative_to(DIST).as_posix() for p in (DIST / "assets").rglob("*") if p.is_file()} if (DIST / "assets").exists() else set()
    stale = sorted(kept - set(release))
    if args.check:
        wrong = [name for name, data in release.items() if not (DIST / name).is_file() or (DIST / name).read_bytes() != data]
        if wrong or stale:
            listing = ", ".join((wrong + stale)[:6])
            parser.exit(1, f"dist/ differs from source ({listing}). Run python3 scripts/build.py.\n")
    else:
        for name, data in release.items():
            target = DIST / name
            target.parent.mkdir(parents=True, exist_ok=True)
            if not target.is_file() or target.read_bytes() != data:
                target.write_bytes(data)
        for name in stale:
            (DIST / name).unlink()
    total = sum(len(data) for data in release.values())
    print(f"{OUTPUT.relative_to(ROOT)}   {len(page):,} bytes   + {len(release) - 3} assets   {total:,} bytes in all")


if __name__ == "__main__":
    main()
