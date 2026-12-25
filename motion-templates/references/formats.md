# Brief fields

## All formats

| Field | Meaning |
|---|---|
| `format` | `statement`, `launch`, `product`, `showreel`, `intro` |
| `size` | `vertical` (1080x1920, default) or `horizontal` (1920x1080) |
| `name`, `tagline` | end card. `showreel` and `intro` use `role` instead of `tagline` |
| `link` | optional line under the tagline |
| `logo` | SVG or PNG, square, transparent or with its own background. Without it, the first letter of the name |
| `theme` | `bg`, `ink` (text), `accent`, as `#RRGGBB`. Scenes alternate between them, so the accent must work both behind text and as a detail |
| `font` | `{ "family": "Name", "file": "font.ttf", "weight": 800 }`. Without `file`, the family must be installed. Check that the licence allows video |
| `bpm` | 120 by default |
| `sound` | `punchy` (default: pulse, impacts), `calm` (slow chords, nothing percussive) or `none` |
| `glow` | `false` removes the light behind the phone and the ring around the logo |
| `phrases` | `*stars*` mark the accent word. On inverted or accent-coloured scenes the mark has no effect |

## Screens: pictures or recordings

Each entry of `screens` is one of:

```json
"home.png"
"map.mov"
{ "file": "map.mov", "start": 12.5, "speed": 1.5 }
```

- Recordings can be `.mp4`, `.mov`, `.m4v` or `.webm` and need ffmpeg. `new.mjs` cuts out only the seconds in which the phrase is on screen, so the original can be long.
- `start` is in seconds. `speed` 1 is real time.
- If the recording is shorter than the phrase, its last frame is held, and the script says so.
- Trim out personal data before using a recording: every frame of it can be paused.

## statement

Phrases fill the frame one by one, alternating dark and light. At the end short words fly in and become the logo.

- `screens`: optional, one picture or recording per phrase, shown below or beside it.
- `chips`: up to about 10 short words for the ending. By default, the longer words of the phrases.

## launch

One phone stays in view the whole time. It turns between phrases and comes back with the next screen.

- `screens`: one portrait screenshot or recording per phrase, same order. A recording starts when the phone has turned to face the viewer. Crop from the top is automatic.
- `cards`: optional, one very short text per phrase (1 to 3 words) that pops out of the phone. `""` skips one. Use it for something the screen already says, enlarged.

## product

A dot floods the frame, a close-up, one full turn with benefits around it, words cut hard on the beat, end card.

- `product`: cut-out with transparent background, square, front view, 1200 px or more.
- `phrases`: exactly 3, for the flood, the close-up and the turn.
- `benefits`: 1 to 4, up to 4 words each.
- `words`: 2 to 4 single words. An odd count alternates best.

## showreel

A ball bounces along the opening line and becomes its full stop. Then words that act out their meaning, two easing curves, a chain with follow-through and a dial with anticipation.

- `words`: `{ "text": "Jump", "action": "jump" }`. Actions: `jump`, `fall`, `stretch`, `squash`, `spin`, `shake`, `grow`, `shrink`, `slide`, `fade`. The text is free, so it works in any language.
- `labels`: `bounce`, `linear`, `eased`, `chain`, `dial`.

## intro

A line becomes the label with the role, a portrait with turning text, one scene per number, a button being pressed.

- `photo`: square, face centred. Without it, initials. Use only the person's own photo, with their agreement.
- `phrases`: the first goes with the portrait, the optional second above the button.
- `stats`: up to 3 of `{ "value": 12, "label": "apps shipped" }`, with optional `prefix`, `suffix`, `decimals`.
  - `"of": 50` draws a ring filled to value / of.
  - `"series": [3, 8, 14]` draws bars from those real values.
  - a whole number from 1 to 36 draws that many dots.
  - anything else stays a number, with no chart suggesting something the data does not say.
- `cta`: button text. `locale`: number format, such as `pt-PT`.
- `labels`: `hello` (default "Hi, I'm"), `ring` (text around the portrait, default the role).
