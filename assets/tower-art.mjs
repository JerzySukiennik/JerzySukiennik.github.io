/* The Tower: pixel art drawn in code for the buildings the sprite sheets do not have (card kiosk, StarNet dome, outdoor cinema,
   exchange booth, Folk Maker booth, claw machine). Each is painted once on a tiny canvas with an outline pass and shown as an image. */

const U = 2.5;
const OUT = "#231c2e";
const FONT = {
  A: "010101111101101", C: "011100100100011", D: "110101101101110", E: "111100110100111", F: "111100110100100", G: "011100101101011",
  I: "111010010010111", K: "101101110101101", L: "100100100100111", M: "101111111101101", N: "110101101101101", O: "010101101101010",
  R: "110101110101101", S: "011100010001110", T: "111010010010010", W: "101101111111101", Z: "111001010100111", 3: "110001010001110", 4: "101101111001001",
};
const cache = new Map();

function canvas(w, h) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d");
  const r = (x, y, ww, hh, col) => { c.fillStyle = col; c.fillRect(x, y, ww, hh); };
  const text = (s, x, y, col) => {
    [...s].forEach((ch, i) => {
      const g = FONT[ch];
      if (!g) return;
      for (let n = 0; n < 15; n++) if (g[n] === "1") r(x + i * 4 + (n % 3), y + Math.floor(n / 3), 1, 1, col);
    });
  };
  return { cv, c, r, text };
}

function outline(cv) {
  const w = cv.width, h = cv.height, c = cv.getContext("2d"), img = c.getImageData(0, 0, w, h), d = img.data, a = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3]);
  const add = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) add.push([x, y]);
  c.fillStyle = OUT;
  add.forEach(([x, y]) => c.fillRect(x, y, 1, 1));
}

function pad(src, p = 1) {
  const { cv, c } = canvas(src.width + p * 2, src.height + p * 2);
  c.drawImage(src, p, p);
  return cv;
}

function bricks(r, x0, y0, w, h, base = "#b5523b") {
  r(x0, y0, w, h, base);
  for (let y = y0; y < y0 + h; y += 3) {
    r(x0, y + 2, w, 1, "#8e3b2b");
    for (let x = x0 + ((y - y0) / 3 % 2 ? 2 : 0); x < x0 + w; x += 4) r(x, y, 1, 2, "#8e3b2b");
  }
  r(x0, y0, w, 1, "#cf6b4f");
}

const DRAW = {
  kiosk() {
    const { cv, r, text } = canvas(36, 42);
    r(3, 15, 30, 26, "#7fd6b8"); r(29, 15, 4, 26, "#5fb89a"); r(3, 15, 30, 1, "#a8ecd2");
    r(6, 19, 21, 12, "#bfe6f5"); r(6, 19, 21, 1, "#e6f7ff");
    const packs = ["#f5c518", "#2f7de1", "#e86fb0", "#33a852", "#7d4cdb", "#f28a1d", "#18a99a"];
    [21, 25, 29].forEach((y, j) => { r(6, y + 2, 21, 1, "#8a6a4a"); for (let i = 0; i < 6; i++) r(7 + i * 3 + (j % 2), y, 2, 2, packs[(i * 3 + j * 2) % packs.length]); });
    r(4, 31, 28, 2, "#c28a4f"); r(4, 31, 28, 1, "#e0a868");
    r(3, 33, 30, 8, "#5fb89a"); r(3, 36, 30, 1, "#e9fff6");
    for (let i = 0; i < 6; i++) r(1 + i * 6, 10, 6, 4, i % 2 ? "#ffffff" : "#3fbf95");
    for (let i = 0; i < 12; i++) r(1 + i * 3, 14, 2, 1, i % 2 ? "#ffffff" : "#3fbf95");
    r(1, 10, 34, 1, "#2a9a76");
    r(6, 1, 24, 8, "#1b2250"); r(6, 1, 24, 1, "#36418a");
    text("CARDS", 8, 3, "#f5c518");
    return cv;
  },
  dome() {
    const { cv, r, text } = canvas(36, 34);
    for (let y = 0; y < 16; y++) {
      const half = Math.round(Math.sqrt(Math.max(0, 15.5 * 15.5 - (15.5 - y) ** 2)));
      for (let x = 18 - half; x < 18 + half; x++) {
        const lit = x - 18 + (y - 8) * 0.6;
        r(x, y + 2, 1, 1, lit < -6 ? "#ffffff" : lit < 4 ? "#e6e9f0" : lit < 9 ? "#c9ced8" : "#aab0bd");
      }
    }
    r(16, 3, 4, 15, "#2a2f45"); r(17, 4, 1, 13, "#3b4362");
    for (let i = 0; i < 9; i++) r(20 + i, 9 - i, 2, 2, i > 6 ? "#9a7424" : "#d9a441");
    r(1, 17, 34, 2, "#9aa0a8"); r(1, 17, 34, 1, "#c6cbd2");
    bricks(r, 2, 19, 32, 15);
    r(4, 22, 28, 7, "#1b2250");
    text("STARNET", 4, 23, "#7fe3ff");
    return cv;
  },
  cinema() {
    const { cv, r } = canvas(84, 56);
    r(12, 34, 4, 22, "#7a5232"); r(68, 34, 4, 22, "#7a5232"); r(12, 34, 1, 22, "#9a6c45"); r(68, 34, 1, 22, "#9a6c45");
    for (let i = 0; i < 14; i++) { r(16 + i * 4, 40 + (i % 2 ? 1 : 0), 4, 1, "#5a3a24"); }
    r(16, 46, 52, 2, "#6a4428");
    r(2, 2, 80, 34, "#5a3a24"); r(2, 2, 80, 1, "#7a5232"); r(2, 35, 80, 1, "#3e2817");
    r(4, 4, 76, 30, "#e8e8ee");
    r(6, 52, 8, 4, "#2b3a7a"); r(70, 52, 8, 4, "#2b3a7a");
    return cv;
  },
  exchange() {
    const { cv, r, text } = canvas(34, 46);
    r(4, 1, 2, 12, "#555b66"); r(28, 1, 2, 12, "#555b66");
    r(1, 1, 32, 10, "#0d0f14"); r(1, 1, 32, 1, "#2c313c");
    r(3, 13, 28, 2, "#9aa0a8"); r(3, 13, 28, 1, "#c6cbd2");
    r(4, 15, 26, 31, "#2b3a7a"); r(26, 15, 4, 31, "#1f2b5e"); r(4, 15, 26, 1, "#3d4f99");
    r(7, 30, 7, 16, "#151b3d"); r(12, 37, 1, 2, "#f5c518");
    r(17, 20, 9, 8, "#bfe6f5"); r(17, 20, 9, 1, "#e6f7ff"); r(21, 20, 1, 8, "#8fb8cc");
    r(6, 18, 9, 7, "#f5c518");
    text("GZM", 7, 19, "#1b2250");
    return cv;
  },
  booth() {
    const { cv, r, text } = canvas(30, 48);
    r(2, 1, 26, 10, "#ffffff"); r(2, 1, 26, 1, "#ffffff");
    for (let i = 0; i < 7; i++) r(3 + i * 4, 1, 1, 1, "#f5c518");
    text("FOLKS", 5, 4, "#7d4cdb");
    r(3, 11, 24, 37, "#f2c230"); r(23, 11, 4, 37, "#d9a520"); r(3, 11, 24, 1, "#ffe07a");
    r(6, 15, 14, 27, "#2a2236");
    r(6, 15, 5, 27, "#8a3bb8"); r(7, 15, 1, 27, "#a956d6"); r(9, 15, 1, 27, "#6d2a94");
    r(17, 15, 3, 27, "#8a3bb8"); r(18, 15, 1, 27, "#6d2a94");
    r(12, 28, 4, 2, "#c28a4f");
    r(3, 42, 24, 6, "#7d4cdb"); r(3, 42, 24, 1, "#a37cf0");
    return cv;
  },
  sign34() {
    const { cv, r, text } = canvas(38, 20);
    r(6, 10, 3, 10, "#7a5232"); r(29, 10, 3, 10, "#7a5232");
    r(1, 1, 36, 11, "#d9a86a"); r(1, 1, 36, 1, "#f0c88e"); r(1, 11, 36, 1, "#a8763e");
    r(1, 4, 36, 1, "#c4925a"); r(1, 8, 36, 1, "#c4925a");
    text("GZOWO 34", 3, 4, "#3b2414");
    return cv;
  },
  claw() {
    const { cv, r, text } = canvas(24, 46);
    r(2, 1, 20, 6, "#e86fb0"); r(2, 1, 20, 1, "#ffa3d4");
    text("CLAW", 4, 2, "#ffffff");
    r(2, 7, 20, 18, "#cdeefa"); r(2, 7, 1, 18, "#e6f7ff");
    r(11, 7, 1, 6, "#8a8f97"); r(9, 13, 5, 1, "#8a8f97"); r(9, 14, 1, 2, "#8a8f97"); r(13, 14, 1, 2, "#8a8f97");
    [["#f5c518", 4], ["#33a852", 8], ["#2f7de1", 12], ["#e86fb0", 16]].forEach(([col, x], i) => r(x, 20 + (i % 2), 3, 5 - (i % 2), col));
    r(2, 25, 20, 21, "#4fa3e0"); r(18, 25, 4, 21, "#3a86c2"); r(2, 25, 20, 1, "#7cc0f0");
    r(4, 27, 16, 4, "#1b2250"); r(7, 26, 1, 2, "#555b66"); r(6, 25, 3, 2, "#f5c518"); r(14, 28, 2, 2, "#33a852"); r(17, 28, 2, 2, "#f28a1d");
    r(8, 35, 8, 6, "#1b2250"); r(9, 36, 6, 1, "#7fe3ff");
    return cv;
  },
};

export const ART_SIZE = (name) => { const cv = get(name); return [cv.width * U, cv.height * U]; };

function get(name) {
  if (!cache.has(name)) {
    const cv = pad(DRAW[name]());
    outline(cv);
    cache.set(name, cv);
  }
  return cache.get(name);
}

export function art(name, h) {
  const cv = get(name), w = (h * cv.width) / cv.height, im = new Image();
  im.src = cv.toDataURL();
  im.className = "tw-s tw-px";
  im.alt = "";
  im.draggable = false;
  im.style.width = w.toFixed(1) + "px";
  im.style.height = h.toFixed(1) + "px";
  return { im, w, h, src: im.src, px: h / cv.height };
}

export function artSrc(name) { return get(name).toDataURL(); }
export function artBox(name) { const cv = get(name); return { w: cv.width, h: cv.height }; }
