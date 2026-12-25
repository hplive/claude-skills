#!/usr/bin/env node
// Turn a brief (JSON) into a video project that the html-video renderer can render.
//
//   node new.mjs <brief.json> <project-dir>             create the project, or refresh its content and timing
//   node new.mjs <brief.json> <project-dir> --check     only validate and print the timing table
//   node new.mjs --init <format> <brief.json>           write a starter brief
//   options: --size vertical|horizontal   --engine <path to html-video/engine>
//
// Re-running rewrites timeline.js and assets/ only. scene.html, motion.js, scenes.js and audio.mjs are
// copied once and are then yours to change. Contacts nothing, needs no packages. Screen recordings are
// cut into frames with ffmpeg (FFMPEG=<path> if it is not on PATH).
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, rmSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve, basename, extname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(n); if (i < 0) return undefined; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const has = (n) => { const i = argv.indexOf(n); if (i < 0) return false; argv.splice(i, 1); return true; };
const die = (m) => { console.error("error: " + m); process.exit(1); };

const FORMATS = {
  statement: { need: ["name", "tagline", "phrases"], phrases: [3, 6] },
  launch: { need: ["name", "tagline", "phrases"], phrases: [2, 5] },
  product: { need: ["name", "tagline", "phrases", "product", "benefits", "words"], phrases: [3, 3] },
  showreel: { need: ["name", "role", "phrases", "words"], phrases: [1, 1] },
  intro: { need: ["name", "role", "phrases", "stats", "cta"], phrases: [1, 2] },
};
const ACTIONS = ["jump", "fall", "stretch", "squash", "spin", "shake", "grow", "shrink", "slide", "fade"];
const VIDEO = [".mp4", ".mov", ".m4v", ".webm"], SOUNDS = ["punchy", "calm", "none"];
const SIZES = { vertical: [1080, 1920], horizontal: [1920, 1080] };

const init = opt("--init");
if (init) {
  if (!FORMATS[init]) die(`unknown format "${init}". Formats: ${Object.keys(FORMATS).join(", ")}`);
  const out = argv[0] || die("say where to write the brief");
  if (existsSync(out)) die(`${out} already exists`);
  const b = JSON.parse(readFileSync(join(ROOT, "briefs", init + ".json"), "utf8"));
  // Starter briefs must not carry the sample's pictures into someone's project
  for (const k of ["logo", "photo", "product"]) if (b[k]) b[k] = "";
  if (b.screens) b.screens = [];
  writeFileSync(out, JSON.stringify(b, null, 2) + "\n");
  console.log(`${out} written. Replace every text and add your own logo and pictures.`);
  process.exit(0);
}

const engine = resolve(opt("--engine") || join(ROOT, "..", "html-video", "engine"));
const sizeArg = opt("--size"), checkOnly = has("--check");
const [briefPath, dir] = argv;
if (!briefPath || (!dir && !checkOnly)) die("usage: node new.mjs <brief.json> <project-dir> [--check] [--size vertical|horizontal]");
let B;
try { B = JSON.parse(readFileSync(briefPath, "utf8")); } catch (e) { die(`${briefPath}: ${e.message}`); }

// ---------- validate ----------
const errors = [], warns = [];
const F = FORMATS[B.format];
if (!F) die(`"format" must be one of: ${Object.keys(FORMATS).join(", ")}`);
const plain = (s) => String(s).replace(/\*/g, "");
const words = (s) => plain(s).trim().split(/\s+/).filter(Boolean).length;
for (const k of F.need) if (B[k] == null || B[k] === "" || (Array.isArray(B[k]) && !B[k].length)) errors.push(`"${k}" is missing (needed by ${B.format})`);
for (const k of ["phrases", "screens", "cards", "chips", "benefits", "words", "stats"]) if (B[k] != null && !Array.isArray(B[k])) errors.push(`"${k}" must be a list`);
if (errors.length) { errors.forEach((e) => console.error("error: " + e)); process.exit(1); }
const n = B.phrases.length;
if (n < F.phrases[0] || n > F.phrases[1]) errors.push(`${B.format} takes ${F.phrases[0] === F.phrases[1] ? F.phrases[0] : F.phrases.join(" to ")} phrases, got ${n}`);
B.phrases.forEach((p) => { if (words(p) > 7) warns.push(`long phrase (${words(p)} words): "${plain(p)}"`); });
if (B.format === "showreel") for (const w of B.words) if (!w.text || !ACTIONS.includes(w.action)) errors.push(`each showreel word needs "text" and an "action" from: ${ACTIONS.join(", ")}`);
if (B.format === "intro") {
  if (B.stats.length > 3) errors.push("intro takes at most 3 stats");
  for (const s of B.stats) if (typeof s.value !== "number" || !s.label) errors.push('each stat needs a numeric "value" and a "label"');
    else if (s.of != null && !(s.of > 0 && s.value <= s.of)) errors.push(`stat "${s.label}": "of" must be the whole that ${s.value} is part of`);
    else if (s.series && (!Array.isArray(s.series) || s.series.some((x) => typeof x !== "number" || x < 0))) errors.push(`stat "${s.label}": "series" must be a list of numbers`);
}
if (B.format === "product" && B.benefits.length > 4) errors.push("product takes at most 4 benefits");
(function scan(v, path) {
  if (typeof v === "string" && /\[[^\]]*\]|lorem ipsum/i.test(v)) errors.push(`placeholder left in ${path}: "${v}"`);
  else if (v && typeof v === "object") for (const k in v) scan(v[k], path ? path + "." + k : k);
})(B, "");
const hex = /^#[0-9a-f]{6}$/i;
const theme = { bg: "#101010", ink: "#F6F4EE", accent: "#FF6A3D", ...(B.theme || {}) };
for (const k of ["bg", "ink", "accent"]) if (!hex.test(theme[k])) errors.push(`theme.${k} must look like #RRGGBB`);
if (!errors.length) {
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  if (ratio(theme.bg, theme.ink) < 7) warns.push(`text contrast is low (${ratio(theme.bg, theme.ink).toFixed(1)}:1); aim for 7:1, people watch outdoors`);
  if (ratio(theme.bg, theme.accent) < 3) warns.push(`the accent barely shows on the background (${ratio(theme.bg, theme.accent).toFixed(1)}:1)`);
  theme.onAccent = ratio(theme.accent, theme.bg) >= ratio(theme.accent, theme.ink) ? theme.bg : theme.ink;
}
const size = sizeArg || B.size || "vertical";
if (!SIZES[size]) errors.push(`size must be ${Object.keys(SIZES).join(" or ")}`);

// assets: copied next to the scene, so the project folder can be moved
const base = dirname(resolve(briefPath)), copies = [];
const asset = (p, what) => {
  if (!p) return "";
  const src = resolve(base, p);
  if (!existsSync(src)) { errors.push(`${what} not found: ${src}`); return ""; }
  if (![".png", ".jpg", ".jpeg", ".webp", ".svg", ".ttf", ".otf", ".woff2"].includes(extname(src).toLowerCase())) { errors.push(`${what}: unsupported file type ${basename(src)}`); return ""; }
  const name = `${what.replace(/\W+/g, "-")}${extname(src).toLowerCase()}`;
  copies.push([src, name]); return "assets/" + name;
};
const C = { ...B, theme, size };
C.logo = asset(B.logo, "logo"); C.photo = asset(B.photo, "photo"); C.product = asset(B.product, "product");
// A screen is a picture, a recording, or { file, start, speed } for part of a recording
const clips = [];
C.screens = (B.screens || []).map((s, i) => {
  const o = typeof s === "string" ? { file: s } : s || {}, what = `screen ${i + 1}`;
  if (!VIDEO.includes(extname(o.file || "").toLowerCase())) return asset(o.file, what);
  const src = resolve(base, o.file), start = o.start ?? 0, speed = o.speed ?? 1;
  if (!existsSync(src)) { errors.push(`${what} not found: ${src}`); return ""; }
  if (!(start >= 0) || !(speed > 0 && speed <= 8)) { errors.push(`${what}: "start" is in seconds from 0, "speed" from above 0 to 8`); return ""; }
  const clip = { dir: `assets/clip-${i + 1}`, frames: 0, fps: 30, speed }; clips.push({ i, what, src, start, clip }); return clip;
});
C.glow = B.glow !== false; C.sound = B.sound || "punchy";
if (!SOUNDS.includes(C.sound)) errors.push(`sound must be one of: ${SOUNDS.join(", ")}`);
if (!["launch", "statement"].includes(B.format) && B.screens?.length) warns.push(`${B.format} does not show "screens"`);
if (B.font) C.font = { ...B.font, file: asset(B.font.file, "font") };
if (B.format === "launch" && C.screens.length < n) warns.push(`${n - C.screens.length} phrase(s) without a screenshot: a wireframe is drawn. Use real screenshots before you publish`);
if (B.format === "intro" && !C.photo) warns.push("no photo: initials are used instead");
const LABELS = { showreel: ["bounce", "linear", "eased", "chain", "dial"], intro: ["hello"] }[B.format] || [];
const unset = LABELS.filter((k) => !B.labels?.[k]);
if (unset.length) warns.push(`labels not set, the English defaults will show on screen: ${unset.join(", ")}`);
if (errors.length) { errors.forEach((e) => console.error("error: " + e)); process.exit(1); }

// ---------- timing: every cut lands on a beat, every phrase stays long enough to read ----------
const bpm = B.bpm || 120, beat = 60 / bpm;
const snap = (s) => Math.ceil(s / beat - 1e-6) * beat;
const read = (...t) => snap(Math.max(1.5, .9 + .34 * t.reduce((s, x) => s + words(x || ""), 0)));
const scenes = [], cues = [];
let now = 0;
const cue = (t, kind, v = 1) => cues.push({ t: +t.toFixed(3), kind, v });
function scene(kind, dur, { into = "wipe", tr = .4, ...data } = {}) {
  const first = !scenes.length, a = now;
  scenes.push({ kind, a, dur, into: first ? "cut" : into, tr: first ? 0 : tr, data });
  if (!first) cue(a, into === "iris" ? "hit" : "whoosh");
  now += dur; return a;
}
const END = snap(3.4);
const P = B.phrases;

({
  statement() {
    P.forEach((p, i) => {
      const a = scene("phrase", read(p), { into: ["wipe", "push", "iris"][i % 3], text: p, first: !i, invert: (n - i) % 2, place: i % 3, screen: C.screens[i] });
      if (i) for (let k = 0; k < words(p); k++) cue(a + .15 + k * .11, "tick", .6);
    });
    const a = scene("end", END + beat * 2, { into: "wipe", chips: B.chips || P.flatMap((p) => plain(p).replace(/[.,!?]/g, "").split(" ").filter((w) => w.length > 3)).slice(0, 9) });
    cue(a + 1.1, "hit", 1.2); cue(a + 1.5, "bell");
  },
  launch() {
    const beats = P.map((p, i) => ({ text: p, dur: snap(read(p) + .6), card: (B.cards || [])[i] || "" }));
    let t = 0; beats.forEach((b, i) => { b.at = t; if (i) cue(now + t, "whoosh"); if (b.card) cue(now + t + 1.0, "pop"); t += b.dur; });
    scene("phones", t, { beats });
    const f = scene("fan", snap(2), { into: "push" }); cue(f + .5, "pop", 1.2);
    const a = scene("end", END, { into: "iris" }); cue(a + .5, "bell");
  },
  product() {
    const b = scene("burst", snap(read(P[0]) + .7), { text: P[0] }); cue(b + .5, "hit", 1.2);
    scene("macro", read(P[1]), { into: "push", text: P[1] });
    const t = scene("turn", snap(1.6 + B.benefits.length * .8), { into: "wipe", text: P[2] });
    B.benefits.forEach((_, i) => cue(t + .8 + i * .5, "pop"));
    const s = scene("slam", snap(B.words.length * beat * 2), { into: "cut", tr: 0, step: beat * 2 });
    B.words.forEach((_, i) => cue(s + i * beat * 2, "hit"));
    const a = scene("end", END, { into: "iris" }); cue(a + .5, "bell");
  },
  showreel() {
    const b = scene("bounce", snap(4.4), { text: P[0] });
    [.6, 1.3, 1.95].forEach((t) => cue(b + t, "pop"));
    B.words.forEach((w, i) => { const a = scene("act", snap(1.5), { into: "cut", tr: 0, ...w, invert: (B.words.length - 1 - i) % 2 }); cue(a + .3, "hit", .7); });
    scene("easing", snap(3), { into: "wipe" });
    scene("chain", snap(2.5), { into: "push" });
    const d = scene("dial", snap(2.5), { into: "wipe" }); cue(d + 1.25, "hit");
    const a = scene("end", END, { into: "iris" }); cue(a + .5, "bell");
  },
  intro() {
    const h = scene("hello", snap(3.2)); cue(h + 1.1, "pop"); 
    scene("portrait", snap(read(P[0]) + .6), { into: "iris", text: P[0] });
    B.stats.forEach((s, i) => { const a = scene("stat", snap(2.4), { into: ["wipe", "push"][i % 2], ...s, invert: (B.stats.length - i) % 2 }); for (let k = 0; k < 10; k++) cue(a + .3 + k * .1, "tick", .5); cue(a + 1.35, "pop"); });
    const a = scene("cta", END + beat, { into: "iris", text: P[1] || "" }); cue(a + 2, "tick", 2); cue(a + 2.1, "bell");
  },
})[B.format]();

const duration = +now.toFixed(3);
scenes.forEach((s, i) => { s.a = +s.a.toFixed(3); s.b = +(scenes[i + 1] ? scenes[i + 1].a + scenes[i + 1].tr : now).toFixed(3); });
if (duration > 35) warns.push(`${duration} s is long for this kind of video; cut a phrase`);
const mid = (s) => +(s.a + Math.min(s.dur * .72, s.dur - .1)).toFixed(2);
const stills = [0, ...scenes.flatMap((s) => s.kind === "phones" ? s.data.beats.map((b) => +(s.a + b.at + b.dur * .7).toFixed(2)) : [mid(s)]), +(duration - .05).toFixed(2)];
const sheet = Array.from({ length: 6 }, (_, i) => stills[Math.round(i * (stills.length - 1) / 5)]);
const [width, height] = SIZES[size];
const TL = { duration, fps: 30, width, height, bpm, scenes, cues: cues.sort((a, b) => a.t - b.t), stills, sheet };

console.log(`${B.format}, ${size} ${width}x${height}, ${duration} s, ${bpm} bpm`);
for (const s of scenes) console.log(`  ${s.a.toFixed(1).padStart(5)}  ${s.kind.padEnd(9)} ${s.dur.toFixed(1)} s  ${plain(s.data.text || s.data.label || (s.data.beats || []).map((b) => b.text).join(" / ") || "")}`);
warns.forEach((w) => console.warn("warning: " + w));
if (checkOnly) process.exit(0);

// ---------- write ----------
const D = resolve(dir), mine = join(D, "timeline.js");
if (existsSync(D) && !existsSync(mine) && existsSync(join(D, "scene.html"))) die(`${D} holds another scene; choose a new folder`);
mkdirSync(join(D, "assets"), { recursive: true });
for (const [src, name] of copies) copyFileSync(src, join(D, "assets", name));
// Recordings become numbered frames, only as many as the phrase is on screen, so rendering stays exact
for (const { i, what, src, start, clip } of clips) {
  const out = join(D, clip.dir), s = B.format === "launch" ? scenes[0].data.beats[i] : scenes[i];
  rmSync(out, { recursive: true, force: true });
  if (!s) continue;
  mkdirSync(out, { recursive: true });
  const need = (s.dur + .5) * clip.speed;
  const r = spawnSync(process.env.FFMPEG || "ffmpeg", ["-y", "-loglevel", "error", "-ss", String(start), "-t", String(need), "-i", src, "-an", "-vf", `fps=${clip.fps},scale='min(720,iw)':-2:out_range=pc,format=yuvj420p`, "-q:v", "3", join(out, "%04d.jpg")], { encoding: "utf8" });
  if (r.error) die(`${what} is a recording and needs ffmpeg: ${r.error.message}`);
  clip.frames = readdirSync(out).filter((f) => f.endsWith(".jpg")).length;
  if (r.status !== 0 || !clip.frames) die(`${what}: could not read frames from ${start} s of ${basename(src)}; is it shorter than that?\n${r.stderr.trim().split("\n")[0]}`);
  const secs = clip.frames / clip.fps / clip.speed;
  if (secs < s.dur - .3) console.warn(`warning: ${what} lasts ${secs.toFixed(1)} s and its phrase ${s.dur.toFixed(1)} s: the last frame is held`);
}
for (const f of ["scene.html", "motion.js", "scenes.js", "audio.mjs"]) if (!existsSync(join(D, f))) copyFileSync(join(ROOT, "template", f), join(D, f));
writeFileSync(mine, `// Written by new.mjs from ${basename(briefPath)}. Edit the brief and run it again, not this file.\nglobalThis.BRIEF = ${JSON.stringify(C, null, 2)};\nglobalThis.TL = ${JSON.stringify(TL, null, 2)};\n`);
const q = (s) => (/[^\w\/.:-]/.test(s) ? `"${s}"` : s);
console.log(`\nproject: ${D}`);
if (existsSync(join(engine, "render.mjs"))) {
  console.log(`stills:  HTML_VIDEO=${q(engine)} node ${q(join(engine, "render.mjs"))} ${q(D)} --stills`);
  console.log(`video:   HTML_VIDEO=${q(engine)} node ${q(join(engine, "render.mjs"))} ${q(D)} --audio`);
} else console.log("html-video was not found next to this skill: install it, or pass --engine <path to html-video/engine>");
