/* Gzowo Labs soil: brush strokes from the map editor turned into ground. Water, sand, dark and light grass, path and plain grass,
   with uneven edges, banks and foam, drawn into the same pixel buffer as the rest of the ground. */

const ID = { water: 1, dark: 2, sand: 3, path: 4, light: 5, grass: 6 };
const hash = (x, y) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/* smooth noise from 0 to 1, the same for the same place */
export function noise(x, y) { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = hash(X, Y), q = hash(X + 1, Y), r = hash(X, Y + 1), s = hash(X + 1, Y + 1); return p + (q - p) * a + (r - p + (p - q - r + s) * a) * b; }

/* which soil lies on every pixel, later strokes over earlier ones */
export function raster(W, H, top, strokes, unit) {
  const S = new Uint8Array(W * H), f1 = 1 / (13 * unit), f2 = 1 / (4.5 * unit);
  for (const { m, r, p } of strokes) {
    const id = ID[m], amp = Math.min(r * 0.42, 9 * unit); if (!id) continue;
    for (let i = 0; i < Math.max(1, p.length - 1); i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1] || p[i], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, R = r + amp, lo = Math.max(0, r - amp) ** 2, hi = R * R;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - R)), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + R)), y0 = Math.max(top, Math.floor(Math.min(ay, by) - R)), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by) + R));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)), d = (ax + dx * t - x) ** 2 + (ay + dy * t - y) ** 2; if (d > hi) continue;
        if (d > lo && Math.sqrt(d) > r + (noise(x * f1 + 7, y * f1) * 1.5 + noise(x * f2, y * f2 + 31) * 0.5 - 1) * amp) continue; S[y * W + x] = id;
      }
    }
  }
  return S;
}

const tint = (v, k, add) => { const f = (c, a) => Math.max(0, Math.min(255, Math.round(c * k + a))); return (0xff000000 | (f((v >> 16) & 255, add[2]) << 16) | (f((v >> 8) & 255, add[1]) << 8) | f(v & 255, add[0])) >>> 0; };
const green = (v) => ((v >> 8) & 255) > (v & 255) + 24 && ((v >> 8) & 255) > ((v >> 16) & 255) + 40;

/* dry ground: path is what the drawn paths already cover, sand and grass stay under them */
export function land({ D, S, road, W, H, top, bank, r, ink, GRASS, PATH, low }) {
  const set = (i, col) => { D[i] = ink(col); }, isRoad = (i) => S[i] === 4 || (road[i] & 255 && S[i] !== 1 && S[i] !== 6 && i < bank * W);
  for (let i = bank * W; i < W * H; i++) if (S[i] > 1) { const j = r(); set(i, j < 0.05 ? GRASS.dark : j < 0.08 ? GRASS.light : low); }
  for (let y = top; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, s = S[i]; if (s < 2) continue; const j = r(), over = road[i] & 255 && y < bank;
    if (s === 6) { if (over || (y < bank && !green(D[i]))) set(i, j < 0.06 ? GRASS.dark : j < 0.09 ? GRASS.light : low); continue; }
    if (s === 4) {
      const near = (n) => isRoad(i - n) && isRoad(i + n) && (i - n * W < 0 || isRoad(i - n * W)) && (i + n * W >= W * H || isRoad(i + n * W)), deep = near(2);
      set(i, !deep ? PATH.edge : j < 0.035 ? PATH.pebble : near(6) ? (j < 0.14 ? PATH.base : PATH.light) : j < 0.12 ? PATH.light : PATH.base); continue;
    }
    if (over) continue;
    if (s === 3) { const rim = S[i - W] !== 3 || S[i + W] !== 3 || S[i - 1] !== 3 || S[i + 1] !== 3; set(i, rim ? "#d8b672" : j < 0.05 ? "#dcbd80" : j < 0.1 ? "#fff3cd" : j < 0.108 ? "#b99258" : "#f3dda6"); continue; }
    if (green(D[i])) D[i] = s === 2 ? tint(D[i], 0.74, [-4, 6, 2]) : tint(D[i], 0.92, [36, 26, 8]);
    if (s === 2 && j < 0.035 && y > top + 2) { D[i - W] = ink("#1f6b2c"); D[i] = ink("#256f2e"); }
  }
}

/* every bit of water at once: the river and the ponds share depth, banks, foam and reeds */
export function water({ D, S, W, H, top, bank, r, ink, px, lump, GRASS, WATER }) {
  const wet = new Uint8Array(W * H), far = new Uint16Array(W * H), depth = H - bank; let cells = 0;
  for (let i = top * W; i < W * H; i++) if (S[i] === 1 || (S[i] === 0 && i >= bank * W)) { wet[i] = 1; cells++; }
  for (let i = top * W; i < W * H; i++) if (wet[i]) far[i] = 1 + Math.min(i >= W ? far[i - W] : 9999, i % W ? far[i - 1] : 9999);
  for (let i = W * H - 1; i >= top * W; i--) if (wet[i]) far[i] = Math.min(far[i], 1 + (i < W * (H - 1) ? far[i + W] : 9999), 1 + ((i + 1) % W ? far[i + 1] : 9999));
  const C = WATER.map(ink); for (let i = top * W; i < W * H; i++) if (wet[i]) D[i] = C[Math.max(0, Math.min(3, Math.floor((1 - (far[i] - 1) / depth) * 3.99)))];
  for (let n = 0; n < cells / 60; n++) { let i = 0, t = 0; do i = (top + Math.floor(r() * (H - top))) * W + Math.floor(r() * W); while (!wet[i] && t++ < 12); const l = 3 + Math.floor(r() * 8), x = i % W; if (far[i] > 3 && x + l < W && wet[i + l]) D.fill(ink(r() < 0.5 ? "#7cc4fb" : "#0f5cc6"), i, i + l); }
  const shore = [];
  for (let y = top; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!wet[i]) { if (y > top && wet[i - W]) { D[i - W] = ink("#8fd0ff"); D[i] = ink(S[i] === 3 ? "#d8b672" : GRASS.bank); } continue; } if ((x && !wet[i - 1]) || (x < W - 1 && !wet[i + 1])) D[i] = ink("#8fd0ff"); }
  for (let x = 0; x < W; x++) for (let y = top + 1; y < H; y++) { const i = y * W + x; if (!wet[i] || wet[i - W]) continue; const sand = S[i - W] === 3, d = 1 + Math.round((Math.sin(x / 9) + Math.sin(x / 23) + 2) * 0.7); let room = 0; while (room < d + 3 && y + room < H && wet[i + room * W]) room++; px(x, y - 1, sand ? "#e6c98c" : GRASS.bank, 1, Math.min(room, 1 + d)); if (room > d) px(x, y + d, sand ? "#cfa765" : "#8a6236", 1, Math.min(2, room - d)); if (room > d + 2) px(x, y + d + 2, "#cfeafe"); (shore[x] || (shore[x] = [])).push(y); }
  for (let x = 4; x < W; x += 10 + r() * 46) { const l = shore[x | 0]; if (!l) continue; const y = l[Math.floor(r() * l.length)]; if (S[(y - 1) * W + (x | 0)] === 3 && r() < 0.7) continue; if (r() < 0.6) for (let i = 0, n = 3 + r() * 4; i < n; i++) { const h = 5 + r() * 9, X = x + i * 2; px(X, y + 3 - h, i % 2 ? "#3f8f35" : "#62b545", 1, h); if (r() < 0.3) px(X, y + 2 - h, "#7a4a22", 1, 3); } else lump(x | 0, y + 3, 3 + Math.round(r() * 4), "#5b6470", "#8d97a3", "#bcc5ce"); }
}
