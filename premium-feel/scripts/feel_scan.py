#!/usr/bin/env python3
"""feel_scan.py - where does this app move, tap back, and wait?

Walks a SwiftUI or Jetpack Compose project and counts, file by file, the
places a user acts (buttons, toggles, swipes), the places the app waits
(loading states), and what the code already does about them: animation,
haptics, Lottie, and Reduce Motion checks.

It is a map, not a verdict. It reads source text with regular expressions,
so it cannot tell a good animation from a bad one, and a file with many
buttons and no haptics may be exactly right. Use it to decide where to look.

  feel_scan.py path/to/project            human-readable report
  feel_scan.py path/to/project --json     the same data for a program
  feel_scan.py path/to/project --top 20   show more files

Python 3.8+, standard library only. Reads files, writes nothing.
"""
import argparse
import json
import os
import re
import sys

SKIP_DIRS = {".git", "build", ".build", "DerivedData", "Pods", "Carthage", "node_modules", ".gradle",
             ".idea", "xcuserdata", "vendor", "dist", "out", ".swiftpm", "fastlane", "__pycache__"}
TEST_HINT = re.compile(r"(Tests?|UITests?|androidTest|test)(/|$)|Tests?\.swift$|Test\.kt$|Preview", re.I)


def rx(*parts):
    return re.compile("|".join(parts))


SWIFT = {
    "screens": rx(r"\bstruct\s+\w+\s*:\s*(?:\w+\s*,\s*)*View\b"),
    "actions": rx(r"\bButton\s*[({]", r"\.onTapGesture\b", r"\bToggle\s*\(", r"\.swipeActions\b", r"\.onDelete\b",
                  r"\.refreshable\b", r"\bPicker\s*\(", r"\bStepper\s*\(", r"\.onLongPressGesture\b", r"\bNavigationLink\s*[({]"),
    "state_changes": rx(r"\bisLoading\b", r"\bProgressView\b", r"\.redacted\(", r"\.sheet\(", r"\.fullScreenCover\(",
                        r"\.alert\(", r"\.overlay\b", r"\bif\s+(?:let\s+)?\w+(?:\.\w+)*\s*(?:==|!=)?\s*[\w.]*\s*\{\s*$"),
    "motion": rx(r"\bwithAnimation\b", r"\.animation\(", r"\.transition\(", r"\bmatchedGeometryEffect\b",
                 r"\.contentTransition\(", r"\.symbolEffect\(", r"\bPhaseAnimator\b", r"\bKeyframeAnimator\b",
                 r"\.navigationTransition\(", r"\.scrollTransition\b", r"\bmatchedTransitionSource\b"),
    "haptics": rx(r"\.sensoryFeedback\(", r"\bUIImpactFeedbackGenerator\b", r"\bUINotificationFeedbackGenerator\b",
                  r"\bUISelectionFeedbackGenerator\b", r"\bCHHapticEngine\b", r"\bHaptics?\.\w+\("),
    "reduce_motion": rx(r"accessibilityReduceMotion", r"isReduceMotionEnabled"),
    "lottie": rx(r"\bimport\s+Lottie\b", r"\bLottieView\b", r"\bLottieAnimationView\b", r"\bDotLottie\w*"),
    "delays": rx(r"Task\.sleep", r"asyncAfter\("),
}
# .animation(x) with no value: argument animates every change in the view and is deprecated.
# Only the modifier counts: `TimelineView(.animation(minimumInterval: ...))` is a schedule passed as an
# argument, so a match right after "(", "," or ":" is skipped.
SWIFT_UNSCOPED_ANIMATION = re.compile(
    r"(?<![(,:])(?<![(,:] )\.animation\((?![^()]*minimumInterval)(?![^()]*(?:\([^()]*\)[^()]*)*value\s*:)[^()]*(?:\([^()]*\)[^()]*)*\)")
SWIFT_DURATION_LITERAL = re.compile(r"(?:duration|response)\s*:\s*\d*\.?\d+")

KOTLIN = {
    "screens": rx(r"@Composable\s+(?:\w+\s+)*fun\s+\w*(?:Screen|Page|Route|View)\s*\("),
    "actions": rx(r"\bonClick\s*=", r"\.clickable\b", r"\bcombinedClickable\b", r"\bSwitch\s*\(", r"\bCheckbox\s*\(",
                  r"\bSwipeToDismiss\w*\s*\(", r"\bPullToRefresh\w*\b", r"\bpullRefresh\b", r"\bSlider\s*\(",
                  r"\bRadioButton\s*\(", r"\bonCheckedChange\s*="),
    "state_changes": rx(r"\bisLoading\b", r"\bCircularProgressIndicator\b", r"\bLinearProgressIndicator\b",
                        r"\bModalBottomSheet\b", r"\bAlertDialog\b", r"\bDialog\s*\(", r"\bwhen\s*\(\s*\w*[sS]tate\b",
                        r"\bshimmer\b", r"\bplaceholder\("),
    "motion": rx(r"\bAnimatedVisibility\b", r"\bAnimatedContent\b", r"\bCrossfade\b", r"\banimate\w+AsState\b",
                 r"\bupdateTransition\b", r"\banimateContentSize\b", r"\banimateItem\w*\b", r"\bSharedTransitionLayout\b",
                 r"\bsharedElement\b", r"\b(?:enter|exit|popEnter|popExit)Transition\b", r"\bAnimatable\s*\(",
                 r"\brememberInfiniteTransition\b"),
    "haptics": rx(r"\bperformHapticFeedback\b", r"\bLocalHapticFeedback\b", r"\bHapticFeedbackConstants\b",
                  r"\bVibrationEffect\b", r"\bHaptics?\.\w+\("),
    "reduce_motion": rx(r"ANIMATOR_DURATION_SCALE", r"areAnimatorsEnabled", r"MotionDurationScale", r"reduceMotion", r"ReducedMotion"),
    "lottie": rx(r"\bLottieAnimation\b", r"\brememberLottieComposition\b", r"com\.airbnb\.(?:android\.)?lottie", r"\bDotLottie\w*"),
    "delays": rx(r"\bdelay\s*\(\s*\d", r"Thread\.sleep", r"postDelayed"),
}
KOTLIN_DURATION_LITERAL = re.compile(r"(?:durationMillis\s*=\s*\d+|tween\s*\(\s*\d+)")


def strip_comments(text, kotlin):
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    return re.sub(r"(?m)//.*$", "", text)


def scan_file(path, rel):
    kotlin = path.endswith(".kt")
    table = KOTLIN if kotlin else SWIFT
    try:
        text = strip_comments(open(path, encoding="utf-8", errors="replace").read(), kotlin)
    except OSError:
        return None
    counts = {k: len(p.findall(text)) for k, p in table.items()}
    counts["duration_literals"] = len((KOTLIN_DURATION_LITERAL if kotlin else SWIFT_DURATION_LITERAL).findall(text))
    counts["unscoped_animation"] = 0 if kotlin else len(SWIFT_UNSCOPED_ANIMATION.findall(text))
    counts["lines"] = text.count("\n") + 1
    return {"file": rel, "platform": "android" if kotlin else "ios", **counts}


def looks_like_lottie(path):
    try:
        if os.path.getsize(path) > 8 * 1024 * 1024:
            return False
        head = open(path, encoding="utf-8", errors="replace").read(4000)
    except OSError:
        return False
    return all(k in head for k in ('"v"', '"fr"', '"layers"')) or ('"ip"' in head and '"op"' in head and '"layers"' in head)


def walk(root):
    files, assets = [], []
    for base, dirs, names in os.walk(root):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS and not d.endswith(".xcassets")]
        for n in names:
            p = os.path.join(base, n)
            rel = os.path.relpath(p, root)
            if n.endswith((".swift", ".kt")):
                if TEST_HINT.search(rel):
                    continue
                r = scan_file(p, rel)
                if r:
                    files.append(r)
            elif n.endswith(".lottie") or (n.endswith(".json") and looks_like_lottie(p)):
                assets.append({"file": rel, "kb": round(os.path.getsize(p) / 1024, 1)})
    return files, assets


def summarise(files, assets):
    out = {}
    for plat in ("ios", "android"):
        fs = [f for f in files if f["platform"] == plat]
        if not fs:
            continue
        ui = [f for f in fs if f["actions"] or f["screens"] or f["state_changes"]]
        tot = lambda k: sum(f[k] for f in fs)
        findings = []
        if tot("actions") and not tot("haptics"):
            findings.append("No haptics anywhere: %d user actions and not one tap back." % tot("actions"))
        elif tot("actions") and tot("haptics") * 20 < tot("actions"):
            findings.append("Haptics are rare: %d call(s) for %d user actions. Check the outcomes that matter (success, error, delete, toggle)." % (tot("haptics"), tot("actions")))
        if tot("actions") and tot("haptics") * 2 > tot("actions"):
            findings.append("Haptics may be overused: %d call(s) for %d actions. A tap back on everything reads as noise." % (tot("haptics"), tot("actions")))
        if tot("motion") and not tot("reduce_motion"):
            findings.append("Motion is used (%d places) and Reduce Motion is never checked." % tot("motion"))
        if tot("unscoped_animation"):
            findings.append("%d use(s) of .animation() without value:, which animates every change in the view and is deprecated." % tot("unscoped_animation"))
        if tot("duration_literals") >= 6:
            findings.append("%d hard-coded durations across %d file(s): no shared timing, so the app has no single rhythm." % (
                tot("duration_literals"), sum(1 for f in fs if f["duration_literals"])))
        still = [f for f in ui if f["state_changes"] >= 2 and not f["motion"]]
        if still:
            findings.append("%d file(s) switch state (loading, sheets, conditional content) with no animation at all." % len(still))
        if tot("delays"):
            findings.append("%d timed delay(s) in UI code. Check none exists only to let an animation finish." % tot("delays"))
        if not tot("lottie") and not assets:
            findings.append("No Lottie. Fine by default; consider one only for a success moment or a wait longer than a second or two.")
        out[plat] = {
            "files": len(fs), "ui_files": len(ui), "screens": tot("screens"), "actions": tot("actions"),
            "state_changes": tot("state_changes"), "motion": tot("motion"), "haptics": tot("haptics"),
            "reduce_motion_checks": tot("reduce_motion"), "lottie_uses": tot("lottie"),
            "duration_literals": tot("duration_literals"), "unscoped_animation": tot("unscoped_animation"),
            "delays": tot("delays"), "findings": findings,
        }
    return out


def candidates(files, top):
    # Where a pass is most likely to pay off: many actions or state changes, little done about them.
    def gap(f):
        return (f["actions"] + 2 * f["state_changes"]) - 3 * (f["motion"] + f["haptics"])
    ui = [f for f in files if f["actions"] + f["state_changes"] >= 3]
    return sorted(ui, key=lambda f: (-gap(f), f["file"]))[:top]


def main():
    ap = argparse.ArgumentParser(description="Map where a SwiftUI or Compose app moves, taps back and waits. Reads only.")
    ap.add_argument("path")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--top", type=int, default=12, help="how many candidate files to list (default 12)")
    a = ap.parse_args()
    root = os.path.abspath(os.path.expanduser(a.path))
    if not os.path.isdir(root):
        print("feel_scan.py: %s is not a folder" % root, file=sys.stderr)
        sys.exit(2)
    files, assets = walk(root)
    if not files:
        print("feel_scan.py: no .swift or .kt source files under %s" % root, file=sys.stderr)
        sys.exit(3)
    summary = summarise(files, assets)
    cands = candidates(files, a.top)
    if a.json:
        print(json.dumps({"root": root, "summary": summary, "candidates": cands, "lottie_assets": assets, "files": files},
                         indent=1, ensure_ascii=False))
        return
    print("FEEL SCAN  %s" % root)
    print("=" * 78)
    for plat, s in summary.items():
        print("\n%s  ·  %d source files, %d with UI, %d screens" % (plat.upper(), s["files"], s["ui_files"], s["screens"]))
        print("  user actions      %5d" % s["actions"])
        print("  state changes     %5d   (loading, sheets, dialogs, conditional content)" % s["state_changes"])
        print("  motion            %5d" % s["motion"])
        print("  haptics           %5d" % s["haptics"])
        print("  reduce-motion     %5d" % s["reduce_motion_checks"])
        print("  lottie            %5d" % s["lottie_uses"])
        if s["findings"]:
            print("\n  FINDINGS")
            for f in s["findings"]:
                print("   - " + f)
    if assets:
        print("\nLOTTIE FILES")
        for x in sorted(assets, key=lambda x: -x["kb"]):
            print("  %8.1f KB  %s" % (x["kb"], x["file"]))
    print("\nWHERE TO LOOK FIRST  (many actions or state changes, little motion or haptics)")
    print("  %-52s %7s %6s %6s %7s" % ("file", "actions", "state", "motion", "haptics"))
    for f in cands:
        name = f["file"] if len(f["file"]) <= 52 else "..." + f["file"][-49:]
        print("  %-52s %7d %6d %6d %7d" % (name, f["actions"], f["state_changes"], f["motion"], f["haptics"]))
    print("\nA map, not a verdict: read the files before changing them.")


if __name__ == "__main__":
    main()
