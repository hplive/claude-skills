// Shared motion vocabulary. Every value is a pure function of time, so any frame can be drawn on its own.
(() => {
  const B = globalThis.BRIEF, TL = globalThis.TL, W = TL.width, H = TL.height, V = H > W;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const lerp = (a, b, k) => a + (b - a) * k;
  const E = {
    in: (k) => k * k * k,
    out: (k) => 1 - (1 - k) ** 3,
    io: (k) => (k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2),
    expo: (k) => (k >= 1 ? 1 : 1 - 2 ** (-10 * k)),
    back: (k, s = 1.7) => 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2,
  };
  const FONT = (B.font?.file ? `"${B.font.family || "Brief"}", ` : B.font?.family ? `"${B.font.family}", ` : "") + `"Helvetica Neue", Inter, "Segoe UI", Arial, sans-serif`;
  const HAND = `"Bradley Hand", "Segoe Print", "Comic Neue", cursive`;
  const WEIGHT = B.font?.weight || 800;
  // Where text may go. Vertical keeps clear of the app's own buttons (top 250 px, bottom 340 px).
  const SAFE = V ? { x: 80, y: 260, w: W - 160, h: H - 260 - 350 } : { x: 130, y: 100, w: W - 260, h: H - 200 };

  function mk(parent, css = {}, text, tag = "div") {
    const e = document.createElement(tag);
    Object.assign(e.style, { position: "absolute", ...css });
    if (text != null) e.textContent = text;
    parent.appendChild(e); return e;
  }
  const NS = "http://www.w3.org/2000/svg";
  function svg(parent, tag, attrs) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; }
  function svgRoot(parent) { const s = svg(parent, "svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }); s.style.cssText = "position:absolute;left:0;top:0"; return s; }
  const put = (e, o, tf) => { e.style.opacity = o.toFixed(3); if (tf != null) e.style.transform = tf; };
  const px = (n) => n.toFixed(2) + "px";

  // Shrinks the type until the text fits its box: a long word never leaves the frame.
  function fit(e, box, size) {
    e.style.fontSize = size + "px";
    while (size > 20 && (e.scrollWidth > box.w + 1 || e.offsetHeight > box.h + 1)) { size *= .95; e.style.fontSize = size + "px"; }
    return size;
  }

  // Headline revealed word by word, each word leaving an echo trail while it moves. *stars* mark the accent.
  function headline(parent, text, box, { size = 150, align = "left", color, accent = B.theme.accent, caps = false, valign = "middle", step = .11 } = {}) {
    const wrap = mk(parent, { left: px(box.x), width: px(box.w), textAlign: align, color, fontFamily: FONT, fontWeight: WEIGHT, letterSpacing: "-.035em", lineHeight: 1.02, textTransform: caps ? "uppercase" : "none" });
    let on = false;
    const parts = text.trim().split(/\s+/).map((raw, i) => {
      if (i) wrap.appendChild(document.createTextNode(" "));
      const starts = raw.startsWith("*"); if (starts) on = true;
      const holder = mk(wrap, { position: "relative", display: "inline-block", whiteSpace: "nowrap", color: on ? accent : "inherit" }, null, "span");
      const word = raw.replace(/\*/g, "");
      if (/\*[^*\p{L}\p{N}]*$/u.test(raw) && raw.length > 1) on = false;
      const ghosts = [3, 2, 1].map((g) => [g, mk(holder, { left: 0, top: 0 }, word, "span")]);
      return { holder, ghosts, main: mk(holder, { position: "relative", display: "inline-block" }, word, "span") };
    });
    const fs = fit(wrap, box, size), h = wrap.offsetHeight;
    wrap.style.top = px(valign === "top" ? box.y : valign === "bottom" ? box.y + box.h - h : box.y + (box.h - h) / 2);
    const y = (t) => (1 - E.expo(seg(t, 0, .6))) * fs * 1.1;
    return { el: wrap, size: fs, parts, draw(t) {
      parts.forEach((p, i) => {
        const u = t - i * step;
        put(p.main, seg(u, 0, .12), `translateY(${px(y(u))})`);
        for (const [g, e] of p.ghosts) { const moving = clamp((y(u - g * .045) - y(u)) / (fs * .25)); put(e, u > 0 ? moving * .34 / g : 0, `translateY(${px(y(u - g * .045))})`); }
      });
    } };
  }

  // Logo: the file from the brief, or a plain disc with the initial.
  function logo(parent, d, color = B.theme.accent, on = B.theme.onAccent) {
    if (B.logo) { const e = mk(parent, { width: px(d), height: px(d), objectFit: "contain" }, null, "img"); e.src = B.logo; return e; }
    return mk(parent, { width: px(d), height: px(d), borderRadius: "28%", background: color, color: on, fontFamily: FONT, fontWeight: 900, fontSize: px(d * .6), lineHeight: px(d), textAlign: "center" }, [...B.name][0].toUpperCase());
  }

  // Recordings: numbered frames drawn on a canvas, chosen by time alone. render() waits for loads().
  const pending = new Set();
  const loads = async () => { while (pending.size) await Promise.all([...pending]); };
  function view(parent, src, css) {
    if (typeof src === "string") { const el = mk(parent, css, null, "img"); el.src = src; return { el, draw() {} }; }
    const el = mk(parent, css, null, "canvas"), x = el.getContext("2d"); let want = -1;
    const draw = (t) => {
      const n = clamp(Math.floor(t * src.speed * src.fps + 1e-4), 0, src.frames - 1); if (n === want) return; want = n;
      const im = new Image(); im.src = `${src.dir}/${String(n + 1).padStart(4, "0")}.jpg`;
      const job = im.decode().then(() => { if (want !== n) return; if (el.width !== im.width || el.height !== im.height) { el.width = im.width; el.height = im.height; } x.drawImage(im, 0, 0); }, () => { throw new Error("cannot load " + im.src); }).finally(() => pending.delete(job));
      pending.add(job);
    };
    return { el, draw };
  }

  // A plain phone with real thickness. Its screen is a screenshot, a recording, or a wireframe that looks like one on purpose.
  function phone(parent, h) {
    const w = h * .48, r = w * .13;
    const root = mk(parent, { width: px(w), height: px(h), transformStyle: "preserve-3d" });
    for (let i = 0; i < 9; i++) mk(root, { inset: 0, borderRadius: px(r), background: i === 0 ? "#22242A" : "#3A3D45", transform: `translateZ(${px(-h * .018 + i * h * .0022)})` });
    const back = mk(root, { inset: 0, transform: `rotateY(180deg) translateZ(${px(h * .019)})`, backfaceVisibility: "hidden" });
    const mark = logo(back, w * .3); Object.assign(mark.style, { left: px(w * .35), top: px(h * .4) });
    const face = mk(root, { inset: 0, borderRadius: px(r), background: "#08090B", border: `${px(w * .008)} solid #565A64`, backfaceVisibility: "hidden", transform: `translateZ(${px(h * .003)})` });
    const glass = mk(face, { inset: px(w * .03), borderRadius: px(r * .8), overflow: "hidden", background: B.theme.bg });
    mk(face, { width: px(w * .055), height: px(w * .055), borderRadius: "50%", background: "#08090B", left: "50%", marginLeft: px(-w * .0275), top: px(w * .06), zIndex: 3 });
    const n = Math.max(1, B.screens.length, B.phrases.length);
    const views = Array.from({ length: n }, (_, i) => {
      const src = B.screens[i];
      if (src) return view(glass, src, { left: 0, top: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" });
      const v = mk(glass, { inset: 0, background: "#EDEBE4" });
      const bar = (x, y, bw, bh, c) => mk(v, { left: x + "%", top: y + "%", width: bw + "%", height: bh + "%", background: c, borderRadius: px(w * .035) });
      bar(8, 9, 46, 3.4, "#B9B5A8"); bar(8, 16, 84, 24 + (i % 3) * 6, "#D2CEC2");
      for (let k = 0; k < 4; k++) bar(8, 45 + (i % 3) * 6 + k * 10, 84 - (k * 13 + i * 9) % 34, 6, "#DAD7CC");
      return { el: v, draw() {} };
    });
    // show(i, t): screen i, t seconds into its recording if it is one
    return { root, w, h, show(i, t = 0) { views.forEach((v, k) => { const on = k === i % n; v.el.style.display = on ? "block" : "none"; if (on) v.draw(t); }); } };
  }

  // Gives a flat picture real thickness by stacking it, so it can turn like an object.
  function solid(parent, src, d) {
    const root = mk(parent, { width: px(d), height: px(d), transformStyle: "preserve-3d" });
    const N = 22, depth = d * .13;
    for (let i = 0; i < N; i++) {
      const edge = i === 0 || i === N - 1, e = mk(root, { inset: 0, width: "100%", height: "100%", objectFit: "contain", filter: edge ? "none" : "brightness(.5)", transform: `translateZ(${px((i / (N - 1) - .5) * depth)})` }, null, "img");
      e.src = src;
    }
    return root;
  }

  globalThis.M = { B, TL, W, H, V, SAFE, C: B.theme, FONT, HAND, WEIGHT, L: B.labels || {}, clamp, seg, lerp, E, mk, svg, svgRoot, put, px, fit, headline, logo, view, loads, phone, solid };
})();
