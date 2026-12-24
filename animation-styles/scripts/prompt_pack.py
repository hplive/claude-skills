#!/usr/bin/env python3
"""Turn one brief into a matched set of prompts: a character sheet, then a still and a motion prompt per style.

    python3 prompt_pack.py --init brief.json          write a brief to fill in
    python3 prompt_pack.py brief.json                 print the prompts as Markdown
    python3 prompt_pack.py brief.json --styles ink,clay --out prompts.md
    python3 prompt_pack.py --list                     list the styles

The character, action, setting and shot are repeated word for word in every style, so the style block is the only
variable. Standard library only; it sends nothing anywhere and generates no image or video.
Exit codes: 0 done, 1 the brief has something to fix, 2 it could not be read.
"""
import argparse
import json
import re
import sys
from pathlib import Path

STYLES = json.loads((Path(__file__).parent / "styles.json").read_text(encoding="utf-8"))
EXAMPLE = {
    "character": "a young fox courier",
    "keep": ["orange fur with a cream muzzle", "teal knee-length coat", "mustard scarf trailing behind",
             "brown satchel on the left hip", "dark ankle boots"],
    "action": "walks left to right at an even pace, scarf and tail trailing",
    "setting": "a sandy path with round trees and low green hills under a pale blue sky",
    "shot": "full body side view, character centred, camera tracking at walking speed, eye level",
    "seconds": 4,
    "aspect": "9:16",
    "styles": list(STYLES),
}
# Names of owners, not of techniques. Prompts and captions should describe the technique.
OWNED = {
    r"lego|duplo|minifig(?:ure)?s?": "interlocking plastic toy bricks",
    r"pixar|dreamworks": "family feature-film 3D animation",
    r"disney": "classic hand-drawn feature animation",
    r"ghibli|miyazaki": "hand-painted 2D animation with watercolour backgrounds",
    r"aardman|laika|wallace (?:and|&) gromit": "stop-motion modelling clay",
    r"minecraft|roblox": "block-built voxel world",
    r"nintendo|super mario|zelda|pok[eé]mon": "side-scrolling pixel art",
    r"marvel|dc comics|spider-?verse": "printed comic look with halftone dots",
    r"simpsons|peanuts|looney tunes": "newspaper-strip cartoon with a thick even line",
}
STYLE_WORDS = r"\b(anime|cel[- ]shaded|clay(?:mation)?|pixel(?:ated)?|low[- ]?poly|vector|water ?colou?r|comic|3d|cartoon|photo-?realistic)\b"


def check(b):
    fix, warn = [], []
    for k in ("character", "action", "setting", "shot"):
        if not str(b.get(k, "")).strip():
            fix.append(f'"{k}" is empty')
    keep = b.get("keep") or []
    if not isinstance(keep, list) or not all(isinstance(x, str) for x in keep):
        fix.append('"keep" must be a list of short texts')
        keep = []
    elif len(keep) < 3:
        fix.append('"keep" needs at least 3 features that identify the character without its face (colour, garment, prop)')
    elif len(keep) > 7:
        warn.append(f'"keep" has {len(keep)} features; a long list is harder to hold across styles')
    text = " ".join([str(b.get(k, "")) for k in ("character", "action", "setting", "shot")] + keep)
    for pat, instead in OWNED.items():
        m = re.search(rf"\b(?:{pat})\b", text, re.I)
        if m:
            fix.append(f'"{m.group(0)}" belongs to someone; describe the technique instead, e.g. "{instead}"')
    m = re.search(STYLE_WORDS, text, re.I)
    if m:
        warn.append(f'"{m.group(0)}" is a style word in the fixed part of the brief; it will fight the other styles')
    if re.search(r"\b(then|after that|before)\b", str(b.get("action", "")), re.I):
        warn.append("the action has more than one step; one continuous action compares better")
    styles = b.get("styles")
    if not isinstance(styles, list) or not styles:
        fix.append('"styles" must be a list with at least one style (see --list)')
    else:
        unknown = [str(s) for s in styles if s not in STYLES]
        if unknown:
            fix.append(f"unknown styles: {', '.join(unknown)} (see --list)")
    return fix, warn


def pack(b):
    who = f"{b['character']} with {'; '.join(b['keep'])}"
    end = f"Aspect ratio {b.get('aspect', '9:16')}. No text, no logos, no watermark."
    out = [
        f"# {b['character']}: {len(b['styles'])} styles", "",
        "## 0. Character sheet (approve this before anything else)", "",
        f"> Character reference sheet of {who}. The same character shown four times: front, side, back and "
        "three-quarter view. Neutral standing pose, plain light grey background, even light, full body visible, "
        "neutral illustration with clean shapes. No text, no logos, no watermark.", "",
    ]
    for i, s in enumerate(b["styles"], 1):
        st = STYLES[s]
        out += [
            f"## {i}. {st['label']}", "",
            "Still (reference image: the approved sheet):", "",
            f"> {who[0].upper() + who[1:]}. Action, caught mid-movement: {b['action']}. Setting: {b['setting']}. "
            f"Framing: {b['shot']}. Rendered as {st['look']}. Keep every listed feature of the character; only the "
            f"material and the drawing change. Avoid: {st['avoid']}. {end}", "",
            f"Motion (start frame: the approved still, {b.get('seconds', 4)} s):", "",
            f"> The character {b['action']}. One continuous shot, {b['shot']}. Motion: {st['motion']}. The look, the "
            "character's features and the framing stay exactly as in the start frame.", "",
        ]
    return "\n".join(out)


def main():
    a = argparse.ArgumentParser(description="Matched prompts for one character in several animation styles.")
    a.add_argument("brief", nargs="?")
    a.add_argument("--init", metavar="FILE", help="write an example brief")
    a.add_argument("--list", action="store_true", help="list the styles")
    a.add_argument("--styles", help="comma separated; overrides the brief")
    a.add_argument("--out", metavar="FILE")
    o = a.parse_args()
    if o.list:
        for k, v in STYLES.items():
            print(f"{k:11} {v['label']:16} {v['look'].split(':')[0]}")
        return 0
    if o.init:
        p = Path(o.init)
        if p.exists():
            print(f"{p} already exists; not overwritten", file=sys.stderr)
            return 1
        p.write_text(json.dumps(EXAMPLE, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"wrote {p}")
        return 0
    if not o.brief:
        a.print_usage(sys.stderr)
        return 2
    try:
        b = json.loads(Path(o.brief).read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        print(f"cannot read {o.brief}: {e}", file=sys.stderr)
        return 2
    if not isinstance(b, dict):
        print("the brief must be a JSON object", file=sys.stderr)
        return 2
    if o.styles:
        b["styles"] = [s.strip() for s in o.styles.split(",") if s.strip()]
    fix, warn = check(b)
    for x in fix:
        print(f"FIX   {x}", file=sys.stderr)
    for x in warn:
        print(f"WARN  {x}", file=sys.stderr)
    if fix:
        return 1
    text = pack(b)
    if o.out:
        Path(o.out).write_text(text + "\n", encoding="utf-8")
        n = len(b["styles"])
        print(f"wrote {o.out}: 1 sheet, {n} stills, {n} motion prompts")
    else:
        print(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
