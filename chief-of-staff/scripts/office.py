#!/usr/bin/env python3
"""office.py - the filing clerk for the chief-of-staff skill.

The office is a folder of plain Markdown files. This script does the parts that
must not be done by hand: numbering decisions, ranking the agenda, moving a
decision from pending to decided, writing the handoff line for the department
that has to act, and checking that every file still has the shape the next
session expects.

It reads and writes local files only. It never opens a network connection.

  office.py init ~/office --name "My office" --chief Emma --language en
  office.py dept add marketing --name "Marketing" --lead Eddie --paths ~/work/site
  office.py decision new --dept marketing --title "Pause the spring campaign"
  office.py agenda            (add --json for the machine-readable version)
  office.py decide D-0003 approved --choice B --note "start Monday"
  office.py decide D-0004 deferred --until 2026-12-09
  office.py handoff list marketing
  office.py handoff add marketing "Send me the March numbers before Friday"
  office.py handoff done marketing D-0003
  office.py minutes --write --note "Top three: VAT call, proposal, creatives"
  office.py whoami            (which department owns the current folder)
  office.py lint

Python 3.8+, standard library only.
"""
import argparse
import datetime as dt
import json
import os
import re
import shutil
import sys
import unicodedata
from pathlib import Path

MARKER = "chief-of-staff"
POINTER = Path.home() / ".config" / "chief-of-staff" / "home"
OUTCOMES = ("approved", "rejected", "deferred")
HEALTH = ("green", "yellow", "red")


def today():
    forced = os.environ.get("CHIEF_OF_STAFF_TODAY")
    return dt.date.fromisoformat(forced) if forced else dt.date.today()


def die(msg, code=2):
    print("office.py: " + msg, file=sys.stderr)
    sys.exit(code)


# ---------------------------------------------------------------- documents
# A document is "---\nkey: value\n...\n---\nbody". Flat keys only, so no YAML
# library is needed and a person can fix a file in any editor.

def read_doc(path):
    text = Path(path).read_text(encoding="utf-8")
    meta = {}
    body = text
    if text.startswith("---"):
        parts = text.split("\n")
        end = None
        for i in range(1, len(parts)):
            if parts[i].strip() == "---":
                end = i
                break
        if end is not None:
            for line in parts[1:end]:
                if not line.strip() or line.lstrip().startswith("#") or ":" not in line:
                    continue
                k, v = line.split(":", 1)
                meta[k.strip()] = v.strip()
            body = "\n".join(parts[end + 1:])
    return meta, body


def write_doc(path, meta, body):
    head = "\n".join("%s: %s" % (k, v) for k, v in meta.items() if v not in (None, ""))
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text("---\n%s\n---\n%s" % (head, body if body.startswith("\n") else "\n" + body), encoding="utf-8")


def parse_date(value):
    try:
        return dt.date.fromisoformat((value or "").strip())
    except ValueError:
        return None


def slugify(text, limit=40):
    # Fold accents first, so "Operações" becomes "operacoes" and not "operaes".
    flat = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    s = re.sub(r"[^a-z0-9]+", "-", flat.lower()).strip("-")
    if len(s) > limit:
        cut = s[:limit + 1]
        s = cut[:cut.rfind("-")] if "-" in cut[limit // 2:] else s[:limit]  # stop at a word, not mid-word
    return s.strip("-") or "untitled"


# ---------------------------------------------------------------- locating

def is_office(path):
    f = Path(path) / "OFFICE.md"
    if not f.is_file():
        return False
    try:
        meta, _ = read_doc(f)
    except OSError:
        return False
    return meta.get("office") == MARKER


def find_home(explicit=None):
    if explicit:
        p = Path(explicit).expanduser().resolve()
        return p if is_office(p) else die("%s is not an office (no OFFICE.md with 'office: %s')" % (p, MARKER))
    env = os.environ.get("CHIEF_OF_STAFF_HOME")
    if env:
        p = Path(env).expanduser().resolve()
        return p if is_office(p) else die("CHIEF_OF_STAFF_HOME=%s is not an office" % p)
    here = Path.cwd().resolve()
    for p in [here] + list(here.parents):
        if is_office(p):
            return p
    if POINTER.is_file():
        p = Path(POINTER.read_text(encoding="utf-8").strip()).expanduser()
        if is_office(p):
            return p.resolve()
    die("no office found. Create one with: office.py init <folder>", code=3)


def departments(home):
    out = []
    root = home / "departments"
    if root.is_dir():
        for d in sorted(root.iterdir()):
            if d.is_dir() and (d / "CHARTER.md").is_file():
                out.append(d)
    return out


def dept_dir(home, slug):
    d = home / "departments" / slug
    if not (d / "CHARTER.md").is_file():
        known = ", ".join(x.name for x in departments(home)) or "none yet"
        die("unknown department '%s'. Known: %s" % (slug, known))
    return d


def decision_files(home, where):
    root = home / "decisions" / where
    return sorted(root.rglob("D-*.md")) if root.is_dir() else []


def norm_id(raw):
    m = re.search(r"(\d+)", raw)
    if not m:
        die("'%s' is not a decision id (expected something like D-0007)" % raw)
    return "D-%04d" % int(m.group(1))


def find_pending(home, raw):
    did = norm_id(raw)
    for f in decision_files(home, "pending"):
        if f.name.startswith(did + "-") or f.name == did + ".md":
            return f
    for f in decision_files(home, "decided"):
        if f.name.startswith(did + "-"):
            die("%s was already decided (%s)" % (did, f.relative_to(home)))
    die("no pending decision %s" % did)


def option_title(body, letter):
    m = re.search(r"^###\s+%s[.):]\s*(.+)$" % re.escape(letter), body, re.M | re.I)
    return m.group(1).strip() if m else ""


def options_in(body):
    return [m.upper() for m in re.findall(r"^###\s+([A-Za-z])[.):]\s", body, re.M)]


# ---------------------------------------------------------------- templates

OFFICE_BODY = """
# {name}

One page that every session reads first. Keep it short.

## Who this office works for

(Who you are, what the work is, and what matters most this quarter.)

## House rules

- The meeting decides. Desks execute. Nothing gets carried out in the meeting itself.
- A decision reaches the meeting with options and one recommendation, or it is not ready.
- A desk that finishes work writes its STATUS.md the same day.

## Not for this office

(What must never be written down here: client names, credentials, anything your employer's policy keeps out of local notes.)
"""

CHARTER_BODY = """
# {name}

## Scope

{scope}

## Decides alone

(What this department may settle without bringing it to the meeting.)

## Always asks

(What must go to the meeting: money above a limit, anything public, anything hard to undo.)

## Where the work lives

(Folders, repositories, documents, boards. The desk reads these to know what happened.)
"""

STATUS_BODY = """
## Done since last report

## In progress

## Blocked

## Next
"""

DECISION_BODY = """
# {title}

## Context

(Three or four sentences. What happened, why it needs a decision now.)

## Options

### A. (first option)

(What it means, what it costs, what it risks.)

### B. (second option)

(What it means, what it costs, what it risks.)

## Recommendation

(One letter and one reason. A recommendation that lists pros and cons without choosing is not a recommendation.)

## If nothing is decided

(What happens by default, and by when.)
"""

CHECKLIST = """# Checklist

## Today

## This week

## Later
"""


# ---------------------------------------------------------------- commands

def cmd_init(a):
    home = Path(a.path).expanduser().resolve()
    if is_office(home):
        die("%s is already an office" % home)
    if home.exists() and any(home.iterdir()) and not a.force:
        die("%s exists and is not empty. Pick an empty folder, or pass --force to build inside it." % home)
    for sub in ("departments", "decisions/pending", "decisions/decided", "meetings"):
        (home / sub).mkdir(parents=True, exist_ok=True)
    meta = {
        "office": MARKER, "version": "1", "name": a.name, "chief": a.chief, "language": a.language,
        "meeting_minutes": str(a.minutes), "max_decisions": str(a.max_decisions),
        "stale_after_days": str(a.stale_after), "created": today().isoformat(),
    }
    write_doc(home / "OFFICE.md", meta, OFFICE_BODY.format(name=a.name))
    (home / "checklist.md").write_text(CHECKLIST, encoding="utf-8")
    if not a.no_pointer:
        POINTER.parent.mkdir(parents=True, exist_ok=True)
        POINTER.write_text(str(home) + "\n", encoding="utf-8")
    print("office created at %s" % home)
    if not a.no_pointer:
        print("pointer written to %s (so any session can find it)" % POINTER)


def cmd_where(a):
    print(find_home(a.home))


def cmd_dept_add(a):
    home = find_home(a.home)
    slug = slugify(a.slug)
    d = home / "departments" / slug
    if (d / "CHARTER.md").exists():
        die("department '%s' already exists" % slug)
    d.mkdir(parents=True, exist_ok=True)
    # If the caller passed a readable name as the slug ("Operações e Finanças"), keep it as the name.
    name = a.name or (a.slug.strip() if a.slug.strip() != slug else slug.replace("-", " ").title())
    write_doc(d / "CHARTER.md", {"department": slug, "name": name, "lead": a.lead, "paths": a.paths,
                                 "created": today().isoformat()},
              CHARTER_BODY.format(name=name, scope=a.scope or "(What this department is responsible for, in two sentences.)"))
    (d / "HANDOFF.md").write_text("# Handoff to %s\n\nDecisions and instructions from the meeting. The desk ticks them off.\n\n" % name, encoding="utf-8")
    (d / "log.md").write_text("# Log: %s\n\n" % name, encoding="utf-8")
    print("department '%s' created at %s" % (slug, d))
    print("no STATUS.md yet: the first desk session writes it")


def dept_info(home, d):
    cmeta, _ = read_doc(d / "CHARTER.md")
    info = {"slug": d.name, "name": cmeta.get("name", d.name), "lead": cmeta.get("lead", ""),
            "paths": [p.strip() for p in cmeta.get("paths", "").split(",") if p.strip()],
            "updated": None, "days_since": None, "headline": "", "health": ""}
    st = d / "STATUS.md"
    if st.is_file():
        smeta, _ = read_doc(st)
        up = parse_date(smeta.get("updated"))
        info.update(updated=up.isoformat() if up else None, days_since=(today() - up).days if up else None,
                    headline=smeta.get("headline", ""), health=smeta.get("health", ""))
    info["open_handoffs"] = len(open_handoffs(d))
    return info


def open_handoffs(d):
    f = d / "HANDOFF.md"
    if not f.is_file():
        return []
    return [l.strip() for l in f.read_text(encoding="utf-8").splitlines() if re.match(r"^\s*-\s\[\s\]", l)]


def cmd_dept_list(a):
    home = find_home(a.home)
    rows = [dept_info(home, d) for d in departments(home)]
    if a.json:
        print(json.dumps(rows, indent=1, ensure_ascii=False))
        return
    if not rows:
        print("no departments yet")
    for r in rows:
        print("%-18s %-28s lead: %-10s status: %s" % (r["slug"], r["name"], r["lead"] or "-", r["updated"] or "never"))


def cmd_whoami(a):
    home = find_home(a.home)
    here = Path(a.cwd).expanduser().resolve() if a.cwd else Path.cwd().resolve()
    best = None
    for d in departments(home):
        for p in dept_info(home, d)["paths"]:
            root = Path(p).expanduser().resolve()
            if here == root or root in here.parents:
                if best is None or len(str(root)) > best[1]:
                    best = (d.name, len(str(root)))
    if best:
        print(best[0])
    else:
        print("none")
        sys.exit(1)


def cmd_decision_new(a):
    home = find_home(a.home)
    dept_dir(home, a.dept)
    nums = [int(m.group(1)) for f in decision_files(home, "pending") + decision_files(home, "decided")
            for m in [re.match(r"D-(\d+)", f.name)] if m]
    did = "D-%04d" % ((max(nums) if nums else 0) + 1)
    due = None
    if a.due:
        due = parse_date(a.due) or die("--due must be YYYY-MM-DD")
    path = home / "decisions" / "pending" / ("%s-%s.md" % (did, slugify(a.title)))
    write_doc(path, {"id": did, "title": a.title, "department": a.dept, "raised": today().isoformat(),
                     "due": due.isoformat() if due else "", "recommendation": (a.recommend or "").upper(),
                     "status": "pending"}, DECISION_BODY.format(title=a.title))
    print(path)


def load_pending(home):
    out = []
    t = today()
    for f in decision_files(home, "pending"):
        meta, body = read_doc(f)
        raised = parse_date(meta.get("raised"))
        due = parse_date(meta.get("due"))
        until = parse_date(meta.get("deferred_until"))
        rec = meta.get("recommendation", "").upper()
        out.append({
            "id": meta.get("id", f.stem[:6]), "title": meta.get("title", f.stem), "department": meta.get("department", ""),
            "raised": raised.isoformat() if raised else None, "age_days": (t - raised).days if raised else None,
            "due": due.isoformat() if due else None, "overdue": bool(due and due < t),
            "due_in_days": (due - t).days if due else None,
            "defer_count": int(meta.get("defer_count", "0") or 0),
            "sleeping_until": until.isoformat() if until and until > t else None,
            "recommendation": rec, "recommendation_title": option_title(body, rec) if rec else "",
            "options": options_in(body), "path": str(f),
        })
    return out


def rank(d):
    # Overdue first, then anything due within two days, then what has been pushed
    # back most often, then the oldest. A decision deferred again and again is the
    # one that most needs a real answer, so it climbs instead of sinking.
    soon = d["due_in_days"] is not None and d["due_in_days"] <= 2
    return (0 if d["overdue"] else 1, 0 if soon else 1, -d["defer_count"],
            d["due_in_days"] if d["due_in_days"] is not None else 9999, -(d["age_days"] or 0), d["id"])


def build_agenda(home, limit=None):
    office, _ = read_doc(home / "OFFICE.md")
    stale_after = int(office.get("stale_after_days", "7") or 7)
    maxd = limit or int(office.get("max_decisions", "7") or 7)
    pending = load_pending(home)
    awake = sorted([d for d in pending if not d["sleeping_until"]], key=rank)
    sleeping = [d for d in pending if d["sleeping_until"]]
    depts = [dept_info(home, d) for d in departments(home)]
    counts = {}
    for d in pending:
        counts[d["department"]] = counts.get(d["department"], 0) + 1
    warnings = []
    for x in depts:
        x["pending_decisions"] = counts.get(x["slug"], 0)
        x["stale"] = x["days_since"] is None or x["days_since"] > stale_after
        if x["updated"] is None:
            warnings.append("%s has never filed a status" % x["slug"])
        elif x["stale"]:
            warnings.append("%s last reported %d days ago" % (x["slug"], x["days_since"]))
    for d in awake:
        if d["defer_count"] >= 3:
            warnings.append("%s has been deferred %d times: decide it or drop it" % (d["id"], d["defer_count"]))
        if not d["recommendation"]:
            warnings.append("%s has no recommendation: send it back to %s" % (d["id"], d["department"] or "its department"))
    todo = []
    cl = home / "checklist.md"
    if cl.is_file():
        section = None
        for line in cl.read_text(encoding="utf-8").splitlines():
            if line.startswith("## "):
                section = line[3:].strip().lower()
            elif section == "today" and re.match(r"^\s*-\s\[\s\]", line):
                todo.append(re.sub(r"^\s*-\s\[\s\]\s*", "", line))
    return {"date": today().isoformat(), "home": str(home),
            "office": {k: office.get(k, "") for k in ("name", "chief", "language", "meeting_minutes")},
            "departments": depts, "decisions": awake[:maxd], "rolled_over": max(0, len(awake) - maxd),
            "sleeping": [{"id": d["id"], "until": d["sleeping_until"], "title": d["title"]} for d in sleeping],
            "checklist_today": todo, "warnings": warnings}


def cmd_agenda(a):
    home = find_home(a.home)
    ag = build_agenda(home, a.max)
    if a.json:
        print(json.dumps(ag, indent=1, ensure_ascii=False))
        return
    o = ag["office"]
    print("AGENDA  %s  %s%s" % (ag["date"], o["name"], ("  ·  chief of staff: " + o["chief"]) if o["chief"] else ""))
    print("=" * 72)
    print("\nDEPARTMENTS")
    if not ag["departments"]:
        print("  none yet")
    for d in ag["departments"]:
        age = "never reported" if d["updated"] is None else ("today" if d["days_since"] == 0 else "%dd ago" % d["days_since"])
        flag = "!" if d["stale"] else " "
        extra = []
        if d["pending_decisions"]:
            extra.append("%d to decide" % d["pending_decisions"])
        if d["open_handoffs"]:
            extra.append("%d handoff(s) not picked up" % d["open_handoffs"])
        print(" %s %-16s %-7s %-15s %s%s" % (flag, d["slug"], d["health"] or "-", age, d["headline"] or "(no headline)",
                                             ("   [" + ", ".join(extra) + "]") if extra else ""))
    print("\nDECISIONS (%d shown%s)" % (len(ag["decisions"]), ", %d roll over to the next meeting" % ag["rolled_over"] if ag["rolled_over"] else ""))
    if not ag["decisions"]:
        print("  nothing waiting")
    for d in ag["decisions"]:
        when = "OVERDUE since %s" % d["due"] if d["overdue"] else ("due %s" % d["due"] if d["due"] else "no deadline")
        rec = ("recommends %s%s" % (d["recommendation"], (": " + d["recommendation_title"]) if d["recommendation_title"] else "")) if d["recommendation"] else "NO RECOMMENDATION"
        print("  %s  [%s]  %s" % (d["id"], d["department"], d["title"]))
        print("          %s · raised %sd ago%s · %s" % (when, d["age_days"] if d["age_days"] is not None else "?",
                                                         (" · deferred %dx" % d["defer_count"]) if d["defer_count"] else "", rec))
    if ag["sleeping"]:
        print("\nSLEEPING (deferred to a later date)")
        for s in ag["sleeping"]:
            print("  %s  until %s  %s" % (s["id"], s["until"], s["title"]))
    if ag["checklist_today"]:
        print("\nCHECKLIST TODAY")
        for t in ag["checklist_today"]:
            print("  - " + t)
    if ag["warnings"]:
        print("\nWARNINGS")
        for w in ag["warnings"]:
            print("  ! " + w)


def cmd_decide(a):
    home = find_home(a.home)
    f = find_pending(home, a.id)
    meta, body = read_doc(f)
    t = today()
    did = meta.get("id") or norm_id(a.id)
    if a.outcome == "deferred":
        until = None
        if a.until:
            until = parse_date(a.until) or die("--until must be YYYY-MM-DD")
            if until <= t:
                die("--until must be a future date")
        meta["defer_count"] = str(int(meta.get("defer_count", "0") or 0) + 1)
        meta["last_deferred"] = t.isoformat()
        meta["deferred_until"] = until.isoformat() if until else ""
        if a.note:
            meta["defer_note"] = a.note
        write_doc(f, meta, body)
        print("%s deferred%s (deferred %s time(s) so far)" % (did, (" until " + until.isoformat()) if until else " to the next meeting", meta["defer_count"]))
        return
    dept = meta.get("department", "")
    d = dept_dir(home, dept)
    choice = (a.choice or "").upper()
    if a.outcome == "approved" and not choice:
        choice = meta.get("recommendation", "").upper()
    opts = options_in(body)
    if choice and opts and choice not in opts:
        die("%s has options %s, not '%s'" % (did, ", ".join(opts), choice))
    label = option_title(body, choice) if choice else ""
    meta.update(status=a.outcome, decided=t.isoformat())
    meta["choice"] = choice if a.outcome == "approved" else ""
    meta["note"] = a.note or ""
    meta.pop("deferred_until", None)
    dest = home / "decisions" / "decided" / t.strftime("%Y-%m") / f.name
    dest.parent.mkdir(parents=True, exist_ok=True)
    write_doc(dest, meta, body)
    f.unlink()
    what = "approved" + ((" (%s%s)" % (choice, ": " + label if label else "")) if choice else "") if a.outcome == "approved" else "rejected"
    line = "- [ ] %s · %s · %s · %s%s\n" % (did, t.isoformat(), what, meta.get("title", ""), (" — " + a.note) if a.note else "")
    with open(d / "HANDOFF.md", "a", encoding="utf-8") as h:
        h.write(line)
    print("%s %s -> %s" % (did, what, dest.relative_to(home)))
    print("handoff written for %s" % dept)


def cmd_handoff_list(a):
    home = find_home(a.home)
    ds = [dept_dir(home, a.dept)] if a.dept else departments(home)
    n = 0
    for d in ds:
        for l in open_handoffs(d):
            print("%-16s %s" % (d.name, l))
            n += 1
    if not n:
        print("no open handoffs")


def cmd_handoff_add(a):
    """An instruction from the meeting that is not the outcome of a decision."""
    home = find_home(a.home)
    d = dept_dir(home, a.dept)
    text = " ".join(a.text.split())
    if not text:
        die("the instruction is empty")
    parts = []
    if a.id:
        parts.append(norm_id(a.id))
    parts += [today().isoformat(), a.kind, text]
    f = d / "HANDOFF.md"
    existing = f.read_text(encoding="utf-8") if f.is_file() else ""
    with open(f, "a", encoding="utf-8") as h:
        h.write(("" if existing.endswith("\n") or not existing else "\n") + "- [ ] " + " · ".join(parts) + "\n")
    print("handoff added for %s" % d.name)


def cmd_handoff_done(a):
    home = find_home(a.home)
    d = dept_dir(home, a.dept)
    f = d / "HANDOFF.md"
    # A decision id ("D-0003", "3") or, for instructions that have none, a few words of the line.
    key = norm_id(a.id) if re.match(r"^(D-)?\d+$", a.id.strip(), re.I) else a.id.strip()
    lines = f.read_text(encoding="utf-8").splitlines(True) if f.is_file() else []
    hits = [i for i, l in enumerate(lines) if re.match(r"^\s*-\s\[\s\]", l) and key.lower() in l.lower()]
    if len(hits) > 1 and not key.startswith("D-"):
        die("'%s' matches %d open handoffs in %s. Use more of the line." % (key, len(hits), d.name))
    for i, l in enumerate(lines):
        if i in hits[:1]:
            lines[i] = l.rstrip("\n").replace("- [ ]", "- [x]", 1) + " (done %s%s)\n" % (today().isoformat(), ": " + a.note if a.note else "")
            f.write_text("".join(lines), encoding="utf-8")
            print("%s ticked off for %s" % (key, d.name))
            return
    die("no open handoff for %s in %s" % (key, d.name))


def cmd_minutes(a):
    home = find_home(a.home)
    day = parse_date(a.date) if a.date else today()
    if not day:
        die("--date must be YYYY-MM-DD")
    decided, deferred = [], []
    for f in decision_files(home, "decided"):
        m, body = read_doc(f)
        if m.get("decided") == day.isoformat():
            c = m.get("choice", "")
            decided.append("- **%s** [%s] %s: %s%s%s" % (m.get("id"), m.get("department"), m.get("title"), m.get("status"),
                                                        (" (%s%s)" % (c, ": " + option_title(body, c) if option_title(body, c) else "")) if c else "",
                                                        (". Note: " + m["note"]) if m.get("note") else ""))
    for f in decision_files(home, "pending"):
        m, _ = read_doc(f)
        if m.get("last_deferred") == day.isoformat():
            deferred.append("- **%s** [%s] %s: deferred%s (%sx)" % (m.get("id"), m.get("department"), m.get("title"),
                                                                    (" until " + m["deferred_until"]) if m.get("deferred_until") else "",
                                                                    m.get("defer_count", "1")))
    block = "## Decisions\n\n%s\n\n## Deferred\n\n%s\n" % ("\n".join(decided) or "None.", "\n".join(deferred) or "None.")
    if not a.write:
        print(block)
        return
    out = home / "meetings" / (day.isoformat() + ".md")
    if out.exists() and not a.force:
        die("%s already exists. Edit it, or pass --force to replace it." % out)
    out.parent.mkdir(parents=True, exist_ok=True)
    notes = "".join("- %s\n" % " ".join(n.split()) for n in (a.note or []))
    out.write_text("# Meeting %s\n\n%s\n## Notes\n\n%s" % (day.isoformat(), block, notes), encoding="utf-8")
    print(out)


def cmd_lint(a):
    home = find_home(a.home)
    errors, warns = [], []
    office, _ = read_doc(home / "OFFICE.md")
    for k in ("name", "language"):
        if not office.get(k):
            errors.append("OFFICE.md: missing '%s'" % k)
    if re.search(r"\(Who you are, what the work is|\(What must never be written down", (home / "OFFICE.md").read_text(encoding="utf-8")):
        warns.append("OFFICE.md: still has template text in brackets to replace")
    slugs = set()
    for d in departments(home):
        slugs.add(d.name)
        cm, _ = read_doc(d / "CHARTER.md")
        if cm.get("department") != d.name:
            errors.append("%s/CHARTER.md: 'department' should be '%s'" % (d.name, d.name))
        if not cm.get("name"):
            errors.append("%s/CHARTER.md: missing 'name'" % d.name)
        if re.search(r"\(What this department (is responsible|may settle)|\(What must go to the meeting|\(Folders, repositories, documents",
                     (d / "CHARTER.md").read_text(encoding="utf-8")):
            warns.append("%s/CHARTER.md: still has template text in brackets to replace" % d.name)
        st = d / "STATUS.md"
        if st.is_file():
            sm, sb = read_doc(st)
            if not parse_date(sm.get("updated")):
                errors.append("%s/STATUS.md: 'updated' must be a YYYY-MM-DD date" % d.name)
            if not sm.get("headline"):
                errors.append("%s/STATUS.md: missing 'headline'" % d.name)
            if sm.get("health") and sm["health"] not in HEALTH:
                errors.append("%s/STATUS.md: 'health' must be one of %s" % (d.name, ", ".join(HEALTH)))
            for sec in ("## Done since last report", "## In progress", "## Blocked", "## Next"):
                if sec not in sb:
                    warns.append("%s/STATUS.md: section '%s' is missing" % (d.name, sec[3:]))
        else:
            warns.append("%s: no STATUS.md yet" % d.name)
        if not (d / "HANDOFF.md").is_file():
            warns.append("%s: no HANDOFF.md" % d.name)
    if not slugs:
        warns.append("no departments yet")
    seen = {}
    for where in ("pending", "decided"):
        for f in decision_files(home, where):
            m, body = read_doc(f)
            rel = str(f.relative_to(home))
            did = m.get("id", "")
            if not re.match(r"^D-\d{4,}$", did):
                errors.append("%s: 'id' must look like D-0007" % rel)
            elif not f.name.startswith(did):
                errors.append("%s: file name does not start with its id %s" % (rel, did))
            if did in seen:
                errors.append("%s: id %s is also used by %s" % (rel, did, seen[did]))
            seen[did] = rel
            if not m.get("title"):
                errors.append("%s: missing 'title'" % rel)
            if m.get("department") not in slugs:
                errors.append("%s: department '%s' does not exist" % (rel, m.get("department", "")))
            if not parse_date(m.get("raised")):
                errors.append("%s: 'raised' must be a YYYY-MM-DD date" % rel)
            if m.get("due") and not parse_date(m.get("due")):
                errors.append("%s: 'due' must be a YYYY-MM-DD date" % rel)
            opts = options_in(body)
            rec = m.get("recommendation", "").upper()
            if where == "pending":
                if m.get("status", "pending") != "pending":
                    errors.append("%s: is in pending/ but status is '%s'" % (rel, m.get("status")))
                if len(opts) < 2:
                    errors.append("%s: needs at least two options written as '### A. ...' and '### B. ...'" % rel)
                if not rec:
                    # A warning, not an error: the meeting sends such a decision back to its
                    # department. An error here would push whoever runs lint to invent one.
                    warns.append("%s: no recommendation yet, so it is not ready for the meeting" % rel)
                elif opts and rec not in opts:
                    errors.append("%s: recommends '%s' but the options are %s" % (rel, rec, ", ".join(opts)))
                if re.search(r"\((first|second) option\)|\(Three or four sentences", body):
                    errors.append("%s: still contains template placeholders" % rel)
                if int(m.get("defer_count", "0") or 0) >= 3:
                    warns.append("%s: deferred %s times" % (rel, m.get("defer_count")))
            else:
                if m.get("status") not in ("approved", "rejected"):
                    errors.append("%s: is in decided/ but status is '%s'" % (rel, m.get("status")))
                if not parse_date(m.get("decided")):
                    errors.append("%s: missing 'decided' date" % rel)
    for w in warns:
        print("warning: " + w)
    for e in errors:
        print("error:   " + e)
    print("%d error(s), %d warning(s)" % (len(errors), len(warns)))
    sys.exit(1 if errors else 0)


# ---------------------------------------------------------------- cli

def main():
    p = argparse.ArgumentParser(prog="office.py", description="Filing clerk for the chief-of-staff skill. Local files only.")
    p.add_argument("--home", help="office folder (default: $CHIEF_OF_STAFF_HOME, a parent of the current folder, or the saved pointer)")
    sub = p.add_subparsers(dest="cmd")

    s = sub.add_parser("init", help="create a new office")
    s.add_argument("path")
    s.add_argument("--name", default="My office")
    s.add_argument("--chief", default="", help="name of the chief of staff, if you want one")
    s.add_argument("--language", default="en")
    s.add_argument("--minutes", type=int, default=30)
    s.add_argument("--max-decisions", type=int, default=7)
    s.add_argument("--stale-after", type=int, default=7, help="days without a status before a department is flagged")
    s.add_argument("--no-pointer", action="store_true", help="do not record this office as the default for this machine")
    s.add_argument("--force", action="store_true")
    s.set_defaults(fn=cmd_init)

    sub.add_parser("where", help="print the office folder").set_defaults(fn=cmd_where)

    s = sub.add_parser("dept", help="departments")
    ds = s.add_subparsers(dest="sub")
    x = ds.add_parser("add")
    x.add_argument("slug")
    x.add_argument("--name")
    x.add_argument("--lead", default="", help="name of the persona that leads it, optional")
    x.add_argument("--scope", default="")
    x.add_argument("--paths", default="", help="comma-separated folders where this department's work lives")
    x.set_defaults(fn=cmd_dept_add)
    x = ds.add_parser("list")
    x.add_argument("--json", action="store_true")
    x.set_defaults(fn=cmd_dept_list)

    s = sub.add_parser("whoami", help="which department owns the current folder")
    s.add_argument("--cwd")
    s.set_defaults(fn=cmd_whoami)

    s = sub.add_parser("decision", help="decisions")
    ds = s.add_subparsers(dest="sub")
    x = ds.add_parser("new")
    x.add_argument("--dept", required=True)
    x.add_argument("--title", required=True)
    x.add_argument("--due")
    x.add_argument("--recommend", help="letter of the recommended option")
    x.set_defaults(fn=cmd_decision_new)

    s = sub.add_parser("agenda", help="what the meeting has to cover, most urgent first")
    s.add_argument("--json", action="store_true")
    s.add_argument("--max", type=int)
    s.set_defaults(fn=cmd_agenda)

    s = sub.add_parser("decide", help="record the outcome of one decision")
    s.add_argument("id")
    s.add_argument("outcome", choices=OUTCOMES)
    s.add_argument("--choice", help="letter of the option chosen (defaults to the recommendation)")
    s.add_argument("--note", default="")
    s.add_argument("--until", help="for deferred: do not bring it back before this date")
    s.set_defaults(fn=cmd_decide)

    s = sub.add_parser("handoff", help="what the meeting passed to each department")
    ds = s.add_subparsers(dest="sub")
    x = ds.add_parser("list")
    x.add_argument("dept", nargs="?")
    x.set_defaults(fn=cmd_handoff_list)
    x = ds.add_parser("add", help="pass an instruction down to a department")
    x.add_argument("dept")
    x.add_argument("text")
    x.add_argument("--id", help="decision this refers to, if any")
    x.add_argument("--kind", default="from the meeting", help='label for the line, e.g. "sent back"')
    x.set_defaults(fn=cmd_handoff_add)
    x = ds.add_parser("done")
    x.add_argument("dept")
    x.add_argument("id", help="decision id, or a few words of the line for an instruction without one")
    x.add_argument("--note", default="")
    x.set_defaults(fn=cmd_handoff_done)

    s = sub.add_parser("minutes", help="today's decisions as a block for the meeting notes")
    s.add_argument("--date")
    s.add_argument("--write", action="store_true")
    s.add_argument("--note", action="append", help="a line for the Notes section; repeat for more")
    s.add_argument("--force", action="store_true")
    s.set_defaults(fn=cmd_minutes)

    sub.add_parser("lint", help="check that every file has the shape the next session expects").set_defaults(fn=cmd_lint)

    a = p.parse_args()
    if not getattr(a, "fn", None):
        p.print_help()
        sys.exit(2)
    a.fn(a)


if __name__ == "__main__":
    main()
