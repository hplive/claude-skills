# kickoff

Starts a Claude Code conversation from the project's handoff document and ends with one
question: where do you want to start?

## When to use

- At the start of a session ("kickoff", "where were we", «retomar», «onde ficámos»).
- After a `handoff`, in the new conversation.
- When you return to a project after some time, or take over from a colleague.

## What it does

1. Surveys the ground: git or not, who you are, colleagues, handoff document, message channel.
2. Syncs without forcing. Stops on conflicts. Does not pull over local changes.
3. Reads the handoff document and the project rules. Skips the archive.
4. Checks the document against reality: age, commits since, work in progress still there.
5. Summarises what colleagues did since last time (commits and, if there is one, the
   message channel).
6. Detects work waiting to be applied: migrations, unreleased commits, local work, setup
   changes. It reports them. It applies nothing.
7. Gives a briefing of fifteen lines at most and asks where to start.

It is read-only until you choose. It works without git, without colleagues and without a
handoff document; in that last case it builds a minimal picture and suggests running
`handoff` at the end of the session to create the first one.

The briefing is in your project's language, not in the language of this skill.

## Install

Copy the folder to one of:

- All projects: `~/.claude/skills/kickoff/`
- One project (shared with the team through git): `<project>/.claude/skills/kickoff/`

Pairs with [`handoff`](../handoff/), which closes the conversation and writes the document
this skill reads.

## Example

```
User:   /kickoff
Claude: Pulled 4 new commits. State as of 2026-03-14 (docs/STATE.md):
        - Colleague: reworked the export screen; added migration 0012 (not applied).
        - Where we are: import works end to end; export tests were failing at handoff.
        - Waiting: migration 0012; 3 commits on dev not released.
        - Doubt: CLAUDE.md says "do not deploy", the state file says you deploy daily.
        Next steps: 1. fix the 2 export tests  2. apply 0012  3. release.
        Where do you want to start? (default: 1)
```

`/kickoff payments` focuses the reading and the briefing on that topic.
