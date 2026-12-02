# Setup

Setting up takes one conversation of about fifteen minutes. The goal is an office that matches how this person's work is really divided, with enough in it that tomorrow's first meeting has something to decide.

## 1. Check first

Run `office.py where`. If an office already exists, do not create a second one. Ask what the user wants to change: add a department, merge two, rewrite a charter.

## 2. Ask, in one batch

Ask these together, not one message at a time. Offer the default in each question so a short answer is enough. If the user's first message already answers some of them, do not ask those again.

1. **What is the work?** A few sentences on what they do and what matters most in the next months.
2. **What are the areas?** Ask them to list the kinds of work they switch between in a normal week. If they would rather not, ask which folders, repositories or boards hold their work and propose the areas from what is there.
3. **How often, and for how long?** Default: every working morning, 30 minutes. Weekly is a fine answer for someone with few moving parts.
4. **Which language** should the meeting and the files be in?
5. **Plain or with names?** The office can run with plain labels (Marketing, Finance) or with a named chief of staff and named leads for each department. The names change nothing about how it works; some people find them easier to talk to. Default: plain.
6. **Where should the folder live?** Default: `~/office`. On an employer's machine, wherever notes like these are allowed. Ask whether that location is synced to a cloud service or is inside a git repository, so that is a choice and not a surprise.

## 3. Propose the departments

Turn the areas into a short list and show it for approval before creating anything.

- **Three to seven.** Fewer than three and a single list would do; more than seven and the opening of the meeting stops fitting on one screen, which is where people start skipping it.
- **A department is an area with its own stream of work and its own decisions.** If two areas are always decided together, they are one department. If one area hides two kinds of decision made by different logic (selling and delivering, say), it is two.
- **Do not copy an org chart.** A solo consultant does not need Legal, HR and Procurement. Start from where the user's attention goes.
- **One catch-all is fine**, such as "Operations" for money, admin and tools. Two catch-alls means the split is wrong.

For each department settle: a short slug, a readable name, one or two sentences of scope, the folders where its work lives, and optionally a lead's name.

## 4. Build it

```bash
office.py init ~/office --name "Marta's studio" --chief Emma --language pt-PT --minutes 30
office.py dept add marketing --name "Marketing and traffic" --lead Eddie \
    --scope "Site, ads and the mailing list." --paths "~/work/site,~/work/ads"
```

`init` also saves the location in `~/.config/chief-of-staff/home`, so a session started in any folder can find the office. Pass `--no-pointer` to skip that.

The script writes each file with English placeholder paragraphs in brackets. Replace every one: rewrite the whole body below the front matter in the office language, keeping the section headings as they are. `lint` warns while any placeholder is left.

If the user has no folders to point at, leave `--paths` out. The department works the same; the only difference is that `whoami` cannot tell which desk a session belongs to, so the user names it.

Then fill in, from what the user said:

- **`OFFICE.md`**: who the office works for, the house rules, and the "Not for this office" section. Ask directly what must never be written down here. At work this usually means customer personal data, credentials and anything under a confidentiality rule.
- **Each `CHARTER.md`**: scope, what the department decides alone, what it always brings to the meeting, where the work lives. Push for concrete lines. "Decides alone: wording and layout changes on existing pages. Always asks: anything over 100 per month, anything sent to the whole list." A vague charter means every small thing lands on the agenda.

## 5. Seed it

An empty office makes a pointless first meeting. For each department, do a short first desk (see `desk.md`, "A first desk"):

- Ask where things stand and write the first `STATUS.md`.
- Ask what is hanging: the choices they keep postponing in that area. Each becomes a decision file with options and a recommendation. If the user has no view yet, work the options out together now; that is the recommendation the department would have made.

Whatever is really hanging is enough to start, even if that is one or two decisions. Do not invent decisions to make the first agenda look fuller; things that are stuck but need no choice from the user belong in a status, under Blocked or Next.

## 6. Wire it in (ask before each)

These make the habit stick. Each one changes something outside the office folder, so describe it and ask first. If the user has already said they want nothing written outside the office, skip this step and tell them the one consequence: sessions started elsewhere will not know the office exists unless they are told where it is.

- **A note in the user's standing instructions.** Most clients read an instructions file at the start of every session (in Claude Code, `~/.claude/CLAUDE.md`). Offer to add:

  ```markdown
  ## Office
  I keep an office with the chief-of-staff skill at ~/office. When work in one area is finished
  for now, close the desk: write that department's STATUS.md, log the session, and file any
  decision that is mine to make and can wait for the next meeting.
  ```

  Show the exact text and the file it would go into. Without it, sessions that never load this skill will not know the office exists.

- **A reminder for the meeting.** If the client can schedule a recurring task, offer one that opens the meeting at the chosen time. If it cannot, suggest a recurring calendar event titled with the phrase that starts it ("start the meeting").

## 7. Finish

Run `office.py lint`, then `office.py agenda`, and show the agenda. Explain the loop in four lines:

```
Morning: "start the meeting". You hear one line per department and decide what is waiting.
During the day: work in one area at a time. Open the desk when you start.
When you stop: close the desk. It files the status and any decision that can wait.
Tomorrow's meeting is built from those files.
```

## Changing the office later

- **Add a department**: `office.py dept add`, then write its charter and run a first desk.
- **Retire one**: decide or reject its pending decisions first, then move its folder out of `departments/`. Decided files that mention it stay as history.
- **Merge two**: keep the folder with more history, copy the other's open handoffs and log across, and edit `department:` in any pending decision that pointed at the retired one. Run `lint` after.
