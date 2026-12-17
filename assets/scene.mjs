/* Gzowo Labs scene: the plot in endless summer. One table of sprites, one layout for wide screens and one for phones,
   and the sky, hills, grass, path and river painted once at art-pixel size, so the browser only has to scale them up. */

export const SKY = ["#1f7fe8", "#2f8cee", "#419af2", "#55a8f5", "#6cb6f8", "#86c5fa", "#a3d5fc", "#c2e5fd"];
export const GRASS = { top: "#7ed348", bottom: "#4fb437", dark: "#43a232", darker: "#35892c", light: "#a4ea62", bank: "#378a2c" };
export const HILLS = "#63b56a";
export const FLOWERS = ["#ffffff", "#ffe14d", "#ff7ac0", "#b98bff", "#ffffff", "#ff9a4d"];
const PATH = { base: "#f0cd8f", edge: "#c4965a", light: "#fbe3b2", pebble: "#b98a52" };
const WATER = ["#1668d8", "#1d78e4", "#2a8bee", "#46a4f5"];

/* Sprite size in pixels and the height it has on the plot, where a person is 92 tall. */
export const SPRITES = {
  arcade: { w: 398, h: 600, t: 284 }, lab: { w: 479, h: 524, t: 236 }, workshop: { w: 479, h: 344, t: 158 }, billboard: { w: 403, h: 500, t: 250 },
  tower: { w: 492, h: 960, t: 384 }, rocket: { w: 326, h: 880, t: 440 }, console: { w: 159, h: 184, t: 84 }, windsock: { w: 143, h: 276, t: 132 },
  lectern: { w: 137, h: 216, t: 98 }, signpost: { w: 204, h: 248, t: 118 }, bench: { w: 169, h: 140, t: 62 }, lamp: { w: 59, h: 268, t: 130 },
  tree1: { w: 510, h: 524, t: 262 }, tree2: { w: 307, h: 540, t: 262 }, tree3: { w: 393, h: 356, t: 172 }, pine: { w: 341, h: 600, t: 296 }, bush: { w: 203, h: 140, t: 60 },
  dock: { w: 590, h: 164, t: 78 }, sailboat: { w: 245, h: 300, t: 138 }, gull: { w: 83, h: 96, t: 42 },
  cloud1: { w: 301, h: 168, t: 82 }, cloud2: { w: 317, h: 236, t: 112 }, cloud3: { w: 448, h: 124, t: 58 }, cloud4: { w: 198, h: 92, t: 42 }, sun: { w: 184, h: 184, t: 88 }, mount: { w: 396, h: 176, t: 88 }, kayak3: { w: 346, h: 62, t: 31 }, kayak1: { w: 332, h: 60, t: 30 }, kayak2: { w: 343, h: 60, t: 30 },
};
/* Points on the sprites, as parts of their size: the billboard screen (clockwise from the top left), doors, the lift and the crew walkway. */
export const SCREEN = [[0.2, 0.199], [0.885, 0.087], [0.885, 0.438], [0.2, 0.551]];
export const LAB_DOOR = [0.558, 0.982], LIFT = [0.6, 0.955], WALKWAY = 0.283, HATCH = [0.7, 0.515], ROCKET_AT = -0.115;
export const WALL_ART = [627, 496];

export function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
const inside = (b, [x, y]) => [b.x + b.w * x, b.y + b.h * y];

function put(s, name, x, y, k = 1) {
  const S = SPRITES[name], h = S.t * s * k, w = (h * S.w) / S.h;
  return { sprite: name, x: x - w / 2, y: y - h, w, h, cx: x, base: y };
}

function wide(V, H) {
  const s = Math.min(H / 830, V / 1440), VX = Math.min(V, H * 2.05), x0 = (V - VX) / 2, X = (f) => x0 + f * VX, Y = (f) => f * H;
  const at = (n, x, y, k) => put(s, n, X(x), Y(y), k), wallH = 0.425 * H, wallW = Math.min(0.318 * VX, (wallH * WALL_ART[0]) / WALL_ART[1]), wh = (wallW * WALL_ART[1]) / WALL_ART[0];
  const rocks = at("tower", 0.925, 0.8);
  return {
    mode: "wide", V, W: V, H, s, horizon: Y(0.455), river: [Y(0.905), H], person: 92 * s, speed: 112 * s,
    places: {
      workshop: at("workshop", 0.418, 0.622), arcade: at("arcade", 0.566, 0.628), lab: at("lab", 0.712, 0.625), tower: rocks, billboard: at("billboard", 0.105, 0.862),
      signpost: at("signpost", 0.262, 0.81), lectern: at("lectern", 0.352, 0.842), console: at("console", 0.742, 0.845), dock: at("dock", 0.505, 0.975),
    },
    wall: { x: X(0.018), y: Y(0.58) - wh, w: wallW, h: wh }, robot: { x: X(0.652), y: Y(0.88), k: 1 },
    path: [[-0.02, 0.685], [0.12, 0.682], [0.25, 0.688], [0.4, 0.684], [0.55, 0.69], [0.7, 0.684], [0.82, 0.69], [1.02, 0.686]].map(([x, y]) => [x < 0 ? -20 : x > 1 ? V + 20 : X(x), Y(y)]),
    spurs: [[[0.505, 0.688], [0.5, 0.76], [0.49, 0.84], [0.48, 0.93]], [[0.724, 0.62], [0.728, 0.685]], [[0.548, 0.625], [0.55, 0.688]], [[0.425, 0.615], [0.427, 0.686]], [[0.8, 0.69], [0.87, 0.74], [0.945, 0.785]]].map((l) => l.map(([x, y]) => [X(x), Y(y)])),
    width: 30 * s, stops: ["workshop", "arcade", "lab", "signpost", "lectern", "billboard", "console"],
    props: [at("tree1", 0.492, 0.57, 0.8), at("pine", 0.79, 0.575, 0.95), at("tree2", 0.35, 0.575, 0.85), at("tree3", 0.018, 0.69), at("tree2", 1.0, 0.63), at("bush", 0.637, 0.64), at("bush", 0.348, 0.632), at("lamp", 0.487, 0.656), at("lamp", 0.8, 0.656),
      at("bench", 0.232, 0.655), at("windsock", 0.978, 0.9), at("bush", 0.196, 0.9, 0.9), at("bush", 0.585, 0.885, 0.8), at("lamp", 0.448, 0.846)],
    clouds: [at("cloud2", 0.3, 0.16, 0.8), at("cloud4", 0.4, 0.27), at("cloud3", 0.6, 0.21), at("cloud4", 0.76, 0.1), at("cloud1", 0.99, 0.24, 0.8)],
    sun: at("sun", 0.46, 0.17), boats: [at("sailboat", 0.2, 0.995, 0.8)], gull: at("gull", 0.968, 0.972), kayaks: [[X(0.735), Y(0.97)], [X(0.868), Y(0.982)], [X(0.335), Y(0.976)]],
    crew: [[0.728, 0.69], [0.79, 0.715], [0.83, 0.838], [0.9, 0.842]],
    pets: { cat: [0.2, 0.33, 0.6, 0.64], dropsik: [0.3, 0.62, 0.73, 0.78], kropka: [0.83, 0.96, 0.79, 0.83], goat: [0.03, 0.06, 0.6, 0.66] }, px: X, py: Y,
  };
}

function tall(V, view) {
  const f = V / 390, s = 0.72 * f, X = (x) => x * f, at = (n, x, y, k) => put(s, n, X(x), X(y), k), wallW = X(358), wh = (wallW * WALL_ART[1]) / WALL_ART[0];
  return {
    mode: "tall", V, W: V, H: X(2150), s, horizon: X(268), river: [X(2030), X(2310)], person: 92 * s, speed: 80 * f, view,
    places: {
      signpost: at("signpost", 72, 408), arcade: at("arcade", 118, 700), workshop: at("workshop", 270, 892), billboard: at("billboard", 112, 1112), lab: at("lab", 284, 1230),
      tower: at("tower", 168, 1510), console: at("console", 270, 1490), lectern: at("lectern", 338, 1590), dock: at("dock", 120, 2090),
    },
    wall: { x: X(16), y: X(1886) - wh, w: wallW, h: wh }, robot: { x: X(294), y: X(466), k: 1.12 },
    path: [[-10, 440], [110, 436], [200, 470], [232, 560], [226, 690], [190, 730], [100, 738], [52, 780], [60, 880], [120, 926], [240, 924], [330, 936], [350, 1010], [300, 1130], [200, 1170], [190, 1250], [230, 1268], [300, 1270], [350, 1330], [330, 1500], [250, 1530], [120, 1540], [60, 1600], [50, 1912], [120, 1932], [400, 1936]].map(([x, y]) => [X(x), X(y)]),
    spurs: [[[84, 1920], [80, 1990], [74, 2050]], [[284, 1236], [286, 1268]], [[120, 1500], [130, 1538]]].map((l) => l.map(([x, y]) => [X(x), X(y)])),
    width: 28 * s, stops: ["signpost", "arcade", "workshop", "billboard", "lab", "console", "lectern"],
    props: [at("tree1", 372, 384, 0.8), at("tree2", 20, 560, 0.8), at("tree3", 330, 660), at("bush", 356, 742), at("lamp", 246, 720), at("pine", 24, 900, 0.8), at("lamp", 152, 902), at("bush", 214, 1088), at("tree2", 372, 1090, 0.7), at("bush", 28, 1216), at("lamp", 196, 1232),
      at("windsock", 26, 1470), at("tree1", 372, 1400, 0.7), at("bench", 262, 1972), at("bush", 250, 1592, 0.8), at("tree3", 366, 1982, 0.62), at("bush", 196, 1990)],
    clouds: [at("cloud2", 80, 190, 0.9), at("cloud1", 262, 150, 0.8), at("cloud4", 340, 232)], sun: at("sun", 328, 130, 0.9), boats: [at("sailboat", 356, 2146, 0.7)], gull: at("gull", 20, 2144), kayaks: [[X(296), X(2084)], [X(212), X(2128)], [X(92), X(2140)]],
    crew: [[0.74, 1272], [0.89, 1330], [0.86, 1490], [0.66, 1546]],
    pets: { cat: [0.45, 0.8, 1898, 1910], dropsik: [0.25, 0.6, 1560, 1600], kropka: [0.5, 0.8, 1500, 1520], goat: [0.1, 0.5, 790, 830] }, px: (x) => x * V, py: X,
  };
}

function spline(points, steps = 14) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
    for (let n = 0; n < steps; n++) { const t = n / steps, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3))); }
  }
  out.push(points[points.length - 1]);
  return out;
}

export function layoutScene(V, H, phone) {
  const g = phone ? tall(V, H) : wide(V, H), pts = spline(g.path), len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  g.k = Math.max(1, Math.round(1.6 * Math.max(g.s, 0.7) * 2) / 2);
  g.track = { pts, len, total: len[len.length - 1] };
  const near = ([x, y]) => { let b = 0, bd = Infinity; pts.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; b = i; } }); return len[b]; };
  g.stations = g.stops.map((key) => ({ key, s: near([g.places[key].cx, g.places[key].base]) }));
  const T = g.places.tower, s = g.s, floor = T.y + T.h * WALKWAY, kr = SPRITES.rocket, h = kr.t * s, w = (h * kr.w) / kr.h, hx = T.x + T.w * 0.045, rx = hx - w * HATCH[0], ry = floor - h * HATCH[1];
  g.rocket = { x: rx, y: ry, w, h, cx: rx + w / 2, base: ry + h };
  const M = SPRITES.mount, mh = M.t * s, mw = (mh * M.w) / M.h; g.mount = { sprite: "mount", x: rx + w * 0.49 - mw * 0.5, y: ry + h * 0.935 - mh * 0.16, w: mw, h: mh, z: T.base - 7 };
  g.crew = { door: inside(g.places.lab, LAB_DOOR), lift: inside(T, LIFT), floor: floor - 2 * s, hatch: hx, route: g.crew.map((q) => [g.px(q[0]), g.py(q[1])]) };
  const d = g.places.dock, deck = d.y + d.h * 0.36;
  g.pier = { s: near(g.spurs[0][0]), down: [...g.spurs[0], [d.x + d.w * 0.2, deck]], end: [d.x + d.w * 0.82, deck], near: [d.x + d.w * 0.2, deck], deck };
  return g;
}

/* Background, painted in art pixels: one canvas pixel is one block. */
export function paintGround(cv, g) {
  const k = g.k, W = Math.ceil(g.W / k), H = Math.ceil(g.H / k), r = rng(g.mode === "tall" ? 4421 : 8807), P = (v) => Math.round(v / k);
  cv.width = W; cv.height = H; cv.style.width = W * k + "px"; cv.style.height = H * k + "px";
  const c = cv.getContext("2d", { alpha: false }), px = (x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x | 0, y | 0, w, h); };
  const hz = P(g.horizon), bank = P(g.river[0]), band = hz / SKY.length, s = g.s / k;
  SKY.forEach((col, i) => px(0, Math.floor(i * band), col, W, Math.ceil(band) + 1));
  for (let i = 1; i < SKY.length; i++) { const y = Math.floor(i * band); for (let x = 0; x < W; x += 2) { px(x + (i & 1), y, SKY[i - 1]); px(x + ((i + 1) & 1), y - 1, SKY[i]); if (x % 4 === 0) px(x + (i & 1) * 2, y + 1, SKY[i - 1]); } }
  [["#8fd0b4", 44, 0.9, 31], ["#74bf8c", 30, 1.5, 17], [HILLS, 17, 2.6, 9]].forEach(([col, up, f, w2], n) => { for (let x = 0; x < W; x++) { const a = (x * k) / g.V; px(x, hz - (up + Math.sin(a * 5 * f + n * 2) * up * 0.3 + Math.sin(a * w2 + n) * up * 0.12) * s, col, 1, up * 2 * s); } });
  const lump = (x, y, rad, d, m, l) => { for (let j = -rad; j <= rad; j++) { const q = Math.round(Math.sqrt(rad * rad - j * j)); px(x - q, y + j, d, q * 2 + 1); if (j < rad * 0.5) px(x - q + 1, y + j, m, Math.max(1, Math.round(q * 1.4))); if (j < -rad * 0.1) px(x - Math.round(q * 0.6), y + j, l, Math.max(1, Math.round(q * 0.7))); } };
  [["#2f8a55", "#3fa35f", "#5cbd6e", 7, 9], ["#25793f", "#37994a", "#62c25a", 5, 7]].forEach(([d, m, l, a, b], row) => { for (let x = -6; x < W + 8; x += (a + r() * b) * s * 1.6) { const rad = Math.max(3, Math.round((row ? 8 : 11) * s * (0.7 + r() * 0.6))); lump(x | 0, hz - rad * 0.6 + row * 3 * s, rad, d, m, l); } });
  for (let y = hz; y < bank; y++) { const t = (y - hz) / (bank - hz), A = [126, 211, 72], B = [79, 180, 55]; px(0, y, `rgb(${A.map((v, i) => Math.round((v + (B[i] - v) * t) / 6) * 6).join()})`, W); }
  const mask = document.createElement("canvas"); mask.width = W; mask.height = H;
  const m = mask.getContext("2d", { willReadFrequently: true }); m.lineCap = m.lineJoin = "round";
  const lines = [[g.track.pts, 1], ...g.spurs.map((l) => [l, 0.7])];
  [["#010000", 5 * g.s], ["#020000", 0], ["#030000", -0.62]].forEach(([col, add]) => lines.forEach(([l, w]) => { m.beginPath(); l.forEach(([x, y], i) => (i ? m.lineTo(x / k, y / k) : m.moveTo(x / k, y / k))); m.strokeStyle = col; m.lineWidth = (g.width * w * (add < 0 ? 1 + add : 1) + Math.max(0, add)) / k; m.stroke(); }));
  const md = m.getImageData(0, 0, W, H).data, on = (x, y) => md[((y | 0) * W + (x | 0)) * 4];
  const area = W * (bank - hz);
  for (let i = 0; i < area / 18; i++) { const x = r() * W, y = hz + 2 + r() * (bank - hz - 2), t = r(); if (t < 0.5) { px(x, y, GRASS.dark, 1, 2); px(x + 1, y + 1, GRASS.dark); } else if (t < 0.85) { px(x, y, GRASS.light); px(x - 1, y + 1, GRASS.light); } else px(x, y, GRASS.darker, 2, 1); }
  for (let n = 0; n < area / 2600; n++) { const X0 = r() * W, Y0 = hz + 8 + r() * (bank - hz - 12), col = FLOWERS[Math.floor(r() * FLOWERS.length)]; for (let i = 0; i < 3 + r() * 5; i++) { const x = X0 + (r() - 0.5) * 22, y = Y0 + (r() - 0.5) * 9; if (y < hz + 4 || y > bank - 4 || on(x, y)) continue; px(x, y + 2, GRASS.darker, 1, 2); px(x - 1, y, col, 3, 1); px(x, y - 1, col, 1, 3); px(x, y, "#ffd23a"); } }
  const cols = [null, PATH.edge, PATH.base, PATH.light];
  for (let y = hz; y < bank; y++) for (let x = 0; x < W; x++) { const v = on(x, y); if (!v) continue; const j = r(); px(x, y, v > 1 && j < 0.035 ? PATH.pebble : v === 2 && j < 0.1 ? PATH.light : v === 3 && j < 0.12 ? PATH.base : cols[Math.min(3, v)]); }
  const depth = H - bank;
  for (let y = 0; y < depth; y++) px(0, bank + y, WATER[Math.min(3, Math.floor((1 - y / depth) * 3.99))], W);
  for (let i = 0; i < (W * depth) / 60; i++) { const y = bank + 3 + r() * (depth - 4); px(r() * W, y, r() < 0.5 ? "#7cc4fb" : "#0f5cc6", 3 + r() * 8); }
  for (let x = 0; x < W; x++) { const d = 1 + Math.round((Math.sin(x / 9) + Math.sin(x / 23) + 2) * 0.7); px(x, bank - 1, GRASS.bank, 1, 1 + d); px(x, bank + d, "#8a6236", 1, 2); px(x, bank + d + 2, "#cfeafe"); }
  for (let x = 4; x < W; x += 14 + r() * 60) if (r() < 0.6) { const n = 3 + r() * 4; for (let i = 0; i < n; i++) { const hh = 5 + r() * 9, X1 = x + i * 2; px(X1, bank + 3 - hh, i % 2 ? "#3f8f35" : "#62b545", 1, hh); if (r() < 0.3) px(X1, bank + 2 - hh, "#7a4a22", 1, 3); } }
  else { const q = 3 + Math.round(r() * 4); lump(x | 0, bank + 3, q, "#5b6470", "#8d97a3", "#bcc5ce"); }
}
