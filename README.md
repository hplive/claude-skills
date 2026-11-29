# claude-skills

Skills for [Claude Code](https://claude.com/claude-code). Each folder is one skill: a `SKILL.md` plus whatever scripts it needs.

## Skills

- **ig-human** — strips the machine fingerprint out of a draft (em dashes, AI slop words, invisible watermark characters) and scores it against a five-check detection panel. Two Python scripts, no external dependencies.

- **html-video** — vertical videos (Reels, Stories, promos) made from HTML: Chrome renders each frame, ffmpeg encodes it, and the soundtrack is synthesized in code. Includes the renderer, a small offline synthesizer, a runnable example and a storyboard-to-render workflow with the rules that mattered (hook on frame one, pace, safe zones, loudness, privacy). Needs Node 18+, Chrome and ffmpeg.

- **brand-logo-exploration** — explore, test and apply a logo: several genuinely different concepts, a small-size test sheet, an honest similarity check (with what is *not* verified marked as such), then application to the app icon, launch screen and watch complication. Includes a CoreGraphics template for exporting transparent PNGs from SVG geometry.

- **idea-crowd-sim** — stress-test an idea with a simulated crowd: dozens of varied personas argue about it on two fake social networks (a long thread and short posts), then a report says who liked it, who hated it, why, and which angles nobody had thought of. A light, no-extra-cost take on the MiroFish/OASIS method, run with parallel subagents. For finding angles, not for deciding: every voice is the same model. No dependencies.

- **remotion-motion-graphics** — motion graphics videos with [Remotion](https://www.remotion.dev) (React): rules against the generic AI-video look (easing, staggered entrances, layered backgrounds, grain), a copy-paste component library, design rules and a render-and-inspect verification loop. Not my work: copied unchanged from [haidrrrry/claude-remotion-skill](https://github.com/haidrrrry/claude-remotion-skill) (MIT, licence kept in the folder). Needs Node and Remotion.

## Install

Claude Code picks up any skill folder it finds in one of these places. No command needed.

Available in every project on the machine:

```bash
git clone https://github.com/hplive/claude-skills.git /tmp/claude-skills
mkdir -p ~/.claude/skills
cp -R /tmp/claude-skills/ig-human ~/.claude/skills/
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

The ig-human scripts need `python3`; html-video needs Node 18+, Google Chrome and ffmpeg.
