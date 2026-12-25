// Soundtrack from the cue list in timeline.js: a quiet pulse on the beat, and a sound where something lands.
// HTML_VIDEO points at html-video/engine (new.mjs prints the command with it filled in).
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import "./timeline.js";
if (!process.env.HTML_VIDEO) throw new Error("set HTML_VIDEO=<path to html-video/engine>");
const { createSynth } = await import(pathToFileURL(join(process.env.HTML_VIDEO, "synth.mjs")).href);
const T = globalThis.TL, beat = 60 / T.bpm, last = T.scenes.at(-1).a;
const S = createSynth(T.duration, { seed: 11 });

const roots = [55, 55, 65.4, 49];                                      // one root per bar
for (let i = 0, t = 0; t < T.duration; i++, t += beat * 4) {
  const r = roots[i % 4], len = Math.min(beat * 4 + .3, T.duration - t);
  if (len > .5) S.pad(t, len, [r * 2, r * 3, r * 4], .07, .15, .35, 900);
}
for (let i = 0; i * beat < last; i++) {
  const t = i * beat;
  S.add(t, .3, (x) => Math.sin(S.TAU * (48 * x + 60 * (1 - Math.exp(-x * 30)) / 30)) * S.env(x, .003, .09), { gain: .55 });   // kick
  S.click(t + beat / 2, .07, 7000);                                                                                        // off-beat hat
}
const play = {
  hit: (t, v) => S.impact(t, .55 * v),
  whoosh: (t, v) => S.sweepNoise(Math.max(0, t - .12), .45, 500, 4200, .2 * v),
  tick: (t, v) => S.click(t, .12 * v, 2600),
  pop: (t, v) => S.blip(t, 320, 720, .12, .22 * v),
  bell: (t, v) => { S.bell(t, 880, .12 * v); S.bell(t + .1, 1318, .08 * v); },
};
for (const c of T.cues) play[c.kind](c.t, c.v);
S.finish(process.env.VIDEO_NAME || "soundtrack");
