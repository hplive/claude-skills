---
name: motion-templates
description: >-
  Ready-made motion graphics formats filled from a short brief: a typographic
  brand statement, an app launch with a turning 3D phone, a product spot, a
  motion showreel and a personal intro. Vertical or horizontal, timed to the
  beat, with a synthesized soundtrack, rendered to mp4 through html-video. Use
  for "make a promo/launch video for my app", "a motion graphic with these
  phrases", "product commercial", "intro video about me", "showreel", or when
  someone pastes a motion graphics prompt and wants the finished video.
---

# motion-templates

Asking a model for "a 30 s motion video in HTML" gives a different result every time, usually a web page that nobody can post. Here the motion is already designed and checked. The work left is the part that matters: what the video says.

`preview.jpg` shows the five formats.

| Format | Use it for | Phrases | Also needs |
|---|---|---|---|
| `statement` | a brand or idea with nothing to show yet; type only | 3 to 6 | name, tagline |
| `launch` | an app, with its real screens | 2 to 5 | name, tagline, screenshots or screen recordings |
| `product` | one physical object | 3 | name, tagline, cut-out picture, 1 to 4 benefits, 2 to 4 words |
| `showreel` | a motion designer, or teaching animation | 1 | name, role, 2 to 5 words with an action |
| `intro` | a person | 1 or 2 | name, role, up to 3 numbers, button text |

None fits? Use **html-video** directly and design the scenes. For a character in different looks, use **animation-styles**.

## 1. Write the words first

Pick the format, then draft every on-screen text and show it to the user as a short list before building. This is where the video is won or lost.

- Six words or fewer per phrase. One idea each.
- Read the phrases in a row without the pictures: they should tell one small story, not list features.
- The first phrase is on screen at frame 0. Make it something the viewer recognises, not the product name.
- Mark one key word per phrase with `*stars*` to give it the accent colour.
- Write in the audience's language, `labels` included (`references/formats.md`).
- **Only what is true today.** Never invent a number, a benefit, a review or a screen to fill a slot. If a fact is missing, ask, or drop the slot.

## 2. Brief to project

```bash
node scripts/new.mjs --init launch brief.json          # starter brief; replace all of it
node scripts/new.mjs brief.json my-video --check       # validate, print the timing
node scripts/new.mjs brief.json my-video               # write the project folder
```

`--size horizontal` gives 1920x1080 from the same brief. Picture paths are relative to the brief. All fields are in `references/formats.md`.

For an app, prefer short screen recordings to screenshots: a map that moves or a notice that appears shows more than any phrase. Start each one just before the thing that matters (`start`), and match the phrase to what happens in it.

Match the brand before the first render. Many guides ask for a single text colour (no `*stars*`), no glow (`"glow": false`) or a quieter film (`"sound": "calm"`, `"bpm": 90`).

The script stops on missing fields, leftover `[PLACEHOLDERS]`, missing files and impossible numbers. It warns about long phrases, weak contrast, missing screenshots and labels left in English. Fix the warnings or tell the user about them.

Timing is computed: each phrase gets the time it takes to read, rounded up so that every cut lands on a beat. To make a video shorter, cut words, not seconds.

## 3. Look, then render

`new.mjs` prints the two commands with the paths filled in. They use html-video, from this same repository (Node 18+, Chrome, ffmpeg, and `npm install` once in its `engine/`).

```bash
open "my-video/scene.html?play"                                             # live loop, silent
HTML_VIDEO=<engine> node <engine>/render.mjs my-video --stills              # one image per scene
HTML_VIDEO=<engine> node <engine>/render.mjs my-video --audio               # the mp4
```

Look at the stills before rendering, as images:

1. Is any text covered, cut, or much smaller than its neighbours? A tiny line means one word is too long: change the word.
2. Vertical: is the text clear of the top 250 px and bottom 340 px? Check with `scene.html?guides`.
3. Do screenshots and recordings show real names, numbers or messages? Mask them.
4. Do the phone screens match the phrase beside them?

After the render, look at the contact sheet and say plainly that the sound has not been heard by anyone until the user listens.

## 4. Change it

- Words, colours, pictures: edit the brief, run `new.mjs` again. It rewrites `timeline.js` and copies pictures again; it does not touch the other files.
- Motion: edit `scenes.js` in the project. Each scene is one function that returns `draw(t)`. Keep it a pure function of `t`: no CSS animation, timers, `<video>` elements or randomness, or frames stop being repeatable. For a recording inside your own scene use `view(parent, clip, css)`, as `phone` does.
- Tempo: `"bpm"` in the brief, 90 calmer, 128 more urgent. Own music: `"sound": "none"`, then add the track to the mp4; only music the user has the rights to.
- A project made by an older version of this skill keeps its own `scenes.js` and `motion.js`. To get new features, make a new project folder from the same brief.

## Rules

- Real screenshots or recordings in anything published. The wireframe screens are for planning.
- Charts draw only what the brief states. Do not add `of` or `series` values you were not given.
- No third-party logos, app names, device brands or people without permission.
- The turning product is a picture given thickness, not a 3D model. It suits flat, front-facing objects; for a bottle or a shoe say so and suggest real footage or a 3D render.
