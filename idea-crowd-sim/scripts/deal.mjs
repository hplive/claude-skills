#!/usr/bin/env node
// Deals persona cards that do not repeat each other. No dependencies.
// Usage: node deal.mjs [--n 12] [--seed 1] [--axes axes.json] [--avoid old-cards.json] [--out cards.json]
// axes.json may replace or add axes: { "age": ["13-17", ...], "plays_with": [...] }. Values are spread evenly, so every value is used before any comes back.
import { readFileSync, writeFileSync } from 'node:fs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const n = +arg('n', 12), seed = +arg('seed', 1), out = arg('out', null);
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const AXES = {
  age: ['13-17', '18-24', '25-34', '35-44', '45-59', '60+'],
  country: ['Portugal', 'Brazil', 'Spain', 'Mexico', 'United Kingdom', 'India', 'United States', 'Germany', 'Nigeria', 'Japan', 'Poland', 'Indonesia'],
  money: ['never pays for anything digital', 'pays once, hates subscriptions', 'several subscriptions, forgets to cancel', 'spent too much once and regrets it', 'pays when friends pay', 'pays to support small makers', 'someone else controls the money'],
  constraint: ['old or slow device', 'poor or costly connection', 'five minutes at a time', 'limited sight, hearing or hand movement', 'shares the device', 'no patience for accounts or sign-up', 'none, top equipment'],
  burned_by: ['a product that shut down after they paid', 'a price that went up', 'a data leak', 'being shamed or cheated by other users', 'a child spending money', 'hype that turned out empty', 'bad support or a refused refund', 'never been burned'],
  voice: ['one-line answers', 'rambling stories', 'numbers and lists', 'sarcastic', 'polite and indirect', 'angry', 'cheerful, easily distracted'],
  start: ['enthusiast', 'neutral', 'sceptic', 'neutral', 'sceptic', 'enthusiast', 'hostile'],
};
// What each persona is asked to do with the idea. Pulling in different directions is what stops them agreeing.
const JOBS = ['kill it: find the reason it dies within a year', 'sell it: find the one sentence that makes a stranger try it', 'copy it cheaper: describe the rival that beats it', 'abuse it: cheat, exploit or harass with it', 'support it: predict the message that fills the inbox', 'leave it: tell the exact moment you stop using it', 'give it: explain why you would or would not bring someone else', 'pay for it: name what you would pay for that is not on the list', 'outsider: you misunderstand the idea, show how', 'simplify it: cut it to one thing', 'long run: what is it like after a year', 'law and trust: what gets it into trouble'];
const MODELS = (arg('models', 'haiku,sonnet,opus')).split(',');
let s = seed >>> 0; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const axes = { ...AXES, ...(arg('axes', null) ? read(arg('axes')) : {}) }, keys = Object.keys(axes), old = arg('avoid', null) ? read(arg('avoid')) : [];
const spread = (list, n) => { let r = []; while (r.length < n) r = r.concat(shuffle(list)); return r.slice(0, n); };
const shared = (a, b) => keys.filter((k) => a[k] === b[k]).length;
let best = null, score = Infinity;
for (let t = 0; t < 3000 && score > 1; t++) { // many deals, keep the one whose closest pair has least in common
  const col = Object.fromEntries(keys.map((k) => [k, spread(axes[k], n)])), cards = Array.from({ length: n }, (_, i) => Object.fromEntries(keys.map((k) => [k, col[k][i]])));
  let w = 0; cards.forEach((c, i) => { for (let j = 0; j < i; j++) w = Math.max(w, shared(c, cards[j])); for (const o of old) w = Math.max(w, shared(c, o)); });
  if (w < score) { score = w; best = cards; }
}
const jobs = spread(JOBS, n), cards = best.map((c, i) => ({ id: 'P' + (old.length + i + 1), ...c, job: jobs[i], model: MODELS[i % MODELS.length] }));
if (out) writeFileSync(out, JSON.stringify(cards, null, 2)); else console.log(JSON.stringify(cards, null, 2));
console.error(`${n} cards, closest pair shares ${score} of ${keys.length} traits`);
