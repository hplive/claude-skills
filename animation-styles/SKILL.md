---
name: animation-styles
description: >-
  Show one original character doing one action in several animation styles
  (clay, cel anime, pixel art, flat vector, ink comic, feature 3D, newspaper
  toon, low-poly, watercolour, toy bricks, neon, crayon, sand, needle felt, tin
  toy, rubber hose) so that only the style changes. Two routes: drawn in code
  (free, repeatable, runnable example) or a matched prompt pack for any image and
  video model. Use for "same character in different styles", an animation style
  comparison or reel, choosing a look for a mascot, app or explainer, or keeping
  a character consistent across styles.
---

# animation-styles

The format is an experiment with one variable. Character, action, setting, framing and timing stay fixed; the style changes. If two things change at once, the viewer sees ten different videos instead of ten versions of one.

## 1. Choose the route

| | Drawn in code | Video model |
|---|---|---|
| Cost | none | usually charged per image and clip |
| Character | simple shapes, built as a rig | anything you can describe |
| Consistency | exact, it is the same skeleton | must be checked still by still |
| Best for | mascots, icons, explainers, comparing looks | realistic clay, 3D, rich scenes |

Default to code when the character is simple or the user has not mentioned a generator. Offer the other route in one line; do not start paid jobs to find out.

## 2. Write the brief

Settle these before drawing or prompting. Propose answers yourself and ask only about what you cannot guess:

- **Character**: original, and recognisable as a silhouette.
- **Keep list**: 3 to 7 features that identify it *without the face*, such as a colour, a garment, a prop. Faces change most between styles; a mustard scarf does not.
- **Action**: one continuous movement that loops. Walking is the best test: it shows weight, cloth and timing.
- **Shot**: side view, full body, camera tracking. Same for all.
- **Styles**: two or three to choose a look, up to ten for a showcase. Pick ones that are far apart; clay next to felt looks like a mistake.

## 3a. Route: code

`example/` is a complete video of a fox courier in ten of the sixteen styles (`TL.order` picks them); `preview.jpg` shows all sixteen styles:

- `rig.js`: the character, the walk and the world, as coloured polygons. **Change this for a new character.**
- `styles.js`: sixteen skins that know nothing about the character.
- `timeline.js`: order and seconds per style. `scene.html`: draws the frame at time `t`.

Copy the folder next to the user's work, then:

```bash
open "scene.html?play"               # live loop in a browser
open "scene.html?play&style=ink"     # stay on one style
```

To get an mp4, use the renderer from the **html-video** skill in this same repository (Node 18+, Chrome, ffmpeg); the example already has the shape it expects:

```bash
node <html-video>/engine/render.mjs <folder> --stills    # one image per style, look at these first
node <html-video>/engine/render.mjs <folder>             # the video
```

There is no soundtrack in the example; html-video explains how to add one.

Read `references/styles.md` before changing or adding a style: it says what makes each one read, how it fails, and which looks code only approximates.

## 3b. Route: video model

```bash
python3 scripts/prompt_pack.py --init brief.json     # then edit it
python3 scripts/prompt_pack.py brief.json --out prompts.md
```

It writes a character-sheet prompt plus a still and a motion prompt per style, repeating the fixed part word for word. It stops on brand and studio names and on a keep list that is too short. It generates no images and contacts nothing.

Then follow `references/video-models.md`: sheet, stills, clips, in that order. **State the number of paid jobs and get a yes before the first one.**

## 4. Check it

Put one still per style side by side and look at the image, not the code or the prompt:

1. Can you tell it is the same character with the labels covered? Check the keep list feature by feature.
2. Is the figure at the same place and size in every still?
3. Does each style pass the "it has failed when" column in `references/styles.md`?
4. In motion: the planted foot does not slide, the walk does not restart at a cut, and stepped styles really step.

Report what fails. A style that does not work is better dropped than shown.

## Making it a reel

- First frame already shows the character walking and a style name. No intro.
- 1 to 1.5 s per style; under 1 s nobody can read the look. Strongest style second, not last: people leave before the end.
- Cut while the walk continues. That match is what makes people watch it again.
- Keep labels out of the top 250 px and bottom 340 px of a 1080x1920 frame.
- If a generator made it, say so where the platform asks for it.

## Rules

- Original characters only. No existing characters, no brand names, no "in the style of" a studio or living artist.
- Never spend credits without a yes for that number of jobs.
- Say which looks are approximations. Feature 3D in code is not 3D.
