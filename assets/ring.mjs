/* Planet Gzowo toolbar: a round dial of wall tools that slides out from behind the round wall when the camera flies in to paint.
   The tools ride a dark track around the wall and caps and sizes fan out on a second arc around the chosen chip. Color turns the
   track itself into the color ring: hue goes around, light goes across, grays sit at the bottom, metals and recent colors above. */

import { wallIcon, paintOp, SIZE_TOP } from "/assets/mural.mjs";

const TOOLS = [["spray", "Spray"], ["chalk", "Chalk"], ["neon", "Neon"], ["bands", "Rainbow"], ["roller", "Roller"], ["eraser", "Eraser"], ["wipe", "Wipe"], ["tape", "Tape"]];
const GREY = [70, 110], HSPAN = 360 - (GREY[1] - GREY[0]);
const DOTS = [4, 6, 9, 13, 18, 24, 31, 38];
const PLANET = '<rect x="5" y="1" width="6" height="1" fill="#111111"/><rect x="3" y="2" width="2" height="1" fill="#111111"/><rect x="5" y="2" width="6" height="1" fill="#4fb13a"/><rect x="11" y="2" width="2" height="1" fill="#111111"/><rect x="2" y="3" width="1" height="1" fill="#111111"/><rect x="3" y="3" width="2" height="1" fill="#4fb13a"/><rect x="5" y="3" width="1" height="1" fill="#a6e05c"/><rect x="6" y="3" width="6" height="1" fill="#4fb13a"/><rect x="12" y="3" width="1" height="1" fill="#111111"/><rect x="1" y="4" width="1" height="1" fill="#111111"/><rect x="2" y="4" width="1" height="1" fill="#4fb13a"/><rect x="3" y="4" width="8" height="1" fill="#111111"/><rect x="11" y="4" width="2" height="1" fill="#4fb13a"/><rect x="13" y="4" width="1" height="1" fill="#111111"/><rect x="1" y="5" width="1" height="1" fill="#111111"/><rect x="2" y="5" width="1" height="1" fill="#4fb13a"/><rect x="3" y="5" width="1" height="1" fill="#111111"/><rect x="4" y="5" width="2" height="1" fill="#b9472b"/><rect x="6" y="5" width="1" height="1" fill="#8a321e"/><rect x="7" y="5" width="2" height="1" fill="#b9472b"/><rect x="9" y="5" width="1" height="1" fill="#8a321e"/><rect x="10" y="5" width="1" height="1" fill="#b9472b"/><rect x="11" y="5" width="1" height="1" fill="#111111"/><rect x="12" y="5" width="1" height="1" fill="#4fb13a"/><rect x="13" y="5" width="1" height="1" fill="#111111"/><rect x="0" y="6" width="1" height="1" fill="#111111"/><rect x="1" y="6" width="2" height="1" fill="#4fb13a"/><rect x="3" y="6" width="1" height="1" fill="#111111"/><rect x="4" y="6" width="1" height="1" fill="#b9472b"/><rect x="5" y="6" width="1" height="1" fill="#8a321e"/><rect x="6" y="6" width="4" height="1" fill="#b9472b"/><rect x="10" y="6" width="1" height="1" fill="#8a321e"/><rect x="11" y="6" width="1" height="1" fill="#111111"/><rect x="12" y="6" width="2" height="1" fill="#4fb13a"/><rect x="14" y="6" width="1" height="1" fill="#111111"/><rect x="0" y="7" width="1" height="1" fill="#111111"/><rect x="1" y="7" width="1" height="1" fill="#4fb13a"/><rect x="2" y="7" width="1" height="1" fill="#111111"/><rect x="3" y="7" width="4" height="1" fill="#b9472b"/><rect x="7" y="7" width="1" height="1" fill="#8a321e"/><rect x="8" y="7" width="4" height="1" fill="#b9472b"/><rect x="12" y="7" width="1" height="1" fill="#111111"/><rect x="13" y="7" width="1" height="1" fill="#4fb13a"/><rect x="14" y="7" width="1" height="1" fill="#111111"/><rect x="0" y="8" width="1" height="1" fill="#111111"/><rect x="1" y="8" width="1" height="1" fill="#4fb13a"/><rect x="2" y="8" width="1" height="1" fill="#111111"/><rect x="3" y="8" width="1" height="1" fill="#8a321e"/><rect x="4" y="8" width="5" height="1" fill="#b9472b"/><rect x="9" y="8" width="1" height="1" fill="#8a321e"/><rect x="10" y="8" width="2" height="1" fill="#b9472b"/><rect x="12" y="8" width="1" height="1" fill="#111111"/><rect x="13" y="8" width="1" height="1" fill="#4fb13a"/><rect x="14" y="8" width="1" height="1" fill="#111111"/><rect x="0" y="9" width="1" height="1" fill="#111111"/><rect x="1" y="9" width="2" height="1" fill="#4fb13a"/><rect x="3" y="9" width="1" height="1" fill="#111111"/><rect x="4" y="9" width="2" height="1" fill="#b9472b"/><rect x="6" y="9" width="1" height="1" fill="#8a321e"/><rect x="7" y="9" width="4" height="1" fill="#b9472b"/><rect x="11" y="9" width="1" height="1" fill="#111111"/><rect x="12" y="9" width="2" height="1" fill="#4fb13a"/><rect x="14" y="9" width="1" height="1" fill="#111111"/><rect x="1" y="10" width="1" height="1" fill="#111111"/><rect x="2" y="10" width="1" height="1" fill="#4fb13a"/><rect x="3" y="10" width="1" height="1" fill="#111111"/><rect x="4" y="10" width="5" height="1" fill="#b9472b"/><rect x="9" y="10" width="1" height="1" fill="#8a321e"/><rect x="10" y="10" width="1" height="1" fill="#b9472b"/><rect x="11" y="10" width="1" height="1" fill="#111111"/><rect x="12" y="10" width="1" height="1" fill="#4fb13a"/><rect x="13" y="10" width="1" height="1" fill="#111111"/><rect x="1" y="11" width="1" height="1" fill="#111111"/><rect x="2" y="11" width="2" height="1" fill="#4fb13a"/><rect x="4" y="11" width="7" height="1" fill="#111111"/><rect x="11" y="11" width="2" height="1" fill="#4fb13a"/><rect x="13" y="11" width="1" height="1" fill="#111111"/><rect x="2" y="12" width="1" height="1" fill="#111111"/><rect x="3" y="12" width="10" height="1" fill="#4fb13a"/><rect x="13" y="12" width="1" height="1" fill="#111111"/><rect x="3" y="13" width="2" height="1" fill="#111111"/><rect x="5" y="13" width="6" height="1" fill="#4fb13a"/><rect x="11" y="13" width="2" height="1" fill="#111111"/><rect x="5" y="14" width="6" height="1" fill="#111111"/>';
const icon = (k) => (k === "done" ? `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${PLANET}</svg>` : wallIcon(k, 32));
const METAL = { chrome: "linear-gradient(160deg,#f4f6f8,#8e959e 45%,#e7eaee 60%,#6d747d)", gold: "linear-gradient(160deg,#fff2b0,#c8962a 45%,#ffe08a 60%,#9a6a12)" };
const swatch = (c) => (c === "rainbow" ? "conic-gradient(#ff2d2d,#ff8a00,#ffe600,#38e03b,#00e5ff,#2f6bff,#b14bff,#ff2d2d)" : METAL[c] || c);
const rad = (d) => (d * Math.PI) / 180;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function createRing(root, api, opts) {
  const el = document.createElement("div");
  el.className = "rg";
  el.hidden = true;
  el.setAttribute("role", "toolbar");
  el.setAttribute("aria-label", "Wall tools");
  el.innerHTML = `<i class="rg-band"></i><i class="rg-knob"></i><canvas class="rg-hue" hidden aria-hidden="true"></canvas><i class="rg-pick" hidden></i><div class="rg-chips"></div><div class="rg-fan"></div>`;
  const say = document.createElement("span");
  say.className = "rg-say";
  say.setAttribute("aria-live", "polite");
  root.append(el, say);
  const band = el.querySelector(".rg-band"), knob = el.querySelector(".rg-knob"), hue = el.querySelector(".rg-hue"), pickEl = el.querySelector(".rg-pick"), chipsEl = el.querySelector(".rg-chips"), fanEl = el.querySelector(".rg-fan");
  const defs = [...TOOLS.map(([id, label]) => ({ id, label, tool: true })), { id: "caps", label: "Cap" }, { id: "size", label: "Size" }, { id: "color", label: "Color" },
    { id: "undo", label: "Undo" }, { id: "redo", label: "Redo" }, { id: "zout", label: "Zoom out" }, { id: "zin", label: "Zoom in" }, { id: "done", label: "Planet" }];
  const chips = new Map();
  defs.forEach((d) => {
    const w = document.createElement("div");
    w.className = "rg-c" + (d.id === "color" ? " is-color" : "");
    const body = d.id === "color" ? `<i class="rg-sw" data-sw></i>` : d.id === "size" ? `<i class="rg-dot" data-dot></i>` : icon(d.id);
    w.innerHTML = `<button type="button" class="rg-b" data-rg="${d.id}" aria-label="${d.label}"${d.tool ? ' aria-pressed="false"' : ""}>${body}${d.id === "roller" ? '<span class="rg-gauge"><i data-gauge></i></span>' : ""}</button><span class="rg-l">${d.label}</span>`;
    chipsEl.append(w);
    chips.set(d.id, { ...d, w, b: w.firstChild, l: w.lastChild, a: 0 });
  });

  let G = null, open = false, fan = "", sayT = 0, closing = 0, colorOn = false, pickDrag = null, hueKey = "";

  function slots() {
    const out = {}, put = (ids, a0, a1) => { const n = ids.length; ids.forEach((id, i) => { out[id] = n === 1 ? (a0 + a1) / 2 : a0 + ((a1 - a0) * i) / (n - 1); }); };
    if (!G.port) {
      put(TOOLS.map((t) => t[0]), 128, 232);
      put(["zin", "zout"], 92, 108);
      out.color = 0; out.size = 22; out.caps = -22;
      put(["undo", "redo"], -110, -94);
      out.done = -66;
      return out;
    }
    const lim = (Math.acos(Math.min(0.98, (G.W / 2 - 40) / G.rc)) * 180) / Math.PI;
    put(TOOLS.map((t) => t[0]), 180 - lim, lim);
    put(["done", "undo", "redo", "zout", "zin", "caps", "size", "color"], -180 + lim, -lim);
    return out;
  }

  const at = (a, r) => [Math.cos(rad(a)) * r, Math.sin(rad(a)) * r];
  function place(now) {
    const S = slots(), hideR = G.rw - 34;
    chips.forEach((c) => {
      c.a = S[c.id];
      const [x, y] = at(c.a, G.rc), [hx, hy] = at(c.a, hideR), off = 33 + Math.abs(Math.cos(rad(c.a))) * 30;
      const [lx, ly] = G.port ? [x, y + (c.a > 0 ? 36 : -44)] : at(c.a, G.rc + off);
      c.open = [x, y, lx, ly];
      c.hide = [hx, hy];
      let d = Math.abs(((c.a - 180 + 540) % 360) - 180);
      if (G.port) d = Math.abs(c.a - (c.a > 0 ? 90 : -90)) * 0.6 + (c.a > 0 ? 0 : 40);
      c.dl = calm ? 0 : 0.12 + (d / 180) * 0.26;
      set(c, now);
    });
  }
  function set(c, now) {
    const s = c.b.style, l = c.l.style, o = open ? c.open : [...c.hide, ...c.hide];
    s.setProperty("--x", o[0].toFixed(1) + "px"); s.setProperty("--y", o[1].toFixed(1) + "px");
    l.setProperty("--x", o[2].toFixed(1) + "px"); l.setProperty("--y", (o[3] - 6).toFixed(1) + "px");
    s.setProperty("--sc", open ? "1" : ".45"); s.setProperty("--op", open ? "1" : "0"); l.setProperty("--op", open ? "1" : "0");
    s.setProperty("--dl", now ? "0s" : (open ? c.dl : 0) + "s"); l.setProperty("--dl", now ? "0s" : (open ? c.dl + 0.05 : 0) + "s");
  }

  function frame() {
    const { cx, cy, rw, rin, rout } = G;
    el.classList.toggle("port", !!G.port);
    [chipsEl, fanEl, knob].forEach((n) => { n.style.left = cx + "px"; n.style.top = cy + "px"; });
    Object.assign(band.style, { left: cx - rout + "px", top: cy - rout + "px", width: rout * 2 + "px", height: rout * 2 + "px" });
    const m = `radial-gradient(circle at 50% 50%, transparent ${rin - 0.5}px, #000 ${rin + 0.5}px, #000 ${rout - 0.5}px, transparent ${rout + 0.5}px)`;
    band.style.webkitMaskImage = band.style.maskImage = m;
    band.style.setProperty("--s0", (rw / rout).toFixed(3));
    const hole = `radial-gradient(circle at ${cx}px ${cy}px, transparent ${rw - 0.5}px, #000 ${rw + 0.5}px)`;
    el.style.webkitMaskImage = el.style.maskImage = hole;
    knob.style.setProperty("--kr", rin + 9 + "px");
    say.style.left = cx + "px";
    say.style.top = cy - rw + 30 + "px";
    hueSize(false);
  }

  function hueSize(paint) {
    const { cx, cy, rin, rout } = G, n = Math.ceil(rout * 2) + 2, C = n / 2, key = `${n},${rin.toFixed(1)}`;
    Object.assign(hue.style, { left: cx - C + "px", top: cy - C + "px", width: n + "px", height: n + "px" });
    if (!paint || hueKey === key) return;
    hueKey = key;
    hue.width = hue.height = n;
    const c = hue.getContext("2d"), img = c.createImageData(n, n), px = img.data;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = x + 0.5 - C, dy = y + 0.5 - C, r = Math.hypot(dx, dy);
      if (r < rin - 0.5 || r > rout + 0.5) continue;
      const a = (Math.atan2(dy, dx) * 180) / Math.PI, aa = ((a % 360) + 360) % 360, edge = Math.abs(aa - GREY[0]) < 0.35 || Math.abs(aa - GREY[1]) < 0.35;
      const col = edge ? [20, 21, 24] : colorAt(a, (r - rin) / (rout - rin)), i = (y * n + x) * 4, al = Math.max(0, Math.min(1, Math.min(r - rin + 0.5, rout + 0.5 - r)));
      px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = Math.round(al * 255);
    }
    c.putImageData(img, 0, 0);
  }
  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360;
    const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return [f(0), f(8), f(4)].map((v) => Math.round(v * 255));
  }
  const hex = (rgb) => "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("");
  function colorAt(a, t) {
    a = ((a % 360) + 360) % 360;
    t = Math.max(0, Math.min(1, t));
    if (a >= GREY[0] && a <= GREY[1]) { const v = Math.round(t * 255); return [v, v, v]; }
    return hsl(((((a - GREY[1]) % 360) + 360) % 360) / HSPAN * 360, 0.95, 0.12 + t * 0.76);
  }
  function spotOf(c) {
    if (!/^#[0-9a-f]{6}$/i.test(c)) return null;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (sat < 0.2 || l < 0.06) return [(GREY[0] + GREY[1]) / 2, l];
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    return [GREY[1] + (h / 360) * HSPAN, (l - 0.12) / 0.76];
  }
  function placePick() {
    const sp = colorOn ? spotOf(api.get().cur) : null;
    pickEl.hidden = !sp;
    if (!sp) return;
    const [x, y] = at(sp[0], G.rin + Math.max(0.08, Math.min(0.92, sp[1])) * (G.rout - G.rin));
    pickEl.style.transform = `translate(${(G.cx + x).toFixed(1)}px,${(G.cy + y).toFixed(1)}px)`;
    pickEl.style.background = api.get().cur;
  }
  function ringAt(e, loose) {
    const dx = e.clientX - G.cx, dy = e.clientY - G.cy, d = Math.hypot(dx, dy);
    if (!loose && (d < G.rin - 8 || d > G.rout + 8)) return null;
    return [(Math.atan2(dy, dx) * 180) / Math.PI, (d - G.rin) / (G.rout - G.rin)];
  }
  function choose(spot) {
    const st = api.get(), c = hex(colorAt(spot[0], spot[1]));
    api.set(st.tool === "eraser" || st.tool === "wipe" || st.tool === "tape" ? { tool: "spray", color: c } : { color: c });
    sync();
  }
  root.addEventListener("pointerdown", (e) => {
    if (!colorOn || e.target.closest(".rg-b")) return;
    const spot = ringAt(e, false);
    if (!spot) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    pickDrag = e.pointerId;
    try { root.setPointerCapture(e.pointerId); } catch (err) {}
    pickEl.classList.add("is-held");
    choose(spot);
  }, true);
  root.addEventListener("pointermove", (e) => {
    if (pickDrag !== e.pointerId) return;
    e.stopImmediatePropagation();
    choose(ringAt(e, true));
  }, true);
  const drop = (e) => {
    if (pickDrag !== e.pointerId) return;
    e.stopImmediatePropagation();
    pickDrag = null;
    pickEl.classList.remove("is-held");
    api.set({ keep: api.get().cur });
    sync();
  };
  root.addEventListener("pointerup", drop, true);
  root.addEventListener("pointercancel", drop, true);

  function colorMode(on) {
    if (on === colorOn) return;
    colorOn = on;
    const c = chips.get("color");
    el.classList.toggle("colormode", on);
    c.l.textContent = on ? "Done" : "Color";
    c.b.classList.toggle("is-open", on);
    if (on) {
      hueSize(true);
      hue.style.setProperty("--from", (c.a + 90).toFixed(1) + "deg");
      hue.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => hue.classList.add("on")));
      const st = api.get(), extra = ["chrome", "gold", ...(st.rainbow ? ["rainbow"] : []), ...(st.recent || []).filter((x) => /^#/.test(x)).slice(0, G.port ? 4 : 6)];
      spread({ ...c, a: -90 }, extra.map((v) => ({ v, label: v, html: `<i class="rg-sw" style="background:${swatch(v)}"></i>`, on: v === st.cur })), 42);
      fan = "color";
      shout("Drag around the ring for any color");
    } else {
      hue.classList.remove("on");
      setTimeout(() => { if (!colorOn) hue.hidden = true; }, calm ? 0 : 460);
    }
    placePick();
  }

  function shout(t) {
    say.textContent = t;
    say.classList.add("on");
    clearTimeout(sayT);
    sayT = setTimeout(() => say.classList.remove("on"), 1300);
  }

  function shut() {
    colorMode(false);
    if (!fan) return;
    fan = "";
    el.classList.remove("fanning");
    [...fanEl.children].forEach((n) => { const b = n.firstChild; b.style.setProperty("--sc", ".4"); b.style.setProperty("--op", "0"); b.style.setProperty("--dl", "0s"); n.lastChild && n.lastChild.style && n.lastChild.style.setProperty("--op", "0"); });
    setTimeout(() => { if (!fan) fanEl.textContent = ""; }, 260);
    chips.forEach((c) => c.b.classList.remove("is-open"));
  }

  function fits(a, R, m) { const [x, y] = at(a, R); return G.cx + x > m && G.cx + x < G.W - m && G.cy + y > m && G.cy + y < G.H - m; }
  function arcFor(c, R, m) {
    let best = null, cur = null;
    for (let d = -175; d <= 176; d++) {
      const a = c.a + d, ok = d <= 175 && fits(a, R, m);
      if (ok) { if (cur) cur[1] = a; else cur = [a, a]; continue; }
      if (!cur) continue;
      const dist = c.a < cur[0] ? cur[0] - c.a : c.a > cur[1] ? c.a - cur[1] : 0;
      if (!best || dist < best.dist - 0.5 || (Math.abs(dist - best.dist) <= 0.5 && cur[1] - cur[0] > best.seg[1] - best.seg[0])) best = { seg: cur, dist };
      cur = null;
    }
    return best ? best.seg : [c.a, c.a];
  }
  function spread(c, items, gap, rows = 1) {
    fanEl.textContent = "";
    el.classList.add("fanning");
    const m = items.some((it) => it.text) ? 58 : G.port ? 22 : 30, angles = [], radii = [], want = Math.ceil(items.length / rows), dr = G.port ? 44 : 48;
    if (G.port && !items.some((it) => it.text)) gap = Math.min(gap, 41);
    let i = 0;
    for (let row = 0; i < items.length && row < 7; row++) {
      const R = G.rout + (G.port ? 30 : 34) + row * dr, [lo, hi] = arcFor(c, R, m), step = (gap / R) * (180 / Math.PI);
      const n = Math.min(items.length - i, Math.max(1, Math.min(want, Math.floor((hi - lo) / step) + 1))), span = (n - 1) * step;
      const mid = span >= hi - lo ? (lo + hi) / 2 : Math.max(lo + span / 2, Math.min(hi - span / 2, c.a));
      for (let k = 0; k < n; k++, i++) { angles.push(mid + (k - (n - 1) / 2) * step); radii.push(R); }
    }
    items.forEach((it, i) => {
      const R = radii[i] || G.rout + 34, a = angles[i] ?? c.a;
      const w = document.createElement("div");
      w.className = "rg-c";
      w.innerHTML = `<button type="button" class="rg-b${it.cls ? " " + it.cls : ""}" data-fan="${it.v}" aria-label="${it.label}"${it.on ? ' aria-pressed="true"' : ""}>${it.html}</button>${it.text ? `<span class="rg-l">${it.text}</span>` : ""}`;
      fanEl.append(w);
      const b = w.firstChild, [x, y] = at(a, R), [hx, hy] = at(c.a, G.rout - 10);
      b.style.setProperty("--x", hx + "px"); b.style.setProperty("--y", hy + "px"); b.style.setProperty("--sc", ".4"); b.style.setProperty("--op", "0");
      if (it.text) { const l = w.lastChild, [lx, ly] = at(a, R + 24 + Math.abs(Math.cos(rad(a))) * 44); l.style.setProperty("--x", lx + "px"); l.style.setProperty("--y", ly - 6 + "px"); l.style.setProperty("--op", "0"); requestAnimationFrame(() => { l.style.setProperty("--op", "1"); l.style.setProperty("--dl", (calm ? 0 : 0.04 + i * 0.018) + "s"); }); }
      requestAnimationFrame(() => requestAnimationFrame(() => {
        b.style.setProperty("--dl", (calm ? 0 : i * 0.018) + "s");
        b.style.setProperty("--x", x.toFixed(1) + "px"); b.style.setProperty("--y", y.toFixed(1) + "px"); b.style.setProperty("--sc", "1"); b.style.setProperty("--op", "1");
      }));
    });
    c.b.classList.add("is-open");
  }

  function openFan(id) {
    if (fan === id || (id === "color" && colorOn)) { shut(); return; }
    shut();
    if (id === "color") { colorMode(true); return; }
    fan = id;
    const c = chips.get(id), st = api.get();
    if (id === "size") {
      spread(c, DOTS.map((px, i) => ({ v: String(i), label: `Size ${i + 1}`, html: `<i class="rg-dot" style="width:${Math.min(30, px)}px;height:${Math.min(30, px)}px"></i>`, on: Math.round(st.size) === i })), 46);
    } else if (id === "caps") {
      const col = st.tool === "spray" ? st.color : st.hex, d = Math.min(2, devicePixelRatio || 1);
      spread(c, st.heads.map((h) => ({ v: h.id, label: h.name, cls: "cap", html: `<canvas data-cap="${h.id}"></canvas>`, text: h.name, on: h.id === st.head })), 74);
      fanEl.querySelectorAll("[data-cap]").forEach((cv) => {
        cv.width = Math.round(52 * d); cv.height = Math.round(28 * d);
        const x = cv.getContext("2d"), pts = [], id = cv.dataset.cap;
        x.fillStyle = "#a4503a"; x.fillRect(0, 0, cv.width, cv.height);
        for (let i = 0; i <= 20; i++) pts.push(7 * d + (i / 20) * 38 * d, 14 * d + Math.sin((i / 20) * Math.PI * 2) * 6 * d);
        paintOp({ id: "-ring-" + id + col, p: 0, k: "d", c: /^#|chrome|gold|rainbow/.test(col) ? col : "#ffffff", h: id === "std" ? undefined : id, w: 4.5 * d, d: pts }, x, { x0: 0, y0: 0, r: 1 });
      });
    }
  }

  function pick(v) {
    const id = fan;
    if (id === "color") {
      api.set({ color: v, keep: v });
      shout(v === "chrome" ? "Chrome" : v === "gold" ? "Gold" : v === "rainbow" ? "Rainbow" : "Color " + v);
    } else if (id === "size") { api.set({ size: +v }); shout(`Size ${+v + 1} of ${SIZE_TOP + 1}`); }
    else if (id === "caps") { api.set({ head: v, tool: "spray" }); const h = api.get().heads.find((x) => x.id === v); shout(h ? h.name + " cap" : "Cap"); }
    shut();
    sync();
  }

  el.addEventListener("pointerdown", (e) => { if (e.target.closest(".rg-b, .rg-hue")) e.stopPropagation(); });
  el.addEventListener("click", (e) => {
    const f = e.target.closest("[data-fan]");
    if (f) { pick(f.dataset.fan); return; }
    const b = e.target.closest("[data-rg]");
    if (!b) return;
    const id = b.dataset.rg, c = chips.get(id);
    if (c.tool) { shut(); api.set({ tool: id }); shout(c.label); sync(); return; }
    if (id === "color" || id === "size" || id === "caps") { openFan(id); return; }
    shut();
    if (id === "undo") api.undo();
    else if (id === "redo") api.redo();
    else if (id === "zin") opts.zoom(1.6);
    else if (id === "zout") opts.zoom(1 / 1.6);
    else if (id === "done") opts.exit();
    sync();
  });

  function sync() {
    if (!G) return;
    const st = api.get();
    chips.forEach((c) => { if (c.tool) c.b.setAttribute("aria-pressed", String(c.id === st.tool)); });
    const t = chips.get(st.tool);
    if (t) { knob.style.transform = `rotate(${t.a}deg)`; knob.style.opacity = "1"; } else knob.style.opacity = "0";
    chips.get("color").b.querySelector("[data-sw]").style.background = swatch(st.cur);
    if (colorOn) placePick();
    const dot = chips.get("size").b.querySelector("[data-dot]"), px = DOTS[Math.max(0, Math.min(7, Math.round(st.size)))];
    dot.style.width = dot.style.height = Math.min(30, px) + "px";
    const hd = st.heads.find((h) => h.id === st.head);
    chips.get("caps").l.textContent = hd && hd.id !== "std" ? hd.name : "Cap";
    chips.get("redo").b.disabled = !st.redo;
    chips.get("caps").b.disabled = st.tool !== "spray";
  }

  return {
    get open() { return open; },
    get fan() { return !!fan; },
    layout(g) {
      G = g;
      frame();
      place(true);
      sync();
    },
    show(g) {
      clearTimeout(closing);
      G = g;
      el.hidden = false;
      open = false;
      frame();
      place(true);
      band.classList.remove("on");
      sync();
      void el.offsetWidth;
      open = true;
      band.classList.add("on");
      place(false);
    },
    hide() {
      shut();
      open = false;
      band.classList.remove("on");
      if (G) place(false);
      clearTimeout(closing);
      say.classList.remove("on");
      closing = setTimeout(() => { if (!open) el.hidden = true; }, calm ? 0 : 420);
    },
    shut,
    sync,
    roll(q) { const g = el.querySelector("[data-gauge]"); if (g) g.style.transform = `scaleX(${q})`; },
  };
}
