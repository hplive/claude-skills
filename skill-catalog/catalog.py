#!/usr/bin/env python3
"""Personal catalogue of Claude Code skills.

  python3 catalog.py init    draft a catalogue from the installed skills
  python3 catalog.py check   compare the catalogue with the disk (exit 1 if they differ)
  python3 catalog.py build   check, then write index.html

Options: --data DIR (default ~/.claude/skill-catalog), --skills DIR (default ~/.claude/skills),
         --archive DIR (default ~/.claude/skills-archive)

Writes only inside the data folder. Installs, moves and deletes nothing. No network.
"""
import argparse
import base64
import datetime
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.realpath(__file__))
WHERE = ("installed", "folder", "plugin", "builtin", "wanted")
REQUIRED = ("id", "section", "where", "for", "say")


def full(path):
    return os.path.abspath(os.path.expanduser(path))


def description(skill_md):
    """The description from the frontmatter, without needing a YAML parser."""
    with open(skill_md, encoding="utf-8", errors="replace") as f:
        lines = f.read().splitlines()
    if not lines or lines[0].strip() != "---":
        return ""
    out, inside = [], False
    for line in lines[1:]:
        if line.strip() == "---":
            break
        if inside:
            if line.strip() and not line[0].isspace():
                break
            out.append(line.strip())
        elif line.startswith("description:"):
            value = line.split(":", 1)[1].strip()
            inside = True
            if not re.fullmatch(r"[>|][+-]?\d?", value):
                out.append(value)
    text = " ".join(x for x in out if x).strip()
    if len(text) > 1 and text[0] == text[-1] and text[0] in "\"'":
        text = text[1:-1]
    return text


def installed(root):
    found = {}
    if os.path.isdir(root):
        for name in sorted(os.listdir(root)):
            path = os.path.join(root, name, "SKILL.md")
            if os.path.isfile(path):
                found[name] = description(path)
    return found


def archived(root, now_installed):
    """Folders with a SKILL.md, one or two levels down (<archive>/<date>/<id>)."""
    found = set()
    root = full(root)
    for base, dirs, files in os.walk(root):
        depth = os.path.relpath(base, root).count(os.sep) + 1 if base != root else 0
        if depth and "SKILL.md" in files:
            found.add(os.path.basename(base))
            dirs[:] = []
        elif depth >= 2:
            dirs[:] = []
    return sorted(found - set(now_installed))


def first_sentence(text, limit=160):
    text = re.sub(r"\s+", " ", text).strip()
    text = re.split(r"(?<=[.!?])\s", text)[0]
    return text if len(text) <= limit else text[: limit - 1].rsplit(" ", 1)[0] + "…"


def load(data):
    path = os.path.join(data, "catalog.json")
    if not os.path.exists(path):
        sys.exit(f"No catalogue yet in {data}. Run: python3 catalog.py init")
    try:
        with open(path, encoding="utf-8") as f:
            cat = json.load(f)
    except ValueError as e:
        sys.exit(f"catalog.json is not valid JSON: {e}")
    if not isinstance(cat, dict) or not isinstance(cat.get("skills"), list) or not isinstance(cat.get("sections"), list):
        sys.exit('catalog.json needs a "sections" list and a "skills" list')
    return cat


def init(args):
    path = os.path.join(args.data, "catalog.json")
    if os.path.exists(path):
        sys.exit(f"{path} already exists. Edit it, then run: python3 catalog.py check")
    found = installed(args.skills)
    skills = [{"id": n, "section": "unsorted", "where": "installed",
               "for": first_sentence(d) or "TODO", "say": "/" + n, "tags": ""} for n, d in found.items()]
    cat = {"title": "My skills", "lang": "en",
           "sections": [["unsorted", "Unsorted", "Drafts taken from each skill's own description."]],
           "examples": [], "skills": skills}
    os.makedirs(args.data, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(cat, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"Drafted {len(skills)} entries in {path}. Rewrite them in plain words, then run: python3 catalog.py build")


def check(args, cat):
    """Returns (errors, notes). Errors stop a build; notes do not."""
    found = installed(args.skills)
    errors, notes, seen = [], [], set()
    sections = {s[0] for s in cat["sections"] if isinstance(s, list) and len(s) == 3}
    if len(sections) != len(cat["sections"]):
        errors.append("every section must be [id, title, subtitle], with unique ids")
    for s in cat["skills"]:
        name = s.get("id") or "(no id)"
        missing = [k for k in REQUIRED if not s.get(k)]
        if name in seen:
            errors.append(f"{name}: listed twice")
        seen.add(name)
        if missing:
            errors.append(f"{name}: missing {', '.join(missing)}")
            continue
        if s["section"] not in sections:
            errors.append(f"{name}: unknown section {s['section']}")
        if s["where"] not in WHERE:
            errors.append(f"{name}: where must be one of {', '.join(WHERE)}")
        if s.get("since") and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", s["since"]):
            errors.append(f"{name}: since must be YYYY-MM-DD")
        if s["where"] == "installed" and name not in found:
            notes.append(f"GONE: {name} is listed as installed but is not in {args.skills}")
        if s["where"] in ("folder", "wanted") and name in found:
            notes.append(f"MOVED: {name} is installed now, change where to installed")
        if s["where"] == "folder" and not os.path.isfile(os.path.join(full(s.get("path", "")), "SKILL.md")):
            notes.append(f"GONE: no SKILL.md in the path of {name}")
    for name in found:
        if name not in seen:
            notes.append(f"NEW: {name} has no entry")
    size = sum(len(d) for d in found.values())
    print(f"{len(found)} installed; their descriptions add up to {size} characters.")
    for line in errors:
        print("ERROR: " + line)
    for line in notes:
        print(line)
    if not errors and not notes:
        print("The catalogue matches the disk.")
    return errors, notes


def build(args, cat):
    errors, _ = check(args, cat)
    if errors:
        sys.exit(1)
    images = {}
    for s in cat["skills"]:
        # An id becomes a file name here, so only plain names are looked up.
        if re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._:-]*", s["id"]):
            path = os.path.join(args.data, "img", s["id"] + ".jpg")
            if os.path.isfile(path):
                with open(path, "rb") as f:
                    images[s["id"]] = "data:image/jpeg;base64," + base64.b64encode(f.read()).decode()
    page = {k: cat.get(k) for k in ("title", "lang", "sections", "examples", "labels")}
    page["skills"] = [{k: v for k, v in s.items() if k != "path"} for s in cat["skills"]]
    page.update(date=datetime.date.today().isoformat(), images=images,
                archive=archived(args.archive, installed(args.skills)))
    with open(os.path.join(HERE, "template.html"), encoding="utf-8") as f:
        html = f.read()
    slot = "/*DATA*/null"
    if html.count(slot) != 1:
        sys.exit("template.html has lost its data slot")
    out = os.path.join(args.data, "index.html")
    text = json.dumps(page, ensure_ascii=False).replace("<", "\\u003c")
    with open(out, "w", encoding="utf-8") as f:
        f.write(html.replace(slot, text))
    print(f"Page: {out} ({len(cat['skills'])} skills, {len(page['archive'])} archived, {len(images)} pictures)")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("command", choices=("init", "check", "build"))
    p.add_argument("--data", default="~/.claude/skill-catalog")
    p.add_argument("--skills", default="~/.claude/skills")
    p.add_argument("--archive", default="~/.claude/skills-archive")
    args = p.parse_args()
    args.data, args.skills, args.archive = full(args.data), full(args.skills), full(args.archive)
    if args.command == "init":
        return init(args)
    cat = load(args.data)
    if args.command == "build":
        return build(args, cat)
    errors, notes = check(args, cat)
    sys.exit(1 if errors or notes else 0)


if __name__ == "__main__":
    main()
