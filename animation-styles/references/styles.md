# The sixteen styles, by what makes them read

A style is three decisions: **surface** (how a shape is filled), **line** (whether there is one, and what it does) and **cadence** (how often the drawing changes). Cadence is the one people forget. A clay figure moving at a smooth 24 or 60 fps looks like a clay texture on a 3D model.

"Step" is the number of poses per second. The recipes are what `example/styles.js` does; the prompt wording for video models is in `scripts/styles.json`.

| Style | Surface | Line | Step | It has failed when |
|---|---|---|---|---|
| Soft Clay | radial shading, contact shadow, thumb marks redrawn each pose | none | 12 | surfaces are glossy or motion is smooth |
| Cel Anime | flat colour plus **one** hard shadow, same light side everywhere | thin, dark, even | 12 | there is a soft gradient on the character |
| Pixel Quest | fixed palette, one pixel grid for everything | none, or exactly one pixel | 8 | two pixel sizes in one frame, or blurred edges |
| Clean Vector | one solid colour per shape | none | every frame | someone added grain or gradients "to improve it" |
| Ink Comic | few flat inks, halftone dots fixed to the page | swells on the shadow side | 12 | the line has the same width all round |
| Feature 3D | soft shading, warm key, rim light, blurred background | none | every frame | everything shines equally |
| Sunday Toon | flat, pale background | thick, even, "boils" over 3 drawings | 12 | the line is thin or perfectly still |
| Polygon Pop | flat triangles lit by the way they face | none | every frame | facets reshuffle from frame to frame |
| Watercolor Tale | transparent washes, darker edge, paper left showing | none, only the pigment edge | 8 | washes overlap into mud |
| Brick Town | rows of studded bricks, glossy rigid parts | none | 12 | a limb bends, or a brand name appears on a stud |
| Neon Lines | black; a part only hides what is behind it | the line is the picture: glow, plus a thin white core | every frame | shapes are filled, or everything glows equally |
| Crayon Drawing | wax strokes in one direction per shape, paper showing | loose, doubled | 8 | the fill is even |
| Sand Animation | one material, darker where there is more of it | gaps, not lines | 8 | a second colour appears |
| Needle Felt | soft shading under thousands of short fibres | none; fibres cross every edge | 12 | an edge is clean |
| Tin Toy | hard metal reflections, seams, rivets | thin, printed | 10 | anything bends |
| Rubber Hose | black, white and grey, film dirt on top | thick, even; limbs are one black curve | 12 | a knee or elbow has a corner |

**Sand, neon and rubber hose drop colour** from the keep list, wholly or partly. The character must then be recognisable by silhouette alone, so put them in a set only if it passes that test.

## What code can and cannot do

Drawn in Canvas 2D, these are convincing: vector, sunday, cel, ink, pixel, low-poly, brick, neon, crayon, sand, tin, rubber hose. Clay, felt and watercolour read clearly as the style but not as a photograph of the material. **Feature 3D in code is an impression only**: soft shading and a rim light, no real geometry, light or fur. Say so, and use a video model or a 3D package when that look is the point.

## Mistakes already made once, so you can skip them

- **Pixel art looked blurred.** Shapes were drawn straight at low resolution, so edges were averaged. Draw at full size, take one sample per cell, then snap to the palette.
- **Watercolour went brown.** Every wash multiplied over the one behind it. Lift the paper (paint paper white) under each shape first, then wash.
- **Feet slid on the brick and low-poly ground.** The pattern stood still while the world scrolled. Anything with a pattern must move it by the part's `scroll`.
- **Halftone swallowed the sky.** Dots need a clear light direction and mostly empty light areas.
- **Black corners.** Background shapes must extend past the frame before they are smoothed or wobbled.
- **Sand showed stripes.** Noise read from a table in order repeats visibly; scramble the index.
- **Wobble became noise.** Seed it by part and by drawing number, never by time or `Math.random()`, or it flickers and two renders differ.

## Replacing the character

Rewrite `character(t)` in `example/rig.js` with `ellipse`, `capsule` (limbs), `tube` (tails, scarves, hair) and `poly`, back to front. The styles use the hints on each part, not its meaning, with two optional exceptions: a part called `eye` gets a highlight or a cartoon eye, and `nose` a highlight in Feature 3D. Give every other part any unique id. Mark the two or three largest parts `big`, thin overlays `detail`, and dark dots such as eyes `flat`. Keep the feet on `foot()` and `knee()`, or they will slide.

## Adding a style

Add an entry to `S` in `example/styles.js` with `label`, `step` and `draw(g, scene, k)`, and add its name to `ORDER` in `timeline.js`. `scene.world` and `scene.actor` are lists of closed polygons with a colour and a few hints (`limb`, `small`, `flat`, `detail`, `back`, `far`, `tree`, `stone`, `chain`, `scroll`). `k` is the drawing number: use it to seed anything that changes between drawings. For prompts, add the same key to `scripts/styles.json`.
