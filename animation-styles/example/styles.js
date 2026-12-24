// Ten skins for the same rig. A style decides how a part is painted, how often the pose is updated (step, poses per second; 0 = every frame) and the finish.
// Nothing here knows who the character is.
(() => {
  const { W, H, GROUND } = RIG, TAU = Math.PI * 2;
  const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const css = (c, a = 1) => `rgba(${c.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(",")},${a})`;
  const mix = (c, d, k) => rgb(c).map((v, i) => v + (rgb(d)[i] - v) * k);
  const light = (c, k) => css(k >= 0 ? mix(c, "#ffffff", k) : mix(c, "#1d1838", -k));
  const bounds = (pts) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return { x: a, y: b, w: c - a, h: d - b, cx: (a + c) / 2, cy: (b + d) / 2 }; };
  // Smooth closed path through the points (or straight edges).
  function trace(g, pts, curve = true) {
    g.beginPath();
    if (!curve || pts.length < 8) { pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); return; }
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.moveTo(...m(pts.at(-1), pts[0]));
    pts.forEach((p, i) => g.quadraticCurveTo(...p, ...m(p, pts[(i + 1) % pts.length]))); g.closePath();
  }
  const wobble = (pts, id, amp, seed) => pts.map(([x, y], i) => [x + (hash(id + seed + "x" + (i >> 1)) - 0.5) * amp, y + (hash(id + seed + "y" + (i >> 1)) - 0.5) * amp]);
  function rounded(pts, r) { // soften polygon corners by resampling
    if (pts.length > 12) return pts; const out = [];
    pts.forEach((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length]; for (const [q, s] of [[a, 0], [b, 1]]) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(0.45, r / d), e = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; if (s) { out.push([(p[0] * 2 + out.at(-1)[0] + e[0]) / 4, (p[1] * 2 + out.at(-1)[1] + e[1]) / 4], e); } else out.push(e); } });
    return out;
  }
  const part = (s, id) => s.actor.find((p) => p.id === id)?.box || { cx: -999, cy: -999, w: 0, h: 0 }; // optional parts: a character without an eye or a nose still draws
  const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  const texture = (w, h, fn) => { const c = canvas(w, h), g = c.getContext("2d"), d = g.createImageData(w, h); let s = 7; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < w * h; i++) { const v = fn(r, i % w, (i / w) | 0); d.data.set([v[0], v[1], v[2], v[3]], i * 4); } g.putImageData(d, 0, 0); return c; };
  const grain = texture(270, 480, (r) => { const v = r() * 255; return [v, v, v, 26]; });
  const paper = texture(540, 960, (r, x, y) => { const v = 228 + 20 * r() + 9 * Math.sin(x * 0.7 + 3 * Math.sin(y * 0.11)) * Math.sin(y * 0.9); return [v, v * 0.985, v * 0.95, 255]; });
  const shadow = (g, a = 0.22, w = 74) => { g.fillStyle = `rgba(30,22,50,${a})`; g.beginPath(); g.ellipse(262, GROUND + 6, w, 10, 0, 0, TAU); g.fill(); };
  const all = (s) => [...s.world, null, ...s.actor]; // null marks where the contact shadow goes

  // ---- shared volume shading for the two "3D" looks
  function volume(g, p, o) {
    const b = bounds(p.pts), pts = rounded(p.pts, o.round), R = Math.max(b.w, b.h);
    g.save(); trace(g, pts);
    if (p.back) { const l = g.createLinearGradient(0, b.y, 0, b.y + Math.min(b.h, 420)); l.addColorStop(0, light(p.color, o.top)); l.addColorStop(1, light(p.color, o.bottom)); g.fillStyle = l; g.fill(); g.restore(); return; }
    if (o.drop) { g.shadowColor = `rgba(25,15,45,${o.drop})`; g.shadowBlur = 16; g.shadowOffsetX = 6; g.shadowOffsetY = 8; }
    const r = g.createRadialGradient(b.cx - b.w * 0.2, b.cy - b.h * 0.28, R * 0.04, b.cx, b.cy, R * 0.72);
    r.addColorStop(0, light(p.color, o.hi)); r.addColorStop(0.5, light(p.color, 0)); r.addColorStop(1, light(p.color, o.lo)); g.fillStyle = r; g.fill();
    g.shadowColor = "transparent"; g.clip();
    if (o.rim && !p.flat) { g.strokeStyle = `rgba(255,236,200,${o.rim})`; g.lineWidth = 5; g.filter = "blur(2px)"; g.translate(-2.5, 2.5); trace(g, pts); g.stroke(); g.filter = "none"; }
    g.restore();
  }

  const S = {};
  S.clay = { label: "Soft Clay", step: 12, draw(g, s, k) {
    for (const p of all(s)) { if (!p) { shadow(g, 0.3); continue; }
      const q = p.back ? p : { ...p, pts: wobble(p.pts, p.id, 2.6, k) }; volume(g, q, { round: 16, hi: 0.3, lo: -0.3, top: 0.12, bottom: -0.1, drop: p.flat ? 0 : 0.28 });
      if (p.big || p.tree || p.soft) { const b = bounds(p.pts); g.save(); trace(g, q.pts); g.clip(); g.lineWidth = 1.3; // thumb marks, redrawn for each pose
        for (let i = 0; i < 3; i++) { const x = b.x + b.w * (0.2 + 0.6 * hash(p.id + i + (k >> 1))), y = b.y + b.h * (0.2 + 0.6 * hash(i + p.id + (k >> 1))); for (let j = 1; j < 5; j++) { g.strokeStyle = "rgba(40,20,40,.09)"; g.beginPath(); g.ellipse(x, y, j * 3.4, j * 4.6, 0.5, 0, 4); g.stroke(); } } g.restore(); } } } };

  S.cel = { label: "Cel Anime", step: 12, draw(g, s) {
    for (const p of all(s)) { if (!p) { shadow(g, 0.35, 66); continue; }
      const pts = rounded(p.pts, 9), b = bounds(p.pts);
      if (p.id === "sky") { const l = g.createLinearGradient(0, 0, 0, 640); l.addColorStop(0, "#4f8fd6"); l.addColorStop(1, "#ffe3c4"); g.fillStyle = l; g.fillRect(0, 0, W, H); continue; }
      trace(g, pts); g.fillStyle = light(p.color, 0.06); g.fill();
      if (!p.flat && !p.far && p.id !== "ground") { g.save(); trace(g, pts); g.clip(); g.fillStyle = css(mix(p.color, "#3b2f7a", 0.42)); g.beginPath(); // one hard shadow, one direction
        if (p.back) { g.globalAlpha = 0.35; trace(g, pts.map(([x, y]) => [x + 14, y + 46])); } else { g.rect(b.x - 50, b.y - 50, b.w + 100, b.h + 100); trace2(g, pts, 0.17 * Math.min(b.w, 90), -0.17 * Math.min(b.h, 90)); } g.fill("evenodd"); g.restore(); }
      if (!p.back && !p.far && !p.stone) { trace(g, pts); g.strokeStyle = "#2a1d3a"; g.lineWidth = p.detail ? 1.2 : 2.4; g.stroke(); } }
    const e = part(s, "eye"); if (e.h > 6) { g.fillStyle = "#fff"; g.beginPath(); g.ellipse(e.cx + 2, e.cy - 4, 2.4, 3.2, 0, 0, TAU); g.fill(); } } };
  function trace2(g, pts, dx, dy) { pts.forEach(([x, y], i) => (i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy))); g.closePath(); }

  const PX = 6, low = canvas(W / PX, H / PX), big = canvas(W, H), palette = (s) => [...new Set([...s.world, ...s.actor].map((p) => p.color))].flatMap((c) => [mix(c, "#ffffff", 0.0), mix(c, "#1d1838", 0.32)]).concat([[43, 36, 56], [255, 255, 255]]);
  S.pixel = { label: "Pixel Quest", step: 8, draw(g, s) {
    const PAL = palette(s); // built from the colours in the scene, so a new character keeps its own
    const l = big.getContext("2d"), o = low.getContext("2d", { willReadFrequently: true });
    for (const p of all(s)) { if (!p) continue; const b = bounds(p.pts); trace(l, p.pts); l.fillStyle = p.color; l.fill();
      if (!p.back && !p.flat && !p.far) { l.save(); trace(l, p.pts); l.clip(); l.fillStyle = light(p.color, -0.32); l.fillRect(b.x, b.y + b.h * 0.68, b.w, b.h); l.restore(); } }
    const e = part(s, "eye"); o.imageSmoothingEnabled = false; o.drawImage(big, 0, 0, low.width, low.height); // one sample per cell, no averaging: averaged edges read as blur
    o.fillStyle = "#2b2438"; o.fillRect(Math.round(e.cx / PX) - 1, Math.round(e.cy / PX) - 1, 2, e.h > 6 ? 3 : 1);
    const d = o.getImageData(0, 0, low.width, low.height), a = d.data, seen = new Map(); // snap every pixel to a fixed palette: keeps the colour count honest
    for (let i = 0; i < a.length; i += 4) { const key = (a[i] << 16) | (a[i + 1] << 8) | a[i + 2]; let c = seen.get(key); if (!c) { let m = 1e9; for (const q of PAL) { const v = (q[0] - a[i]) ** 2 + (q[1] - a[i + 1]) ** 2 + (q[2] - a[i + 2]) ** 2; if (v < m) { m = v; c = q; } } seen.set(key, c); } a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = 255; }
    o.putImageData(d, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(low, 0, 0, W, H); g.imageSmoothingEnabled = true; } };

  S.vector = { label: "Clean Vector", step: 0, draw(g, s) { for (const p of all(s)) { if (!p) { shadow(g, 0.14, 80); continue; } trace(g, rounded(p.pts, 12)); g.fillStyle = p.color; g.fill(); } } };

  S.ink = { label: "Ink Comic", step: 12, draw(g, s, k) {
    for (const p of all(s)) { if (!p) continue; const pts = rounded(p.pts, 6), b = bounds(p.pts);
      trace(g, pts); g.fillStyle = p.id === "sky" ? "#f6e7c1" : light(p.color, 0.1); g.fill();
      if (!p.flat && !p.far && !p.detail) { g.save(); trace(g, pts); g.clip(); g.fillStyle = "rgba(25,18,40,.8)"; const c = 7; // halftone: dots grow away from the light
        for (let y = Math.floor(b.y / c); y * c < Math.min(H, b.y + b.h) + c; y++) for (let x = Math.floor(b.x / c); x * c < Math.min(W, b.x + b.w) + c; x++) { const X = x * c + (y & 1 ? c / 2 : 0), Y = y * c, v = p.id === "sky" ? 0.3 - Y / 900 : p.back ? (Y - b.y) / 900 : ((X - b.x) / b.w + (Y - b.y) / b.h) / 2 - 0.42; if (v > 0.03) { g.beginPath(); g.arc(X, Y, Math.min(3.1, v * 6.4), 0, TAU); g.fill(); } } g.restore(); }
      if (p.id !== "sky" && !p.flat) { const n = pts.length; g.fillStyle = "#15101f"; g.beginPath(); // the line itself is a shape: thick at the lower right, thin at the upper left
        pts.forEach((q, i) => { const o = pts[(i + n - 1) % n], r = pts[(i + 1) % n], a = Math.atan2(r[1] - o[1], r[0] - o[0]) - Math.PI / 2, w = (p.detail || p.far ? 1.2 : 2.2) + (p.detail ? 0 : 2.8) * Math.max(0, Math.cos(a - 0.7) * orient(pts)); q.o = [q[0] + Math.cos(a) * w * orient(pts), q[1] + Math.sin(a) * w * orient(pts)]; });
        pts.forEach((q, i) => (i ? g.lineTo(...q.o) : g.moveTo(...q.o))); g.closePath(); [...pts].reverse().forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.fill(); } } } };
  const orient = (pts) => { let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a > 0 ? 1 : -1; };

  S.feature3d = { label: "Feature 3D", step: 0, draw(g, s) {
    g.save(); g.filter = "blur(3.5px)"; for (const p of s.world) if (p.id !== "ground" && !p.stone) volume(g, p, { round: 14, hi: 0.32, lo: -0.38, top: 0.18, bottom: -0.16 }); g.restore();
    for (const p of s.world) if (p.id === "ground" || p.stone) volume(g, p, { round: 10, hi: 0.14, lo: -0.12, top: 0.1, bottom: -0.35 });
    g.save(); g.filter = "blur(6px)"; shadow(g, 0.45, 84); g.restore();
    for (const p of s.actor) volume(g, p, { round: 15, hi: 0.36, lo: -0.46, top: 0, bottom: 0, rim: 0.55, drop: p.flat || p.detail ? 0 : 0.2 });
    const e = part(s, "eye"), n = part(s, "nose"); g.fillStyle = "rgba(255,255,255,.92)"; for (const [x, y, r] of [[e.cx + 2, e.cy - 3.5, e.h > 6 ? 2.4 : 0], [n.cx + 1.5, n.cy - 2.5, 2]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    const v = g.createRadialGradient(150, 200, 60, 270, 480, 640); v.addColorStop(0, "rgba(255,226,170,.28)"); v.addColorStop(0.5, "rgba(255,226,170,0)"); v.addColorStop(1, "rgba(24,14,50,.42)"); g.fillStyle = v; g.fillRect(0, 0, W, H); } };

  S.sunday = { label: "Sunday Toon", step: 12, draw(g, s, k) { // flat, thick even line that "boils": three drawings in rotation
    const seed = k % 3; for (const p of all(s)) { if (!p) continue; const pts = wobble(rounded(p.pts, 14), p.id, p.back ? 0 : 2.8, seed);
      trace(g, pts); g.fillStyle = light(p.color, p.back || p.far ? 0.34 : 0.05); g.fill(); if (p.id !== "sky") { g.strokeStyle = "#241a2e"; g.lineWidth = p.flat ? 0 : p.detail ? 2.4 : 5; g.lineJoin = "round"; if (!p.flat) g.stroke(); } }
    const e = part(s, "eye"); if (e.h > 6) { g.fillStyle = "#fff"; g.strokeStyle = "#241a2e"; g.lineWidth = 4; g.beginPath(); g.ellipse(e.cx, e.cy - 5, 13, 17, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#241a2e"; g.beginPath(); g.ellipse(e.cx + 4, e.cy - 3, 5, 7, 0, 0, TAU); g.fill(); } } };

  S.lowpoly = { label: "Polygon Pop", step: 0, draw(g, s) {
    const facet = (a, b, c, color, k) => { g.fillStyle = light(color, k); g.strokeStyle = g.fillStyle; g.lineWidth = 0.7; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.closePath(); g.fill(); g.stroke(); };
    for (const p of all(s)) { if (!p) { shadow(g, 0.25); continue; } const b = bounds(p.pts);
      if (p.back) { g.save(); trace(g, p.pts, false); g.clip(); const c = 90, sc = p.scroll || 0, x0 = Math.floor(sc / c) - 1; for (let y = Math.floor(b.y / c); y * c < H; y++) for (let x = x0; x < x0 + 9; x++) { const q = (i, j) => [i * c - sc + (hash("x" + i + j) - 0.5) * 50, j * c + (hash("y" + i + j) - 0.5) * 50], K = (n) => (p.id === "sky" ? 0.24 : 0.34) * (hash(p.id + n + x + "," + y) - 0.5) + (p.id === "sky" ? y * 0.03 : 0); facet(q(x, y), q(x + 1, y), q(x, y + 1), p.color, K("a")); facet(q(x + 1, y), q(x + 1, y + 1), q(x, y + 1), p.color, K("b")); } g.restore(); continue; }
      if (p.flat) { trace(g, p.pts, false); g.fillStyle = p.color; g.fill(); continue; }
      const n = p.pts.length > 12 ? (p.small || p.limb ? 7 : 9) : p.pts.length, ring = Array.from({ length: n }, (_, i) => p.pts[Math.floor(i * p.pts.length / n)]), top = [b.cx - b.w * 0.14, b.cy - b.h * 0.16]; // facets lit by the direction they face, top left light
      if (p.chain) { const m = p.pts.length / 2; for (let i = 0; i < m - 1; i++) { const A = p.pts[i], B = p.pts[i + 1], C = p.pts[2 * m - 2 - i], D = p.pts[2 * m - 1 - i]; facet(A, B, D, p.color, i % 2 ? -0.05 : -0.22); facet(B, C, D, p.color, i % 2 ? 0.2 : 0.06); } continue; }
      ring.forEach((q, i) => { const r = ring[(i + 1) % n], a = Math.atan2((q[1] + r[1]) / 2 - b.cy, (q[0] + r[0]) / 2 - b.cx), k = -0.34 * Math.cos(a - 0.9), mid = [(q[0] * 1.1 + top[0]) / 2.1, (q[1] * 1.1 + top[1]) / 2.1], mr = [(r[0] * 1.1 + top[0]) / 2.1, (r[1] * 1.1 + top[1]) / 2.1]; facet(q, r, mid, p.color, k - 0.08); facet(r, mr, mid, p.color, k); facet(mid, mr, top, p.color, k * 0.55 + 0.12); }); } } };

  S.watercolor = { label: "Watercolor Tale", step: 8, draw(g, s, k) {
    g.fillStyle = "#fbf6ea"; g.fillRect(0, 0, W, H); const seed = k % 2;
    const wash = (p, a) => { const base = rounded(p.pts, 12), b = bounds(p.pts); g.save();
      if (p.id !== "sky") { trace(g, base); g.fillStyle = "#fbf6ea"; g.globalAlpha = p.far || p.tree ? 0.7 : 0.96; g.fill(); } // lift the paper first: washes multiplied over washes turn to mud
      g.globalCompositeOperation = "multiply"; g.globalAlpha = a;
      for (let i = 0; i < 3; i++) { trace(g, wobble(base, p.id + i, p.back ? 5 : 5.5, seed)); const l = g.createLinearGradient(b.x, b.y, b.x + b.w * 0.4, b.y + Math.min(b.h, 380)), h = hash(p.id + i); l.addColorStop(0, light(p.color, 0.5 - 0.2 * h)); l.addColorStop(0.55, light(p.color, 0.12)); l.addColorStop(1, light(p.color, 0.34)); g.fillStyle = l; g.fill(); }
      if (p.id !== "sky") { trace(g, wobble(base, p.id, 3, seed)); g.globalAlpha = p.back ? 0.22 : 0.42; g.strokeStyle = light(p.color, -0.28); g.lineWidth = 1.8; g.stroke(); } g.restore(); }; // pigment gathers at the edge
    for (const p of all(s)) { if (!p) { g.save(); g.globalCompositeOperation = "multiply"; shadow(g, 0.16, 82); g.restore(); continue; } wash(p, p.flat ? 1 : p.back ? 0.34 : p.far ? 0.4 : 0.56); }
    g.save(); g.globalCompositeOperation = "multiply"; g.drawImage(paper, 0, 0, W, H); g.restore();
    const m = g.createRadialGradient(270, 480, 330, 270, 480, 600); m.addColorStop(0, "rgba(251,246,234,0)"); m.addColorStop(1, "rgba(251,246,234,.95)"); g.fillStyle = m; g.fillRect(0, 0, W, H); } };

  S.brick = { label: "Brick Town", step: 12, draw(g, s) {
    const stud = (x, y, w, c) => { g.fillStyle = light(c, -0.16); g.fillRect(x - w / 2, y - 5, w, 6); g.fillStyle = light(c, 0.2); g.fillRect(x - w / 2, y - 5, w, 1.8); };
    const block = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); g.fillStyle = light(c, 0.24); g.fillRect(x, y, w, 2); g.fillStyle = light(c, -0.26); g.fillRect(x, y + h - 2, w, 2); g.fillRect(x + w - 1.2, y, 1.2, h); };
    const inside = (pts, x, y) => { let r = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if ((pts[i][1] > y) !== (pts[j][1] > y) && x < (pts[j][0] - pts[i][0]) * (y - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0]) r = !r; return r; };
    const build = (p, cw, ch) => { const b = bounds(p.pts), thin = b.w < cw, ox = p.back ? -((p.scroll || 0) % (cw * 2)) : thin ? b.cx - cw / 2 : b.cx - Math.round(b.w / cw / 2) * cw; for (let r = 0; r * ch < Math.min(b.h, H - b.y) + ch; r++) { const y = Math.round(b.y / ch) * ch + r * ch; for (let x = ox - cw * (r & 1 && !thin ? 0.5 : 0) - (p.back ? cw * 2 : 0); x < (thin ? b.cx : b.x + b.w + cw) && x < W; x += cw) if (inside(p.pts, x + cw / 2, y + ch / 2)) { const c = light(p.color, 0.1 * (hash(p.id + r + Math.round((x + (p.scroll || 0) - (p.back ? 0 : ox)) / cw * 2)) - 0.5)); if (!inside(p.pts, x + cw / 2, y - ch / 2)) { stud(x + cw * 0.27, y, cw * 0.3, p.color); stud(x + cw * 0.73, y, cw * 0.3, p.color); } block(x, y, cw, ch, hex(c)); } } };
    const hex = (c) => "#" + c.match(/\d+/g).slice(0, 3).map((v) => (+v).toString(16).padStart(2, "0")).join("");
    for (const p of s.world) { if (p.id === "sky") { g.fillStyle = p.color; g.fillRect(0, 0, W, H); for (let y = 12; y < H; y += 24) for (let x = 15; x < W; x += 24) { g.fillStyle = "rgba(20,50,80,.16)"; g.beginPath(); g.arc(x + 1.5, y + 2, 7.4, 0, TAU); g.fill(); g.fillStyle = light(p.color, 0.13); g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); } }
      else if (p.id === "ground") { for (let y = GROUND - 8, r = 0; y < H; y += 30, r++) for (let i = Math.floor(p.scroll / 120) - 1, x; (x = i * 120 - p.scroll + 60 * (r & 1)) < W; i++) block(x, y, 120, 30, hex(light(p.color, 0.08 * (hash("g" + r + i) - 0.5)))); for (let x = 15 - p.scroll % 30; x < W + 30; x += 30) stud(x, GROUND - 8, 17, p.color); }
      else if (p.stone) block(p.box.cx - 22, Math.round((p.box.cy - GROUND + 8) / 30) * 30 + GROUND - 2, 44, 16, p.color); else build(p, p.back ? 48 : 30, p.back ? 24 : 18); }
    shadow(g, 0.35);
    for (const p of s.actor) { // moulded parts: rigid, slightly rounded, one gloss line, no bending
      if (p.chain) { const m = p.chain.length - 1; for (let i = 0; i < m; i += 2) { const a = p.chain[i], b = p.chain[Math.min(i + 2, m)], w = p.width((i + 1) / m) * 1.7; plastic({ cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, w: Math.hypot(b[0] - a[0], b[1] - a[1]) + 5, h: w, rot: Math.atan2(b[1] - a[1], b[0] - a[0]) }, p.color, 4); } continue; }
      if (p.box && !p.flat) plastic(p.box, p.color, p.id === "head" ? 20 : p.small ? 7 : 6); else { trace(g, p.pts, false); g.fillStyle = p.color; g.fill(); if (!p.flat) { g.strokeStyle = "rgba(20,10,30,.35)"; g.lineWidth = 1.4; g.stroke(); } } }
    function plastic(b, c, r) { g.save(); g.translate(b.cx, b.cy); g.rotate(b.rot); const x = -b.w / 2, y = -b.h / 2; g.shadowColor = "rgba(20,10,40,.35)"; g.shadowBlur = 5; g.shadowOffsetX = 3; g.shadowOffsetY = 4; g.beginPath(); g.roundRect(x, y, b.w, b.h, Math.min(r, b.h / 2, b.w / 2)); g.fillStyle = c; g.fill(); g.shadowColor = "transparent"; g.clip(); g.fillStyle = "rgba(20,10,40,.22)"; g.fillRect(x, y + b.h * 0.8, b.w, b.h * 0.2); g.fillStyle = "rgba(255,255,255,.5)"; g.beginPath(); g.roundRect(x + b.w * 0.14, y + b.h * 0.12, b.w * 0.5, Math.max(2, b.h * 0.07), 3); g.fill(); g.restore(); } } };

  // draw(ctx, name, t): ctx is a 540x960 stage already scaled by the caller
  globalThis.STYLES = { list: S, draw(g, name, t) { const st = S[name], k = st.step ? Math.floor(t * st.step + 1e-6) : 0, tt = st.step ? k / st.step : t; g.save(); st.draw(g, RIG.pose(tt), k); g.restore(); if (name !== "pixel" && name !== "vector" && name !== "lowpoly") { g.save(); g.globalCompositeOperation = "overlay"; g.globalAlpha = 0.6; g.drawImage(grain, 0, 0, W, H); g.restore(); } } };
})();
