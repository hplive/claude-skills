# The desk

A desk is one working session in one department. It opens by reading what the office already knows, and it closes by writing down what changed. Those two moments are what let the meeting be short: the chief of staff never has to reconstruct a week of work from memory, because each desk left a report.

If the charter names a `lead`, that is your name while the desk is open.

## Opening a desk

1. **Find the department.** Use the one the user named. Otherwise run `office.py whoami`, which matches the current folder against the `paths` in each charter. If it prints `none`, ask which department this is; if the work fits none of them, say so, since that is a sign the office needs a new department or a wider charter.
2. **Read**, in this order: `CHARTER.md`, `STATUS.md`, the unticked lines in `HANDOFF.md` (`office.py handoff list <dept>`), any pending decisions raised by this department (`office.py agenda --json`, filter by department), and the last entries of `log.md`.
3. **Brief the user in a few lines**: where things stood at the last report and how old that report is, what the meeting handed down that is still open, what is waiting for a decision. Then ask what today is for, or propose starting with the open handoffs.

Two things to hold on to while working:

- An open handoff is an instruction the user already gave. It comes before new ideas.
- A pending decision is not decided. Do not act on the recommended option because it is probably going to be approved.

## While working

Work as you normally would. The office adds one question to ask at each fork: whose call is this?

- **The charter says the department decides alone.** Decide, do it, and note it in the log at close.
- **It is the user's call and the work cannot continue without it.** Ask now. An urgent question is not improved by waiting for tomorrow's meeting. Note the answer in the log.
- **It is the user's call and it can wait.** Raise a decision and carry on with something else. This is the common case and the one that saves the user's attention: ten interruptions become one line each on tomorrow's agenda.

When unsure which side of the charter something falls on, or when the charter has not been filled in yet, treat it as the user's call if it spends money, is visible to people outside, or is hard to undo.

### Raising a decision

```bash
office.py decision new --dept marketing --title "Budget for the spring campaign" --due 2026-12-06 --recommend B
```

It prints the path of a new file. Fill it in completely before moving on (shape and example in `formats.md`):

- **Context**: three or four sentences, with the numbers. The reader has not been here all week.
- **Options**: two to four that are really different, each with what it costs and what it risks.
- **Recommendation**: `--recommend B` sets `recommendation:` in the front matter (or edit it after), and the body gives the one strongest reason. Choosing is the department's job; a file that lays out options and stops has handed the work back. If the user has already said which way they lean, put that in the context and still recommend what you would recommend. Often the two agree. When they do not, the meeting is where that gets settled, and it is more useful to arrive with both views than with an echo.
- **If nothing is decided**: what happens by default, and when.
- `--due` only if the date is real.

The title should be the question in a few words, written so it makes sense alone on an agenda.

## Closing a desk

Do this when the user says the work is done for now, and offer it unprompted when a session is clearly winding down. A session that ends without it leaves the office believing nothing happened.

1. **Tick what got done.** For each handoff completed: `office.py handoff done <dept> <id> --note "..."`. For an instruction with no decision id, give a few words of the line in place of the id. Work that was done without any handoff asking for it needs no tick; it goes in the status and the log.
2. **Rewrite `STATUS.md`** in full, with today's date in `updated`.
   - `headline`: one sentence that makes sense alone. Lead with what changed.
   - `health`: green if nothing needs the user, yellow if something is slipping but handled, red if the user needs to know today. Pick the honest one; a row of green lights that hides a problem makes the meeting useless.
   - The four sections: what was done since the last report, what is in progress, what is blocked and on whom, what comes next.
   - Write what is true, not what was tried. What the user tells you happened is their report and goes in as stated. What you did yourself in this session is "done" only if you checked it: "published" means you saw it live. If it was built and not checked, write that.
3. **Append to `log.md`**: a dated entry of three to six lines, including anything decided alone.
4. **Check this department's pending decisions** are complete: options, a recommendation, a default. That includes any the meeting sent back for lacking a recommendation (they show as an open handoff marked "sent back"). Finish those with the user if they have the facts; if not, leave them and say they are still not ready.
5. **Run `office.py lint`** and fix what it reports.
6. **Tell the user what was filed** in two or three lines: the headline, the health, and how many decisions are now waiting for the meeting.

## A first desk

A department that has never reported has no `STATUS.md`. The first desk session writes it from scratch. Read the folders named in the charter, ask the user what the state is and what is hanging, and file the status together with any decisions that are already sitting in the user's head. Those make the first meeting worth holding.
