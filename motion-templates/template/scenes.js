// One function per kind of scene. Each builds its elements once and returns draw(t), t = seconds since the scene began.
(() => {
  const { B, TL, W, H, V, SAFE, C, FONT, HAND, WEIGHT, L, clamp, seg, lerp, E, mk, svg, svgRoot, put, px, fit, headline, logo, view, loads, phone, solid } = globalThis.M;
  const U = Math.min(W, H) / 1080, cx = W / 2, cy = V ? SAFE.y + SAFE.h / 2 : H / 2;
  const TAU = Math.PI * 2, SET = 9;   // SET: a time by which any headline has settled
  const label = (p, text, css) => mk(p, { fontFamily: FONT, fontWeight: 600, letterSpacing: "-.01em", whiteSpace: "nowrap", ...css }, text);
  const colors = (invert) => (invert ? { bg: C.ink, ink: C.bg } : { bg: C.bg, ink: C.ink });
  const box = (x, y, w, h) => ({ x, y, w, h });
  // Point on a dashed path: draws an SVG path progressively
  const trace = (path, k) => { const n = path._n || (path._n = path.getTotalLength()); path.style.strokeDasharray = n; path.style.strokeDashoffset = n * (1 - k); };

  const KINDS = {
    // A sentence, large. Optional screenshot sliding up beside it.
    phrase(p, d) {
      const c = colors(d.invert); p.style.background = c.bg;
      const pic = d.screen, area = !pic ? SAFE : V ? box(SAFE.x, SAFE.y, SAFE.w, SAFE.h * .4) : box(SAFE.x, SAFE.y, SAFE.w * .52, SAFE.h);
      const h = headline(p, d.text, area, { size: (V ? 200 : 210) * U, color: c.ink, accent: d.invert ? c.ink : C.accent, valign: pic ? (V ? "top" : "middle") : ["bottom", "middle", "top"][d.place] });
      const rule = mk(p, { left: px(SAFE.x), top: px(h.el.offsetTop - 44 * U), width: px(150 * U), height: px(12 * U), background: C.accent, transformOrigin: "0 50%" });
      let img, shot;
      if (pic) { shot = view(p, pic, { left: px(V ? W * .2 : W * .63), top: px(V ? H * .5 : H * .12), width: px(V ? W * .6 : W * .24), borderRadius: px(48 * U), boxShadow: "0 40px 90px rgba(0,0,0,.35)" }); img = shot.el; }
      return (t, dur) => {
        const drift = -18 * U * t / dur;
        h.draw(d.first ? SET : t); h.el.style.transform = `translateY(${px(drift)})`; if (shot) shot.draw(t);
        put(rule, 1, `translateY(${px(drift)}) scaleX(${E.expo(seg(t, .1, .7)).toFixed(3)})`);
        if (img) put(img, 1, `translateY(${px((1 - E.expo(seg(t, .15, 1.05))) * H * .6 + drift * 3)}) rotate(-3deg)`);
      };
    },

    // Logo, name, tagline. With chips, the words of the film fly together and become the logo.
    end(p, d) {
      p.style.background = C.bg;
      const s = (V ? 300 : 250) * U, top = cy - (V ? 330 : 300) * U, lx = cx - s / 2, ly = top, at = d.chips ? 1.1 : .1;
      const ring = mk(p, { left: px(cx - s), top: px(top + s / 2 - s), width: px(s * 2), height: px(s * 2), borderRadius: "50%", border: `${px(10 * U)} solid ${C.accent}` });
      const chips = (d.chips || []).map((w, i, a) => ({ i, n: a.length, e: label(p, w, { fontSize: px(46 * U), padding: `${px(14 * U)} ${px(28 * U)}`, borderRadius: "99px", background: i % 3 ? C.ink : C.accent, color: i % 3 ? C.bg : C.onAccent }) }));
      chips.forEach((k) => { k.w = k.e.offsetWidth; k.h = k.e.offsetHeight; k.e.style.left = px(cx - k.w / 2); k.e.style.top = px(top + s / 2 - k.h / 2); });
      const mark = logo(p, s); mark.style.left = px(lx); mark.style.top = px(ly);
      const name = headline(p, B.name, box(SAFE.x, top + s + 50 * U, SAFE.w, 190 * U), { size: 170 * U, align: "center", color: C.ink, valign: "top" });
      const tag = label(p, B.tagline || B.role || "", { left: px(SAFE.x), width: px(SAFE.w), top: px(top + s + 60 * U + name.el.offsetHeight + 24 * U), textAlign: "center", fontSize: px(58 * U), color: C.ink, whiteSpace: "normal", lineHeight: 1.2 });
      const url = B.link ? label(p, B.link, { left: px(SAFE.x), width: px(SAFE.w), top: px(tag.offsetTop + tag.offsetHeight + 36 * U), textAlign: "center", fontSize: px(46 * U), color: C.accent }) : null;
      return (t) => {
        chips.forEach(({ e, i, n, w }) => {
          const k = E.in(seg(t, .55 + i * .015, at + .02)), a = i / n * TAU + t * .55 + k * 2.4;
          const rx = Math.min(W / 2 - w / 2 - 20 * U, W * .38), ry = V ? H * .27 : H * .36, r = (1 - k) * (.72 + .28 * ((i * 7) % 5) / 4);
          put(e, seg(t, i * .03, .2 + i * .03) * (1 - seg(t, at - .06, at + .02)), `translate(${px(Math.cos(a) * rx * r)}, ${px(Math.sin(a) * ry * r)}) scale(${(E.back(seg(t, i * .03, .4 + i * .03)) * (1 - .6 * k)).toFixed(3)})`);
        });
        const k = seg(t, at, at + .5), r = E.out(seg(t, at, at + .7));
        put(mark, k > 0 ? 1 : 0, `scale(${Math.max(0, E.back(k, 2.2)).toFixed(3)}) rotate(${((1 - E.out(k)) * -25).toFixed(2)}deg)`);
        put(ring, k > 0 && B.glow ? (1 - r) * .9 : 0, `scale(${(.3 + r).toFixed(3)})`);
        name.draw(t - at - .25);
        put(tag, seg(t, at + .6, at + .95), `translateY(${px((1 - E.out(seg(t, at + .6, at + 1.05))) * 30 * U)})`);
        if (url) put(url, seg(t, at + .85, at + 1.2));
      };
    },

    // One phone that never leaves: it turns, and the screen changes while its back is to us.
    phones(p, d) {
      p.style.background = C.bg;
      const glow = mk(p, { inset: "-20%", background: `radial-gradient(38% 34% at 50% 50%, ${C.accent}66, transparent 100%)`, display: B.glow ? "block" : "none" });
      const world = mk(p, { inset: 0, perspective: px(2600 * U) });
      const ph = phone(world, (V ? 1180 : 900) * U), X = V ? cx : W * .72, Y = V ? H * .665 : H / 2;
      ph.root.style.left = px(X - ph.w / 2); ph.root.style.top = px(Y - ph.h / 2);
      const heads = d.beats.map((b) => headline(p, b.text, V ? box(SAFE.x, 250 * U, SAFE.w, 330 * U) : box(SAFE.x, H * .2, W * .44, H * .6), { size: (V ? 150 : 160) * U, color: C.ink, align: V ? "center" : "left" }));
      const cards = d.beats.map((b, i) => b.card ? label(ph.root, b.card, { left: "50%", top: i % 2 ? "26%" : "72%", fontSize: px(44 * U), padding: `${px(24 * U)} ${px(34 * U)}`, borderRadius: px(28 * U), background: C.ink, color: C.bg, boxShadow: "0 30px 60px rgba(0,0,0,.4)" }) : null);
      cards.forEach((c) => { if (c) { c._w = c.offsetWidth; c.style.marginLeft = px(-c._w / 2); c._out = Math.max(0, Math.min(ph.w * .42, (Math.min(X, W - X) - 50 * U) / 1.12 - c._w / 2)); } });
      const TURN = .8;
      return (t, dur) => {
        let i = d.beats.length - 1; while (i > 0 && t < d.beats[i].at) i--;
        const b = d.beats[i], u = t - b.at, side = (j) => (j % 2 ? 1 : -1) * 20;
        const k = i ? E.io(seg(u, 0, TURN)) : 1, ry = i ? lerp(side(i - 1), side(i) + 360, k) : side(0);
        const back = i && k < .5, j0 = back ? i - 1 : i; ph.show(j0, t - d.beats[j0].at - (j0 ? TURN / 2 : 0));
        const enter = .7 + .3 * E.out(seg(t, 0, 1)), z = 1 + (i % 2 ? .1 : 0) * E.io(seg(u, .5, 1.5)) * (1 - E.io(seg(u, b.dur - .4, b.dur)));
        ph.root.style.transform = `translateY(${px((1 - enter) * H * .35 + Math.sin(t * 1.5) * 10 * U)}) rotateX(6deg) rotateY(${(ry + Math.sin(t * .9) * 3).toFixed(2)}deg) scale(${z.toFixed(3)})`;
        heads.forEach((h, j) => {
          const v = t - d.beats[j].at, out = j < d.beats.length - 1 ? seg(v, d.beats[j].dur - .22, d.beats[j].dur) : 0;
          h.el.style.opacity = (j === i ? 1 - out : 0).toFixed(3); h.el.style.transform = `translateY(${px(-50 * U * E.in(out))})`;
          h.draw(j ? v - .15 : SET);
        });
        cards.forEach((c, j) => { if (!c) return; const v = t - d.beats[j].at, q = seg(v, 1, 1.45); put(c, j === i && q > 0 ? 1 - seg(v, d.beats[j].dur - .2, d.beats[j].dur) : 0, `translateZ(${px(130 * U * E.out(q))}) translateX(${px((j % 2 ? 1 : -1) * c._out)}) scale(${Math.max(.01, E.back(q)).toFixed(3)})`); });
        glow.style.transform = `translate(${px(X - cx + Math.sin(t) * 40 * U)}, ${px(Y - H / 2)})`;
      };
    },

    // The screens again, spread like a hand of cards.
    fan(p) {
      p.style.background = C.accent;
      const n = Math.min(5, Math.max(3, B.screens.length || B.phrases.length)), h = (V ? 900 : 760) * U;
      const world = mk(p, { inset: 0, perspective: px(3000 * U) });
      const list = Array.from({ length: n }, (_, i) => { const q = phone(world, h); q.show(i, 99); q.root.style.left = px(cx - q.w / 2); q.root.style.top = px((V ? cy : H * .54) - h / 2); q.root.style.transformOrigin = "50% 130%"; return q; });
      return (t) => list.forEach((q, i) => { const o = i - (n - 1) / 2, k = E.back(seg(t, .3 + Math.abs(o) * .05, 1.05 + Math.abs(o) * .05), 1.3); q.root.style.transform = `translateY(${px((1 - E.expo(seg(t, 0, .6))) * 300 * U)}) translateZ(${px(i * 14 * U)}) rotateZ(${(o * (n > 3 ? 13 : 17) * k + t * .8).toFixed(2)}deg)`; });
    },

    // A dot waits, swells, and floods the frame; the first line is standing in the colour.
    burst(p, d) {
      p.style.background = C.bg;
      const opt = { size: (V ? 220 : 240) * U, caps: true, align: "center" };
      const under = headline(p, d.text, SAFE, { ...opt, color: C.ink }), flood = mk(p, { inset: 0, background: C.accent });
      const over = headline(flood, d.text, SAFE, { ...opt, color: C.onAccent, accent: C.onAccent });
      const y = Math.min(SAFE.y + SAFE.h, under.el.offsetTop + under.el.offsetHeight + 120 * U), r = Math.hypot(W / 2, Math.max(y, H - y)) + 10;
      return (t) => {
        const rest = 44 * U * (1 + .25 * Math.sin(t * 13)) * (1 - .6 * E.io(seg(t, .75, .95)));
        flood.style.clipPath = `circle(${px(t < .95 ? rest : lerp(18 * U, r, E.io(seg(t, .95, 1.4))))} at ${px(cx)} ${px(y)})`;
        const s = 1 + .06 * Math.sin(Math.PI * seg(t, 1.1, 1.5)); for (const h of [under, over]) { h.draw(SET); h.el.style.transform = `scale(${s})`; }
      };
    },
    macro(p, d) {
      p.style.background = C.bg;
      const D = Math.max(W, H) * (V ? .95 : .74), world = mk(p, { inset: 0, perspective: px(2600 * U) }), o = solid(world, B.product, D);
      o.style.left = px((V ? W * .72 : W * .8) - D / 2); o.style.top = px((V ? H * .66 : H * .55) - D / 2);
      const h = headline(p, d.text, V ? box(SAFE.x, SAFE.y, SAFE.w, 520 * U) : box(SAFE.x, SAFE.y, W * .37, SAFE.h), { size: 170 * U, caps: true, color: C.ink, valign: V ? "top" : "middle" });
      return (t, dur) => { const k = t / dur; o.style.transform = `translate(${px(lerp(90, -60, k) * U)}, ${px(lerp(60, -40, k) * U)}) rotateX(${lerp(24, 10, k).toFixed(2)}deg) rotateY(${lerp(-48, -14, E.out(k)).toFixed(2)}deg) rotateZ(${lerp(14, 8, k).toFixed(2)}deg)`; h.draw(t - .1); };
    },
    turn(p, d) {
      p.style.background = C.accent;
      const D = (V ? 760 : 660) * U, Y = V ? H * .54 : H * .54, world = mk(p, { inset: 0, perspective: px(2400 * U) }), o = solid(world, B.product, D);
      o.style.left = px(cx - D / 2); o.style.top = px(Y - D / 2);
      const h = headline(p, d.text, V ? box(SAFE.x, 250 * U, SAFE.w, 260 * U) : box(SAFE.x, 60 * U, SAFE.w, 170 * U), { size: 130 * U, caps: true, align: "center", color: C.onAccent, accent: C.onAccent, valign: "top" });
      const cards = B.benefits.map((b, i) => {
        const left = i % 2 === 0, row = Math.floor(i / 2), e = label(p, b, { fontSize: px(46 * U), padding: `${px(26 * U)} ${px(36 * U)}`, borderRadius: px(26 * U), background: C.bg, color: C.ink });
        const m = V ? 50 * U : 150 * U; e.style.left = px(left ? m : W - m - e.offsetWidth); e.style.top = px(V ? (row ? H * .745 : H * .315) + (left ? 0 : 110 * U) : H * (row ? .72 : .3) + (left ? 0 : 60 * U)); return { e, left };
      });
      return (t) => {
        // ease into the turn, one full rotation, then settle at an angle that shows the thickness
        o.style.transform = `translateY(${px(Math.sin(t * 2) * 14 * U)}) rotateX(-8deg) rotateY(${(lerp(-90, 330, E.io(seg(t, 0, 2.2))) + (t > 2.2 ? (t - 2.2) * 10 : 0)).toFixed(2)}deg) scale(${lerp(.7, 1, E.out(seg(t, 0, .7))).toFixed(3)})`;
        h.draw(t - .1);
        cards.forEach(({ e, left }, i) => { const k = seg(t, .8 + i * .5, 1.25 + i * .5); put(e, seg(k, 0, .3), `translateX(${px((1 - E.back(k)) * (left ? -200 : 200) * U)})`); });
      };
    },
    slam(p, d) {
      const list = B.words.map((w, i) => {
        // the last word never shares its colour with the end card
        const col = i % 2 ? [C.accent, C.onAccent] : i && i === B.words.length - 1 ? [C.ink, C.bg] : [C.bg, C.ink], v = mk(p, { inset: 0, background: col[0] });
        return { v, h: headline(v, w, box(SAFE.x, cy - 400 * U, SAFE.w, 800 * U), { size: (V ? 330 : 420) * U, caps: true, align: "center", color: col[1] }) };
      });
      return (t) => list.forEach(({ v, h }, i) => { const u = t - i * d.step; v.style.display = u >= 0 && (u < d.step || i === list.length - 1) ? "block" : "none"; h.draw(9); h.el.style.transform = `scale(${lerp(1.55, 1, E.expo(seg(u, 0, .3))) - .03 * seg(u, .3, d.step)})`; });
    },

    // A ball drops in, squashes, stretches, and lands as the full stop of the opening line.
    bounce(p, d) {
      p.style.background = C.bg;
      const text = d.text.replace(/[.!?]+\s*$/, "");
      const h = headline(p, text, box(SAFE.x, cy - 200 * U, SAFE.w - 70 * U, 520 * U), { size: 190 * U, color: C.ink });
      h.draw(9);
      const r1 = h.size * .085, R = 62 * U, rects = h.parts.map((q) => q.main.getBoundingClientRect()), rect = rects.at(-1);
      const baseline = (() => { const s = mk(h.parts.at(-1).holder, { position: "relative", display: "inline-block", width: 0, height: 0 }, null, "span"); const y = s.getBoundingClientRect().bottom; s.remove(); return y; })();
      // It bounces on top of the first line, then drops to where the full stop belongs.
      const top = rects[0].top + h.size * .1, first = rects.filter((q) => Math.abs(q.top - rects[0].top) < 4), x0 = first[0].left, x1 = first.at(-1).right;
      const G = baseline, X1 = rect.right + r1 * 1.5, a1 = lerp(x0, x1, .22), a2 = lerp(x0, x1, .7);
      const hops = [{ a: 0, b: .6, x0: x0 + 10 * U, x1: a1, top: top - 420 * U, g: top, drop: true }, { a: .6, b: 1.3, x0: a1, x1: a2, top: top - 400 * U, g: top }, { a: 1.3, b: 1.95, x0: a2, x1: X1, top: top - 260 * U, g: top, end: G }];
      const pos = (t) => {
        const q = hops.find((o) => t < o.b), rr = lerp(R, r1, E.io(seg(t, 1.4, 1.95)));
        if (!q) { const u = t - 1.95, s = Math.exp(-u * 9) * Math.cos(u * 26) * .4; return { x: X1, y: G - r1 * (1 - s * .5), sx: 1 + s, sy: 1 - s, r: r1, a: 0 }; }
        const k = (t - q.a) / (q.b - q.a), floor = q.end && k > .5 ? q.end : q.g, hgt = q.drop ? 1 - k * k : 1 - (2 * k - 1) ** 2, y = floor - rr - hgt * (floor - rr - q.top);
        const vy = q.drop ? 2 * k : Math.abs(2 * k - 1) * 1.6, near = Math.max(q.drop ? 0 : 1 - k / .1, (k - .93) / .07, 0), st = 1 + .24 * clamp(vy, 0, 1.6);
        const sx = lerp(1 / st, 1.45, clamp(near)), sy = lerp(st, .55, clamp(near)), dir = Math.atan2((q.x1 - q.x0), (q.drop ? 1 : 2 * (2 * k - 1)) * (floor - q.top)) * (1 - clamp(near));
        return { x: lerp(q.x0, q.x1, k), y: y + rr * (1 - sy) * clamp(near), sx, sy, r: rr, a: -dir * 180 / Math.PI };
      };
      const back = svgRoot(p), s = svgRoot(p); back.style.zIndex = -1; p.style.isolation = "isolate";
      const shape = (a, e) => { const o = pos(a); e.setAttribute("rx", o.r * o.sx); e.setAttribute("ry", o.r * o.sy); e.setAttribute("transform", `translate(${o.x.toFixed(1)} ${o.y.toFixed(1)}) rotate(${o.a.toFixed(1)})`); };
      const skins = []; for (let a = .06; a < 1.95; a += .06) { const e = svg(back, "ellipse", { fill: "none", stroke: C.ink, "stroke-width": 3 * U }); shape(a, e); skins.push({ a, e }); }
      const ball = svg(s, "ellipse", { fill: C.accent });
      const note = mk(p, { left: px(SAFE.x), top: px(G + 60 * U), fontFamily: HAND, fontSize: px(64 * U), color: C.accent }, L.bounce || "squash, then stretch");
      return (t) => {
        shape(t, ball); skins.forEach(({ a, e }) => { e.style.opacity = t > a ? (.55 * (1 - seg(t, 1.7, 2.6))).toFixed(3) : 0; });
        put(note, seg(t, .7, .9) * (1 - seg(t, 4.1, 4.4)), `rotate(-3deg)`);
      };
    },
    // A word that does what it says.
    act(p, d) {
      const c = colors(d.invert); p.style.background = c.bg;
      const h = headline(p, d.text, box(SAFE.x + 40 * U, cy - 220 * U, SAFE.w - 80 * U, 440 * U), { size: (V ? 260 : 360) * U, align: "center", color: c.ink }), e = h.el;
      h.draw(9); e.style.transformOrigin = "50% 85%";
      const f = {
        jump: (t) => { const a = E.io(seg(t, 0, .28)) - E.out(seg(t, .28, .4)), k = seg(t, .3, .85), l = seg(t, .85, 1.15); const s = .3 * a + .22 * Math.sin(l * Math.PI); return `translateY(${px(-4 * k * (1 - k) * 420 * U)}) scale(${1 + s * .6}, ${1 - s})`; },
        fall: (t) => { const k = seg(t, .3, .7), l = seg(t, .7, 1.1); return `translateY(${px(lerp(0, SAFE.h * .33, E.in(k)))}) rotate(${lerp(0, 7, E.in(k)) - 3 * Math.sin(l * Math.PI) * (1 - l)}deg)`; },
        stretch: (t) => { const k = seg(t, .25, 1.2), a = E.out(k); return `scale(${1 - .18 * a}, ${1 + (V ? 1.5 : .9) * a})`; },
        squash: (t) => `scale(${1 + .12 * E.back(seg(t, .25, .7), 3)}, ${1 - .62 * E.back(seg(t, .25, .7), 3)})`,
        spin: (t) => `rotate(${360 * E.io(seg(t, .15, 1.2))}deg)`,
        shake: (t) => { const g = Math.sin(seg(t, .15, 1.35) * Math.PI) * 26 * U; return `translate(${px(Math.sin(t * 71) * g)}, ${px(Math.cos(t * 59) * g * .5)}) rotate(${Math.sin(t * 47) * g * .06}deg)`; },
        grow: (t) => `scale(${lerp(.25, 1.05, E.back(seg(t, .1, .9)))})`,
        shrink: (t) => `scale(${lerp(1, .16, E.io(seg(t, .3, 1.1)))})`,
        slide: (t) => `translateX(${px(lerp(-W, 0, E.expo(seg(t, 0, .6))) + lerp(0, W * 1.1, E.in(seg(t, 1.05, 1.5))))})`,
        fade: () => "none",
      }[d.action];
      if (["spin", "grow", "shrink", "shake"].includes(d.action)) e.style.transformOrigin = "50% 50%";
      return (t) => { e.style.transform = f(t); if (d.action === "fade") e.style.opacity = (1 - .92 * seg(t, .3, 1.3)).toFixed(3); };
    },
    // Same distance, same time: only the curve is different.
    easing(p) {
      const c = colors(true); p.style.background = c.bg;
      const w = Math.min(SAFE.w * .8, 760 * U), g = V ? w : 520 * U, x = cx - w / 2, y = V ? SAFE.y + 40 * U : 110 * U, s = svgRoot(p);
      svg(s, "path", { d: `M${x} ${y}V${y + g}H${x + w}`, fill: "none", stroke: c.ink, "stroke-width": 5 * U });
      const lin = svg(s, "path", { d: `M${x} ${y + g}L${x + w} ${y}`, fill: "none", stroke: c.ink, "stroke-width": 7 * U, opacity: .35 });
      let dd = `M${x} ${y + g}`; for (let i = 1; i <= 60; i++) dd += `L${(x + w * i / 60).toFixed(1)} ${(y + g - g * E.io(i / 60)).toFixed(1)}`;
      const cur = svg(s, "path", { d: dd, fill: "none", stroke: C.accent, "stroke-width": 14 * U, "stroke-linecap": "round" });
      const rows = [[(k) => k, c.ink, L.linear || "linear"], [E.io, C.accent, L.eased || "eased"]].map(([f, col, name], i) => {
        const yy = y + g + (V ? 210 : 130) * U + i * (V ? 170 : 130) * U;
        svg(s, "line", { x1: x, x2: x + w, y1: yy, y2: yy, stroke: c.ink, "stroke-width": 4 * U, opacity: .25 });
        label(p, name, { left: px(x), top: px(yy - 84 * U), fontSize: px(42 * U), color: c.ink });
        return { f, yy, ghosts: [4, 3, 2, 1, 0].map((n) => ({ n, e: svg(s, "circle", { r: 30 * U, cy: yy, fill: col, opacity: n ? .28 / n : 1 }) })) };
      });
      return (t) => { const k = seg(t, .4, 2.2); trace(lin, k); trace(cur, k); rows.forEach(({ f, ghosts }) => ghosts.forEach(({ n, e }) => e.setAttribute("cx", x + w * f(seg(t - n * .05, .4, 2.2))))); };
    },
    // Follow-through: the tail arrives late.
    chain(p) {
      p.style.background = C.bg;
      const s = svgRoot(p), step = 90 * U;
      for (let y = (H % step) / 2; y < H; y += step) for (let x = (W % step) / 2; x < W; x += step) svg(s, "circle", { cx: x, cy: y, r: 3.5 * U, fill: C.ink, opacity: .22 });
      const N = 16, lead = (t) => { const k = E.io(seg(t, -.3, 2.75)), a = lerp(-2.4, 7.2, k); return [cx + Math.cos(a) * SAFE.w * .34 * (1 - .1 * k), cy + Math.sin(a * 1.5) * SAFE.h * .27]; };
      const dots = Array.from({ length: N }, (_, i) => ({ i, e: svg(s, "circle", { r: (56 - i * 2.9) * U, fill: i ? C.ink : C.accent, opacity: 1 - i / N * .75 }) })).reverse();
      dots.forEach(({ e }) => s.appendChild(e));
      const note = mk(p, { left: px(SAFE.x), top: px(V ? SAFE.y : SAFE.y - 20 * U), fontFamily: HAND, fontSize: px(66 * U), color: C.accent }, L.chain || "the tail arrives late");
      return (t) => { dots.forEach(({ i, e }) => { const [x, y] = lead(t - i * .038); e.setAttribute("cx", x); e.setAttribute("cy", y); }); put(note, seg(t, .4, .6), "rotate(-3deg)"); };
    },
    // Anticipation: back a little, then all the way.
    dial(p) {
      const c = colors(true); p.style.background = c.bg;
      const s = svgRoot(p), R = (V ? 400 : 330) * U, a0 = 135, span = 270, at = (d, r) => [cx + Math.cos(d * Math.PI / 180) * r, cy + Math.sin(d * Math.PI / 180) * r];
      const [x0, y0] = at(a0, R), [x1, y1] = at(a0 + span, R), arc = `M${x0} ${y0}A${R} ${R} 0 1 1 ${x1} ${y1}`;
      svg(s, "path", { d: arc, fill: "none", stroke: c.ink, "stroke-width": 44 * U, opacity: .13, "stroke-linecap": "round" });
      const bar = svg(s, "path", { d: arc, fill: "none", stroke: C.accent, "stroke-width": 44 * U, "stroke-linecap": "round" });
      const knob = svg(s, "circle", { r: 40 * U, fill: c.ink });
      const num = mk(p, { left: 0, width: "100%", top: px(cy - 125 * U), textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: px(230 * U), lineHeight: 1.05, letterSpacing: "-.05em", color: c.ink, fontVariantNumeric: "tabular-nums" });
      const note = mk(p, { left: 0, width: "100%", textAlign: "center", top: px(cy + R + (V ? 40 : 10) * U), fontFamily: HAND, fontSize: px(66 * U), color: c.ink }, L.dial || "pull back first");
      return (t) => { const k = .3 * E.out(seg(t, 0, .4)) - .22 * E.io(seg(t, .5, 1)) + (1 - .08) * E.back(seg(t, 1, 1.45), 1.1), v = clamp(k); trace(bar, v); const [x, y] = at(a0 + span * clamp(k, 0, 1.03), R); knob.setAttribute("cx", x); knob.setAttribute("cy", y); num.textContent = Math.round(v * 100) + "%"; put(note, seg(t, .45, .65), "rotate(-2deg)"); };
    },

    // A line draws itself under the name, then thickens into the label that says what you do.
    hello(p) {
      p.style.background = C.bg;
      const hi = label(p, L.hello || "Hi, I'm", { left: px(SAFE.x), fontSize: px(76 * U), color: C.ink });
      const h = headline(p, B.name, box(SAFE.x, cy - 260 * U, SAFE.w, 420 * U), { size: (V ? 250 : 270) * U, color: C.ink }), top = h.el.offsetTop, bot = top + h.el.offsetHeight + 40 * U;
      hi.style.top = px(top - 120 * U);
      const role = label(p, B.role, { left: px(SAFE.x), top: px(bot), fontSize: px(66 * U), padding: `${px(24 * U)} ${px(44 * U)}`, color: C.onAccent, zIndex: 2 }); fit(role, { w: SAFE.w, h: 300 * U }, 66 * U);
      const rw = role.offsetWidth, rh = role.offsetHeight, pill = mk(p, { left: px(SAFE.x), background: C.accent, borderRadius: "999px" });
      return (t) => {
        const line = E.expo(seg(t, .15, .9)), k = E.back(seg(t, 1.1, 1.55), 1.6), hh = Math.max(10 * U, lerp(10 * U, rh, k)), w = lerp(SAFE.w * line, rw, E.io(seg(t, 1.05, 1.5)));
        Object.assign(pill.style, { width: px(w), height: px(hh), top: px(bot + (rh - hh) * .5 * seg(t, 1.1, 1.5)) });
        put(hi, 1); h.draw(SET); put(role, seg(t, 1.35, 1.6));
      };
    },
    portrait(p, d) {
      p.style.background = C.accent;
      const R = (V ? 300 : 280) * U, X = V ? cx : W * .27, Y = V ? SAFE.y + R + 90 * U : H / 2;
      const s = svgRoot(p), g = svg(s, "g", {}), id = "ring" + Math.round(R), rr = R + 44 * U;
      svg(s, "path", { id, d: `M${X - rr} ${Y}a${rr} ${rr} 0 1 1 ${rr * 2} 0a${rr} ${rr} 0 1 1 ${-rr * 2} 0`, fill: "none" });
      const unit = (L.ring || `${B.role} · `), tx = svg(g, "text", { fill: C.onAccent, "font-family": FONT, "font-size": 40 * U, "font-weight": 700 }), tp = svg(tx, "textPath", { href: "#" + id });
      tp.textContent = unit; const len = tx.getComputedTextLength(), full = TAU * rr, reps = Math.max(1, Math.round(full / len)); tp.textContent = unit.repeat(reps); tp.setAttribute("textLength", full * .995);
      const face = mk(p, { left: px(X - R), top: px(Y - R), width: px(R * 2), height: px(R * 2), borderRadius: "50%", overflow: "hidden", background: C.bg, color: C.ink, fontFamily: FONT, fontWeight: 900, fontSize: px(R * .8), lineHeight: px(R * 2), textAlign: "center" }, B.photo ? null : B.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join(""));
      let img; if (B.photo) { img = mk(face, { width: "100%", height: "100%", left: 0, top: 0, objectFit: "cover" }, null, "img"); img.src = B.photo; }
      const h = headline(p, d.text, V ? box(SAFE.x, Y + R + 110 * U, SAFE.w, H - 350 - (Y + R + 110 * U)) : box(W * .5, SAFE.y, W * .43, SAFE.h), { size: 140 * U, align: V ? "center" : "left", color: C.onAccent, accent: C.onAccent, valign: V ? "top" : "middle" });
      return (t, dur) => { const k = E.back(seg(t, .1, .7), 1.4); put(face, 1, `scale(${Math.max(0, k).toFixed(3)})`); if (img) img.style.transform = `scale(${lerp(1.18, 1, t / dur).toFixed(3)})`; g.setAttribute("transform", `rotate(${(t * 26 - 30).toFixed(2)} ${X} ${Y})`); g.style.opacity = seg(t, .4, .8); h.draw(t - .35); };
    },
    // A number that counts. The chart only draws what the brief states: "of" gives a ring, "series" gives bars,
    // a small whole number gives that many dots, and anything else stays a number on its own.
    stat(p, d) {
      const c = colors(d.invert); p.style.background = c.bg;
      const s = svgRoot(p), R = 230 * U, X = V ? cx : W * .74, Y = V ? SAFE.y + R + 40 * U : H / 2, acc = C.accent, whole = Number.isInteger(d.value) && !d.suffix && d.value > 0 && d.value <= 36;
      const chart = d.of ? "ring" : d.series?.length > 1 ? "bars" : whole ? "dots" : ""; let art = () => {};
      if (chart === "ring") { svg(s, "circle", { cx: X, cy: Y, r: R, fill: "none", stroke: c.ink, "stroke-width": 46 * U, opacity: .16 }); const a = svg(s, "circle", { cx: X, cy: Y, r: R, fill: "none", stroke: acc, "stroke-width": 46 * U, transform: `rotate(-90 ${X} ${Y})` }); art = (k) => trace(a, k * d.value / d.of); }
      if (chart === "bars") { const v = d.series, n = v.length, g = 500 * U / n, m = Math.max(...v) || 1, b = v.map((q, i) => ({ q, e: svg(s, "rect", { x: X - 250 * U + i * g + g * .1, width: g * .8, rx: Math.min(14 * U, g * .2), fill: i === n - 1 ? acc : c.ink, opacity: i === n - 1 ? 1 : .3 }) })); art = (k, t) => b.forEach(({ q, e }, i) => { const hh = Math.max(0, 460 * U * q / m * E.out(seg(t, .2 + i * .5 / n, .8 + i * .5 / n))); e.setAttribute("height", hh); e.setAttribute("y", Y + 230 * U - hh); }); }
      if (chart === "dots") { const n = d.value, cols = Math.ceil(Math.sqrt(n * 1.2)), rows = Math.ceil(n / cols), g = Math.min(130 * U, 500 * U / Math.max(cols, rows)), dots = Array.from({ length: n }, (_, i) => svg(s, "circle", { cx: X + (i % cols - (cols - 1) / 2) * g, cy: Y + (Math.floor(i / cols) - (rows - 1) / 2) * g, fill: acc })); art = (k, t) => dots.forEach((e, i) => e.setAttribute("r", g * .36 * Math.max(0, E.back(seg(t, .15 + i * .9 / n, .5 + i * .9 / n))))); }
      const alone = !chart, y0 = V && !alone ? Y + R + 90 * U : cy - (alone ? 330 : 230) * U, w = V || alone ? SAFE.w : W * .5, al = V || alone ? "center" : "left";
      const fmt = (v) => (d.prefix || "") + v.toLocaleString(B.locale || "en", { minimumFractionDigits: d.decimals || 0, maximumFractionDigits: d.decimals || 0 }) + (d.suffix || "");
      const num = mk(p, { left: px(SAFE.x), top: px(y0), width: px(w), textAlign: al, fontFamily: FONT, fontWeight: 900, letterSpacing: "-.05em", lineHeight: 1, color: c.ink, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }, fmt(d.value));
      const fs = fit(num, { w, h: 9999 }, (alone ? 440 : 290) * U);
      const lab = headline(p, d.label, box(SAFE.x, y0 + fs + 30 * U, w, 230 * U), { size: 88 * U, align: al, color: c.ink, accent: c.ink, valign: "top" });
      return (t) => { const k = E.out(seg(t, .2, 1.35)); num.textContent = fmt(d.value * k); art(k, t); lab.draw(t - .35); if (alone) num.style.transform = `scale(${(1 + .08 * Math.sin(Math.PI * seg(t, 1.3, 1.6))).toFixed(3)})`; };
    },
    // Name, one line, one button; a finger presses it.
    cta(p, d) {
      p.style.background = C.bg;
      const y = cy - 330 * U, r = 130 * U, face = B.photo ? mk(p, { left: px(cx - r), top: px(y - r), width: px(r * 2), height: px(r * 2), borderRadius: "50%", objectFit: "cover" }, null, "img") : logo(p, r * 2);
      if (B.photo) face.src = B.photo; else { face.style.left = px(cx - r); face.style.top = px(y - r); }
      const name = headline(p, B.name, box(SAFE.x, y + r + 40 * U, SAFE.w, 170 * U), { size: 150 * U, align: "center", color: C.ink, valign: "top" }), y2 = y + r + 40 * U + name.el.offsetHeight + 20 * U;
      const line = label(p, d.text ? d.text.replace(/\*/g, "") : B.link || B.role, { left: px(SAFE.x), width: px(SAFE.w), top: px(y2), textAlign: "center", fontSize: px(56 * U), whiteSpace: "normal", lineHeight: 1.2, color: C.ink });
      const btn = label(p, B.cta, { fontSize: px(70 * U), padding: `${px(34 * U)} ${px(90 * U)}`, borderRadius: "999px", background: C.accent, color: C.onAccent, fontWeight: 800 }), bw = btn.offsetWidth, bh = btn.offsetHeight, by = y2 + line.offsetHeight + 60 * U;
      btn.style.left = px(cx - bw / 2); btn.style.top = px(by);
      const wave = mk(p, { left: px(cx - bw / 2), top: px(by), width: px(bw), height: px(bh), borderRadius: "999px", border: `${px(8 * U)} solid ${C.accent}` });
      const tip = mk(p, { left: px(cx + bw * .2), top: px(by + bh * .5), width: px(88 * U), height: px(88 * U), borderRadius: "50%", background: C.ink, border: `${px(6 * U)} solid ${C.bg}` });
      const T = 2;
      return (t) => {
        put(face, 1, `scale(${Math.max(0, E.back(seg(t, .05, .55))).toFixed(3)})`); name.draw(t - .2); put(line, seg(t, .6, .9));
        const press = seg(t, T - .1, T) - seg(t, T + .05, T + .3), w = E.out(seg(t, T, T + .6)), on = E.back(seg(t, .85, 1.3));
        put(btn, seg(t, .85, .95), `scale(${(Math.max(0, on) * (1 - .1 * press)).toFixed(3)})`);
        put(wave, t > T ? 1 - w : 0, `scale(${1 + .35 * w}, ${1 + .9 * w})`);
        const go = E.io(seg(t, 1.3, T - .1)), away = E.in(seg(t, T + .5, T + 1)); put(tip, seg(t, 1.3, 1.45) * .92 * (1 - away), `translate(${px((1 - go) * 260 * U + away * 200 * U)}, ${px((1 - go) * 360 * U + away * 260 * U)}) scale(${1 - .22 * press})`);
      };
    },
  };

  const stage = document.getElementById("stage");
  let live = [];
  window.ready = (async () => {
    stage.style.width = W + "px"; stage.style.height = H + "px";
    if (B.font?.file) { const f = new FontFace(B.font.family || "Brief", `url("${B.font.file}")`, { weight: "100 900" }); document.fonts.add(await f.load()); }
    await document.fonts.ready;
    live = TL.scenes.map((s, i) => { const p = document.createElement("div"); p.className = "scene"; p.style.zIndex = i; stage.appendChild(p); return { s, p, draw: KINDS[s.kind](p, s.data) }; });
    await Promise.all([...document.images].map((i) => i.decode().catch(() => { throw new Error("cannot load " + i.src); })));
    const q = new URLSearchParams(location.search);
    if (q.has("guides") && V) for (const c of ["top:0;height:250px", "bottom:0;height:340px"]) { const g = document.createElement("div"); g.style.cssText = `position:absolute;left:0;right:0;z-index:999;background:rgba(255,0,0,.25);${c}`; stage.appendChild(g); }
    const t0 = parseFloat(q.get("t") || "0"); await window.render(t0);
    if (q.has("play")) { document.body.style.zoom = Math.min(innerHeight / H, innerWidth / W); const st = performance.now() - t0 * 1000; (function loop() { window.render(((performance.now() - st) / 1000) % TL.duration); requestAnimationFrame(loop); })(); }
    return true;
  })();

  window.render = async (t) => {
    live.forEach(({ s, p, draw }, i) => {
      const on = t >= s.a && (t < s.b || (i === live.length - 1)); p.style.display = on ? "block" : "none"; if (!on) return;
      const k = s.tr ? seg(t, s.a, s.a + s.tr) : 1, next = live[i + 1]?.s, o = next?.tr && next.into === "push" ? E.io(seg(t, next.a, next.a + next.tr)) : 0;
      p.style.clipPath = k >= 1 ? "none" : s.into === "iris" ? `circle(${px((Math.hypot(W / 2, Math.max(cy, H - cy)) + 4) * E.io(k))} at 50% ${px(cy)})` : s.into === "wipe" ? `inset(0 0 0 ${((1 - E.io(k)) * 100).toFixed(3)}%)` : "none";
      p.style.transform = s.into === "push" && k < 1 ? `translateY(${((1 - E.io(k)) * 100).toFixed(3)}%)` : o ? `translateY(${(-100 * o).toFixed(3)}%)` : "none";
      draw(t - s.a, s.dur);
    });
    await loads();   // recordings: the renderer waits here for the exact frame
  };
})();
