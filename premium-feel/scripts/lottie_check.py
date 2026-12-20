#!/usr/bin/env python3
"""lottie_check.py - is this Lottie file safe to ship in an app?

Reads a Lottie animation (.json, or a .lottie archive) and reports what a
designer's preview does not show: how heavy it is, how long it runs, and
which features it uses that cost frames or do not render on a phone.

  lottie_check.py success.json
  lottie_check.py assets/*.json loading.lottie
  lottie_check.py success.json --json

Exit code 1 when any file has a problem marked "fix", 0 otherwise.
Python 3.8+, standard library only. Reads files, writes nothing.
"""
import argparse
import json
import os
import sys
import zipfile

MAX_KB = 150          # past this, look for embedded images or needless precision
MAX_LAYERS = 60
MAX_SECONDS_ONE_SHOT = 4.0


def walk(node, visit):
    if isinstance(node, dict):
        visit(node)
        for v in node.values():
            walk(v, visit)
    elif isinstance(node, list):
        for v in node:
            walk(v, visit)


def analyse(data, size_kb, name):
    r = {"file": name, "kb": round(size_kb, 1), "fix": [], "check": [], "ok": True}
    if not isinstance(data, dict) or "layers" not in data:
        r["fix"].append("not a Lottie animation (no 'layers')")
        r["ok"] = False
        return r
    fr = float(data.get("fr") or 0)
    ip, op = float(data.get("ip") or 0), float(data.get("op") or 0)
    seconds = (op - ip) / fr if fr else 0
    layers = list(data.get("layers") or [])
    assets = data.get("assets") or []
    precomps = [a for a in assets if isinstance(a, dict) and "layers" in a]
    images = [a for a in assets if isinstance(a, dict) and "layers" not in a and ("p" in a or "u" in a)]
    embedded = [a for a in images if str(a.get("p", "")).startswith("data:")]
    external = [a for a in images if a not in embedded]
    all_layers = layers + [l for a in precomps for l in (a.get("layers") or [])]
    stats = {"expressions": 0, "masks": 0, "mattes": 0, "effects": 0, "text": 0, "gradients": 0}

    def visit(d):
        if isinstance(d.get("x"), str) and ("var " in d["x"] or "$bm_rt" in d["x"] or "=" in d["x"]):
            stats["expressions"] += 1
        if "masksProperties" in d:
            stats["masks"] += len(d["masksProperties"] or [])
        if d.get("tt") in (1, 2, 3, 4) or d.get("td") == 1:
            stats["mattes"] += 1
        if "ef" in d and isinstance(d["ef"], list):
            stats["effects"] += len(d["ef"])
        if d.get("ty") in ("gf", "gs"):
            stats["gradients"] += 1

    walk(data, visit)
    stats["text"] = sum(1 for l in all_layers if isinstance(l, dict) and l.get("ty") == 5)
    r.update({"version": data.get("v", "?"), "fps": fr, "seconds": round(seconds, 2), "width": data.get("w"),
              "height": data.get("h"), "layers": len(all_layers), "precomps": len(precomps),
              "images_embedded": len(embedded), "images_external": len(external), **stats})

    if embedded:
        r["fix"].append("%d raster image(s) embedded as base64: the file is a picture in a JSON wrapper, heavy and blurry when scaled. Ask for a vector export." % len(embedded))
    if external:
        r["fix"].append("%d external image(s) referenced: the JSON alone will render blank unless the image files ship next to it." % len(external))
    if stats["expressions"]:
        r["fix"].append("%d expression(s): the native iOS and Android players do not run After Effects expressions. Ask for them to be baked into keyframes." % stats["expressions"])
    if stats["text"]:
        r["check"].append("%d text layer(s): text needs the font bundled, or it must be converted to shapes." % stats["text"])
    if size_kb > MAX_KB and not embedded:
        r["check"].append("%.0f KB is heavy for a UI animation (aim under %d KB). Optimise it, or ship it as .lottie." % (size_kb, MAX_KB))
    if len(all_layers) > MAX_LAYERS:
        r["check"].append("%d layers: test on an older phone before shipping." % len(all_layers))
    if stats["masks"] + stats["mattes"] > 6:
        r["check"].append("%d masks and mattes: these are the usual cause of dropped frames. Test on a real device." % (stats["masks"] + stats["mattes"]))
    if stats["effects"]:
        r["check"].append("%d layer effect(s): most are ignored by the native players, so it may look different from the preview." % stats["effects"])
    if fr and fr > 60:
        r["check"].append("%g fps: more than the screen will show on most phones." % fr)
    if seconds > MAX_SECONDS_ONE_SHOT:
        r["check"].append("%.1f s long: fine as a loop for a wait, too long as a one-shot on a success screen (aim under %g s)." % (seconds, MAX_SECONDS_ONE_SHOT))
    if fr == 0 or seconds <= 0:
        r["fix"].append("no usable frame rate or duration (fr=%s, ip=%s, op=%s)" % (data.get("fr"), data.get("ip"), data.get("op")))
    r["ok"] = not r["fix"]
    return r


def load(path):
    size_kb = os.path.getsize(path) / 1024
    if path.endswith(".lottie"):
        out = []
        with zipfile.ZipFile(path) as z:
            names = [n for n in z.namelist() if n.endswith(".json") and not n.endswith("manifest.json")]
            for n in names:
                out.append((json.loads(z.read(n).decode("utf-8")), z.getinfo(n).file_size / 1024, "%s:%s" % (path, n)))
        return out or [({}, size_kb, path)]
    with open(path, encoding="utf-8") as f:
        return [(json.load(f), size_kb, path)]


def main():
    ap = argparse.ArgumentParser(description="Check a Lottie file before it ships in an app. Reads only.")
    ap.add_argument("files", nargs="+")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    results = []
    for p in a.files:
        try:
            for data, kb, name in load(p):
                results.append(analyse(data, kb, name))
        except (OSError, ValueError, zipfile.BadZipFile) as e:
            results.append({"file": p, "ok": False, "fix": ["could not read: %s" % e], "check": []})
    if a.json:
        print(json.dumps(results, indent=1, ensure_ascii=False))
    else:
        for r in results:
            print("\n%s" % r["file"])
            if "fps" in r:
                print("  %.1f KB  ·  %sx%s  ·  %g fps  ·  %.2f s  ·  %d layers  ·  Lottie %s" % (
                    r["kb"], r["width"], r["height"], r["fps"], r["seconds"], r["layers"], r["version"]))
            for m in r["fix"]:
                print("  FIX    " + m)
            for m in r["check"]:
                print("  CHECK  " + m)
            if not r["fix"] and not r["check"]:
                print("  OK     nothing that needs attention")
    sys.exit(0 if all(r["ok"] for r in results) else 1)


if __name__ == "__main__":
    main()
