---
name: chief-of-staff
description: Run your work like a small company instead of a pile of chats. Keeps a local folder ("the office") with one desk per area of work, a queue of decisions that each arrive with options and one recommendation, and a short meeting where a chief of staff walks you through them and you only approve, reject or defer. Use it to set the office up, to run the daily or weekly meeting ("start the meeting", "what needs my decision", "morning brief", "reunião"), whenever work in one area starts or ends ("open the marketing desk", "close the desk", "file my status", "report to the chief of staff"), and when someone is tired of jumping between conversations or keeps losing track of what was decided. Plain Markdown files, no server, nothing leaves the machine.
---

# Chief of staff

One person talking to a dozen separate conversations ends the day having switched context a dozen times and decided nothing in particular. A healthy company does not work like that. Work happens in departments, each department knows its own business, and the person at the top sees one thing a day: a short list of decisions, each with a recommendation attached.

This skill sets that up with a folder of Markdown files and three habits.

| Habit | When | Read |
| --- | --- | --- |
| **Setup** | Once, and again when the work changes shape | `references/setup.md` |
| **Meeting** | Daily or weekly, 20 to 30 minutes | `references/meeting.md` |
| **Desk** | At the start and at the end of work in one area | `references/desk.md` |

File shapes are in `references/formats.md`. Read it before writing any file in the office by hand.

## Which one is this?

- No office exists yet, or the user wants to add or reshape departments: **setup**.
- "Start the meeting", "what's waiting on me", "morning brief", or a new day with pending decisions: **meeting**.
- The user is about to work on one area, or is wrapping up work in one: **desk** (open or close).
- The user hits a choice mid-work that is theirs to make and can wait: file a decision (see `references/desk.md`, "Raising a decision") and carry on.

To find out whether an office exists, run `office.py where`. Exit code 3 means there is none. The script looks in `$CHIEF_OF_STAFF_HOME`, then in the current folder and its parents, then in the location saved at setup. It does not search downward, so when the user names a folder, pass it: `office.py --home <folder> agenda`. `--home` goes before the command.

## The clerk

`scripts/office.py` in this skill's folder does the parts that should never be done by hand: numbering decisions, ranking the agenda, moving a decision from pending to decided, writing the handoff line for the department that has to act, and checking file shapes. Run it with `python3` and its full path. It uses the standard library only and never opens a network connection.

```bash
python3 <skill>/scripts/office.py agenda            # what the meeting has to cover; --json for the full data
python3 <skill>/scripts/office.py decision new --dept marketing --title "Pause the spring campaign"
python3 <skill>/scripts/office.py decide D-0003 approved --choice B --note "start Monday"
python3 <skill>/scripts/office.py decide D-0004 deferred --until 2026-12-09
python3 <skill>/scripts/office.py handoff list marketing
python3 <skill>/scripts/office.py handoff add marketing "Send me the March numbers before Friday"
python3 <skill>/scripts/office.py handoff done marketing D-0003
python3 <skill>/scripts/office.py minutes --write --note "Top three: VAT call, proposal, creatives"
python3 <skill>/scripts/office.py whoami            # which department owns the current folder
python3 <skill>/scripts/office.py lint
```

Use the script for those operations even when editing the file directly looks quicker. A decision moved by hand tends to lose its handoff line, and then the department never hears what was decided, which is the exact failure this whole setup exists to prevent.

## The office

```
office/
  OFFICE.md                    who this office works for, house rules, language
  checklist.md                 Today / This week / Later
  departments/<slug>/
    CHARTER.md                 scope, what it decides alone, what it always asks, where its work lives
    STATUS.md                  rewritten at every desk close: date, headline, health, four sections
    HANDOFF.md                 what the meeting passed down; the desk ticks items off
    log.md                     append-only, dated
  decisions/pending/D-0007-*.md
  decisions/decided/2026-12/D-0007-*.md
  meetings/2026-12-02.md
```

## Rules that make it work

**The meeting decides, desks execute.** Nothing gets carried out during the meeting. The moment the meeting starts doing the work, it stops being 30 minutes and the other decisions go unheard. Record the outcome, write the handoff, move on.

**A decision arrives with one recommendation.** Two or more real options, one of them picked, with a reason. A list of pros and cons that does not choose just moves the thinking back onto the user, which is the load this is meant to remove. If a decision reaches the meeting without a recommendation, send it back to its department; do not make one up on the spot.

**The user decides.** Recommend plainly, then take the answer. Never record a decision the user did not make, and never treat silence or "sounds fine, generally" as approval of a specific item. "Approve everything you recommended" counts only when the user says it.

**A status says what is true.** `STATUS.md` describes the state of the work, not the effort spent. "Shipped" means it was verified. If something was attempted and not checked, say that. The chief of staff can only be as right as the files are.

**Record as you go.** Run `decide` right after each answer, not in a batch at the end. A session that ends halfway should lose nothing.

**Keep the names if the user wants them.** A chief of staff called Emma and a marketing lead called Eddie are optional flavour. Some people think better with them; if `OFFICE.md` has a `chief` and charters have a `lead`, speak in those voices lightly. They are labels for areas of work, not separate agents with memories.

## Language

`OFFICE.md` has a `language` field. Hold the meeting and write everything a person reads in that language. Keep the front-matter keys and the section headings shown in `references/formats.md` exactly as they are, in English, because the script looks for them by name.

## What to say honestly

- Departments are not agents running in the background. Nothing happens between sessions unless a session does it or the user schedules it. A department that nobody opened this week has no news.
- The chief of staff knows what is written in the office and what it can read from the folders listed in each charter. If a department's status is nine days old, say so instead of presenting it as current.
- Recommendations are judgment calls made from those files. Useful as a starting position, not as an oracle.

## At work

Everything is local Markdown. The skill does not send the office anywhere, but the folder may live somewhere that syncs or is backed up, so:

- Ask where the office should live before creating it. On an employer's machine it belongs wherever notes of that kind are allowed.
- Keep credentials, customer personal data and anything under a confidentiality rule out of decisions and statuses. Refer to them ("the contract in the legal share") instead of copying them in. `OFFICE.md` has a "Not for this office" section; follow it.
- If the folder sits inside a cloud-synced directory or a git repository with a remote, mention it once during setup so it is a choice and not an accident.
