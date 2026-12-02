# Chief of staff

A skill for Claude that runs your work like a small company instead of a pile of chats.

If you use an AI assistant for everything, you probably end the day having jumped between a dozen conversations: one for the site, one for the proposals, one for the invoices. Each one knows its own corner and none of them knows what you decided yesterday. This skill gives that work a shape:

- **Departments.** One desk per area of your work, each with a charter that says what it can settle alone and what it has to ask you.
- **A decision queue.** Anything that is yours to decide and can wait gets written down with real options and one recommendation.
- **A short meeting.** Once a day or once a week, a chief of staff tells you where each department stands in one line and walks you through the decisions. You approve, reject or defer. Twenty to thirty minutes.
- **Handoffs.** What you decided is written into each department's inbox, so the next session in that area starts from your answer and not from a blank page.

It is a folder of Markdown files and one small Python script. No server, no account, no database. Nothing leaves your machine.

## The daily loop

```
Morning      "start the meeting"     One line per department, then the decisions that are waiting.
During       "open the marketing desk"   Work in one area at a time.
When you stop "close the desk"       It files the status and any decision that can wait.
Tomorrow     The meeting is built from those files.
```

## Install

Copy the `chief-of-staff` folder into your skills directory. For Claude Code:

```bash
git clone https://github.com/hplive/claude-skills.git /tmp/claude-skills
mkdir -p ~/.claude/skills
cp -R /tmp/claude-skills/chief-of-staff ~/.claude/skills/
```

It needs Python 3.8 or later, which is already on macOS and most Linux systems. It uses the standard library only.

To use it in one project only, copy the folder into that project's `.claude/skills/` instead.

## First use

Say:

```
Set up my office.
```

The skill asks what your work is, which areas you switch between, how often you want to meet and in which language. It proposes three to seven departments, builds the folder, and seeds it with where things stand today and the decisions you have been postponing, so the first meeting has something real in it.

Then, each day:

```
Start the meeting.
```

## What the meeting reads

```
AGENDA  2026-12-02  Marta's studio  ·  chief of staff: Emma
========================================================================

DEPARTMENTS
   commercial       green   2d ago          Two proposals out, one signed   [1 to decide]
   marketing        yellow  4d ago          Autumn promo running; landing page for spring in draft   [2 to decide]
 ! operations       green   12d ago         October invoices sent   [1 to decide]

DECISIONS (4 shown)
  D-0002  [commercial]  Raise the annual plan price
          due 2026-12-03 · raised 4d ago · recommends A: Keep 290 for one more year
  D-0003  [operations]  Switch invoicing tool
          no deadline · raised 20d ago · deferred 2x · recommends C: Stay with the current tool
  D-0001  [marketing]  Budget for the spring campaign
          due 2026-12-06 · raised 2d ago · recommends B: 35 per day for two weeks, then review

WARNINGS
  ! operations last reported 12 days ago
```

Overdue decisions come first, then anything due within two days, then whatever you have deferred most often. A decision you keep pushing back climbs the list instead of sinking, and after the third deferral the meeting asks you to decide it or drop it.

## The office folder

```
office/
  OFFICE.md                    who this office works for, house rules, language
  checklist.md                 Today / This week / Later
  departments/<slug>/
    CHARTER.md                 scope, what it decides alone, what it always asks
    STATUS.md                  rewritten at every desk close
    HANDOFF.md                 what the meeting passed down
    log.md                     append-only history
  decisions/pending/           waiting for you
  decisions/decided/2026-12/   answered, with the option chosen and your note
  meetings/2026-12-02.md       minutes
```

Everything is readable and editable by hand. The script (`scripts/office.py`) handles the parts that are easy to get wrong: numbering decisions, ranking the agenda, moving a decision once it is answered, writing the handoff line, and checking that every file still has the shape the next session expects.

## Names are optional

You can run it with plain labels (Marketing, Finance) or give the chief of staff and each department lead a name. The names change nothing about how it works. Some people find a named chief of staff easier to talk to in the morning; if that is you, setup asks.

## Using it at work

- Setup asks where the folder should live. Put it wherever notes of that kind are allowed on your employer's machine.
- The skill never sends the office anywhere, but the folder may sit in a directory that syncs or is backed up. Setup points that out.
- `OFFICE.md` has a "Not for this office" section. Use it for the rules that apply to you: no customer personal data, no credentials, nothing under a confidentiality agreement. The skill is told to refer to such things instead of copying them in.

## What it is not

- **Departments are not agents running in the background.** Nothing happens between sessions unless a session does it or you schedule it. A department nobody opened this week has no news, and the meeting says so.
- **The chief of staff knows what is in the files.** If a status is nine days old, it is reported as nine days old.
- **Recommendations are judgment calls** made from those files. A starting position, not an oracle. You decide.

## Tests

`evals/` holds three test cases: running a meeting with the answers given up front, closing a desk, and setting up an office from a description. Each has a prompt, the expected outcome and one verifiable statement per grader file. They are in the layout `claude plugin eval` reads.
