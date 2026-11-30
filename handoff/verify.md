# Verify the handoff before closing

Run all of it. What fails gets fixed in the document (or moved to "To confirm"), not ignored.

## Truth

- [ ] Every line of "Where we are" was checked this session against the source (code, git,
      command output, the real environment). Anything that came only from an automatic
      summary or an old file was reconfirmed or sits under "To confirm".
- [ ] Branch and commit in the header match `git rev-parse --abbrev-ref HEAD` and
      `git rev-parse --short HEAD` (or it says "no git").
- [ ] "In progress" matches `git status --short`, `git stash list` and `git log @{u}..`:
      no changed file is left unmentioned.
- [ ] Test and build status is written as it is (passes, fails where, not run), not as hoped.
- [ ] Nothing in the document contradicts `CLAUDE.md` or the start command; if it does, it
      is in the contradiction list shown to the user.

## Form

- [ ] 80 lines or fewer (`wc -l <file>`; in PowerShell `(Get-Content <file>).Count`).
- [ ] All template sections present, in order; empty ones say "nothing".
- [ ] Every link and path mentioned exists (open or list each one).
- [ ] Absolute dates: no "yesterday", "tomorrow", "today", "recently", "soon" (in any language).
- [ ] No story ("we did", "then we changed"), no struck-through or resolved items.
- [ ] Nothing that the code or `git log` already says.
- [ ] Written in the language of the project or user.

## Safety

- [ ] Search for secrets in the document, the new archive block and the note to colleagues,
      for example:
      `grep -nEi "passw|senha|secret|token|api[_-]?key|bearer|-----BEGIN|://[^ /]+:[^ @]+@" <files>`
      Every hit is a variable name or a reference, never a value.
- [ ] No emails, phone numbers or customer data that are not indispensable.
- [ ] With git: `git status --short` shows no secret files (`.env*`, credentials) about to
      be committed.

## Usefulness

- [ ] Stranger test: can someone who was not in this conversation start the first "Next
      step" with this document alone, without asking anything? Does it have verb, object,
      place and owner?
- [ ] Every open decision says who decides.
- [ ] Handoff to another machine, cloud or person: everything is on the remote (`git status`
      clean, or what stayed out is listed) and "For whoever picks this up" says what to recreate.

## Nothing lost

- [ ] The archive exists and holds the full previous text (compare the line count of the
      original, taken before rewriting, with the archived block).
- [ ] User decisions and requests made in this conversation and not yet done are under "Next
      steps" or "Open".
- [ ] The focus note passed as an argument, if any, is in the document.
- [ ] The project's start points to this document (start command, `kickoff`, or a line in
      `CLAUDE.md`); if not, the start sentence given to the user names the path.
