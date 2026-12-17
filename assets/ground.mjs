/* Gzowo Labs ground: sky, hills, meadow, paths, sand and water, painted once into a pixel buffer. Grass grows as whole tufts, each rooted
   on its own spot, so one kind of ground runs into the next blade by blade. It knows nothing about the page and also runs as a worker. */

const hash = (x, y, k = 0) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, k = 0) { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = hash(X, Y, k), q = hash(X + 1, Y, k), r = hash(X, Y + 1, k), s = hash(X + 1, Y + 1, k); return p + (q - p) * a + (r - p + (p - q - r + s) * a) * b; }
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), pack = (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0, ink = (h) => pack(...rgb(h)), ramp = (l) => Uint32Array.from(l.map(ink));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

const SKY = ["#1668dc", "#2f86ec", "#58a6f4", "#8cc8f9", "#c3e5fb", "#e9f6f7"].map(rgb), STOPS = [0, 0.22, 0.48, 0.74, 0.93, 1];
/* tones from dark to light: the first is for roots and shade, the last for tips in the sun */
const GRASS = { meadow: ramp(["#28702a", "#36862e", "#459a34", "#56ad3a", "#69be42", "#80cf4d", "#a0de60", "#c9ee8a"]), dark: ramp(["#16441f", "#1e5626", "#28692b", "#357c30", "#468f36", "#5ca33f", "#7cb94f", "#a5cf6b"]), light: ramp(["#3f8f32", "#52a339", "#66b440", "#7bc549", "#91d455", "#a9e066", "#c5ec80", "#e2f7a9"]) };
const SAND = ramp(["#b98f54", "#cfa768", "#e0bf80", "#ecd197", "#f5e0ae", "#fcedc9"]), PATH = ramp(["#8d6238", "#a87a48", "#c2955e", "#d7ae76", "#e7c48f", "#f4dbaf"]);
const WATER = ramp(["#8fe0f2", "#66c9f2", "#42abee", "#2b8fe4", "#1f79d8", "#1867c6"]), EARTH = ramp(["#33231a", "#523823", "#74502f", "#8f673d", "#aa8150"]), STONE = ramp(["#434a57", "#646d7c", "#8c96a5", "#b3bcc8", "#dde3ea"]);
const LEAF = [ramp(["#1f5a3c", "#2a7048", "#388755", "#4d9f63", "#6fb878"]), ramp(["#1b5230", "#256a38", "#348341", "#4c9c4b", "#78ba5c"])], HILL = ["#a9dcd0", "#8accA6", "#63b56a"];
const ID = { water: 1, dark: 2, sand: 3, path: 4, light: 5, grass: 6 };
const BLOOM = [["#ffffff", "#e4ecf5", "#ffc928"], ["#ffe04a", "#f2b51e", "#c9780f"], ["#ff8cc6", "#e35a9e", "#ffd84a"], ["#b79bff", "#8a68e6", "#ffe27a"], ["#7fb6ff", "#4a86e8", "#ffffff"], ["#ffb061", "#f58433", "#ffe9a8"]].map((l) => l.map(ink));

/* tufts: every shape is a list of dx, dy, tone offset, ready to be stamped */
const books = new Map();
function book(u) {
  const key = u.toFixed(3); if (books.has(key)) return books.get(key); const shape = (f) => { const seen = new Map(); f((x, y, t) => seen.set(Math.round(x) + "," + Math.round(y), t)); const l = []; for (const [k, t] of seen) { const [x, y] = k.split(",").map(Number); l.push(x, y, t); } return Int8Array.from(l); };
  const blade = (p, x, len, lean, wide, lift) => { const n = Math.max(2, Math.round(len * u)); for (let i = 0; i <= n; i++) { const t = i / n, X = (x + lean * t * t) * u, w = Math.max(0, Math.round((wide * (1 - t) ** 0.7) * u) - 1); for (let j = 0; j <= w; j++) p(X + j, -i, Math.round(-1.6 + t * 3.4 + lift + (j ? -0.8 : 0.25))); } };
  const tuft = (n, len, spread, wide, seed, seeds = 0) => Array.from({ length: 14 }, (_, v) => shape((p) => { for (let i = 0; i < n; i++) { const c = n < 2 ? 0 : i / (n - 1) - 0.5, h = hash(i, v, seed), back = i % 2; blade(p, c * spread + (h - 0.5), len * (1 - Math.abs(c) * 0.75) * (0.72 + h * 0.5), c * spread * 1.15 + (hash(i, v, seed + 1) - 0.5) * 2.4, wide, back ? -0.7 : 0.2); } if (seeds) for (let i = 0; i < seeds; i++) { const x = (hash(i, v, seed + 5) - 0.5) * spread, L = len * (1.15 + hash(i, v, seed + 6) * 0.35), lean = x * 0.7; blade(p, x, L, lean, 0.7, -0.4); for (let j = 0; j < 4 * u; j++) for (let s = 0; s <= u * 0.7; s++) p((x + lean) * u + s, -L * u - j * 0.9 + s, 9); } }));
  const b = { mini: tuft(3, 2.9, 3, 0.9, 11), low: tuft(5, 4.6, 5, 1, 21), mid: tuft(6, 7, 6.5, 1.1, 31), tall: tuft(7, 10.5, 8, 1.2, 41), seed: tuft(6, 10, 7.5, 1.1, 51, 2), reed: tuft(6, 19, 8, 1.4, 61) }; books.set(key, b); return b;
}

/* distance in cells to the nearest cell that is not set */
function reach(M, W, H, from) { const F = new Uint16Array(W * H), n = W * H; for (let i = from * W; i < n; i++) if (M[i]) F[i] = 1 + Math.min(i >= (from + 1) * W ? F[i - W] : 999, i % W ? F[i - 1] : 999); for (let i = n - 1; i >= from * W; i--) if (M[i]) { const a = i + W < n ? F[i + W] : 999, b = (i + 1) % W ? F[i + 1] : 999; F[i] = Math.min(F[i], 1 + a, 1 + b); } return F; }
/* soft weight of a mask: three box blurs */
function soften(S, id, W, H, from, r) { let any = false; const A = new Float32Array(W * H); for (let i = from * W; i < W * H; i++) if (S[i] === id) { A[i] = 1; any = true; } if (!any) return null; const R = Math.max(1, Math.round(r)), n = 2 * R + 1, L = new Float32Array(Math.max(W, H)); for (let k = 0; k < 2; k++) { for (let y = from; y < H; y++) { const o = y * W; let s = A[o] * (R + 1); for (let x = 0; x < R; x++) s += A[o + Math.min(W - 1, x)]; for (let x = 0; x < W; x++) { s += A[o + Math.min(W - 1, x + R)]; L[x] = s / n; s -= A[o + Math.max(0, x - R)]; } A.set(L.subarray(0, W), o); } for (let x = 0; x < W; x++) { let s = A[from * W + x] * (R + 1); for (let y = 0; y < R; y++) s += A[Math.min(H - 1, from + y) * W + x]; for (let y = from; y < H; y++) { s += A[Math.min(H - 1, y + R) * W + x]; L[y] = s / n; s -= A[Math.max(from, y - R) * W + x]; } for (let y = from; y < H; y++) A[y * W + x] = L[y]; } } return A; }

function stroke(W, H, top, p, r, amp, f1, f2, hit) {
  for (let i = 0; i < Math.max(1, p.length - 1); i++) {
    const [ax, ay, aw = 1] = p[i], [bx, by, bw = 1] = p[i + 1] || p[i], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, R = r * Math.max(aw, bw) + amp, x0 = Math.max(0, Math.floor(Math.min(ax, bx) - R)), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + R)), y0 = Math.max(top, Math.floor(Math.min(ay, by) - R)), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by) + R));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const t = clamp(((x - ax) * dx + (y - ay) * dy) / l), d = Math.sqrt((ax + dx * t - x) ** 2 + (ay + dy * t - y) ** 2), q = r * (aw + (bw - aw) * t); if (d > q + amp) continue; if (amp && d > q - amp && d > q + (noise(x * f1 + 7, y * f1) * 1.5 + noise(x * f2, y * f2 + 31) * 0.5 - 1) * amp) continue; hit(y * W + x, q - d); }
  }
}

/* o: W, H in page pixels, q buffer pixels per page pixel, s scale of the plot, x0 how far along the plot it starts */
export function paint(o) {
  const { W, H, q, s, hz, bank, x0 = 0 } = o, w = W * q, h = H * q, D = new Uint32Array(w * h), u = s * q, B = book(u), f = 1 / s;
  const dot = (x, y, v) => { if (x >= 0 && x < w && y >= 0 && y < h) D[y * w + x] = v; }, block = (x, y, v) => { let i = y * q * w + x * q; if (q === 2) { D[i] = D[i + 1] = v; i += w; D[i] = D[i + 1] = v; return; } for (let j = 0; j < q; j++, i += w) for (let k = 0; k < q; k++) D[i + k] = v; };
  /* sky */
  const high = o.sky || 0; for (let y = 0; y < Math.min(h, hz * q); y++) { const t = clamp((y / q + high) / (hz + high)); let i = 0; while (i < 4 && t > STOPS[i + 1]) i++; const k = (t - STOPS[i]) / (STOPS[i + 1] - STOPS[i]), c = [0, 1, 2].map((n) => SKY[i][n] + (SKY[i + 1][n] - SKY[i][n]) * k), base = c.map(Math.floor); for (let x = 0; x < w; x++) { const e = BAYER[(y & 3) * 4 + (x & 3)] + 0.5; D[y * w + x] = pack(base[0] + (c[0] - base[0] > e), base[1] + (c[1] - base[1] > e), base[2] + (c[2] - base[2] > e)); } }
  /* hills and the line of trees under them */
  const span = o.V || W; HILL.forEach((col, n) => { const up = [46, 31, 17][n], fr = [0.9, 1.5, 2.6][n], w2 = [31, 17, 9][n], lo = ink(col), hi = pack(...rgb(col).map((v) => Math.min(255, v + 12))); for (let x = 0; x < w; x++) { const a = (x / q + x0) / span, e = Math.round((hz - (up + Math.sin(a * 5 * fr + n * 2) * up * 0.3 + Math.sin(a * w2 + n) * up * 0.12) * s) * q); for (let y = Math.max(0, e); y < Math.min(h, hz * q); y++) D[y * w + x] = y - e < 3 * u + noise((x + x0 * q) / (9 * u), n) * 5 * u ? hi : lo; } });
  const crown = (cx, cy, r, L, k) => { const R = Math.ceil(r); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const n = noise((x + cx + x0 * q) / (2.1 * u), (y + cy) / (1.7 * u), k), d = Math.hypot(x, y * 1.12) / r + (n - 0.5) * 0.34; if (d > 1) continue; const t = 2 - (x * 0.55 + y) / r * 1.5 + (n - 0.5) * 2.6 - (d > 0.86 ? 1.1 : 0); dot(Math.round(cx + x), Math.round(cy + y), L[clamp(Math.round(t), 0, 4)]); } };
  for (let row = 0; row < 2; row++) { const step = (row ? 8.5 : 12) * s; for (let i = Math.floor((x0 - 20 * s) / step); i * step < x0 + W + 20 * s; i++) { const r = (row ? 8 : 11.5) * u * (0.72 + hash(i, row, 3) * 0.6); crown(Math.round(((i + hash(i, row, 4) * 0.7) * step - x0) * q), Math.round((hz + (row ? 2.5 : -1) * s) * q - r * 0.62), r, LEAF[row], row); } }

  /* what lies where, on page pixels */
  const S = new Uint8Array(W * H), road = new Float32Array(W * H), top = hz + Math.ceil(2 * s), shift = (l) => l.map((e) => [e[0], e[1], e[2]]);
  for (const { p, r } of o.roads || []) stroke(W, H, top, shift(p), r, 1.2 * s + (o.rough || 0) * 13 * s, f / 34, f / 11, (i, d) => { if (i < bank * W && d + 1 > road[i]) road[i] = d + 1; });
  for (const { m, r, p } of o.soil || []) { const id = ID[m], amp = Math.min(r * 0.4, 9 * s); stroke(W, H, top, p, r, amp, f / 15, f / 5, (i, d) => { S[i] = id; if (id === 4) road[i] = Math.max(road[i], d + amp, 1); else if (id === 1 || id === 6) road[i] = 0; }); }
  const wet = new Uint8Array(W * H), dry = new Uint8Array(W * H); let water = false; const edge = Float32Array.from({ length: W }, (_, x) => bank + ((noise((x + x0) * f / 70, 3, 140) - 0.5) * 15 + (noise((x + x0) * f / 19, 4, 141) - 0.5) * 6) * s); for (let i = top * W; i < W * H; i++) { if (S[i] === 1 || (!S[i] && bank < H && i / W >= edge[i % W])) { wet[i] = 1; water = true; } else dry[i] = 1; }
  const far = water && reach(wet, W, H, top), shore = water && reach(dry, W, H, top), dark = soften(S, 2, W, H, top, 11 * s), light = soften(S, 5, W, H, top, 11 * s), shade = new Float32Array(W * H);
  for (const [cx, cy, rx, ry, a] of o.shades || []) for (let y = Math.max(top, Math.floor(cy - ry)); y <= Math.min(H - 1, cy + ry); y++) for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(W - 1, cx + rx); x++) { const d = Math.hypot((x - cx) / rx, (y - cy) / ry), v = a * clamp((1 - d) * 2.2); if (v > shade[y * W + x]) shade[y * W + x] = v; }
  const kind = (i, x, y) => { const a = dark ? dark[i] : 0, b = light ? light[i] : 0; if (a < 0.14 && b < 0.14) return 0; const n = 0.14 + (noise((x + x0) * f / 7, y * f / 5.5, 5) * 0.7 + hash(x + x0, y, 6) * 0.3) * 0.72; return a > n ? 1 : b > n ? 2 : 0; }, KIND = [GRASS.meadow, GRASS.dark, GRASS.light];
  /* the broad light and dark of the meadow, worked out on every fourth pixel and blended in between */
  const tw = (W >> 2) + 2, th = ((H - top) >> 2) + 4, T = new Float32Array(tw * th); for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) { const X = (i * 4 + x0) * f, y = top - 4 + j * 4, Y = y * f; T[j * tw + i] = 2.75 + (noise(X / 150, Y / 70, 1) - 0.5) * 2.1 + (noise(X / 34, Y / 17, 2) - 0.5) * 1.5 + clamp((Math.min(bank, H) - y) / (Math.min(bank, H) - hz + 1)) * 0.75; }
  const tone = (x, y) => { const a = clamp(x, 0, W - 1) / 4, b = clamp(y - top + 4, 0, H - top + 4) / 4, i = a | 0, j = b | 0, u_ = a - i, v = b - j, k = j * tw + i; return (T[k] * (1 - u_) + T[k + 1] * u_) * (1 - v) + (T[k + tw] * (1 - u_) + T[k + tw + 1] * u_) * v; };
  /* flat ground first */
  for (let y = top - Math.ceil(2 * s); y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, e = BAYER[(y & 3) * 4 + (x & 3)], X = (x + x0) * f, Y = y * f, sh = shade[i] * 2.6;
    if (wet[i]) { const d = far[i] * f, t = 5 * (1 - Math.exp(-d / 21)) + (noise(X / 26, Y / 7, 8) - 0.5) * 1.3 + e * 0.9 + shade[i] * 2.2; block(x, y, WATER[clamp(Math.round(t), 0, 5)]); continue; }
    if (road[i] > 0) { const d = road[i] * f, t = 1.4 + Math.min(2.1, d * 0.42) + (noise(X / 19, Y / 8, 9) - 0.5) * 1.9 + (noise(X / 4, Y / 2.4, 10) - 0.5) * 1.1 + e * 0.8 - sh; block(x, y, PATH[clamp(Math.round(t), 0, 5)]); continue; }
    if (S[i] === 3) { const d = shore ? shore[i] * f : 99, t = 3.2 + (noise(X / 30, Y / 12, 11) - 0.5) * 2 + Math.sin(Y / 2.1 + noise(X / 14, Y / 9, 12) * 9) * 0.42 + e * 0.9 - (d < 6 ? (6 - d) * 0.42 : 0) - sh; block(x, y, SAND[clamp(Math.round(t), 0, 5)]); continue; }
    block(x, y, KIND[kind(i, x, y)][clamp(Math.round(tone(x, y) - 0.35 + e * 0.75 - sh), 0, 6)]);
  }
  const cell = (cw, ch, k, fn) => { const a = cw * s, b = ch * s; for (let j = Math.floor(top / b); j * b < H + b; j++) for (let i = Math.floor(x0 / a) - 1; i * a < x0 + W + a; i++) { const x = (i + hash(i, j, k)) * a - x0, y = (j + hash(i, j, k + 1)) * b; fn(x, y, i, j); } }, at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : (y | 0) * W + (x | 0));
  const disc = (cx, cy, rx, ry, fn) => { for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++) { const d = (x / rx) ** 2 + (y / ry) ** 2; if (d <= 1) { const v = fn(x / rx, y / ry, d); if (v) dot(Math.round(cx + x), Math.round(cy + y), v); } } };
  const rock = (x, y, r, k) => { const cx = x * q, cy = y * q; disc(cx + r * u * 0.25, cy + r * u * 0.18, r * u * 1.12, r * u * 0.5, () => (wet[at(x, y)] ? WATER[5] : GRASS.meadow[0])); disc(cx, cy - r * u * 0.38, r * u, r * u * 0.74, (a, b, d) => STONE[clamp(Math.round(2.3 - a * 1.1 - b * 1.7 + (noise(a * 2.6 + k, b * 2.6, 13) - 0.5) * 2.2 - (d > 0.82 ? 1 : 0)), 0, 4)]); if (hash(k | 0, 3, 14) < 0.5) disc(cx - r * u * 0.2, cy - r * u * 0.85, r * u * 0.55, r * u * 0.2, (a, b, d) => (noise(a * 3 + k, b * 3, 15) > 0.42 + d * 0.3 ? GRASS.meadow[4] : 0)); };

  if (water) {
    /* ripples: a light line with its shadow under it, bent like a small wave */
    cell(17, 6.5, 70, (x, y, i, j) => { const n = at(x, y); if (n < 0 || !wet[n] || far[n] < 5 * s || hash(i, j, 72) > 0.2 + noise(i / 5, j / 4, 73) * 0.62) return; const L = (4 + hash(i, j, 74) * 11) * u, lit = hash(i, j, 75) < 0.62, X = Math.round(x * q), Y = Math.round(y * q), d = Math.min(5, Math.round(5 * (1 - Math.exp((-far[n] * f) / 21)))); for (let k = 0; k < L; k++) { const c = k / L, m = at((X + k) / q, y); if (m < 0 || !wet[m] || far[m] < 3) continue; const b = Y + Math.round(Math.sin(c * Math.PI) * 1.2 * u); for (let z = 0; z < Math.max(1, Math.round(u * 0.55)); z++) { dot(X + k, b + z, WATER[clamp(d + (lit ? -2 : 1), 0, 5)]); if (lit && c > 0.12 && c < 0.88) dot(X + k, b + z + Math.max(1, Math.round(u * 0.55)), WATER[Math.min(5, d + 1)]); } } if (lit && hash(i, j, 76) < 0.07) for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0]]) dot(X + a * Math.ceil(q / 2), Y + b * Math.ceil(q / 2), 0xffffffff); });
    /* banks: earth under the grass on the far side, wet sand on a beach, a dark line where the near side leans over */
    for (let x = 0; x < W; x++) { let free = 0; for (let y = top; y < H; y++) {
      const i = y * W + x; if (!wet[i]) continue; const X = (x + x0) * f;
      if (i >= W && !wet[i - W]) {
        const beach = S[i - W] === 3, n = noise(X / 11, y * f / 30, 16), tall = Math.round((beach ? 1.5 : 4.2 + n * 4.5) * u); free = y + Math.ceil((tall + 3 * u) / q);
        for (let a = 0; a < q; a++) { const px = x * q + a, py = y * q; for (let k = 0; k < tall + 3 * u; k++) { const m = at(px / q, (py + k) / q); if (m < 0 || !wet[m]) break; const t = k / tall; let v;
          if (k < tall) v = beach ? SAND[t < 0.5 ? 1 : 0] : EARTH[clamp(Math.round(t < 0.16 ? 0 : 3.1 - t * 2.2 + (noise((px + x0 * q) / (2.2 * u), (py + k) / (1.5 * u), 17) - 0.5) * 2.6), 0, 4)];
          else { const z = (k - tall) / u; if (z < 0.6 && !beach) v = EARTH[0]; else if (z < 1.7 && noise((px + x0 * q) / (5 * u), y, 18) > 0.3) v = 0xfffffbf0; else if (z < 3) v = WATER[0]; else break; } dot(px, py + k, v); } }
      } else if (y < free) { /* still the bank */ } else if ((x && !wet[i - 1]) || (x < W - 1 && !wet[i + 1])) block(x, y, S[i - 1] === 3 || S[i + 1] === 3 ? SAND[0] : EARTH[1]);
      else if (far[i] <= 2 * s && i + W < W * H) block(x, y, WATER[hash(x, y, 19) < 0.5 ? 1 : 0]);
      if (i + W < W * H && !wet[i + W] && S[i + W] !== 3) { block(x, y, WATER[5]); if (y > top && wet[i - W]) block(x, y - 1, WATER[4]); }
    } }
    /* lilies live on still water only */
    cell(8.5, 5.5, 80, (x, y, i, j) => { const n = at(x, y); if (n < 0 || !wet[n] || y > bank - 14 * s || far[n] < 8 * s || far[n] > 34 * s || noise((x + x0) * f / 44, y * f / 26, 81) < 0.6 || hash(i, j, 82) > 0.78) return; const r = (2.7 + hash(i, j, 83) * 2.2) * u, X = Math.round(x * q), Y = Math.round(y * q), open = hash(i, j, 84) * 6.28; disc(X + 0.5 * u, Y + 0.9 * u, r, r * 0.55, () => WATER[5]); disc(X, Y, r, r * 0.55, (a, b, d) => { const g = Math.abs(((Math.atan2(b, a) - open + 9.42) % 6.283) - 3.1416); return g < 0.28 ? 0 : GRASS.meadow[d > 0.72 ? (b < 0 ? 6 : 3) : g % 0.9 < 0.16 ? 5 : 4]; }); if (hash(i, j, 85) < 0.24) { const c = BLOOM[hash(i, j, 86) < 0.6 ? 2 : 0]; disc(X, Y - 1.2 * u, 2.1 * u, 1.5 * u, (a, b, d) => (d < 0.14 ? c[2] : Math.cos(Math.atan2(b, a) * 6) > -0.5 || d < 0.5 ? c[b < 0.1 ? 0 : 1] : 0)); } });
  }
  const stamp = (l, x, y, R, t) => { for (let k = 0; k < l.length; k += 3) { const X = x + l[k], Y = y + l[k + 1]; if (X < 0 || X >= w || Y < 0 || Y >= h) continue; const e = l[k + 2]; D[Y * w + X] = e === 9 ? SAND[k % 2 ? 3 : 2] : R[clamp(Math.round(t + e), 0, 7)]; } };
  const pickOf = (l, i, j, k) => l[Math.floor(hash(i, j, k) * l.length)];
  /* little things on sand and paths */
  cell(13, 8, 90, (x, y, i, j) => { const n = at(x, y); if (n < 0 || wet[n]) return; const on = road[n] > 3 * s ? PATH : S[n] === 3 ? SAND : null, c = hash(i, j, 92); if (!on || c > 0.5) return; const r = (0.5 + c * 1.6) * u; disc(x * q + 0.4 * u, y * q + 0.5 * u, r, r * 0.6, () => on[0]); disc(x * q, y * q, r, r * 0.68, (a, b) => (c < 0.08 && on === SAND ? BLOOM[2][b < 0 ? 0 : 1] : STONE[b < -0.2 ? 4 : b < 0.4 ? 3 : 2])); });
  /* everything that grows, from the back to the front */
  const cw = 4.3, ch = 2.9, a = cw * s, b = ch * s;
  for (let j = Math.floor(top / b); j * b < H + 6 * b; j++) for (let i = Math.floor(x0 / a) - 3; i * a < x0 + W + 3 * a; i++) {
    const x = (i + hash(i, j, 100)) * a - x0, y = (j + hash(i, j, 101)) * b, cx = clamp(x, 0, W - 1), n = y >= H ? -2 : at(cx, y); if (n === -1 || y < top) continue;
    const X = (x + x0) * f, Y = y * f, c = hash(i, j, 102), m = n < 0 ? at(cx, H - 1) : n, px = Math.round(x * q), py = Math.round(y * q);
    if (wet[m]) { if (far[m] < 5 * s && n >= 0 && noise(X / 30, Y / 40, 103) > 0.62 && c < 0.3) reedAt(px, py, i, j, 4); continue; }
    const near = shore ? shore[m] * f : 99; if (road[m] > 0 || S[m] === 3) { if (near < 5 && c < 0.02) rock(x, y, 2 + hash(i, j, 104) * 3, i); continue; }
    const k = kind(m, Math.round(cx), Math.min(H - 1, y | 0)), R = KIND[k], t = tone(x, y) - shade[m] * 2.4, lush = noise(X / 46, Y / 22, 105);
    if (near < 5) { const g = noise(X / 30, Y / 40, 103); if (g > 0.6 && c < 0.45) { reedAt(px, py, i, j, t); continue; } if (g < 0.36 && c < 0.085) { rock(x, y, 2.2 + hash(i, j, 104) * 4.2, i); continue; } }
    else if (c < 0.0011) { rock(x, y, 1.6 + hash(i, j, 104) * 2.6, i); continue; }
    const z = hash(i, j, 106); let L = B.mini, lift = -0.1;
    if (k === 1) { L = z < 0.34 ? B.mid : z < 0.76 ? B.tall : z < 0.785 ? B.seed : B.low; lift = 0.5; } else if (k === 2) { L = z < 0.8 ? B.mini : B.low; lift = 0.2; } else if (lush > 0.63) { L = z < 0.4 ? B.mid : z < 0.62 ? B.tall : z < 0.645 ? B.seed : B.low; lift = 0.5; } else if (lush > 0.5) { L = z < 0.55 ? B.low : z < 0.68 ? B.mid : B.mini; lift = 0.2; } else if (z > 0.62) continue;
    if (near < 4 && L === B.mini) L = B.mid;
    stamp(pickOf(L, i, j, 107), px, py, R, t + lift + (hash(i, j, 108) - 0.5) * 0.9);
    const bed = noise(X / 62, Y / 30, 109), v = hash(i, j, 110); if (v < (bed > 0.64 ? 0.13 : bed > 0.5 ? 0.018 : 0.004) * (k === 1 ? 0.8 : 1)) flower(px, py, Math.floor(noise(X / 120, Y / 70, 111) * 9 + hash(i, j, 112) * 2.2) % 6, i, j, R, k === 1 || lush > 0.6 ? 8 : 5);
    else if (v > 0.9986) shroom(px, py);
  }
  /* grass that hangs over the edge of the bank */
  if (water) for (let x = 0; x < W; x += Math.max(1, Math.round(1.3 * s))) for (let y = top + 1; y < H; y++) { const i = y * W + x; if (!wet[i] || wet[i - W] || S[i - W] === 3 || road[i - W] > 0) continue; const X = x + x0, n = hash(X, y >> 3, 150); if (n < 0.12) continue; const R = KIND[kind(i - W, x, y - 1)], L = (1.2 + n * 3.2) * u, t = tone(x, y); for (let k = -u; k < L; k++) for (let z = 0; z < Math.max(1, Math.round((1 - k / L) * u)); z++) dot(Math.round(x * q + z + (n - 0.5) * k * 0.5), Math.round(y * q + k), R[clamp(Math.round(t + 0.6 - (k / L) * 2.2 + (z ? -0.6 : 0.3)), 0, 7)]); }
  function flower(x, y, type, i, j, R, up) { const H_ = Math.round((up + hash(i, j, 113) * 3) * u), lean = (hash(i, j, 114) - 0.5) * 2.4 * u, [l, d, c] = BLOOM[type], r = (type === 3 || type === 4 ? 1.35 : 1.75) * u; for (let k = 0; k < H_; k++) for (let z = 0; z < Math.max(1, u * 0.5); z++) dot(Math.round(x + lean * (k / H_) ** 2 + z), y - k, R[k < H_ * 0.4 ? 1 : 3]); const X = x + lean, Y = y - H_; if (type === 3) { for (let k = 0; k < 4; k++) disc(X + (k % 2 ? 0.5 : -0.4) * u, Y - k * 1.25 * u, r * (1 - k * 0.16), r * 0.62, (a, b) => (a + b < 0.1 ? l : d)); return; } disc(X, Y, r, r * 0.86, (a, b, e) => (e < 0.2 ? c : Math.cos(Math.atan2(b, a) * 5 + i) > -0.35 || e < 0.45 ? (b < 0.25 ? l : d) : 0)); }
  function shroom(x, y) { disc(x, y - 1.2 * u, 0.8 * u, 1.5 * u, (a) => SAND[a < 0 ? 5 : 3]); disc(x, y - 2.8 * u, 2.2 * u, 1.5 * u, (a, b, d) => (b > 0.45 ? SAND[1] : hash(Math.round(a * 3), Math.round(b * 3), 5) < 0.2 ? SAND[5] : ink(d > 0.7 ? "#a8481f" : "#e07a35"))); }
  function reedAt(x, y, i, j, t) { stamp(pickOf(B.reed, i, j, 120), x, y, hash(i, j, 121) < 0.5 ? GRASS.dark : GRASS.meadow, t + 0.4); if (hash(i, j, 122) < 0.42) { const L = (17 + hash(i, j, 123) * 8) * u, lean = (hash(i, j, 124) - 0.5) * 4 * u; for (let k = 0; k < L; k++) dot(Math.round(x + lean * (k / L) ** 2), Math.round(y - k), GRASS.dark[3]); for (let k = 0; k < 5 * u; k++) for (let z = 0; z < 1.5 * u; z++) dot(Math.round(x + lean + z - 0.7 * u), Math.round(y - L + 2.5 * u - k), EARTH[z < 0.6 * u ? 3 : 1]); } }
  return { D, w, h };
}

/* a few tufts in front of an object's feet, so it stands in the grass instead of on it; spots are page pixels on a small canvas */
export function skirt(W, H, q, s, spots, seed, deep = 0, x0 = 0) {
  const w = W * q, h = H * q, D = new Uint32Array(w * h), B = book(s * q), R = deep ? GRASS.dark : GRASS.meadow;
  spots.forEach(([x, y]) => { const i = Math.round((x + x0) * 3), n = noise((x + x0) / (17 * s) + seed, 3, 130), c = hash(i, seed, 131); if (c > 0.35 + n * 0.75) return; const L = n > 0.66 ? (c < 0.2 ? B.tall : B.mid) : n > 0.4 ? B.low : B.mini, l = L[Math.floor(hash(i, seed, 132) * L.length)], t = 2.5 + hash(i, seed, 133) * 1.1, X0 = Math.round((x + (hash(i, seed, 134) - 0.5) * 3 * s) * q), Y0 = Math.round((y + hash(i, seed, 135) * 2.2 * s) * q); for (let k = 0; k < l.length; k += 3) { const X = X0 + l[k], Y = Y0 + l[k + 1]; if (X >= 0 && X < w && Y >= 0 && Y < h) D[Y * w + X] = l[k + 2] === 9 ? SAND[3] : R[clamp(Math.round(t + l[k + 2]), 0, 7)]; } });
  return { D, w, h };
}

if (typeof document === "undefined" && typeof self !== "undefined" && self.postMessage) self.onmessage = (e) => { const r = paint(e.data.o); self.postMessage({ id: e.data.id, w: r.w, h: r.h, D: r.D }, [r.D.buffer]); };
