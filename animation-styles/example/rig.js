// The part that never changes between styles: one character, one action, one framing.
// pose(t) returns flat lists of parts. A part is { id, pts, color, ... } where pts is a closed polygon in a 540x960 stage.
// To use your own character, edit character() and COLORS; no style needs to change.
(() => {
  const TAU = Math.PI * 2, GROUND = 742, CYCLES = 1, STRIDE = 46, LEG = 54;
  const COLORS = {
    fur: "#e2793b", furDark: "#b9582a", cream: "#f8e6cc", coat: "#2f7f86", coatDark: "#235f68", scarf: "#f0bb3f",
    bag: "#8a5a3c", boot: "#3a3550", dark: "#2b2438", sky: "#a9d8e6", sun: "#fbe3a1", hillFar: "#8fc4a5", hill: "#5fa57d",
    trunk: "#7d5a45", leaf: "#3f8a63", leafLight: "#58a874", ground: "#d9b98a", path: "#c6a071", cloud: "#f4f8f7",
  };
  const lerp = (a, b, k) => a + (b - a) * k, frac = (x) => x - Math.floor(x);

  function ellipse(id, color, cx, cy, rx, ry, rot = 0, extra = {}) {
    const pts = [], c = Math.cos(rot), s = Math.sin(rot);
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; pts.push([cx + x * c - y * s, cy + x * s + y * c]); }
    return { id, color, pts, box: { cx, cy, w: rx * 2, h: ry * 2, rot }, ...extra };
  }
  // A limb: round at both ends, r1 at a, r2 at b.
  function capsule(id, color, a, b, r1, r2 = r1, extra = {}) {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), pts = [];
    for (let i = 0; i <= 12; i++) { const k = ang + Math.PI / 2 + i / 12 * Math.PI; pts.push([a[0] + Math.cos(k) * r1, a[1] + Math.sin(k) * r1]); }
    for (let i = 0; i <= 12; i++) { const k = ang - Math.PI / 2 + i / 12 * Math.PI; pts.push([b[0] + Math.cos(k) * r2, b[1] + Math.sin(k) * r2]); }
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { id, color, pts, a, b, box: { cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, w: len + r1 + r2, h: r1 + r2, rot: ang }, ...extra };
  }
  // A soft chain (tail, scarf): spine points plus a half width for each one.
  function tube(id, color, spine, width, extra = {}) {
    const up = [], down = [];
    spine.forEach((p, i) => {
      const q = spine[Math.min(i + 1, spine.length - 1)], o = spine[Math.max(i - 1, 0)];
      const a = Math.atan2(q[1] - o[1], q[0] - o[0]) + Math.PI / 2, w = width(i / (spine.length - 1));
      up.push([p[0] + Math.cos(a) * w, p[1] + Math.sin(a) * w]); down.unshift([p[0] - Math.cos(a) * w, p[1] - Math.sin(a) * w]);
    });
    return { id, color, pts: up.concat(down), chain: spine, width, ...extra };
  }
  const poly = (id, color, pts, extra = {}) => ({ id, color, pts, ...extra });

  // Foot path: straight back along the ground while planted, an arc forward while lifted. The ground scrolls at the same speed, so feet do not slide.
  function foot(u) {
    u = frac(u);
    if (u < 0.5) return [STRIDE - 4 * STRIDE * u, 0, 0];
    const v = (u - 0.5) * 2, e = v * v * (3 - 2 * v);
    return [-STRIDE + 2 * STRIDE * e, -30 * Math.sin(Math.PI * v), 0.5 * Math.sin(TAU * v)];
  }
  function knee(h, f) { // two bones of length LEG, knee forward
    const dx = f[0] - h[0], dy = f[1] - h[1], d = Math.min(Math.hypot(dx, dy), LEG * 2 - 0.5), m = Math.sqrt(LEG * LEG - d * d / 4), a = Math.atan2(dy, dx);
    return [h[0] + Math.cos(a) * d / 2 + Math.sin(a) * m, h[1] + Math.sin(a) * d / 2 - Math.cos(a) * m];
  }

  function character(t) {
    const u = t * CYCLES, bob = 5 * Math.cos(u * TAU * 2), X = 270, hip = [X, GROUND - 112 + bob], neck = [X + 8, hip[1] - 104], head = [X + 20, neck[1] - 52 - 1.5 * bob * 0.5];
    const wave = (lag) => Math.sin((u * 2 - lag) * TAU);
    const leg = (side, off, color, bootColor) => {
      const f = foot(u + off), h = [hip[0] + side, hip[1]], ankle = [X + f[0] + side, GROUND - 16 + f[1]], k = knee(h, ankle), r = f[2];
      const toe = [ankle[0] + 24 * Math.cos(r), ankle[1] + 5 + 24 * Math.sin(r)];
      return [capsule("thigh" + off, color, h, k, 17, 14, { limb: 1 }), capsule("shin" + off, color, k, ankle, 13, 12, { limb: 1 }), capsule("boot" + off, bootColor, [ankle[0] - 3, ankle[1] + 3], toe, 14, 11, { limb: 1 })];
    };
    const arm = (off, color, hand) => {
      const a = Math.sin((u + off) * TAU) * 0.62 + Math.PI / 2, s = [neck[0] - 4, neck[1] + 24], e = [s[0] + Math.cos(a) * 42, s[1] + Math.sin(a) * 42], w = [e[0] + Math.cos(a - 0.5) * 34, e[1] + Math.sin(a - 0.5) * 34];
      return [capsule("upper" + off, color, s, e, 14, 12, { limb: 1 }), capsule("fore" + off, color, e, w, 12, 11, { limb: 1 }), ellipse("hand" + off, hand, w[0] + 3, w[1] + 4, 11, 11, 0, { small: 1 })];
    };
    const tail = [], scarf = [];
    for (let i = 0; i <= 8; i++) { const k = i / 8; tail.push([hip[0] - 14 - 112 * k, hip[1] - 6 - 46 * k * k + 13 * k * wave(k * 0.35)]); }
    for (let i = 0; i <= 8; i++) { const k = i / 8; scarf.push([neck[0] - 12 - 92 * k, neck[1] + 4 + 12 * k + 14 * k * wave(k * 0.55)]); }
    const H = head, ear = (dx, c, s) => poly("ear" + dx, c, [[H[0] + dx - 19 * s, H[1] - 34], [H[0] + dx - 5, H[1] - 84 + 2 * wave(0.2)], [H[0] + dx + 19 * s, H[1] - 36]]);
    const eyeShut = frac(t * 0.42 + 0.35) > 0.955;
    return [
      tube("tail", COLORS.fur, tail, (k) => 8 + 21 * Math.sin(Math.PI * Math.min(1, k * 0.86 + 0.08)), { soft: 1 }),
      tube("tailTip", COLORS.cream, tail.slice(6), (k) => 19 * (1 - k * 0.72), { soft: 1 }),
      ...arm(0, COLORS.coatDark, COLORS.furDark), ...leg(5, 0.5, COLORS.furDark, COLORS.dark),
      tube("scarfTail", COLORS.scarf, scarf, (k) => 11 + 4 * k),
      ...leg(-5, 0, COLORS.fur, COLORS.boot),
      poly("coat", COLORS.coat, [[neck[0] - 24, neck[1] + 4], [neck[0] + 22, neck[1] + 4], [neck[0] + 34, neck[1] + 46], [hip[0] + 42, hip[1] + 16], [hip[0], hip[1] + 24], [hip[0] - 42, hip[1] + 16], [neck[0] - 38, neck[1] + 46]], { big: 1, box: { cx: (neck[0] + hip[0]) / 2, cy: (neck[1] + hip[1]) / 2 + 12, w: 72, h: 116, rot: 0 } }),
      poly("strap", COLORS.bag, [[neck[0] + 18, neck[1] + 8], [neck[0] + 27, neck[1] + 14], [hip[0] - 34, hip[1] - 6], [hip[0] - 42, hip[1] - 14]], { detail: 1 }),
      ear(-24, COLORS.furDark, 0.9), 
      ellipse("head", COLORS.fur, H[0], H[1], 53, 47, 0, { big: 1 }),
      ear(12, COLORS.fur, 1),
      ellipse("cheek", COLORS.cream, H[0] + 27, H[1] + 18, 28, 20, -0.12, { detail: 1 }),
      ellipse("snout", COLORS.cream, H[0] + 50, H[1] + 9, 21, 13, 0.08, { small: 1 }),
      ellipse("nose", COLORS.dark, H[0] + 69, H[1] + 3, 7.5, 6.5, 0, { flat: 1 }),
      ellipse("eye", COLORS.dark, H[0] + 24, H[1] - 7, 6, eyeShut ? 1.4 : 9, 0, { flat: 1 }),
      ellipse("scarf", COLORS.scarf, neck[0] + 2, neck[1] + 4, 36, 15, 0.06, { small: 1 }),
      ellipse("bag", COLORS.bag, hip[0] - 34, hip[1] + 6, 27, 22, 0.05 * wave(0.1), { small: 1, boxy: 1 }),
      ...arm(0.5, COLORS.coat, COLORS.fur),
    ];
  }

  function world(t) {
    const run = t * CYCLES * 4 * STRIDE, out = [];
    const W = 540, tile = (speed, gap, fn) => { const o = run * speed; for (let i = Math.floor(o / gap) - 1; i * gap - o < W + gap; i++) fn(i * gap - o, i); };
    const r = (i, k) => frac(Math.sin(i * 127.1 + k * 311.7) * 43758.5);
    out.push(poly("sky", COLORS.sky, [[-60, -60], [W + 60, -60], [W + 60, 1020], [-60, 1020]], { back: 1 }), ellipse("sun", COLORS.sun, 418, 190, 46, 46, 0, { far: 1 }));
    tile(0.08, 260, (x, i) => { const y = 200 + 90 * r(i, 1); out.push(ellipse("cloud" + i, COLORS.cloud, x + 60, y, 62, 22, 0, { far: 1 }), ellipse("cloudb" + i, COLORS.cloud, x + 48, y - 16, 32, 24, 0, { far: 1 })); });
    const ridge = (id, color, speed, base, amp, len) => { const p = [[W + 60, 1020], [-60, 1020]]; for (let x = -60; x <= W + 60; x += 20) { const w = (x + run * speed) / len; p.push([x, base - amp * (Math.sin(w) + 0.45 * Math.sin(w * 2.3 + 1))]); } out.push(poly(id, color, p, { back: 1, scroll: run * speed })); };
    ridge("hillFar", COLORS.hillFar, 0.18, 560, 34, 90); ridge("hill", COLORS.hill, 0.36, 640, 24, 70);
    tile(0.6, 210, (x, i) => { const h = 150 + 50 * r(i, 2), X = x + 70 * r(i, 3); out.push(capsule("trunk" + i, COLORS.trunk, [X, GROUND - 6], [X, GROUND - h * 0.6], 10, 8, { tree: 1 }), ellipse("leaf" + i, COLORS.leaf, X, GROUND - h, 52, 58, 0, { tree: 1 }), ellipse("leafb" + i, COLORS.leafLight, X - 14, GROUND - h - 22, 28, 28, 0, { tree: 1 })); });
    out.push(poly("ground", COLORS.ground, [[-60, GROUND - 8], [W + 60, GROUND - 8], [W + 60, 1020], [-60, 1020]], { back: 1, scroll: run })); // scroll: patterned styles must move their pattern by this much
    tile(1, 118, (x, i) => out.push(ellipse("stone" + i, COLORS.path, x + 40 * r(i, 4), GROUND + 34 + 110 * r(i, 5), 24 + 16 * r(i, 6), 8, 0, { stone: 1 })));
    return out;
  }
  globalThis.RIG = { W: 540, H: 960, GROUND, COLORS, cycles: CYCLES, scrollSpeed: CYCLES * 4 * STRIDE, pose: (t) => ({ world: world(t), actor: character(t) }) };
})();
