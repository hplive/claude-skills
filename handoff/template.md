# Handoff document template

80 lines at most. Sections always in this order. An empty section says "nothing" (do not
delete it: the reader learns it was checked). Translate headings and text into the language
of the project or user.

```markdown
# State — handoff of YYYY-MM-DD

> Only what is true today. History: history/. Decisions and reasons: <file, if any>.
> Rules: CLAUDE.md. Written by <who> · branch <branch> · commit <short hash> (or "no git").

## Where we are
- 3 to 6 lines: current goal, what is done and working, what is in real use
  (version and date of the last release, if any).

## In progress
- What is incomplete, file by file or task by task: exact state, what is missing, how to
  resume. Includes uncommitted changes, failing tests (which), migrations to apply, pending
  deploy, running processes. Or "nothing: all saved and passing".

## Decided (do not reopen)
- Recent decisions a new Claude might question, one line each, with date and a link to the
  why. Only those that still shape the work.

## Open
| Decision or doubt | Who decides | Options / recommendation | Where the detail is |

## Next steps
1. By priority. Each one: verb + object + where (file, command, link) + owner.
   The first must be startable without asking anything.

## Pitfalls
- What breaks things if you do not know it: misleading commands, mandatory order, what not
  to touch and whose it is, environments, next free numbers or identifiers (e.g. next migration).

## To confirm
- Claims not verified this session, and rule contradictions still waiting for the user
  (rule, where it is, what reality shows).

## For whoever picks this up
- Only for a handoff to another person, machine or cloud: what does not travel with the
  repository (names of environment variables, access and tools needed, whom to ask).

## Where the rest is
- Links to plans, analyses, decision log, archive, task tracker.
```

## Filling rules

- **Present, not story.** "Login uses X", not "yesterday we moved login to X". What was done
  and when lives in the archive and in git.
- **Not derivable.** If reading the code or `git log` gives the same information, leave it out.
- **Absolute dates** (`2026-03-14`). Never "yesterday", "last week", "soon".
- **No secrets:** no passwords, tokens, keys, connection strings, recovery codes. Write the
  variable name and where to get the value ("`API_KEY`, in the team vault").
- **No unnecessary personal data:** no emails, phone numbers or customer data. People by
  first name or role. Take extra care in a public repository.
- **Every claim has evidence at hand:** a path, a command, a commit or a link. What has none
  goes under "To confirm".
- **Relative links**, so they work on any machine.
- **Permanent rules do not live here.** If a pitfall is forever, propose moving it to
  `CLAUDE.md`; it stays here only while it is news.
- **Resolved items leave** (to the archive). No strike-through, no check marks.

## When it goes over 80 lines

1. Move story and resolved items to the archive.
2. Move detail (long lists, analyses, plan steps) to its own file and leave one line with a link.
3. Still over: there are too many open fronts. Tell the user and ask which stay in "Next
   steps"; the others go to a backlog file with a link.

## Archive

`history/<file-name>-YYYY-MM.md`, next to the document. Each handoff adds, at the top, a
block `## Archived on YYYY-MM-DD` with the old text unchanged. The archive is not read at
start, only on request. Never delete or summarise the archive. If the old text contains
secrets, do not copy them: replace with `[removed: secret]` and tell the user the value
should be rotated.
