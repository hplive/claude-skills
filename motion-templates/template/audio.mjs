// Soundtrack from the cue list in timeline.js. "sound" in the brief picks the character:
//   punchy  pulse on the beat, impacts and whooshes on the cuts
//   calm    slow chords and single soft notes, nothing percussive
//   none    no sound at all, for adding your own music afterwards
// HTML_VIDEO points at html-video/engine (new.mjs prints the command with it filled in).
import { rmSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import "./timeline.js";
if (!process.env.HTML_VIDEO) throw new Error("set HTML_VIDEO=<path to html-video/engine>");
const T = globalThis.TL, mode = globalThis.BRIEF.sound || "punchy", name = process.env.VIDEO_NAME || "soundtrack";
if (mode === "none") {   // drop a soundtrack left by an earlier render, or it would be reused
  rmSync(join(process.env.VIDEO_OUT || join(process.cwd(), "out"), `${name}.wav`), { force: true });
  process.exit(0);
}
const { createSynth } = await import(pathToFileURL(join(process.env.HTML_VIDEO, "synth.mjs")).href);
const beat = 60 / T.bpm, bar = beat * 4, last = T.scenes.at(-1).a, S = createSynth(T.duration, { seed: 11 });

function punchy() {
  const roots = [55, 55, 65.4, 49];                                    // one root per bar
  for (let i = 0, t = 0; t < T.duration; i++, t += bar) {
    const r = roots[i % 4], len = Math.min(bar + .3, T.duration - t);
    if (len > .5) S.pad(t, len, [r * 2, r * 3, r * 4], .07, .15, .35, 900);
  }
  for (let i = 0; i * beat < last; i++) {
    const t = i * beat;
    S.add(t, .3, (x) => Math.sin(S.TAU * (48 * x + 60 * (1 - Math.exp(-x * 30)) / 30)) * S.env(x, .003, .09), { gain: .55 });   // kick
    S.click(t + beat / 2, .07, 7000);                                                                                        // off-beat hat
  }
  return {
    hit: (t, v) => S.impact(t, .55 * v),
    whoosh: (t, v) => S.sweepNoise(Math.max(0, t - .12), .45, 500, 4200, .2 * v),
    tick: (t, v) => S.click(t, .12 * v, 2600),
    pop: (t, v) => S.blip(t, 320, 720, .12, .22 * v),
    bell: (t, v) => { S.bell(t, 880, .12 * v); S.bell(t + .1, 1318, .08 * v); },
  };
}
function calm() {
  const chords = [[130.8, 196, 329.6], [110, 164.8, 261.6], [87.3, 174.6, 261.6], [98, 146.8, 293.7]];   // C, Am, F, G, open voicings
  const pluck = (t, f, g, pan) => S.add(t, 2.4, (x) => (Math.sin(S.TAU * f * x) + .3 * Math.sin(S.TAU * 2 * f * x) * Math.exp(-x * 5) + .12 * Math.sin(S.TAU * 3 * f * x) * Math.exp(-x * 9)) * S.env(x, .006, .55), { gain: g, pan, rev: .4 });
  for (let i = 0, t = 0; t < T.duration - .5; i++, t += bar) {
    const c = chords[i % 4], len = Math.min(bar + .8, T.duration - t);
    S.pad(t, len, c, .1, Math.min(.7, len / 3), Math.min(.9, len / 3), 700);
    [0, 1, 2, 1].forEach((n, k) => { const at = t + k * beat; if (at < last + beat) pluck(at, c[n] * 2, k ? .1 : .15, (k - 1.5) * .25); });
  }
  const soft = (t, v) => pluck(t, 1046.5, .05 * v, .2);
  return { hit() {}, whoosh() {}, tick() {}, pop: soft, bell: (t, v) => { pluck(t, 523.3, .13 * v, -.15); pluck(t + .16, 784, .1 * v, .15); } };
}
const play = mode === "calm" ? calm() : punchy();
for (const c of T.cues) play[c.kind](c.t, c.v);
S.finish(name);
