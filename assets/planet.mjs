/* Planet Gzowo: the plot as a tiny round planet. A ring of pixel grass with the town on it turns around a round brick wall that
   everyone paints together through the wall's own core, attached as a host. Click the wall: the camera flies in and a round
   toolbar slides out from behind it. The old endless wall stays as a look-only archive. Nothing is redrawn unless it changes. */

import { createMural, paintOp, wallSpace } from "/assets/mural.mjs";
import { wallFace } from "/assets/map.mjs";
import { createRing } from "/assets/ring.mjs";
import { SPRITES } from "/assets/planet-sprites.mjs";
import { createOrb, SHAPES } from "/assets/orb.mjs";

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)$/.test(location.hostname);
const WCX = 500, WCY = -177, WR = 500, Y0 = WCY - WR, TU = 125, HOST = 6 / 1.15, RA = 96, ZMAX = 14;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TOUCH = matchMedia("(pointer: coarse)").matches;
const inside = (x, y) => (x - WCX) ** 2 + (y - WCY) ** 2 <= WR * WR;
wallSpace({ db: LOCAL ? `http://${location.hostname}:9000` : "", ns: LOCAL ? "demo-gzowo-default-rtdb" : "", far: "planetWall", bin: "planetWallTrash", live: "planetLive", mine: "planet", inside });

const TOWN = ["launch", "windsock", "hangar", "pine", "lab", "workshop", "lamp", "arcade", "starnet", "tree", "cinema", "claw", "booth", "camp", "pond", "gull",
  "garden", "autumn", "oldwall", "board", "prints", "store", "kiosk", "museum", "exchange"];

const hash = (a, b = 0, c = 0) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const vnoise = (x, k) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i, k) * (1 - u) + hash(i + 1, k) * u; };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const GRASS = ["#a6e05c", "#7fca45", "#66b43a", "#529d31", "#3e8027"].map(rgb), OUTLINE = rgb("#1c3a17"), TIP = rgb("#c4ef7a");
const FLOWERS = ["#ffffff", "#ffd84a", "#ff8fc4", "#b9a2ff"].map(rgb), DIRT = ["#7d512f", "#6a4326", "#8f6440"].map(rgb), ROOT = rgb("#4a2e18"), PEBBLE = rgb("#a59a8e");
const STONE = ["#8d929b", "#9ca2ab", "#7f848d", "#959aa3"].map(rgb), MORTAR = rgb("#4d5159"), RIMLINE = rgb("#2e2a26");

export function createPlanet(root) {
  root.innerHTML = `<canvas class="pl-sky" aria-hidden="true"></canvas>
<div class="pl-view"><div class="pl-cam"><div class="pl-town"><canvas class="pl-grass" aria-hidden="true"></canvas></div><div class="pl-wall" role="button" tabindex="0" aria-label="The round wall, click to paint"><canvas class="pl-bricks" aria-hidden="true"></canvas><div class="pl-tiles"></div></div><canvas class="pl-rim" aria-hidden="true"></canvas></div></div><canvas class="pl-frame" aria-hidden="true"></canvas>
<canvas class="pl-ov" aria-hidden="true"></canvas><div class="pl-who" aria-hidden="true"></div><i class="pl-brush" hidden></i><span class="pl-tag" aria-hidden="true"></span>
<header class="pl-top"><img src="/assets/gzowo-labs-logo-white.svg" alt="gzowo labs"><span class="sp"></span><span class="pl-shapes" role="radiogroup" aria-label="Wall shape">${SHAPES.map(([k, n]) => `<button type="button" data-shape="${k}" role="radio" aria-checked="false">${n}</button>`).join("")}</span><span class="sp"></span><a href="/old-wall/" data-old>The old wall</a></header>
<p class="pl-hint">Drag to turn the planet. Click the wall to paint.</p>`;
  const $ = (s) => root.querySelector(s);
  const sky = $(".pl-sky"), cam = $(".pl-cam"), town = $(".pl-town"), grass = $(".pl-grass"), wall = $(".pl-wall"), bricks = $(".pl-bricks"), tilesEl = $(".pl-tiles"), rim = $(".pl-rim");
  const view = $(".pl-view"), frameCv = $(".pl-frame"), ov = $(".pl-ov"), whoEl = $(".pl-who"), brush = $(".pl-brush"), tag = $(".pl-tag"), hint = $(".pl-hint");

  let W = 1, H = 1, dpr = 1, R = 100, rw = 80, s = 0.16, port = false, home = { x: 0, y: 0, z: 1 }, zWall = 1;
  const C = { x: 0, y: 0, z: 1 };
  let theta = -Math.PI / 2, spin = 0, mode = "planet", anim = null, raf = 0, aimPt = null, painting = false, lodT = 0, idleT = 0;
  const base = [], detail = new Map(), jobs = new Set();
  let rBase = 1, rDet = 0, ovKey = "", ovCam = "";

  let fullBricks = null;
  function wallTexture() {
    const N = 1024, cv = document.createElement("canvas"), c = cv.getContext("2d");
    cv.width = cv.height = N;
    if (!fullBricks) {
      fullBricks = document.createElement("canvas");
      fullBricks.width = fullBricks.height = 400;
      const b = fullBricks.getContext("2d"), img = b.createImageData(400, 400), d = img.data;
      for (let y = 0; y < 400; y++) for (let x = 0; x < 400; x++) { const col = wallFace(x + 2, y + 11), i = (y * 400 + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; }
      b.putImageData(img, 0, 0);
    }
    c.imageSmoothingEnabled = false;
    c.drawImage(fullBricks, 0, 0, N, N);
    c.imageSmoothingEnabled = true;
    const k = N / (2 * WR);
    base.forEach((t) => c.drawImage(t.cv, t.v.x0 * k, (t.v.y0 - Y0) * k, TU * k, TU * k));
    return cv;
  }

  const holder = document.createElement("div");
  const core = createMural(holder, { headless: true, onExit() {} });
  const api = core.attach({ aim: () => aimPt, pick() {}, sync() { ring.sync(); }, roll(q) { ring.roll(q); } });
  const ring = createRing(root, api, { zoom: (f) => zoomAt(f, W / 2, H / 2, true), exit: leaveWall });
  const orb = createOrb(root, { texture: wallTexture });
  function setShape(k) {
    if (!SHAPES.some(([x]) => x === k)) k = "flat";
    orb.set(k);
    root.classList.toggle("is-3d", k !== "flat");
    root.querySelectorAll("[data-shape]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.shape === k)));
    try { localStorage.setItem("gl-planet-shape", k); } catch (e) {}
    placeOrb();
  }
  function placeOrb() { if (mode === "planet" || mode === "fly") { const w = wallScreen(); orb.place(w.x, w.y, w.r); } }
  root.addEventListener("click", (e) => { const b = e.target.closest("[data-shape]"); if (b) setShape(b.dataset.shape); });

  const toWorld = (sx, sy) => [C.x + (sx - W / 2) / C.z, C.y + (sy - H / 2) / C.z];
  const toScreen = (wx, wy) => [W / 2 + (wx - C.x) * C.z, H / 2 + (wy - C.y) * C.z];
  const toWall = (sx, sy) => { const [wx, wy] = toWorld(sx, sy); return [WCX + wx / s, WCY + wy / s]; };
  const wallScreen = () => { const [x, y] = toScreen(0, 0); return { x, y, r: rw * C.z }; };

  function layout() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    port = H > W * 1.12;
    R = port ? Math.min(W * 0.42, H * 0.3) : Math.min(W, H) * 0.345;
    rw = R * 0.8; s = rw / WR;
    home = { x: 0, y: port ? -R * 0.06 : -R * 0.04, z: 1 };
    const band = 78, gap = port ? 10 : 14;
    zWall = port ? (W / 2 - gap) / (rw * 1.085) : (H / 2 - band - gap) / (rw * 1.085);
    if (port) zWall = Math.min(zWall, (H / 2 - 2 * band) / (rw * 1.085));
    if (mode === "planet") Object.assign(C, home);
    else { C.z = Math.max(zWall, Math.min(zWall * ZMAX, C.z)); clampCam(); }
    drawSky(); drawGrass(); drawRim(); drawBricks(); placeTown(); makeBase(); placeFrame();
    if (mode === "planet") setTimeout(placeOrb);
    if (mode === "wall") clip(true);
    apply();
    if (mode === "wall") ring.layout(ringGeo());
  }

  function drawSky() {
    const k = 3, w = Math.ceil(W / k), h = Math.ceil(H / k);
    sky.width = w; sky.height = h;
    const c = sky.getContext("2d"), g = c.createImageData(w, h), d = g.data;
    for (let i = 0; i < d.length; i += 4) { d[i] = 11; d[i + 1] = 16; d[i + 2] = 48; d[i + 3] = 255; }
    const n = Math.round((w * h) / 140);
    for (let i = 0; i < n; i++) {
      const x = Math.floor(hash(i, 1) * w), y = Math.floor(hash(i, 2) * h), t = hash(i, 3), a = 0.35 + hash(i, 4) * 0.65;
      const col = t < 0.12 ? [255, 233, 176] : t < 0.25 ? [188, 212, 255] : [255, 255, 255], put = (xx, yy, f) => { if (xx < 0 || yy < 0 || xx >= w || yy >= h) return; const j = (yy * w + xx) * 4; for (let q = 0; q < 3; q++) d[j + q] = Math.round(d[j + q] + (col[q] - d[j + q]) * a * f); };
      put(x, y, 1);
      if (t > 0.93) { put(x - 1, y, 0.5); put(x + 1, y, 0.5); put(x, y - 1, 0.5); put(x, y + 1, 0.5); }
    }
    c.putImageData(g, 0, 0);
  }

  function drawGrass() {
    const pk = R / RA, OUT = 8, N = (RA + OUT) * 2, CIRC = Math.round(2 * Math.PI * RA);
    grass.width = grass.height = N;
    Object.assign(grass.style, { left: -N / 2 * pk + "px", top: -N / 2 * pk + "px", width: N * pk + "px", height: N * pk + "px" });
    const c = grass.getContext("2d"), img = c.createImageData(N, N), d = img.data, M = N / 2;
    const tuft = (u) => {
      const cl = vnoise(u / 7, 5), base = hash(u, 1) < 0.55 ? 1 + Math.floor(hash(u, 2) * 2) : 0;
      return base + (cl > 0.6 ? Math.floor((cl - 0.6) * 12 * (0.5 + hash(u, 3))) : 0);
    };
    const heights = new Array(CIRC).fill(0).map((_, u) => tuft(u)), gd = (u) => 11 + (hash(u, 11) < 0.3 ? 1 : 0) + (hash(u, 12) < 0.08 ? 1 : 0);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = x + 0.5 - M, dy = y + 0.5 - M, r = Math.hypot(dx, dy);
      if (r > RA + OUT || r < RA - 17) continue;
      const u = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * CIRC) % CIRC, v = RA - r, iv = Math.floor(v);
      let col = null;
      if (v < 0) {
        const h = heights[u], up = -v;
        if (up < h) col = up >= h - 1 ? (h >= 3 && hash(u, 7) < 0.09 ? FLOWERS[Math.floor(hash(u, 8) * FLOWERS.length)] : TIP) : GRASS[up < h / 2 ? 2 : 1];
        else if (up < h + 1) col = OUTLINE;
      } else if (v < gd(u)) {
        let k = v < 1.5 ? 0 : v < 4 ? 1 : v < 7.5 ? 2 : v < 10 ? 3 : 4;
        const n = hash(u, iv, 3);
        if (n < 0.18) k = Math.min(4, k + 1); else if (n > 0.95) k = Math.max(0, k - 1);
        if (hash(u, 4) < 0.28 && v > 1 && v < 1 + hash(u, 5) * 5) k = Math.min(4, k + 1);
        col = GRASS[k];
        if (v > 2 && v < 8 && hash(u, iv, 9) < 0.01) col = FLOWERS[Math.floor(hash(u, iv, 10) * FLOWERS.length)];
      } else if (v < 16.5) {
        col = DIRT[hash(u, iv, 13) < 0.2 ? 1 : hash(u, iv, 14) < 0.12 ? 2 : 0];
        if (hash(u, 15) < 0.1 && v < gd(u) + 1 + hash(u, 16) * 3) col = ROOT;
        if (hash(u, iv, 17) < 0.035) col = PEBBLE;
      }
      if (!col) continue;
      const i = (y * N + x) * 4;
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  }

  function drawRim() {
    const pk = R / RA, r0 = (rw / R) * RA, r1 = r0 + 6.4, N = Math.ceil(r1 + 2) * 2, M = N / 2;
    rim.width = rim.height = N;
    Object.assign(rim.style, { left: -M * pk + "px", top: -M * pk + "px", width: N * pk + "px", height: N * pk + "px" });
    const c = rim.getContext("2d"), img = c.createImageData(N, N), d = img.data, CIRC = Math.round(2 * Math.PI * r1);
    const cut = [];
    for (let u = 0, i = 0; u < CIRC; i++) { cut.push(u); u += 6 + Math.floor(hash(i, 21) * 4); }
    const stoneOf = (u, off) => { const w = (u + off) % CIRC; let lo = 0, hi = cut.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cut[m] <= w) lo = m; else hi = m - 1; } return [lo, w - cut[lo], (cut[lo + 1] ?? CIRC) - cut[lo]]; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = x + 0.5 - M, dy = y + 0.5 - M, r = Math.hypot(dx, dy);
      if (r > r1 + 1 || r < r0 - 3) continue;
      const a = Math.atan2(dy, dx), u = Math.floor(((a + Math.PI) / (2 * Math.PI)) * CIRC), i = (y * N + x) * 4;
      const lit = Math.cos(a + (3 * Math.PI) / 4);
      if (r < r0) {
        const depth = r0 - r, al = (depth < 1 ? 0.5 : depth < 2 ? 0.3 : 0.14) * (0.55 + 0.45 * Math.max(0, lit)) * ((x + y) % 2 && depth >= 2 ? 0 : 1);
        d[i] = 20; d[i + 1] = 10; d[i + 2] = 8; d[i + 3] = Math.round(al * 255);
        continue;
      }
      if (r > r1) { d[i] = RIMLINE[0]; d[i + 1] = RIMLINE[1]; d[i + 2] = RIMLINE[2]; d[i + 3] = 255; continue; }
      const course = r - r0 < 3.2 ? 0 : 1, [k, at, len] = stoneOf(u, course ? 3 : 0), rr = course ? r - r0 - 3.2 : r - r0;
      let col;
      if (at === 0 || rr < 0.8) col = MORTAR;
      else {
        const base = STONE[Math.floor(hash(k, course, 22) * STONE.length)];
        let f = lit * 0.12 + (rr > 2.2 ? -0.1 : rr < 1.8 ? 0.06 : 0) + (at === 1 ? 0.06 : at === len - 1 ? -0.08 : 0) + (hash(u, Math.floor(r), 23) < 0.08 ? -0.07 : 0);
        col = base.map((v) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)))));
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    frameCv.width = frameCv.height = N;
    frameCv.getContext("2d").drawImage(rim, 0, 0);
    frameCv.dataset.size = N * pk;
  }
  function placeFrame() {
    const d = +frameCv.dataset.size * zWall;
    Object.assign(frameCv.style, { left: W / 2 - d / 2 + "px", top: H / 2 - d / 2 + "px", width: d + "px", height: d + "px" });
  }
  function clip(on) {
    view.style.clipPath = on ? `circle(${(rw * zWall).toFixed(1)}px at ${W / 2}px ${H / 2}px)` : "";
    root.classList.toggle("is-framed", on);
  }

  function drawBricks() {
    const N = 400, M = 200;
    if (bricks.width !== N) {
      bricks.width = bricks.height = N;
      const c = bricks.getContext("2d"), img = c.createImageData(N, N), d = img.data;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (Math.hypot(x + 0.5 - M, y + 0.5 - M) > M + 1) continue;
        const col = wallFace(x + 2, y + 11), i = (y * N + x) * 4;
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
      c.putImageData(img, 0, 0);
    }
    Object.assign(wall.style, { left: -rw + "px", top: -rw + "px", width: rw * 2 + "px", height: rw * 2 + "px" });
    Object.assign(bricks.style, { left: "0px", top: "0px", width: rw * 2 + "px", height: rw * 2 + "px" });
  }

  function placeTown() {
    town.querySelectorAll(".pl-slot").forEach((n) => n.remove());
    const dims = TOWN.map((name) => {
      const S = SPRITES[name], h = S.tall / S.ay, w = (h * S.w) / S.h;
      return { name, S, w, h, foot: (S.body[1] - S.body[0]) * w + 3 };
    });
    const sum = dims.reduce((a, d) => a + d.foot, 0), p = (2 * Math.PI * R * 0.95) / sum, gap = (2 * Math.PI * R * 0.05) / dims.length;
    let at = 0;
    dims.forEach(({ name, S, w, h, foot }, i) => {
      const bw = w * p, bh = h * p, f = foot * p, mid = ((S.body[0] + S.body[1]) / 2 - S.ax) * bw;
      if (i) at += f / 2;
      const a = ((at - mid) / R) * (180 / Math.PI);
      at += f / 2 + gap;
      const slot = document.createElement("i");
      slot.className = "pl-slot";
      slot.style.transform = `rotate(${a.toFixed(3)}deg)`;
      const im = new Image();
      im.className = "pl-b" + (S.label ? "" : " prop");
      im.alt = S.label || "";
      im.draggable = false;
      im.decoding = "async";
      im.src = `/assets/planet/${name}.webp`;
      if (S.label) im.dataset.name = S.label;
      if (name === "oldwall") im.dataset.old = "1";
      Object.assign(im.style, { left: (-S.ax * bw).toFixed(1) + "px", top: (-R + 0.8 * p - S.ay * bh).toFixed(1) + "px", width: bw.toFixed(1) + "px", height: bh.toFixed(1) + "px" });
      slot.append(im);
      town.append(slot);
    });
  }

  function apply() {
    cam.style.transform = `translate(${(W / 2 - C.x * C.z).toFixed(2)}px,${(H / 2 - C.y * C.z).toFixed(2)}px) scale(${C.z.toFixed(4)})`;
    town.style.transform = `rotate(${theta.toFixed(5)}rad)`;
  }

  function clampCam() {
    const lim = Math.max(0, rw * (1 - zWall / C.z)), d = Math.hypot(C.x, C.y);
    if (d > lim) { C.x *= lim / (d || 1); C.y *= lim / (d || 1); }
  }

  function tileOf(i, j, r, kind) {
    const x0 = i * TU, y0 = Y0 + j * TU, cv = document.createElement("canvas");
    cv.width = cv.height = Math.round(TU * r);
    Object.assign(cv.style, { left: x0 * s + "px", top: (y0 - Y0) * s + "px", width: TU * s + "px", height: TU * s + "px" });
    const t = { ext: true, mode: "wall", ready: true, kind, i, j, cv, c: cv.getContext("2d"), v: { x0, y0, r }, x1: x0 + TU, y1: y0 + TU, last: "", dirty: false, job: null, again: false, want: r,
      redraw() { queue(t); } };
    return t;
  }
  const near = (i, j) => { const cx = Math.max(i * TU, Math.min(WCX, (i + 1) * TU)), cy = Math.max(Y0 + j * TU, Math.min(WCY, Y0 + (j + 1) * TU)); return Math.hypot(cx - WCX, cy - WCY) < WR; };

  function makeBase() {
    const want = Math.max(1, Math.min(2, 2 ** Math.ceil(Math.log2(Math.max(0.5, zWall * s * dpr) - 1e-6))));
    if (base.length && want === rBase) { base.forEach((t) => Object.assign(t.cv.style, { left: t.v.x0 * s + "px", top: (t.v.y0 - Y0) * s + "px", width: TU * s + "px", height: TU * s + "px" })); detail.forEach((t) => Object.assign(t.cv.style, { left: t.v.x0 * s + "px", top: (t.v.y0 - Y0) * s + "px", width: TU * s + "px", height: TU * s + "px" })); return; }
    rBase = want;
    base.forEach((t) => { api.tiles.delete(t); jobs.delete(t); t.cv.remove(); });
    base.length = 0;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      if (!near(i, j)) continue;
      const t = tileOf(i, j, rBase, "base");
      tilesEl.prepend(t.cv);
      base.push(t);
      api.tiles.add(t);
      queue(t);
    }
  }

  function queue(t) {
    if (t.job) { t.again = true; return; }
    const r = t.want || t.v.r, back = document.createElement("canvas");
    back.width = back.height = Math.round(TU * r);
    t.job = { list: api.ops(t.v.x0 - 1, t.v.y0 - 1, t.x1 + 1, t.y1 + 1), i: 0, back, c: back.getContext("2d"), v: { x0: t.v.x0, y0: t.v.y0, r } };
    jobs.add(t);
    wake();
  }
  function pump(budget) {
    const t0 = performance.now(), [mx, my] = toWall(W / 2, H / 2);
    const order = [...jobs].sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "detail" ? -1 : 1) || Math.hypot(a.v.x0 + TU / 2 - mx, a.v.y0 + TU / 2 - my) - Math.hypot(b.v.x0 + TU / 2 - mx, b.v.y0 + TU / 2 - my));
    for (const t of order) {
      const j = t.job;
      while (j.i < j.list.length && performance.now() - t0 < budget) paintOp(j.list[j.i++], j.c, j.v);
      if (j.i < j.list.length) break;
      Object.assign(j.back.style, { left: t.cv.style.left, top: t.cv.style.top, width: t.cv.style.width, height: t.cv.style.height });
      if (t.cv.parentNode) t.cv.replaceWith(j.back);
      t.cv = j.back; t.c = j.c; t.v = j.v;
      t.last = j.list.length ? j.list[j.list.length - 1].id : "";
      t.job = null;
      jobs.delete(t);
      if (t.again) { t.again = false; queue(t); }
    }
  }

  function visibleTiles() {
    const [ux0, uy0] = toWall(0, 0), [ux1, uy1] = toWall(W, H), out = [];
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      if (!near(i, j)) continue;
      if ((i + 1) * TU < ux0 || i * TU > ux1 || Y0 + (j + 1) * TU < uy0 || Y0 + j * TU > uy1) continue;
      out.push([i, j]);
    }
    return out;
  }
  function lod() {
    lodT = 0;
    const dp = C.z * s * dpr, cap = TOUCH ? 4 : 8;
    const want = mode === "wall" && dp > rBase * 1.35 ? Math.min(cap, 2 ** Math.ceil(Math.log2(dp) - 0.15)) : 0;
    if (!want) { detail.forEach(dropDetail); detail.clear(); rDet = 0; return; }
    const vis = new Set(visibleTiles().map(([i, j]) => i + "," + j));
    detail.forEach((t, k) => { if (!vis.has(k) || t.v.r !== want && !t.job) { if (!vis.has(k)) { dropDetail(t); detail.delete(k); } else { t.want = want; queue(t); } } });
    vis.forEach((k) => {
      if (detail.has(k)) return;
      const [i, j] = k.split(",").map(Number), t = tileOf(i, j, want, "detail");
      t.cv.width = t.cv.height = 1;
      tilesEl.append(t.cv);
      detail.set(k, t);
      api.tiles.add(t);
      queue(t);
    });
    rDet = want;
  }
  function dropDetail(t) { api.tiles.delete(t); jobs.delete(t); t.job = null; t.cv.remove(); }
  const lodSoon = () => { clearTimeout(lodT); lodT = setTimeout(lod, 140); };

  function overlay() {
    const key = api.propsKey() + "|" + api.inkV() + "|" + api.liveKey(), w = wallScreen(), camKey = `${C.x.toFixed(2)},${C.y.toFixed(2)},${C.z.toFixed(4)},${W},${H}`;
    if (key === ovKey && camKey === ovCam) return;
    ovKey = key; ovCam = camKey;
    const inks = api.inks(), boxes = api.propBoxes(), live = api.liveBox(), fr = rw * zWall;
    const x0 = Math.max(0, Math.floor(Math.max(w.x - w.r, W / 2 - fr))), y0 = Math.max(0, Math.floor(Math.max(w.y - w.r, H / 2 - fr))), x1 = Math.min(W, Math.ceil(Math.min(w.x + w.r, W / 2 + fr))), y1 = Math.min(H, Math.ceil(Math.min(w.y + w.r, H / 2 + fr)));
    if (mode !== "wall" || (!inks.length && !boxes.length && !live) || x1 <= x0 || y1 <= y0) { if (ov.width > 1) { ov.width = ov.height = 1; } return; }
    const cw = Math.round((x1 - x0) * dpr), ch = Math.round((y1 - y0) * dpr);
    if (ov.width !== cw || ov.height !== ch) { ov.width = cw; ov.height = ch; }
    Object.assign(ov.style, { left: x0 + "px", top: y0 + "px", width: x1 - x0 + "px", height: y1 - y0 + "px" });
    const c = ov.getContext("2d"), [ux, uy] = toWall(x0, y0), v = { x0: ux, y0: uy, r: C.z * s * dpr };
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, cw, ch);
    c.save();
    c.beginPath();
    c.arc((w.x - x0) * dpr, (w.y - y0) * dpr, w.r * dpr, 0, Math.PI * 2);
    c.clip();
    c.beginPath();
    c.arc((W / 2 - x0) * dpr, (H / 2 - y0) * dpr, fr * dpr, 0, Math.PI * 2);
    c.clip();
    api.drawProps(c, v, cw, ch, dpr);
    inks.forEach((o) => paintOp(o, c, v));
    api.drawLive(c, v, cw, ch, dpr);
    c.restore();
  }

  const marks = new Map();
  function others() {
    const list = mode === "wall" ? api.others() : [], seen = new Set();
    list.forEach((o) => {
      if (!inside(o.x, o.y)) return;
      const [sx, sy] = toScreen((o.x - WCX) * s, (o.y - WCY) * s);
      if (Math.hypot(sx - W / 2, sy - H / 2) > rw * zWall) return;
      seen.add(o.sid);
      let m = marks.get(o.sid);
      if (!m) { m = document.createElement("span"); m.style.position = "absolute"; m.innerHTML = "<i></i><b></b>"; whoEl.append(m); marks.set(o.sid, m); }
      const [wx, wy] = [(o.x - WCX) * s, (o.y - WCY) * s], [x, y] = toScreen(wx, wy);
      m.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      m.firstChild.style.background = /^#/.test(o.c) ? o.c : "#fff";
      if (m.lastChild.textContent !== o.name) m.lastChild.textContent = o.name;
    });
    marks.forEach((m, k) => { if (!seen.has(k)) { m.remove(); marks.delete(k); } });
  }

  function wake() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(t) {
    raf = 0;
    let more = false;
    if (anim) {
      const k = Math.min(1, (t - anim.t0) / anim.ms), e = anim.ease(k);
      C.x = anim.a.x + (anim.b.x - anim.a.x) * e;
      C.y = anim.a.y + (anim.b.y - anim.a.y) * e;
      C.z = Math.exp(Math.log(anim.a.z) + (Math.log(anim.b.z) - Math.log(anim.a.z)) * e);
      if (k >= 1) { const done = anim.done; anim = null; if (done) done(); }
      more = true;
    }
    if (mode === "planet" && !drag) {
      if (Math.abs(spin) > 0.00002) { theta += spin * 16; spin *= 0.95; more = true; }
      else if (!calm && performance.now() > idleT) { theta += 0.00009 * 16; more = true; }
    }
    apply();
    if (jobs.size) { pump(7); more = true; }
    if (mode === "wall") { overlay(); others(); more = true; }
    if (more && !document.hidden) raf = requestAnimationFrame(frame);
  }

  function fly(to, ms, ease, done) {
    anim = { a: { ...C }, b: to, t0: performance.now(), ms: calm ? 1 : ms, ease, done };
    wake();
  }
  const easeOut = (k) => 1 - Math.pow(2, -10 * k) * (1 - k * 0.0);
  const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

  function ringGeo() {
    const r = rw * zWall, rin = r * 1.085 + 6, rout = rin + (port ? 70 : 78);
    return { cx: W / 2, cy: H / 2, rw: r, rin, rout, rc: rin + 30, W, H, port };
  }
  function enterWall() {
    if (mode !== "planet") return;
    mode = "fly";
    orb.show(false);
    root.classList.add("is-wall");
    hint.classList.add("gone");
    tag.classList.remove("on");
    spin = 0;
    fly({ x: 0, y: 0, z: zWall }, 760, easeInOut, () => {
      mode = "wall";
      clip(true);
      ring.show(ringGeo());
      lodSoon();
      wake();
    });
  }
  function leaveWall() {
    if (mode !== "wall") return;
    if (painting) { api.up(true); painting = false; }
    mode = "fly";
    ring.hide();
    api.leave();
    brush.hidden = true;
    marks.forEach((m) => m.remove()); marks.clear();
    ov.width = ov.height = 1;
    const out = () => {
      clip(false);
      root.classList.remove("is-wall");
      fly({ ...home }, 720, easeInOut, () => { mode = "planet"; lod(); idleT = performance.now() + 4000; placeOrb(); orb.refresh(); orb.show(true); wake(); });
    };
    if (C.z > zWall * 1.02 || Math.hypot(C.x, C.y) > 1) fly({ x: 0, y: 0, z: zWall }, 380, easeInOut, () => setTimeout(out, calm ? 0 : 60));
    else setTimeout(out, calm ? 0 : 160);
  }

  function zoomAt(f, sx, sy, smooth) {
    if (mode !== "wall") return;
    const [wx, wy] = toWorld(sx, sy), z = Math.max(zWall, Math.min(zWall * ZMAX, C.z * f));
    const to = { x: wx - (sx - W / 2) / z, y: wy - (sy - H / 2) / z, z };
    const keep = { ...C };
    Object.assign(C, to); clampCam(); Object.assign(to, { x: C.x, y: C.y }); Object.assign(C, keep);
    if (smooth) fly(to, 320, easeOut, lodSoon);
    else { Object.assign(C, to); apply(); lodSoon(); wake(); }
  }
  function panBy(dx, dy) {
    if (mode !== "wall") return;
    C.x += dx / C.z; C.y += dy / C.z;
    clampCam(); apply(); lodSoon(); wake();
  }

  function setAim(e) {
    const [ux, uy] = toWall(e.clientX, e.clientY);
    aimPt = { x: ux, y: uy, ppu: C.z * s * HOST };
    return aimPt;
  }
  function brushAt(e) {
    if (TOUCH || mode !== "wall" || !onWall(e)) { brush.hidden = true; return; }
    setAim(e);
    const st = api.get(), d = Math.max(4, api.width() * C.z * s);
    brush.hidden = false;
    brush.classList.toggle("roll", st.tool === "roller" || st.tool === "wipe");
    Object.assign(brush.style, { width: d + "px", height: d + "px", transform: `translate(${(e.clientX - d / 2).toFixed(1)}px,${(e.clientY - d / 2).toFixed(1)}px)` });
  }
  const onWall = (e) => Math.hypot(e.clientX - W / 2, e.clientY - H / 2) <= rw * zWall;
  const onBand = (e) => Math.hypot(e.clientX - W / 2, e.clientY - H / 2) <= ringGeo().rout + 4;

  const touches = new Map();
  let drag = null, pinch = null;
  const two = () => { const p = [...touches.values()]; return { x: (p[0][0] + p[1][0]) / 2, y: (p[0][1] + p[1][1]) / 2, d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) || 1 }; };
  const angleAt = (e) => { const [x, y] = toScreen(0, 0); return Math.atan2(e.clientY - y, e.clientX - x); };

  root.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".pl-top, .rg-b, .rg-hue")) return;
    if (e.pointerType === "touch") touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (mode === "wall" && touches.size >= 2) {
      if (painting) { api.up(true); painting = false; }
      pinch = two();
      drag = null;
      return;
    }
    if (mode === "wall") {
      ring.shut();
      if (onWall(e) && e.button === 0) {
        e.preventDefault();
        try { root.setPointerCapture(e.pointerId); } catch (err) {}
        setAim(e);
        api.down();
        painting = api.painting() || api.busy();
        drag = { id: e.pointerId, paint: true };
        wake();
        return;
      }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, out: true, moved: false };
      return;
    }
    if (mode !== "planet") return;
    idleT = performance.now() + 6000;
    if (orb.shape !== "flat") { const w = wallScreen(); if (Math.hypot(e.clientX - w.x, e.clientY - w.y) <= w.r) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, orb: true, moved: false }; try { root.setPointerCapture(e.pointerId); } catch (err) {} return; } }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a0: angleAt(e), th0: theta, moved: false, last: [performance.now(), theta], v: 0 };
    spin = 0;
    try { root.setPointerCapture(e.pointerId); } catch (err) {}
  });
  root.addEventListener("pointermove", (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch) {
      if (touches.size < 2) return;
      const now = two(), [wx, wy] = toWorld(pinch.x, pinch.y);
      C.z = Math.max(zWall, Math.min(zWall * ZMAX, (C.z * now.d) / pinch.d));
      C.x = wx - (now.x - W / 2) / C.z; C.y = wy - (now.y - H / 2) / C.z;
      clampCam(); apply(); pinch = now; lodSoon(); wake();
      return;
    }
    if (mode === "wall") {
      if (drag && drag.paint && e.pointerId === drag.id) {
        const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
        for (const ev of list.length ? list : [e]) { setAim(ev); api.move(); }
        brushAt(e);
        wake();
        return;
      }
      if (drag && drag.out && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true;
      if (!e.buttons) { if (onWall(e)) { setAim(e); api.hover(); } brushAt(e); }
      return;
    }
    if (!drag || e.pointerId !== drag.id) { hover(e); return; }
    if (drag.orb) {
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) { drag.moved = true; hint.classList.add("gone"); }
      if (drag.moved) orb.drag(e.clientX - drag.lx, e.clientY - drag.ly, wallScreen().r);
      drag.lx = e.clientX; drag.ly = e.clientY;
      return;
    }
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) { drag.moved = true; tag.classList.remove("on"); hint.classList.add("gone"); }
    if (!drag.moved) return;
    let da = angleAt(e) - drag.a0;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    theta = drag.th0 + da;
    const now = performance.now(), [t0, th] = drag.last;
    if (now - t0 > 12) { drag.v = (theta - th) / (now - t0); drag.last = [now, theta]; }
    apply();
  });
  const up = (e) => {
    touches.delete(e.pointerId);
    if (pinch) { if (touches.size < 2) pinch = null; return; }
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (d.paint) { api.up(e.type === "pointercancel"); painting = false; wake(); return; }
    if (mode === "wall") { if (d.out && !d.moved && e.type === "pointerup" && !e.target.closest(".rg-b, .rg-hue") && !onBand(e)) leaveWall(); return; }
    if (mode !== "planet") return;
    if (d.orb) { if (d.moved) orb.release(); else if (e.type === "pointerup") enterWall(); return; }
    if (d.moved) { spin = Math.max(-0.006, Math.min(0.006, d.v)); idleT = performance.now() + 5000; wake(); return; }
    if (e.type !== "pointerup") return;
    const b = e.target.closest && e.target.closest(".pl-b");
    if (b && b.dataset.old) { location.href = "/old-wall/"; return; }
    const w = wallScreen();
    if (Math.hypot(e.clientX - w.x, e.clientY - w.y) <= w.r) enterWall();
  };
  root.addEventListener("pointerup", up);
  root.addEventListener("pointercancel", up);
  root.addEventListener("pointerleave", () => { brush.hidden = true; });

  function hover(e) {
    const b = e.target.closest && e.target.closest(".pl-b[data-name]");
    if (!b || mode !== "planet") { tag.classList.remove("on"); return; }
    const r = b.getBoundingClientRect();
    tag.textContent = b.dataset.name;
    tag.style.left = r.left + r.width / 2 + "px";
    tag.style.top = r.top - 6 + "px";
    tag.classList.add("on");
  }

  root.addEventListener("wheel", (e) => {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1;
    if (mode === "planet") {
      idleT = performance.now() + 6000;
      theta += ((Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit) * 0.0016;
      spin = 0; hint.classList.add("gone"); tag.classList.remove("on");
      wake();
      return;
    }
    if (mode !== "wall") return;
    const mouse = e.deltaMode === 1 || (Math.abs(e.deltaY) >= 40 && e.deltaX === 0 && Number.isInteger(e.deltaY));
    if (e.ctrlKey || mouse) zoomAt(Math.exp(-e.deltaY * unit * (e.ctrlKey ? 0.012 : 0.0022)), e.clientX, e.clientY, false);
    else panBy(e.deltaX * unit, e.deltaY * unit);
    brushAt(e);
  }, { passive: false });

  wall.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && mode === "planet") { e.preventDefault(); enterWall(); } });
  addEventListener("keydown", (e) => {
    const tagN = (e.target && e.target.tagName) || "";
    if (tagN === "INPUT" || tagN === "TEXTAREA") return;
    if (mode === "planet") {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { theta += (e.key === "ArrowLeft" ? -1 : 1) * 0.12; idleT = performance.now() + 6000; wake(); }
      return;
    }
    if (mode !== "wall") return;
    const k = e.key.toLowerCase();
    if (e.key === "Escape") { if (ring.fan) ring.shut(); else leaveWall(); return; }
    if ((e.metaKey || e.ctrlKey) && k === "z") { e.preventDefault(); if (e.shiftKey) api.redo(); else api.undo(); ring.sync(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const step = 60;
    if (k === "a" || e.key === "ArrowLeft") panBy(-step, 0);
    else if (k === "d" || e.key === "ArrowRight") panBy(step, 0);
    else if (k === "w" || e.key === "ArrowUp") panBy(0, -step);
    else if (k === "s" || e.key === "ArrowDown") panBy(0, step);
    else if (k === "e" || k === "=" || k === "+") zoomAt(1.4, W / 2, H / 2, true);
    else if (k === "q" || k === "-") zoomAt(1 / 1.4, W / 2, H / 2, true);
  });

  addEventListener("resize", () => { layout(); lodSoon(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  layout();
  let saved = "flat";
  try { saved = localStorage.getItem("gl-planet-shape") || "flat"; } catch (e) {}
  setShape(saved);
  setTimeout(() => orb.refresh(), 1500);
  wake();
  window.gzPlanet = { enter: enterWall, leave: leaveWall, mode: () => mode, cam: () => ({ ...C, zWall }), api, spin(v) { theta = v; apply(); } };
  return window.gzPlanet;
}

createPlanet(document.getElementById("pl"));
