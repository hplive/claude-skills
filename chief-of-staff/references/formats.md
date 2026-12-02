# File formats

Every file is Markdown with a small front-matter block: `key: value` lines between two `---` lines. Keys are flat (no nesting, no lists), so the script reads them without a YAML library and a person can repair one in any editor.

Front-matter keys and the section headings marked **fixed** stay in English, exactly as written here, whatever the office language is. The script finds them by name. Everything else is written in the office language.

Dates are always `YYYY-MM-DD`.

## Contents

- OFFICE.md
- CHARTER.md
- STATUS.md
- HANDOFF.md
- log.md
- Decision files
- checklist.md
- Meeting minutes

## OFFICE.md

Created by `office.py init`. Edit the body freely.

```markdown
---
office: chief-of-staff
version: 1
name: Marta's studio
chief: Emma
language: pt-PT
meeting_minutes: 30
max_decisions: 7
stale_after_days: 7
created: 2026-12-02
---

# Marta's studio

## Who this office works for
## House rules
## Not for this office
```

- `office: chief-of-staff` is the marker that makes a folder an office. Do not change it.
- `chief` is optional. Leave it empty for a plain meeting with no persona.
- `max_decisions` caps how many decisions one meeting hears. The rest roll over.
- `stale_after_days` is how long a department may go without a status before the agenda flags it.

## CHARTER.md

One per department, created by `office.py dept add`. Written once, revised rarely.

```markdown
---
department: marketing
name: Marketing and traffic
lead: Eddie
paths: ~/work/site, ~/work/ads
created: 2026-12-02
---

# Marketing and traffic

## Scope
## Decides alone
## Always asks
## Where the work lives
```

- `department` must equal the folder name.
- `paths` is a comma-separated list of folders. `office.py whoami` uses it to tell which desk a session belongs to, and the meeting uses it to look for evidence when a department has not reported.
- **Decides alone** and **Always asks** are what a desk checks before raising a decision. Write them concretely: "copy changes on existing pages" and "anything that costs more than 100 per month".

## STATUS.md

Rewritten in full at every desk close. It is a snapshot, not a history; the history goes in `log.md`.

```markdown
---
department: marketing
updated: 2026-12-02
headline: Landing page is live; ad account still waiting for approval
health: yellow
---

## Done since last report

- Landing page published and checked on phone and desktop.

## In progress

- Spring campaign creatives, three of five drafted.

## Blocked

- Ad account approval, requested 28 Nov, no answer yet.

## Next

- Finish the two remaining creatives.
```

- `updated` is the date this file was last rewritten. A desk close is not finished until it is today's date.
- `headline` is one sentence that makes sense read alone by someone in a hurry. It is what the meeting shows.
- `health` is one of `green`, `yellow`, `red`:
  - **green**: on track, nothing needs the user.
  - **yellow**: something is slipping or waiting, and it is being handled.
  - **red**: blocked or going wrong, and the user needs to know today.
- The four section headings are **fixed**. Leave a section empty if there is nothing to say; do not delete it.

## HANDOFF.md

What the meeting passed down to the department. `office.py decide` and `office.py handoff add` append to it; the desk ticks lines off with `office.py handoff done`.

```markdown
# Handoff to Marketing and traffic

- [x] D-0003 · 2026-12-02 · approved (B: Pause for two weeks) · Pause the spring campaign — start Monday (done 2026-12-03: paused, ads off)
- [ ] D-0006 · 2026-12-02 · rejected · Hire a freelance editor — no budget this quarter
- [ ] D-0008 · 2026-12-02 · sent back · Needs a recommendation before it can come to the meeting
- [ ] 2026-12-02 · from the meeting · Send me the March numbers before Friday
```

The first two lines are written by `decide`. The last two come from `handoff add`: one sends a decision back to its department (`--id D-0008 --kind "sent back"`), the other is a plain instruction. `handoff done` ticks a line and appends `(done DATE)` or `(done DATE: note)`; for a line without a decision id, pass a few words of it in place of the id.

A rejected decision gets a handoff line too. The department needs to know it should stop waiting.

## log.md

Append-only. One dated entry per desk session, three to six lines. Newest at the bottom.

```markdown
## 2026-12-02

- Published the landing page; checked on iPhone and desktop Chrome.
- Decided alone: changed the hero headline (within charter).
- Raised D-0007 (budget for the spring campaign).
```

## Decision files

Create them with `office.py decision new`, which allocates the number and writes the skeleton. Then fill the body in.

```markdown
---
id: D-0007
title: Budget for the spring campaign
department: marketing
raised: 2026-12-02
due: 2026-12-06
recommendation: B
status: pending
---

# Budget for the spring campaign

## Context

The spring campaign starts on 9 December. The ad platform needs a daily budget before
creatives can be scheduled. Last spring ran at 20 per day and sold out the first cohort
in eleven days.

## Options

### A. Same as last year, 20 per day

About 600 for the month. Known result, no upside if demand has grown.

### B. 35 per day for two weeks, then review

About 490 for the first two weeks. Costs more per day, gives data early enough to change course.

### C. No paid campaign this spring

Saves the money. Relies on the mailing list alone, which filled 40% of seats last time.

## Recommendation

B. It is the only option that tells us by mid-month whether to spend more or stop.

## If nothing is decided

No ads run, which is option C by default from 9 December.
```

Rules the linter enforces for a pending decision:

- At least two options, each written as a level-three heading starting with a letter: `### A. ...`, `### B. ...`. This shape is **fixed**; the script reads the letters and titles.
- `recommendation`, when set, holds one of those letters. A pending decision without one passes with a warning: it is not ready, and the meeting will send it back.
- No template placeholders left in the body.
- `department` is an existing department.

What makes a decision file good, beyond passing the linter:

- **Context** in three or four sentences, with the numbers that matter. The reader has not been in the department's work all week.
- **Options that are really different.** Not one sensible choice next to two strawmen. If there is only one sensible choice, it is not a decision; do it and log it, or ask whether the charter should let the desk decide this alone.
- **A recommendation with one reason.** The strongest one.
- **If nothing is decided.** Every decision has a default. Naming it tells the user what deferring costs.
- **`due` only when the date is real.** A made-up deadline pushes real ones down the agenda.

After the meeting, `office.py decide` adds:

| Key | Meaning |
| --- | --- |
| `status` | `approved` or `rejected` (a deferred decision stays `pending`) |
| `decided` | date of the meeting |
| `choice` | letter of the option taken, for approved |
| `note` | what the user added |
| `defer_count`, `last_deferred`, `deferred_until` | set on deferral |

A decision deferred with `--until` sleeps until that date and does not appear on the agenda before it. Deferred without a date, it comes back at the next meeting, ranked higher each time.

## checklist.md

The user's own short list. The meeting reads the unticked items under **Today** and helps pick the top three.

```markdown
# Checklist

## Today

- [ ] Call the accountant about the VAT return
- [x] Send the proposal to Rui

## This week

## Later
```

The three section headings are **fixed**.

## Meeting minutes

`office.py minutes --write` creates `meetings/YYYY-MM-DD.md` with the decisions and deferrals of the day. Add the rest under **Notes**: instructions handed to departments, the top three for today, anything the user said that a future meeting should remember.

```markdown
# Meeting 2026-12-02

## Decisions

- **D-0007** [marketing] Budget for the spring campaign: approved (B: 35 per day for two weeks, then review)

## Deferred

- **D-0005** [operations] Switch invoicing tool: deferred until 2026-12-09 (1x)

## Notes

- Marketing: send the March numbers before Friday.
- Top three today: VAT call, proposal to Rui, review creatives.
- 22 minutes.
```
