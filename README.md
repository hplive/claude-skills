# claude-skills

Skills for [Claude Code](https://claude.com/claude-code). Each folder is one skill: a `SKILL.md` plus whatever scripts it needs.

## Skills

- **premium-feel** — give a native iOS (SwiftUI) or Android (Compose) app the feel of a finished product: motion on state changes and screen transitions, haptics tied to what just happened, and a Lottie animation for the few moments that deserve one. A scanner maps where the app moves, taps back and waits; the skill proposes a short list and applies it with shared timing, Reduce Motion support and no added delay. A second script checks a Lottie file for what fails on phones.

- **animation-styles** — one original character, one action, sixteen animation styles (clay, cel anime, pixel art, flat vector, ink comic, feature 3D, newspaper toon, low-poly, watercolour, toy bricks, neon, crayon, sand, needle felt, tin toy, rubber hose), with only the style changing. Draw it in code for free, starting from a runnable example where swapping one file swaps the character, or generate a matched prompt pack for any image and video model. Says what makes each style read, how it fails, and which looks code only approximates. The prompt script needs `python3`; making an mp4 uses html-video.

- **motion-templates** — five ready-made motion graphics formats filled from a short brief: a typographic statement, an app launch with a turning phone that shows your real screenshots or screen recordings, a product spot, a motion showreel and a personal intro. Vertical or horizontal, every cut on the beat, reading time computed from the words, synthesized soundtrack. A script checks the brief (missing fields, leftover placeholders, weak contrast, charts that would claim more than your numbers) and writes a project you can edit. Needs Node 18+; making the mp4 uses html-video from this repository.

- **chief-of-staff** — run your work like a small company instead of a pile of chats: a local folder with one desk per area of work, a queue of decisions that each arrive with options and one recommendation, and a short daily or weekly meeting where you only approve, reject or defer. What you decide is handed down to each desk, so the next session there starts from your answer. Plain Markdown files and one Python script; no server, nothing leaves the machine.

- **skill-catalog** — a personal catalogue of the skills you have, for when you install them and then forget them. Ask "which skill should I use for…?" and get one answer, or open a searchable page with a plain sentence for each skill and the words to say. A script drafts the catalogue from what is installed and tells you when it no longer matches the disk. One Python script; it never installs, moves or deletes a skill, and nothing leaves the machine.

- **handoff** — close a conversation with a short handoff document that is true today (where we are, what is decided, what is left, pitfalls), so the next one starts clean instead of dragging old, contradicting instructions. Archives the old state before rewriting it, surfaces rules that contradict each other (fixes only what you approve), checks for secrets, and asks before committing. Works with or without git, solo or shared. Triggers in English and Portuguese ("wrap up", "end of day", «faz a passagem», «até amanhã»). No dependencies.

- **kickoff** — start a conversation from that handoff document: sync without forcing, read the current state and project rules, see what colleagues did since last time, detect work waiting to be applied (migrations, unpushed work, pending deploys), and give a short briefing that ends by asking where to start. Read-only until you choose. Sister skill of handoff. No dependencies.

- **ig-human** — strips the machine fingerprint out of a draft (em dashes, AI slop words, invisible watermark characters) and scores it against a five-check detection panel. Two Python scripts, no external dependencies.

- **html-video** — vertical videos (Reels, Stories, promos) made from HTML: Chrome renders each frame, ffmpeg encodes it, and the soundtrack is synthesized in code. Includes the renderer, a small offline synthesizer, a runnable example and a storyboard-to-render workflow with the rules that mattered (hook on frame one, pace, safe zones, loudness, privacy). Needs Node 18+, Chrome and ffmpeg.

- **brand-logo-exploration** — explore, test and apply a logo: several genuinely different concepts, a small-size test sheet, an honest similarity check (with what is *not* verified marked as such), then application to the app icon, launch screen and watch complication. Includes a CoreGraphics template for exporting transparent PNGs from SVG geometry.

- **idea-crowd-sim** — stress-test an idea with a simulated crowd: a script deals varied personas that do not repeat each other, each answers blind, and a ledger counts every idea only once; they can also argue on two fake social networks. Then a report says who liked it, who hated it, why, and which angles nobody had thought of. A light take on the MiroFish/OASIS method with no extra service to pay, run with parallel subagents. For finding angles, not for deciding: the voices come from similar models. Needs Node for the card script, nothing to install.

- **remotion-motion-graphics** — motion graphics videos with [Remotion](https://www.remotion.dev) (React): rules against the generic AI-video look (easing, staggered entrances, layered backgrounds, grain), a copy-paste component library, design rules and a render-and-inspect verification loop. Not my work: copied unchanged from [haidrrrry/claude-remotion-skill](https://github.com/haidrrrry/claude-remotion-skill) (MIT, licence kept in the folder). Needs Node and Remotion.

## Install

Claude Code picks up any skill folder it finds in one of these places. No command needed.

Available in every project on the machine:

```bash
git clone https://github.com/hplive/claude-skills.git /tmp/claude-skills
mkdir -p ~/.claude/skills
cp -R /tmp/claude-skills/ig-human ~/.claude/skills/
cp -R /tmp/claude-skills/handoff ~/.claude/skills/
cp -R /tmp/claude-skills/kickoff ~/.claude/skills/
cp -R /tmp/claude-skills/chief-of-staff ~/.claude/skills/
cp -R /tmp/claude-skills/premium-feel ~/.claude/skills/
cp -R /tmp/claude-skills/skill-catalog ~/.claude/skills/
cp -R /tmp/claude-skills/animation-styles ~/.claude/skills/
cp -R /tmp/claude-skills/motion-templates ~/.claude/skills/   # also needs html-video, below
cp -R /tmp/claude-skills/brand-logo-exploration ~/.claude/skills/
cp -R /tmp/claude-skills/idea-crowd-sim ~/.claude/skills/
cp -R /tmp/claude-skills/remotion-motion-graphics ~/.claude/skills/
cp -R /tmp/claude-skills/html-video ~/.claude/skills/   # then: cd ~/.claude/skills/html-video/engine && npm install
```

Only in one project (and committed with it, so Claude Code on the web sees it too):

```bash
cp -R /tmp/claude-skills/ig-human <your-repo>/.claude/skills/
```

Then type `/ig-human` in a session, or just ask for a text to be humanized.

The ig-human, chief-of-staff, premium-feel, animation-styles and skill-catalog scripts need `python3`; html-video and motion-templates need Node 18+, Google Chrome and ffmpeg.
