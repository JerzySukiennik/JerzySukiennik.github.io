/* Gzowo Labs scene: the plot in endless summer. One table of sprites, one layout for wide screens and one for phones,
   turned from map data into pixels. ground.mjs paints what lies under it all. */

import { MAP } from "/assets/map.mjs";
import { FEET } from "/assets/feet.mjs";

export const SKY = ["#1668dc", "#2f86ec", "#58a6f4", "#8cc8f9", "#c3e5fb", "#e9f6f7"];
export const GRASS = { top: "#69be42", bottom: "#459a34" };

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
    rough: m.rough || 0, canal: (m.canal || []).map(([x, y]) => [X(x), Y(y)]), soil: (m.soil || []).map((q) => ({ m: q.m, r: phone ? X(q.r) : Y(q.r), p: q.p.map(([x, y]) => [X(x), Y(y)]) })),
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
  g.track = { pts, len, total: len[len.length - 1] };
  const near = ([x, y]) => { let b = 0, bd = Infinity; pts.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; b = i; } }); return len[b]; };
  /* he waits beside a building, not in front of its door */
  g.stations = g.stops.filter((key) => !g.places[key].off).map((key) => { const o = g.places[key]; return { key, s: Math.min(len[len.length - 1], near([o.cx, o.base]) + o.w * 0.42) }; });
  const L = g.places.lab, D = L.flip ? [1 - LAB_DOOR[1], 1 - LAB_DOOR[0], LAB_DOOR[2], LAB_DOOR[3]] : LAB_DOOR, dw = L.w * (D[1] - D[0]), dh = L.h * (D[3] - D[2]), [fx, fy] = bend(L, L.x + (L.w * (D[0] + D[1])) / 2, L.y + L.h * D[3]);
  g.door = { x: fx - dw / 2, y: fy - dh, w: dw, h: dh, base: L.zi, css: bendCss(L, false) };
  if (!g.stations.length) g.stations = [{ key: "think", s: g.track.total * 0.3 }, { key: "think2", s: g.track.total * 0.7 }];
  const d = g.places.dock, shore = [d.cx, g.river[0] - 4 * g.s], deck = (u) => bend(d, d.x + d.w * (d.flip ? 1 - u : u), d.y + d.h * 0.36);
  g.pier = { s: near(g.spurs[0][0]), down: [...g.spurs[0], deck(0.2)], end: deck(0.8), near: deck(0.2), deck: deck(0.5)[1], dir: d.flip ? -1 : 1, pond: d.base < g.river[0] - 10 * g.s };
  /* without the dock he stays on the bank, without its path he walks straight from the main one */
  if (g.off.has("pier")) { const s = near([d.cx, d.base]); let i = 0; while (i < len.length - 1 && len[i] < s) i++; g.pier.s = s; g.pier.down = [pts[i], g.pier.near]; }
  if (d.off) { g.pier.end = g.pier.near = shore; g.pier.down = [...g.pier.down.slice(0, -1).filter(([, y]) => y < shore[1]), shore]; if (g.pier.down.length < 2) g.pier.down.unshift(shore); g.pier.deck = shore[1]; }
  /* the crew takes the main path from the Lab door to the start of its own lane */
  const a = near([fx, fy]), b = near(g.lane[0]), k1 = g.lane[0][2], n = Math.max(1, Math.round(Math.abs(b - a) / (60 * g.s))); let at = 0;
  g.crew = Array.from({ length: n }, (_, i) => { const want = a + ((b - a) * i) / n; while (at < len.length - 1 && len[at] < want) at++; while (at > 0 && len[at] > want) at--; return [pts[at][0], pts[at][1], 1 + ((k1 - 1) * i) / n]; });
  /* without a lane of its own it walks over the grass, round the front of the mount to the tower door */
  if (g.off.has("lane")) { const P = g.pad, end = P.at(PAD.door[0], -3), y = P.y + 13 * g.s, from = [fx, fy + 12 * g.s]; g.crew = [[...from, 1]]; g.lane = [[from[0] + (P.at(-20, 0)[0] - from[0]) * 0.5, from[1] + (y - from[1]) * 0.6, 0.86], [P.at(-14, 0)[0], y, 0.7], [P.at(60, 0)[0], y, 0.55], [P.at(120, 0)[0], y - 2 * g.s, 0.44], [...end, 0.36]]; }
  return g;
}

/* What the ground painter needs to know about this screen. */
const feet = (n) => FEET[n].split(" ").map((v) => v.split(",").map(Number));
export function standing(g) {
  const L = [...Object.entries(g.places).filter(([n, o]) => n !== "dock" && !o.off).map(([n, o]) => ({ n, ...o })), ...g.props.map((o) => ({ n: o.sprite, ...o }))].filter((o) => FEET[o.n]), q = g.pad.s;
  const part = (n, x, h, w, t) => ({ n, x: g.pad.x + x * q, y: g.pad.y - (h + t) * q, w: w * q, h: t * q, cx: g.pad.x + (x + w / 2) * q, base: g.pad.y - h * q, zi: g.pad.zi });
  if (!g.pad.off) L.push(part("olm", -8, -10, 85, 79), part("gantry", 0.3445 * PAD.w, 0, 125, 520)); return L.map((o) => ({ ...o, feet: feet(o.n).map(([x, up]) => bend(o, o.x + o.w * (o.flip ? 1 - x : x), o.y + o.h * (1 - up))) }));
}
export function soilAt(g, x, y) { for (let i = g.soil.length - 1; i >= 0; i--) { const { m, r, p } = g.soil[i]; for (let k = 0; k < Math.max(1, p.length - 1); k++) { const [ax, ay] = p[k], [bx, by] = p[k + 1] || p[k], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(ax + dx * t - x, ay + dy * t - y) < r) return m; } } return ""; }
export function groundOf(g, q = 2) {
  const s = g.s, wide = (P, n, w) => spline(P.map((v) => [v[0], v[1]]), n).map((v, i) => { const t = i / n, j = Math.min(P.length - 2, Math.floor(t)); return [v[0], v[1], w * ((P[j][2] ?? 1) + ((P[j + 1][2] ?? 1) - (P[j][2] ?? 1)) * Math.min(1, t - j))]; });
  const roads = [...(g.off.has("path") ? [] : [wide(g.path, 14, 1)]), ...g.spurs.filter((_, i) => i || !g.off.has("pier")).map((l) => wide(l, 8, 0.8)), ...(g.off.has("lane") ? [] : [wide(g.lane, 6, 0.95)])].map((p) => ({ p, r: g.width / 2 }));
  const shades = []; standing(g).forEach((o) => { const tree = /tree|pine/.test(o.n); shades.push([o.cx + o.w * 0.16, o.base - 2 * s, o.w * (tree ? 0.42 : 0.6), Math.min(15 * s, o.w * 0.09), 0.78]); if (!tree && o.w > 60 * s) shades.push([o.cx + o.w * 0.06, o.base + 1 * s, o.w * 0.52, 4 * s, 1]); const w = Math.max(4 * s, (o.w / 56) * 2.4); o.feet.forEach(([x, y]) => shades.push([x + 1.5 * s, y + 1.5 * s, w, 5.5 * s, 0.95])); });
  if (!g.robot.off) shades.push([g.robot.x + 5 * s, g.robot.y, 40 * s * g.robot.k, 9 * s * g.robot.k, 0.8]); if (!g.wall.off) shades.push([g.W / 2 + g.wall.x, g.wall.y + g.wall.h + 2 * s, g.W * 4, 12 * s, 0.9]);
  const d = g.places.dock; if (!d.off) shades.push([d.cx, d.base - 3 * s, d.w * 0.5, 13 * s, 0.8]); g.kayaks.forEach(([x, y], i) => g.off.has("kayak" + i) || shades.push([x, y + 1 * s, 58 * s, 6 * s, 0.8])); g.boats.forEach((b) => shades.push([b.cx, b.base - 2 * s, b.w * 0.5, 7 * s, 0.8]));
  /* the launch site stands on a concrete slab, burnt under the engines */
  const P = g.pad, slab = P.off ? [] : [{ m: "pad", r: 34 * P.s, p: [[P.x + 28 * P.s, P.y + 6 * P.s], [P.x + 150 * P.s, P.y + 4 * P.s]] }], scorch = P.off ? null : [P.x + 34 * P.s, P.y + 2 * P.s, 46 * P.s];
  const keep = standing(g).map((o) => [o.cx - o.w * 0.6, o.cx + o.w * 0.6, o.base - 16 * s, o.base + 22 * s]); if (!g.robot.off) keep.push([g.robot.x - 50 * s, g.robot.x + 50 * s, g.robot.y - 20 * s, g.robot.y + 20 * s]);
  return { bleed: 48, slab, scorch, keep, wallB: g.wall.off ? -1e9 : g.wall.y + g.wall.h, forest: g.wall.off ? undefined : g.wall.y, W: Math.ceil(g.W), H: Math.ceil(g.H), V: g.V, q, s, hz: Math.round(g.horizon), bank: Math.round(g.river[0]), rough: g.rough, soil: g.soil, roads, shades };
}
