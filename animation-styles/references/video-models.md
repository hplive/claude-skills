# The video-model route

Works with whatever image and video generator the user already has (a connector in the session, or a website they paste prompts into). Nothing here depends on one product, and models change quickly: read the current tool's own parameters instead of assuming them.

## Order of work

1. **Character sheet.** One image, plain background, front, side, back, three-quarter. Everything later refers to it. Stop and get a yes: an error here is repeated in every style.
2. **One still per style**, with the sheet as the reference image. Compare stills side by side before animating anything. A still usually costs far less than a clip, and most problems are already visible in it.
3. **One clip per approved still**, still as start frame, one continuous action, 3 to 5 seconds. The motion prompt describes movement only; describing the look again invites the model to redraw it.
4. **Cut to the same step of the walk.** Put clips on a timeline and trim so the same foot lands at each cut.

## Money

Every image and clip may be charged. Before the first one, say how many you are about to make (ten styles is 1 sheet, 10 stills and 10 clips, before any retry) and what the tool says they cost, and wait for a yes. If the price is not shown, say that. Start with **two** styles that are far apart, such as clay and ink: if the character survives both, the rest is likely to work. Never retry a paid job silently.

## Is it still the same character?

Go through the `keep` list on every still: each feature is there, or it is not. Features go missing in a predictable way:

- **Pixel and brick** lose small props. Make the prop bigger or a colour nothing else uses.
- **Feature 3D** drifts to a generic cute face. Repeat the marks that are not facial: garment, colour, prop.
- **Watercolour and ink** shift colours. Name the colour in plain words, twice if needed.
- **Any style** may change age or body proportions. State the height in heads ("about four heads tall").

If a feature fails twice, change the brief for all styles, not the prompt for one. Otherwise the set stops matching.

## Ownership

Describe techniques, not owners: "interlocking plastic toy bricks", not a brand; "hand-painted 2D animation", not a studio or a living artist. `prompt_pack.py` stops on common names, but its list is short and not legal advice. Do not use someone else's character, or a real person or child, without their permission.
