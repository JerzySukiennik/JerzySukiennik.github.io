/* Gzowo Labs scene: the plot in endless summer. One table of sprites, one layout for wide screens and one for phones,
   and the sky, hills, grass, path and river painted once at art-pixel size, so the browser only has to scale them up. */

import { MAP } from "/assets/map.mjs";
import { raster, land, water, noise } from "/assets/soil.mjs";

export const SKY = ["#1668dc", "#2f86ec", "#58a6f4", "#8cc8f9", "#c3e5fb", "#e9f6f7"];
export const GRASS = { top: "#7ed348", bottom: "#4fb437", dark: "#43a232", darker: "#35892c", light: "#a4ea62", bank: "#378a2c" };
export const HILLS = "#63b56a";
export const FLOWERS = ["#ffffff", "#ffe14d", "#ff7ac0", "#b98bff", "#ffffff", "#ff9a4d"];
const PATH = { base: "#f0cd8f", edge: "#c4965a", light: "#fbe3b2", pebble: "#b98a52" };
const WATER = ["#1668d8", "#1d78e4", "#2a8bee", "#46a4f5"];

/* Sprite size in pixels and the height it has on the plot, where a person is 92 tall. */
export const SPRITES = {
  arcade: { w: 398, h: 600, t: 284 }, lab: { w: 479, h: 524, t: 262 }, workshop: { w: 479, h: 344, t: 158 }, billboard: { w: 403, h: 500, t: 250 },
  console: { w: 159, h: 184, t: 84 }, windsock: { w: 143, h: 276, t: 132 },
  lectern: { w: 137, h: 216, t: 98 }, signpost: { w: 204, h: 248, t: 118 }, bench: { w: 169, h: 140, t: 58 }, lamp: { w: 59, h: 268, t: 130 },
  tree1: { w: 510, h: 524, t: 262 }, tree2: { w: 307, h: 540, t: 262 }, tree3: { w: 393, h: 356, t: 172 }, pine: { w: 341, h: 600, t: 296 }, bush: { w: 203, h: 140, t: 60 },
  ship: { w: 200, h: 782, t: 0 },
  booster: { w: 230, h: 787, t: 0 },
  dock: { w: 590, h: 164, t: 78 }, sailboat: { w: 245, h: 300, t: 138 }, gull: { w: 83, h: 96, t: 42 },
  cloud1: { w: 301, h: 168, t: 82 }, cloud2: { w: 317, h: 236, t: 112 }, cloud3: { w: 448, h: 124, t: 58 }, cloud4: { w: 198, h: 92, t: 42 }, sun: { w: 184, h: 184, t: 88 }, kayak3: { w: 346, h: 62, t: 31 }, kayak1: { w: 332, h: 60, t: 30 }, kayak2: { w: 343, h: 60, t: 30 },
};
/* Points on the sprites, as parts of their size: the billboard screen (clockwise from the top left), doors, the lift and the crew walkway. */
export const SCREEN = [[0.2, 0.199], [0.885, 0.087], [0.885, 0.438], [0.2, 0.551]];
export const LAB_DOOR = [0.485, 0.632, 0.758, 0.984];
export const WALL_ART = [2004, 147];

export function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
const inside = (b, [x, y]) => [b.x + b.w * x, b.y + b.h * y];

/* What a tilted and slanted thing does to a point on it: both turn around the middle of its foot. */
const RAD = Math.PI / 180;
export function bend(o, x, y) { const t = Math.tan((o.turn || 0) * RAD), a = (o.rot || 0) * RAD, dx = x - o.cx, dy = y - o.base + dx * t; return [o.cx + dx * Math.cos(a) - dy * Math.sin(a), o.base + dx * Math.sin(a) + dy * Math.cos(a)]; }
export const bendCss = (o, flip = true) => [o.rot && `rotate(${o.rot}deg)`, o.turn && `skewY(${o.turn}deg)`, flip && o.flip && "scaleX(-1)"].filter(Boolean).join(" ");

/* The launch site in its own units: x to the right from its left edge, height above its ground. */
export const PAD = { full: 535, w: 191, body: 40, cx: 34, seat: 54, booster: 210, ship: 208, dock: 7, floor: 417, door: [158, 11], room: 23, arms: 330, catchBooster: 179, catchShip: 166 };
function pad(g, x, y, k = 1) { const s = g.s * k; return { x: x - PAD.w * s, y, s, w: PAD.w * s, h: 520 * s, at: (u, h) => [x - PAD.w * s + u * s, y - h * s] }; }

/* Reads a map for one screen: everything in pixels. */
const STOPS = { wide: ["workshop", "arcade", "lab", "signpost", "lectern", "billboard"], tall: ["signpost", "arcade", "workshop", "billboard", "lab", "lectern"] };
function read(m, V, view, phone) {
  const f = V / 390, VX = Math.min(V, view * 1.95), x0 = (V - VX) / 2, s = phone ? 0.72 * f : Math.min(view / 870, V / 1440);
  const X = phone ? (x) => x * f : (x) => x0 + x * VX, Y = phone ? X : (y) => y * view, H = phone ? X(m.height) : view;
  const at = (o, n = o.n) => { const S = SPRITES[n], h = S.t * s * (o.k || 1), w = (h * S.w) / S.h, x = X(o.x), y = Y(o.y); return { sprite: n, x: x - w / 2, y: y - h, w, h, cx: x, base: y, zi: Y(o.y + (o.z || 0)), rot: o.rot || 0, turn: o.turn || 0, flip: !!o.flip }; };
  const spot = ([x, y, w = 1]) => [X(x), Y(y), w], edge = ([x, y, w = 1]) => [phone ? X(x) : x < 0 ? -20 : x > 1 ? V + 20 : X(x), Y(y), w], wh = phone ? X(m.wall.h) : Y(m.wall.h), off = new Set(m.off || []), gone = (o, n) => ((o.off = off.has(n)), o);
  const g = {
    mode: phone ? "tall" : "wide", V, W: V, H, s, view, horizon: Y(m.horizon), river: [Y(m.river), H], drift: Y(m.drift), person: 92 * s, speed: phone ? 80 * f : 112 * s, width: m.width * s, stops: STOPS[phone ? "tall" : "wide"],
    off, places: Object.fromEntries(Object.entries(m.places).map(([n, o]) => [n, gone(at(o, n), n)])), wall: { off: off.has("wall"), x: X(m.wall.x), y: Y(m.wall.y) - wh, w: V - X(m.wall.x), h: wh }, robot: { off: off.has("robot"), x: X(m.robot.x), y: Y(m.robot.y), k: m.robot.k || 1, zi: Y(m.robot.y + (m.robot.z || 0)) },
    path: m.path.map(edge), spurs: m.spurs.map((l) => l.map(spot)), lane: m.lane.map(([x, y, k]) => [X(x), Y(y), k]),
    far: m.far.map((o) => at(o)), props: m.props.map((o) => at(o)), clouds: m.clouds.map((o) => at(o)), sun: gone(at(m.sun, "sun"), "sun"), boats: m.boats.map((o) => at(o)), gull: gone(at(m.gull, "gull"), "gull"), kayaks: m.kayaks.map((o) => [X(o.x), Y(o.y)]),
    rough: (m.rough || 0) * 16 * s, soil: (m.soil || []).map((q) => ({ m: q.m, r: phone ? X(q.r) : Y(q.r), p: q.p.map(([x, y]) => [X(x), Y(y)]) })),
    pets: m.pets, px: X, py: Y, ux: phone ? (x) => x / f : (x) => (x - x0) / VX, uy: phone ? (y) => y / f : (y) => y / view,
  };
  g.pad = pad(g, X(m.pad.x), Y(m.pad.y), m.pad.k); g.pad.zi = Y(m.pad.y + (m.pad.z || 0)); g.pad.off = off.has("pad");
  return g;
}

export function spline(points, steps = 14) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
    for (let n = 0; n < steps; n++) { const t = n / steps, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3))); }
  }
  out.push(points[points.length - 1]);
  return out;
}

export function layoutScene(V, H, phone, map = MAP) {
  const g = read(map[phone ? "tall" : "wide"], V, H, phone), pts = spline(g.path), len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  g.k = Math.max(1, Math.round(1.6 * Math.max(g.s, 0.7) * 2) / 2);
  g.track = { pts, len, total: len[len.length - 1] };
  const near = ([x, y]) => { let b = 0, bd = Infinity; pts.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; b = i; } }); return len[b]; };
  g.stations = g.stops.filter((key) => !g.places[key].off).map((key) => ({ key, s: near([g.places[key].cx, g.places[key].base]) }));
  const L = g.places.lab, D = L.flip ? [1 - LAB_DOOR[1], 1 - LAB_DOOR[0], LAB_DOOR[2], LAB_DOOR[3]] : LAB_DOOR, dw = L.w * (D[1] - D[0]), dh = L.h * (D[3] - D[2]), [fx, fy] = bend(L, L.x + (L.w * (D[0] + D[1])) / 2, L.y + L.h * D[3]);
  g.door = { x: fx - dw / 2, y: fy - dh, w: dw, h: dh, base: L.zi, css: bendCss(L, false) };
  if (!g.stations.length) g.stations = [{ key: "think", s: g.track.total * 0.3 }, { key: "think2", s: g.track.total * 0.7 }];
  const d = g.places.dock, shore = [d.cx, g.river[0] - 4 * g.s], deck = (u) => bend(d, d.x + d.w * u, d.y + d.h * 0.36);
  g.pier = { s: near(g.spurs[0][0]), down: [...g.spurs[0], deck(0.2)], end: deck(0.8), near: deck(0.2), deck: deck(0.5)[1] };
  /* without the dock he stays on the bank, without its path he walks straight from the main one */
  if (g.off.has("pier")) { const s = near([d.cx, d.base]); let i = 0; while (i < len.length - 1 && len[i] < s) i++; g.pier.s = s; g.pier.down = [pts[i], g.pier.near]; }
  if (d.off) { g.pier.end = g.pier.near = shore; g.pier.down = [...g.pier.down.slice(0, -1).filter(([, y]) => y < shore[1]), shore]; if (g.pier.down.length < 2) g.pier.down.unshift(shore); g.pier.deck = shore[1]; }
  /* the crew takes the main path from the Lab door to the start of its own lane */
  const a = near([fx, fy]), b = near(g.lane[0]), k1 = g.lane[0][2], n = Math.max(1, Math.round(Math.abs(b - a) / (60 * g.s))); let at = 0;
  g.crew = Array.from({ length: n }, (_, i) => { const want = a + ((b - a) * i) / n; while (at < len.length - 1 && len[at] < want) at++; while (at > 0 && len[at] > want) at--; return [pts[at][0], pts[at][1], 1 + ((k1 - 1) * i) / n]; });
  return g;
}

/* Background, painted in art pixels: one canvas pixel is one block. */
export function paintGround(cv, g) {
  const k = g.k, W = Math.ceil(g.W / k), H = Math.ceil(g.H / k), r = rng(g.mode === "tall" ? 4421 : 8807), P = (v) => Math.round(v / k);
  cv.width = W; cv.height = H; cv.style.width = W * k + "px"; cv.style.height = H * k + "px";
  const c = cv.getContext("2d", { alpha: false }), img = c.createImageData(W, H), D = new Uint32Array(img.data.buffer), inks = new Map();
  const ink = (col) => { let v = inks.get(col); if (v === undefined) { const q = col[0] === "#" ? [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) : col.slice(4, -1).split(",").map(Number); inks.set(col, (v = (0xff000000 | (q[2] << 16) | (q[1] << 8) | q[0]) >>> 0)); } return v; };
  const px = (x, y, col, w = 1, h = 1) => { x |= 0; y |= 0; if (w === 1 && h === 1) { if (x >= 0 && x < W && y >= 0 && y < H) D[y * W + x] = ink(col); return; } const x1 = Math.min(W, Math.round(x + w)), y1 = Math.min(H, Math.round(y + h)), v = ink(col); if (x < 0) x = 0; if (x1 <= x) return; for (y = Math.max(0, y); y < y1; y++) D.fill(v, y * W + x, y * W + x1); };
  const hz = P(g.horizon), bank = P(g.river[0]), s = g.s / k;
  const strip = document.createElement("canvas"); strip.width = 1; strip.height = hz; const sc = strip.getContext("2d", { willReadFrequently: true }), sky = sc.createLinearGradient(0, 0, 0, hz); SKY.forEach((col, i) => sky.addColorStop([0, 0.22, 0.48, 0.74, 0.93, 1][i], col)); sc.fillStyle = sky; sc.fillRect(0, 0, 1, hz); const rows = new Uint32Array(sc.getImageData(0, 0, 1, hz).data.buffer); for (let y = 0; y < hz; y++) D.fill(rows[y], y * W, y * W + W);
  [["#a9dcd0", 46, 0.9, 31], ["#8accA6", 31, 1.5, 17], [HILLS, 17, 2.6, 9]].forEach(([col, up, f, w2], n) => { for (let x = 0; x < W; x++) { const a = (x * k) / g.V; px(x, hz - (up + Math.sin(a * 5 * f + n * 2) * up * 0.3 + Math.sin(a * w2 + n) * up * 0.12) * s, col, 1, up * 2 * s); } });
  const lump = (x, y, rad, d, m, l) => { for (let j = -rad; j <= rad; j++) { const q = Math.round(Math.sqrt(rad * rad - j * j)); px(x - q, y + j, d, q * 2 + 1); if (j < rad * 0.5) px(x - q + 1, y + j, m, Math.max(1, Math.round(q * 1.4))); if (j < -rad * 0.1) px(x - Math.round(q * 0.6), y + j, l, Math.max(1, Math.round(q * 0.7))); } };
  [["#2f8a55", "#3fa35f", "#5cbd6e", 7, 9], ["#25793f", "#37994a", "#62c25a", 5, 7]].forEach(([d, m, l, a, b], row) => { for (let x = -6; x < W + 8; x += (a + r() * b) * s * 1.6) { const rad = Math.max(3, Math.round((row ? 8 : 11) * s * (0.7 + r() * 0.6))); lump(x | 0, hz - rad * 0.6 + row * 3 * s, rad, d, m, l); } });
  for (let y = hz; y < bank; y++) { const t = (y - hz) / (bank - hz), A = [126, 211, 72], B = [79, 180, 55]; px(0, y, `rgb(${A.map((v, i) => Math.round((v + (B[i] - v) * t) / 6) * 6).join()})`, W); }
  const mask = document.createElement("canvas"); mask.width = W; mask.height = H;
  const m = mask.getContext("2d", { willReadFrequently: true }); m.lineCap = m.lineJoin = "round";
  /* a path with one width is one line, one that changes its width is many short ones */
  const vary = (P, L, n, w) => (P.every((q) => q[2] === P[0][2]) ? [[L, w * P[0][2]]] : L.slice(1).map((q, i) => { const t = (i + 0.5) / n, j = Math.min(P.length - 2, Math.floor(t)); return [[L[i], q], w * (P[j][2] + (P[j + 1][2] - P[j][2]) * (t - j))]; }));
  const lines = [...(g.off.has("path") ? [] : vary(g.path, g.track.pts, 14, 1)), ...g.spurs.filter((_, i) => i || !g.off.has("pier")).flatMap((l) => vary(l, spline(l, 8), 8, 0.8))], lane = spline(g.lane.map((q) => [q[0], q[1]]), 6); if (!g.off.has("lane")) for (let i = 1; i < lane.length; i++) { const q = (i / lane.length) * (g.lane.length - 1), j = Math.floor(q); lines.push([[lane[i - 1], lane[i]], (g.lane[j][2] + ((g.lane[j + 1] || g.lane[j])[2] - g.lane[j][2]) * (q - j)) * 0.95]); }
  [...(g.rough ? [["#000100", 5 * g.s + g.rough * 2]] : []), ["#010000", 5 * g.s], ["#020000", 0], ["#030000", -0.62]].forEach(([col, add]) => lines.forEach(([l, w]) => { m.beginPath(); l.forEach(([x, y], i) => (i ? m.lineTo(x / k, y / k) : m.moveTo(x / k, y / k))); m.strokeStyle = col; m.lineWidth = (g.width * w * (add < 0 ? 1 + add : 1) + Math.max(0, add)) / k; m.stroke(); }));
  const md = new Uint32Array(m.getImageData(0, 0, W, H).data.buffer), on = (x, y) => md[(y | 0) * W + (x | 0)] & 255;
  /* uneven paths: every pixel looks a little to the side of where it stands */
  if (g.rough) { const from = md.slice(), a = g.rough / k, f1 = k / (34 * g.s), f2 = k / (11 * g.s); for (let y = hz; y < bank; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!(from[i] & 0xffff)) continue; const X = x + (noise(x * f1, y * f1 + 50) * 1.5 + noise(x * f2 + 9, y * f2) * 0.5 - 1) * a, Y = y + (noise(x * f1 + 80, y * f1) * 1.5 + noise(x * f2, y * f2 + 70) * 0.5 - 1) * a; md[i] = X < 0 || X >= W || Y < hz || Y >= bank ? 0 : from[(Y | 0) * W + (X | 0)] & 255; } }
  const soil = g.soil.length ? raster(W, H, hz + 2, g.soil.map((q) => ({ m: q.m, r: q.r / k, p: q.p.map(([x, y]) => [x / k, y / k]) })), s) : null, tools = soil && { D, S: soil, road: md, W, H, top: hz + 2, bank, ink, px, lump, GRASS, PATH, WATER, low: "rgb(90,186,60)" };
  const area = W * (bank - hz);
  for (let i = 0; i < area / 18; i++) { const x = r() * W, y = hz + 2 + r() * (bank - hz - 2), t = r(); if (t < 0.5) { px(x, y, GRASS.dark, 1, 2); px(x + 1, y + 1, GRASS.dark); } else if (t < 0.85) { px(x, y, GRASS.light); px(x - 1, y + 1, GRASS.light); } else px(x, y, GRASS.darker, 2, 1); }
  for (let n = 0; n < area / 2600; n++) { const X0 = r() * W, Y0 = hz + 8 + r() * (bank - hz - 12), col = FLOWERS[Math.floor(r() * FLOWERS.length)]; for (let i = 0; i < 3 + r() * 5; i++) { const x = X0 + (r() - 0.5) * 22, y = Y0 + (r() - 0.5) * 9; if (y < hz + 4 || y > bank - 4 || on(x, y)) continue; px(x, y + 2, GRASS.darker, 1, 2); px(x - 1, y, col, 3, 1); px(x, y - 1, col, 1, 3); px(x, y, "#ffd23a"); } }
  const cols = [null, PATH.edge, PATH.base, PATH.light];
  for (let i = hz * W, n = bank * W; i < n; i++) { const v = md[i] & 255; if (!v) continue; const x = i % W, y = (i / W) | 0, j = r(); px(x, y, v > 1 && j < 0.035 ? PATH.pebble : v === 2 && j < 0.1 ? PATH.light : v === 3 && j < 0.12 ? PATH.base : cols[Math.min(3, v)]); }
  if (soil) land({ ...tools, r: rng(311) });
  const shade = (cx, by, w, h) => { const rx = P(w) / 2, ry = Math.max(2, P(h)), X0 = P(cx) + rx * 0.16, Y0 = P(by) - ry * 0.35; for (let j = -ry; j <= ry; j++) { const q = Math.sqrt(1 - (j / (ry + 0.5)) ** 2) * rx, e = r() * 2; const y = Math.round(Y0 + j), xa = Math.max(0, Math.round(X0 - q + e)), xb = Math.min(W, Math.round(X0 - q + e) + Math.round(q * 2 - e)); if (y >= 0 && y < H) for (let i = y * W + xa; i < y * W + xb; i++) { const v = D[i]; D[i] = (0xff000000 | (Math.round(((v >> 16) & 255) * 0.66 + 12.92) << 16) | (Math.round(((v >> 8) & 255) * 0.66 + 21.08) << 8) | Math.round((v & 255) * 0.66 + 5.44)) >>> 0; } } };
  const on_ = (o, k = 0.92, f = 0.07) => shade(o.cx, o.base, o.w * k, Math.min(13 * g.s, o.w * f));
  Object.entries(g.places).forEach(([n, o]) => n !== "dock" && !o.off && on_(o, n === "billboard" ? 0.8 : 1.02)); g.props.forEach((o) => on_(o, /tree|pine/.test(o.sprite) ? 0.7 : 0.95)); if (!g.robot.off) shade(g.robot.x, g.robot.y, 92 * g.s, 8 * g.s); if (!g.pad.off) { shade(...g.pad.at(34, -8), 108 * g.pad.s, 9 * g.pad.s); shade(...g.pad.at(146, 0), 96 * g.pad.s, 8 * g.pad.s); }
  if (!g.wall.off) for (let x = P(g.wall.x); x < W; x++) px(x, P(g.wall.y + g.wall.h) - 1, "#2f7a2c", 1, 2 + (r() < 0.4 ? 1 : 0));
  if (soil) { water({ ...tools, r: rng(977) }); c.putImageData(img, 0, 0); return; }
  const depth = H - bank;
  for (let y = 0; y < depth; y++) px(0, bank + y, WATER[Math.min(3, Math.floor((1 - y / depth) * 3.99))], W);
  for (let i = 0; i < (W * depth) / 60; i++) { const y = bank + 3 + r() * (depth - 4); px(r() * W, y, r() < 0.5 ? "#7cc4fb" : "#0f5cc6", 3 + r() * 8); }
  for (let x = 0; x < W; x++) { const d = 1 + Math.round((Math.sin(x / 9) + Math.sin(x / 23) + 2) * 0.7); px(x, bank - 1, GRASS.bank, 1, 1 + d); px(x, bank + d, "#8a6236", 1, 2); px(x, bank + d + 2, "#cfeafe"); }
  for (let x = 4; x < W; x += 14 + r() * 60) if (r() < 0.6) { const n = 3 + r() * 4; for (let i = 0; i < n; i++) { const hh = 5 + r() * 9, X1 = x + i * 2; px(X1, bank + 3 - hh, i % 2 ? "#3f8f35" : "#62b545", 1, hh); if (r() < 0.3) px(X1, bank + 2 - hh, "#7a4a22", 1, 3); } }
  else { const q = 3 + Math.round(r() * 4); lump(x | 0, bank + 3, q, "#5b6470", "#8d97a3", "#bcc5ce"); }
  c.putImageData(img, 0, 0);
}
