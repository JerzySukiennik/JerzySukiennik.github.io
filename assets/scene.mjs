/* Gzowo Labs scene: the plot in endless summer. One table of sprites, one layout for wide screens and one for phones,
   and the sky, hills, grass, path and river painted once at art-pixel size, so the browser only has to scale them up. */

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

function put(s, name, x, y, k = 1) {
  const S = SPRITES[name], h = S.t * s * k, w = (h * S.w) / S.h;
  return { sprite: name, x: x - w / 2, y: y - h, w, h, cx: x, base: y };
}

/* The launch site in its own units: x to the right from its left edge, height above its ground. */
export const PAD = { full: 535, w: 191, body: 40, cx: 34, seat: 54, booster: 210, ship: 208, dock: 7, floor: 417, door: [158, 11], room: 23, arms: 330, catchBooster: 179, catchShip: 166 };
function pad(g, x, y) { const s = g.s; return { x, y, s, w: PAD.w * s, h: 520 * s, at: (u, h) => [x + u * s, y - h * s] }; }

function wide(V, H) {
  const s = Math.min(H / 870, V / 1440), VX = Math.min(V, H * 1.95), x0 = (V - VX) / 2, X = (f) => x0 + f * VX, Y = (f) => f * H, at = (n, x, y, k) => put(s, n, X(x), Y(y), k), wh = 0.168 * H;
  const g = {
    mode: "wide", V, W: V, H, s, horizon: Y(0.475), river: [Y(0.888), H], person: 92 * s, speed: 112 * s,
    places: { workshop: at("workshop", 0.385, 0.655), arcade: at("arcade", 0.53, 0.66), lab: at("lab", 0.682, 0.655), billboard: at("billboard", 0.102, 0.875), signpost: at("signpost", 0.302, 0.772), lectern: at("lectern", 0.222, 0.838), console: at("console", 0.742, 0.862), dock: at("dock", 0.5, 0.965) },
    wall: { x: X(0.016), y: Y(0.572) - wh, w: V - X(0.016), h: wh }, robot: { x: X(0.612), y: Y(0.872), k: 1 },
    path: [[-0.02, 0.712], [0.1, 0.708], [0.25, 0.704], [0.4, 0.712], [0.55, 0.706], [0.7, 0.712], [0.82, 0.72], [1.02, 0.726]].map(([x, y]) => [x < 0 ? -20 : x > 1 ? V + 20 : X(x), Y(y)]),
    spurs: [[[0.2, 0.706], [0.262, 0.752], [0.33, 0.806], [0.4, 0.858], [0.452, 0.925]], [[0.693, 0.652], [0.695, 0.71]], [[0.513, 0.655], [0.515, 0.708]], [[0.39, 0.65], [0.392, 0.71]]].map((l) => l.map(([x, y]) => [X(x), Y(y)])),
    lane: [[0.8, 0.716, 1], [0.84, 0.7, 0.8], [0.868, 0.68, 0.62], [0.9, 0.664, 0.48], [0.94, 0.655, 0.4], [0.972, 0.636, 0.32]].map(([x, y, k]) => [X(x), Y(y), k]),
    width: 30 * s, stops: ["workshop", "arcade", "lab", "signpost", "lectern", "billboard"],
    far: [at("tree2", 0.245, 0.56, 0.95), at("tree1", 0.312, 0.565, 0.92), at("pine", 0.452, 0.56, 0.95), at("tree1", 0.6, 0.565, 1), at("tree2", 0.772, 0.56, 0.95), at("pine", 0.822, 0.56, 0.84), at("tree1", 0.045, 0.565, 0.82)],
    props: [at("bush", 0.292, 0.612, 0.8), at("bush", 0.606, 0.668, 0.8), at("lamp", 0.452, 0.752), at("lamp", 0.772, 0.758), { ...at("bench", 0.392, 0.8), flip: true }, at("tree3", 0.938, 0.878, 0.86), at("bush", 0.838, 0.872, 0.9), at("windsock", 0.842, 0.64, 0.5)],
    clouds: [at("cloud2", 0.1, 0.24), at("cloud1", 0.38, 0.16), at("cloud3", 0.62, 0.23), at("cloud4", 0.5, 0.33), at("cloud1", 0.8, 0.14, 0.8)], sun: at("sun", 0.262, 0.2),
    boats: [at("sailboat", 0.086, 0.998, 0.92)], gull: at("gull", 0.968, 0.972), kayaks: [[X(0.7), Y(0.952)], [X(0.846), Y(0.962)], [X(0.262), Y(0.957)]], drift: Y(0.992),
    crew: [[0.695, 0.705, 1], [0.74, 0.716, 1]].map(([x, y, k]) => [X(x), Y(y), k]),
    pets: { cat: [0.19, 0.265, 0.606, 0.645], dropsik: [0.3, 0.6, 0.735, 0.79], kropka: [0.79, 0.86, 0.77, 0.83], goat: [0.46, 0.56, 0.78, 0.862] }, px: X, py: Y,
  };
  g.pad = pad(g, X(0.996) - PAD.w * s, Y(0.628));
  return g;
}

function tall(V, view) {
  const f = V / 390, s = 0.72 * f, X = (x) => x * f, at = (n, x, y, k) => put(s, n, X(x), X(y), k), wh = X(128);
  const g = {
    mode: "tall", V, W: V, H: X(2010), s, horizon: X(268), river: [X(1880), X(2010)], person: 92 * s, speed: 80 * f, view,
    places: { signpost: at("signpost", 84, 396), arcade: at("arcade", 112, 716), workshop: at("workshop", 274, 896), billboard: at("billboard", 108, 1118), lab: at("lab", 108, 1372), console: at("console", 70, 1560), lectern: at("lectern", 336, 1822), dock: at("dock", 118, 1946) },
    wall: { x: X(14), y: X(1752) - wh, w: V - X(14), h: wh }, robot: { x: X(292), y: X(486), k: 1.1 },
    path: [[-10, 424], [90, 440], [190, 486], [226, 570], [218, 700], [180, 742], [96, 750], [52, 792], [60, 884], [120, 932], [240, 930], [330, 944], [352, 1010], [300, 1130], [180, 1156], [40, 1180], [12, 1280], [20, 1400], [80, 1420], [170, 1440], [196, 1530], [150, 1600], [60, 1640], [-12, 1700], [-12, 1770], [80, 1786], [400, 1790]].map(([x, y]) => [X(x), X(y)]),
    spurs: [[[96, 1786], [88, 1840], [80, 1900]]].map((l) => l.map(([x, y]) => [X(x), X(y)])), lane: [[190, 1500, 0.9], [214, 1560, 0.75], [262, 1600, 0.6], [330, 1606, 0.5], [358, 1572, 0.36]].map(([x, y, k]) => [X(x), X(y), k]),
    width: 28 * s, stops: ["signpost", "arcade", "workshop", "billboard", "lab", "lectern"],
    far: [], props: [at("tree1", 366, 372, 0.72), at("tree2", 14, 600, 0.75), at("tree3", 322, 690), at("bush", 356, 764), at("lamp", 252, 728), at("pine", 12, 930, 0.7), at("bush", 226, 1096), at("tree2", 372, 1104, 0.62), at("lamp", 196, 1212), at("bush", 214, 1382, 0.8), at("bench", 236, 1836), at("bush", 40, 1830, 0.8)],
    clouds: [at("cloud2", 80, 196, 0.9), at("cloud1", 250, 150, 0.8), at("cloud4", 340, 236)], sun: at("sun", 318, 136, 0.9), boats: [at("sailboat", 352, 2002, 0.72)], gull: at("gull", 20, 2000), kayaks: [[X(292), X(1932)], [X(236), X(1968)], [X(104), X(1992)]], drift: X(2000),
    crew: [[116, 1404, 1], [168, 1440, 1]].map(([x, y, k]) => [X(x), X(y), k]),
    pets: { cat: [0.3, 0.62, 1806, 1822], dropsik: [0.3, 0.5, 1560, 1590], kropka: [0.14, 0.4, 1466, 1500], goat: [0.64, 0.86, 560, 596] }, px: (x) => x * V, py: X,
  };
  g.pad = pad(g, V - X(4) - PAD.w * s, X(1560));
  return g;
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
  const L = g.places.lab, D = LAB_DOOR; g.door = { x: L.x + L.w * D[0], y: L.y + L.h * D[2], w: L.w * (D[1] - D[0]), h: L.h * (D[3] - D[2]), base: L.base };
  const d = g.places.dock, deck = d.y + d.h * 0.36;
  g.pier = { s: near(g.spurs[0][0]), down: [...g.spurs[0], [d.x + d.w * 0.2, deck]], end: [d.x + d.w * 0.8, deck], near: [d.x + d.w * 0.2, deck], deck };
  return g;
}

/* Background, painted in art pixels: one canvas pixel is one block. */
export function paintGround(cv, g) {
  const k = g.k, W = Math.ceil(g.W / k), H = Math.ceil(g.H / k), r = rng(g.mode === "tall" ? 4421 : 8807), P = (v) => Math.round(v / k);
  cv.width = W; cv.height = H; cv.style.width = W * k + "px"; cv.style.height = H * k + "px";
  const c = cv.getContext("2d", { alpha: false }), img = c.createImageData(W, H), D = new Uint32Array(img.data.buffer), inks = new Map();
  const ink = (col) => { let v = inks.get(col); if (v === undefined) { const q = col[0] === "#" ? [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) : col.slice(4, -1).split(",").map(Number); inks.set(col, (v = (0xff000000 | (q[2] << 16) | (q[1] << 8) | q[0]) >>> 0)); } return v; };
  const px = (x, y, col, w = 1, h = 1) => { x |= 0; y |= 0; const x1 = Math.min(W, Math.round(x + w)), y1 = Math.min(H, Math.round(y + h)), v = ink(col); if (x < 0) x = 0; if (x1 <= x) return; for (y = Math.max(0, y); y < y1; y++) D.fill(v, y * W + x, y * W + x1); };
  const hz = P(g.horizon), bank = P(g.river[0]), s = g.s / k;
  const strip = document.createElement("canvas"); strip.width = 1; strip.height = hz; const sc = strip.getContext("2d", { willReadFrequently: true }), sky = sc.createLinearGradient(0, 0, 0, hz); SKY.forEach((col, i) => sky.addColorStop([0, 0.22, 0.48, 0.74, 0.93, 1][i], col)); sc.fillStyle = sky; sc.fillRect(0, 0, 1, hz); const rows = new Uint32Array(sc.getImageData(0, 0, 1, hz).data.buffer); for (let y = 0; y < hz; y++) D.fill(rows[y], y * W, y * W + W);
  [["#a9dcd0", 46, 0.9, 31], ["#8accA6", 31, 1.5, 17], [HILLS, 17, 2.6, 9]].forEach(([col, up, f, w2], n) => { for (let x = 0; x < W; x++) { const a = (x * k) / g.V; px(x, hz - (up + Math.sin(a * 5 * f + n * 2) * up * 0.3 + Math.sin(a * w2 + n) * up * 0.12) * s, col, 1, up * 2 * s); } });
  const lump = (x, y, rad, d, m, l) => { for (let j = -rad; j <= rad; j++) { const q = Math.round(Math.sqrt(rad * rad - j * j)); px(x - q, y + j, d, q * 2 + 1); if (j < rad * 0.5) px(x - q + 1, y + j, m, Math.max(1, Math.round(q * 1.4))); if (j < -rad * 0.1) px(x - Math.round(q * 0.6), y + j, l, Math.max(1, Math.round(q * 0.7))); } };
  [["#2f8a55", "#3fa35f", "#5cbd6e", 7, 9], ["#25793f", "#37994a", "#62c25a", 5, 7]].forEach(([d, m, l, a, b], row) => { for (let x = -6; x < W + 8; x += (a + r() * b) * s * 1.6) { const rad = Math.max(3, Math.round((row ? 8 : 11) * s * (0.7 + r() * 0.6))); lump(x | 0, hz - rad * 0.6 + row * 3 * s, rad, d, m, l); } });
  for (let y = hz; y < bank; y++) { const t = (y - hz) / (bank - hz), A = [126, 211, 72], B = [79, 180, 55]; px(0, y, `rgb(${A.map((v, i) => Math.round((v + (B[i] - v) * t) / 6) * 6).join()})`, W); }
  const mask = document.createElement("canvas"); mask.width = W; mask.height = H;
  const m = mask.getContext("2d", { willReadFrequently: true }); m.lineCap = m.lineJoin = "round";
  const lines = [[g.track.pts, 1], ...g.spurs.map((l) => [spline(l, 8), 0.8])], lane = spline(g.lane.map((q) => [q[0], q[1]]), 6); for (let i = 1; i < lane.length; i++) { const q = (i / lane.length) * (g.lane.length - 1), j = Math.floor(q); lines.push([[lane[i - 1], lane[i]], (g.lane[j][2] + ((g.lane[j + 1] || g.lane[j])[2] - g.lane[j][2]) * (q - j)) * 0.95]); }
  [["#010000", 5 * g.s], ["#020000", 0], ["#030000", -0.62]].forEach(([col, add]) => lines.forEach(([l, w]) => { m.beginPath(); l.forEach(([x, y], i) => (i ? m.lineTo(x / k, y / k) : m.moveTo(x / k, y / k))); m.strokeStyle = col; m.lineWidth = (g.width * w * (add < 0 ? 1 + add : 1) + Math.max(0, add)) / k; m.stroke(); }));
  const md = m.getImageData(0, 0, W, H).data, on = (x, y) => md[((y | 0) * W + (x | 0)) * 4];
  const area = W * (bank - hz);
  for (let i = 0; i < area / 18; i++) { const x = r() * W, y = hz + 2 + r() * (bank - hz - 2), t = r(); if (t < 0.5) { px(x, y, GRASS.dark, 1, 2); px(x + 1, y + 1, GRASS.dark); } else if (t < 0.85) { px(x, y, GRASS.light); px(x - 1, y + 1, GRASS.light); } else px(x, y, GRASS.darker, 2, 1); }
  for (let n = 0; n < area / 2600; n++) { const X0 = r() * W, Y0 = hz + 8 + r() * (bank - hz - 12), col = FLOWERS[Math.floor(r() * FLOWERS.length)]; for (let i = 0; i < 3 + r() * 5; i++) { const x = X0 + (r() - 0.5) * 22, y = Y0 + (r() - 0.5) * 9; if (y < hz + 4 || y > bank - 4 || on(x, y)) continue; px(x, y + 2, GRASS.darker, 1, 2); px(x - 1, y, col, 3, 1); px(x, y - 1, col, 1, 3); px(x, y, "#ffd23a"); } }
  const cols = [null, PATH.edge, PATH.base, PATH.light];
  for (let y = hz; y < bank; y++) for (let x = 0; x < W; x++) { const v = on(x, y); if (!v) continue; const j = r(); px(x, y, v > 1 && j < 0.035 ? PATH.pebble : v === 2 && j < 0.1 ? PATH.light : v === 3 && j < 0.12 ? PATH.base : cols[Math.min(3, v)]); }
  const shade = (cx, by, w, h) => { const rx = P(w) / 2, ry = Math.max(2, P(h)), X0 = P(cx) + rx * 0.16, Y0 = P(by) - ry * 0.35; for (let j = -ry; j <= ry; j++) { const q = Math.sqrt(1 - (j / (ry + 0.5)) ** 2) * rx, e = r() * 2; const y = Math.round(Y0 + j), xa = Math.max(0, Math.round(X0 - q + e)), xb = Math.min(W, Math.round(X0 - q + e) + Math.round(q * 2 - e)); if (y >= 0 && y < H) for (let i = y * W + xa; i < y * W + xb; i++) { const v = D[i]; D[i] = (0xff000000 | (Math.round(((v >> 16) & 255) * 0.66 + 12.92) << 16) | (Math.round(((v >> 8) & 255) * 0.66 + 21.08) << 8) | Math.round((v & 255) * 0.66 + 5.44)) >>> 0; } } };
  const on_ = (o, k = 0.92, f = 0.07) => shade(o.cx, o.base, o.w * k, Math.min(13 * g.s, o.w * f));
  Object.entries(g.places).forEach(([n, o]) => n !== "dock" && on_(o, n === "billboard" ? 0.8 : 1.02)); g.props.forEach((o) => on_(o, /tree|pine/.test(o.sprite) ? 0.7 : 0.95)); shade(g.robot.x, g.robot.y, 92 * g.s, 8 * g.s); shade(...g.pad.at(34, -8), 108 * g.s, 9 * g.s); shade(...g.pad.at(146, 0), 96 * g.s, 8 * g.s);
  for (let x = P(g.wall.x); x < W; x++) px(x, P(g.wall.y + g.wall.h) - 1, "#2f7a2c", 1, 2 + (r() < 0.4 ? 1 : 0));
  const depth = H - bank;
  for (let y = 0; y < depth; y++) px(0, bank + y, WATER[Math.min(3, Math.floor((1 - y / depth) * 3.99))], W);
  for (let i = 0; i < (W * depth) / 60; i++) { const y = bank + 3 + r() * (depth - 4); px(r() * W, y, r() < 0.5 ? "#7cc4fb" : "#0f5cc6", 3 + r() * 8); }
  for (let x = 0; x < W; x++) { const d = 1 + Math.round((Math.sin(x / 9) + Math.sin(x / 23) + 2) * 0.7); px(x, bank - 1, GRASS.bank, 1, 1 + d); px(x, bank + d, "#8a6236", 1, 2); px(x, bank + d + 2, "#cfeafe"); }
  for (let x = 4; x < W; x += 14 + r() * 60) if (r() < 0.6) { const n = 3 + r() * 4; for (let i = 0; i < n; i++) { const hh = 5 + r() * 9, X1 = x + i * 2; px(X1, bank + 3 - hh, i % 2 ? "#3f8f35" : "#62b545", 1, hh); if (r() < 0.3) px(X1, bank + 2 - hh, "#7a4a22", 1, 3); } }
  else { const q = 3 + Math.round(r() * 4); lump(x | 0, bank + 3, q, "#5b6470", "#8d97a3", "#bcc5ce"); }
  c.putImageData(img, 0, 0);
}
