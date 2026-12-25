---
name: skill-catalog
description: Keeps a personal catalogue of the skills on this machine (installed, archived, in other folders, from plugins) and recommends the right one for a task, with a searchable page that opens in the browser. Use when someone asks "which skill should I use for…", "what skills do I have", "what was that one called", "do I have too many skills", or wants a page or menu of their skills. Also use right after installing, creating, archiving or removing a skill, to keep the catalogue true.
---

# Skill catalog

People install skills and forget them. This keeps one short, plain-language entry per skill, answers "which one do I use?", and builds a page to browse them.

The catalogue is the user's data, so it lives outside this folder, in `~/.claude/skill-catalog/`:

- `catalog.json`: the entries
- `img/<id>.jpg`: optional picture of something really made with that skill
- `index.html`: the page, generated

The script is `catalog.py`, next to this file. It needs Python 3.8+ and nothing else. It only writes inside that folder: it never installs, moves or deletes a skill, and it makes no network requests.

## Recommend one

1. Read `catalog.json`. If it does not exist, offer to create it (next section).
2. Pick **one**. Add a second only if it serves a different case, and give the difference in one sentence.
3. Answer in three lines: its name, why it fits this task, and the sentence to say (`say`, with their subject filled in).
4. If they already gave the task and want it done, do not stop at the recommendation: use the skill.
5. If nothing fits, say so. Then look in the archive. Never invent a name.

If the entry is not `installed`, `plugin` or `builtin`:

- `folder`: read `SKILL.md` in the entry's `path` and work from that folder. It does not have to be installed.
- `wanted`: it is not on the machine. Say so and ask. Never install it without a yes, and read all of it first: a skill is instructions and code that will run with the user's permissions.

## Create the catalogue

1. Run `python3 catalog.py init`. It lists every installed skill with a draft entry and never overwrites an existing catalogue.
2. Drafts copy the skill's own description, which is written for the model. Rewrite each one for the person, in the language they speak to you:
   - `for`: one sentence, what it does for them. No jargon.
   - `say`: the sentence they would really type.
   - `when`: optional. When to pick this one over a similar one.
   - `tags`: words they would search with, including the ones they would get wrong.
3. Group the entries into five to nine sections named after what the person wants to do, not after the technology.
4. Add what the script cannot see: skills from plugins and built-in ones. Take them from the list of skills available in the session, and leave out the ones they will never call.
5. Run `python3 catalog.py build` and open the page.

## Keep it true

`python3 catalog.py check` compares the catalogue with the disk: new skills without an entry, entries whose skill is gone, duplicates, missing fields. It exits with 1 when something is off. Fix `catalog.json`, then `build`.

It also prints how many skills are installed and how many characters their descriptions take. Claude chooses a skill by its description, so a long list uses up room and makes similar skills compete. If they ask whether they have too many, look for pairs that do the same job and skills they do not recognise, and propose what to archive. Move nothing without a yes. To archive is to move the folder to `~/.claude/skills-archive/<date>/<id>`; to bring it back, move it to `~/.claude/skills/`.

## Entry format

```json
{
  "title": "My skills",
  "lang": "en",
  "sections": [["video", "Video", "All of them make video. What changes is the starting point."]],
  "examples": ["a video to launch the app"],
  "skills": [
    {
      "id": "html-video",
      "section": "video",
      "where": "installed",
      "for": "Turns an idea into a vertical video, drawn in code.",
      "when": "When you start from a story and have no footage.",
      "say": "Make me a 15-second video about…",
      "tags": "reel promo clip instagram launch",
      "since": "2026-01-31",
      "made": "Launch clip for a hiking app"
    }
  ]
}
```

`where` is one of `installed`, `folder` (needs `path`), `plugin`, `builtin`, `wanted`. `since` and `made` are optional; `made` is the caption of the picture. Use a picture only if it really came from that skill.

The page is in English. For another language, set `lang` and add `labels` with the strings to replace; the keys are in the `L` object of `template.html`.

## Sharing the page

`index.html` is one self-contained file. It names everything the person has installed and the captions they wrote, so read it for client names, private projects and money before it goes anywhere, and only publish it if they ask.
