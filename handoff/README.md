# handoff

Closes a Claude Code conversation with a short document that is true today, so the next
conversation starts clean.

## The problem

Long conversations degrade. The context fills up and gets compacted, old and new
instructions collide, state files grow by stacking dated blocks, and `CLAUDE.md` keeps rules
that stopped being true. The fix is to end the conversation with one short document (where
we are, what is decided, what is left, pitfalls) and start a new one from it.

## When to use

- End of day ("handoff", "wrap up", «até amanhã», «faz a passagem»).
- Switching tasks mid-way.
- The conversation got long or was auto-compacted.
- Claude starts following instructions that have since changed.
- Passing work to another person, machine or cloud session.

## What it does

1. Surveys the ground: git or not, colleagues, existing state file, start command.
2. Captures work in progress, so nothing is lost.
3. Archives the old state in `history/` and rewrites the document in a fixed format
   (80 lines at most, only what the code and git do not already say).
4. Lists rules that contradict each other (`CLAUDE.md`, context files, Claude's memory,
   reality) and fixes them only with your OK.
5. Verifies the document: truth, links, secrets, next step.
6. Shows the diff, commits with your OK, does not push unless asked, notifies colleagues
   through the project's channel if there is one.
7. Tells you how to start the next conversation.

The document is written in your project's language, not in the language of this skill.

## Install

Copy the whole folder (`SKILL.md`, `template.md`, `verify.md`) to one of:

- All projects: `~/.claude/skills/handoff/`
- One project (shared with the team through git): `<project>/.claude/skills/handoff/`

Pairs with [`kickoff`](../kickoff/), which starts the next conversation from the document.

## Example

```
User:   that's it for today, handoff
Claude: [archives the old state, rewrites docs/STATE.md, verifies, shows the diff]
        Handoff done: docs/STATE.md (62 lines); old content in docs/history/STATE-2026-03.md.
        Incomplete: 2 export tests failing, uncommitted changes in src/export/.
        To decide: CLAUDE.md still says "do not deploy"; you deploy daily. Fix it?
        Commit these two files? (no push)
        Tomorrow: open a new conversation and type /kickoff
```

Options:

- `/handoff record the export bug` puts that item first.
- "quick handoff" skips resolving rule contradictions; they are listed in the document instead.
