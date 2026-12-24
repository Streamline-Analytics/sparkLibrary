"""Build a self-contained, read-only model catalogue using only the standard library."""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile

ROOT = Path(__file__).resolve().parent
CATEGORIES = {"Models", "Assistants", "Metadata", "Runtime", "Studio", "Adapters"}
REPO = re.compile(r"[A-Za-z0-9_][A-Za-z0-9_.-]*/[A-Za-z0-9_][A-Za-z0-9_.-]*")
HASH = re.compile(r"[0-9a-f]{64}")
REV = re.compile(r"[0-9a-f]{40}")


def require(value, message):
    if not value:
        raise ValueError(message)


def strings(row, *fields):
    for key in fields:
        require(isinstance(row.get(key), str) and row[key].strip(), f"Invalid {key}")


def inventory(data):
    """Check relationships and project each row onto the public viewer schema."""
    strings(data, "storage", "date")
    result = {k: data[k] for k in ("storage", "date")}
    known = {}
    paths = set()
    for group in ["folders", "local"]:
        result[group] = []
        for item in data.get(group, []):
            fields = ["id", "title", "cat", "owner", "path"]
            strings(item, *fields)
            require(item["id"] not in known, "Duplicate folder ID")
            require(item["cat"] in CATEGORIES, "Unknown category")
            if group == "local":
                require(item["cat"] == "Models", "Use local for model folders only")
            if item["cat"] in {"Models", "Assistants"}:
                strings(item, "company")
            row = {k: item[k] for k in fields}
            for key in ("company", "family", "note", "rev", "pin", "replica"):
                row[key] = item.get(key, "")
                require(isinstance(row[key], str), f"Invalid {key}")
            if row["rev"]:
                require(REV.fullmatch(row["rev"]), "Invalid model revision")
                require(REPO.fullmatch(row["owner"] + "/" + row["title"]), "Invalid Hub ID")
            if row["pin"]:
                require(HASH.fullmatch(row["pin"]), "Invalid catalogue digest")
            row["files"] = []
            for filename, size, digest in item["files"]:
                require(isinstance(filename, str) and all(
                    p not in {"", ".", ".."} for p in filename.split("/")
                ), "Invalid filename")
                path = (row["path"].rstrip("/") + "/" + filename).casefold()
                require(path not in paths, "Duplicate file")
                paths.add(path)
                require(type(size) is int and 0 <= size < 2**53, "Invalid size")
                require(digest is None or HASH.fullmatch(digest), "Invalid SHA-256")
                row["files"].append([filename, size, digest])
            require(row["files"], "Empty folder")
            known[row["id"]] = row
            result[group].append(row)
    nas_ids = {row["id"] for row in result["folders"]}
    result["recipes"] = []
    for item in data.get("recipes", []):
        keys = ("title", "subtitle", "company", "rack", "source", "git")
        strings(item, *keys)
        row = {key: item[key] for key in keys}
        for key in ("rev", "note", "checkout"):
            row[key] = item.get(key, "")
            require(isinstance(row[key], str), f"Invalid {key}")
        require(REPO.fullmatch(row["git"]), "Invalid GitHub repository")
        require(not row["rev"] or REV.fullmatch(row["rev"]), "Invalid recipe revision")
        members = item["folders"]
        require(isinstance(members, list) and len(set(members)) == len(members),
                "Repeated or invalid recipe folders")
        require(set(members) <= nas_ids, "Unknown NAS folder")
        require(all(known[k]["company"] == row["company"] for k in members),
                "Mismatched origin company")
        row["folders"] = members
        if item.get("archive"):
            archive = item["archive"]
            strings(archive, "path", "hash")
            require(HASH.fullmatch(archive["hash"]), "Invalid archive digest")
            row["archive"] = {key: archive[key] for key in ("path", "hash")}
        result["recipes"].append(row)
    return result


def render(data):
    shell = (ROOT / "shell.html").read_text(encoding="utf-8")
    for ext in ("svg", "png"):
        icon = (ROOT / f"favicon.{ext}").read_bytes()
        shell = shell.replace(f"__{ext.upper()}__", base64.b64encode(icon).decode())
    app = (ROOT / "app.js").read_text(encoding="utf-8")
    css = (ROOT / "style.css").read_text(encoding="utf-8")
    payload = json.dumps(inventory(data), separators=(",", ":"), ensure_ascii=True)
    payload = payload.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
    digest = base64.b64encode(hashlib.sha256(app.encode()).digest()).decode()
    return (shell.replace("__DIGEST__", digest).replace("__STYLE__", css)
            .replace("__APP__", app).replace("__DATA__", payload))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("catalogue", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.output.suffix.lower() != ".html" or args.output.resolve() == args.catalogue.resolve():
        parser.error("Use a separate .html output file")
    html = render(json.loads(args.catalogue.read_text(encoding="utf-8")))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=args.output.parent, delete=False) as stream:
        temp = Path(stream.name)
        try:
            stream.write(html.encode())
            stream.flush()
            os.fsync(stream.fileno())
            stream.close()
            os.replace(temp, args.output)
        finally:
            temp.unlink(missing_ok=True)
    print(f"Built {args.output.name} ({len(html.encode()):,} bytes)")


if __name__ == "__main__":
    main()
