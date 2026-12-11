/* The Tower: Gzowo Labs as one tall brick tower by the river Narew. Its whole front is a wall everyone paints together through
   the wall core, attached as a host. Drag or scroll to ride up and down, click the wall to paint, rockets launch next door.
   Scenery is plain images and CSS motion, the paint is tiled canvases redrawn only when the wall changes. */

import { createMural, paintOp, wallSpace } from "/assets/mural.mjs";
import { wallFace } from "/assets/map.mjs";
import { createDock } from "/assets/dock.mjs";
import { SPR } from "/assets/tower-sprites.mjs";
import { art } from "/assets/tower-art.mjs";
import { createCards } from "/assets/tower-desk.mjs";
import { createPlot } from "/assets/tower-plot.mjs";
import { createBlog } from "/assets/blog.mjs";
import { createTowerLife } from "/assets/tower-life.mjs";
import { DB, PLOT } from "/assets/folks.mjs";
import { icon } from "/assets/views.mjs";

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)$/.test(location.hostname);
const TOP = 2077, WY = 323, LOW = -277, UX0 = 200, UX1 = 800, TU = 125, Y0 = -TOP, ROWS = Math.ceil((WY - Y0) / TU), HOST = 6 / 1.15, ZMAX = 10;
const WS = 0.5, WX0 = 650, SW = 2640, HOME = 1800, HX = 900, ST = -1500, SB = 210;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TOUCH = matchMedia("(pointer: coarse)").matches;
const inside = (x, y) => y <= WY && ((y >= LOW && x >= 0 && x <= 1000) || (y >= Y0 && y < LOW && x >= UX0 && x <= UX1));
wallSpace({ db: LOCAL ? `http://${location.hostname}:9000` : "", ns: LOCAL ? "demo-gzowo-default-rtdb" : "", far: "towerWall", bin: "towerWallTrash", live: "towerLive", mine: "tower", inside, top: TOP });

const sx = (x) => WX0 + x * WS, sy = (y) => (y - WY) * WS;
const FX0 = sx(0), FX1 = sx(1000), FU0 = sx(UX0), FU1 = sx(UX1), FLOW = sy(LOW), FTOP = sy(Y0);

const SCENE = [
  ["skyline", 300, 0, 190, "far"], ["skyline-b", 1350, 0, 170, "far"], ["skyline", 1900, 0, 160, "far"], ["skyline-b", -150, 0, 150, "far"],
  ["skyline-b", 2450, 0, 180, "far"], ["trees", 2150, 2, 130, "far"], ["pines", 2600, 2, 110, "far"],
  ["trees", 70, 2, 150, "far"], ["bank", 560, 2, 110, "far"], ["pines", 1745, 2, 120, "far"], ["factory", 240, 4, 150, "far"], ["trees", 1180, 2, 120, "far"],
  ["reviews", 95, 2, 96, "", { name: "Reviews", open: "reviews" }],
  ["garden", 230, 6, 70, ""], ["sign-garden", 160, 4, 34, ""],
  ["arcade", 400, 4, 250, "", { name: "Arcade", href: "/games/" }],
  ["lamp", 493, 2, 74, ""], ["mailbox", 526, 4, 36, "", { name: "Mailbox, guestbook", open: "guestbook" }], ["sign-mailbox", 566, 6, 40, "", { name: "Mailbox, guestbook", open: "guestbook" }],
  ["scaf-a", 600, 0, 296, "back"],
  ["lab", 560, FLOW, 150, "", { name: "Lab", href: "/software/" }],
  ["workshop", 1300, 4, 112, "", { name: "Workshop", href: "/printing/" }],
  ["launch", 1590, 6, 560, ""],
  ["windsock", 1782, 2, 60, ""],
  ["control", 1445, 6, 84, "", { name: "Launch control", go: "launch" }],
  ["lamp-b", 1165, 2, 80, ""], ["lamp", 1830, 2, 74, ""], ["lamp-b", 2205, 2, 80, ""], ["trees", 2560, 4, 112, ""],
  ["wtower", 880, FTOP - 6, 118, ""], ["mast-b", 1010, FTOP - 6, 160, ""], ["chimney", 785, FTOP - 6, 38, ""], ["dish-b", 955, FTOP - 6, 34, ""],
  ["balcony", 700, -640, 52, ""], ["balcony", 1100, -900, 52, ""], ["balcony", 700, -1060, 52, ""],
  ["sit-a", 690, -652, 40, ""], ["wave-b", 712, -1072, 42, ""],
  ["sci-c", 655, FLOW - 4, 42, ""], ["bot-b", 470, FLOW - 4, 36, ""],
  ["walker", 300, 6, 42, "", { walk: [250, 480, 26] }],
  ["worker-a", 1210, 6, 44, ""], ["kid-b", 1390, 6, 40, "", { walk: [1180, 1400, 16] }],
  ["dock", 470, 92, 110, "low"], ["fisher", 530, 42, 46, "low"],
  ["sign-fishing", 356, 40, 38, "front", { name: "Fishing", fish: 1 }],
  ["boat", 1520, 132, 46, "low"], ["buoy", 1700, 150, 48, "low"], ["boat", 2300, 150, 40, "low"],
  ["reeds-b", 30, 66, 40, "front"], ["reeds-c", 1250, 66, 36, "front"], ["reeds", 900, 66, 34, "front"], ["reeds-b", 2050, 66, 36, "front"],
  ["fence", 1060, 34, 30, "front"], ["rail", 760, 34, 26, "front"],
];
const ARTS = [["sign34", 624, 6, 40, "about", "Gzowo 34, about us"], ["dome", 1112, -906, 70, "starnet", "StarNet, find a game"], ["cinema", 1960, 6, 150],
  ["exchange", 2140, 6, 100, "exchange", "Gzowo Exchange"], ["kiosk", 2272, 6, 90], ["booth", 2378, 6, 96], ["claw", 2462, 6, 72]];
const FLYERS = [
  ["cloud-a", -380, 90, 0.9, 1], ["cloud-c", -720, 130, 0.8, -1], ["cloud-f", -1040, 160, 0.9, 1], ["cloud-b", -1300, 70, 0.7, 1], ["cloud-d", -560, 110, 0.75, -1], ["cloud-e", -1420, 130, 0.6, -1],
  ["blimp", -820, 110, 0.32, 1, { name: "Gzowo Labs, about us", open: "about" }], ["news", -1120, 105, 0.26, -1, { name: "News, read the Gzowo Times", go: "news" }],
  ["plane", -520, 70, 3.2, 1, { gap: 34 }], ["birds", -300, 26, 1.4, -1, { gap: 18 }], ["heli", -760, 48, 1.6, -1, { gap: 46 }],
];
const RIVER = [["kayak-a", 120, 40, 22], ["kayak-d", 160, 40, 30], ["kayak-b", 100, 40, 26], ["duck-a", 148, 26, 0], ["duck-b", 176, 26, 0], ["duck-c", 112, 24, 0]];
const STOPS = [["Rooftop", FTOP - 40], ["StarNet", -880], ["The Wall", (FTOP + FLOW) / 2 + 60], ["Lab", FLOW - 60], ["Arcade", -130], ["River Narew", 120]];
const NAV = [["wall", "Spray Wall", "🎨"], ["launch", "Rockets", "🚀"], ["arcade", "Arcade", "🕹️"], ["street", "Gzowo St", "🎬"], ["guestbook", "Guestbook", "📜"], ["river", "Kayaks", "🛶"], ["reviews", "Reviews", "⭐"]];
const SPOTS = { launch: [1590, -260], arcade: [400, -130], guestbook: [570, -60], river: [600, 110], reviews: [120, -60], news: [900, -1100], wall: [900, -600], street: [2200, -90] };
const PALETTE = ["#111111", "#e5352b", "#f28a1d", "#f5c518", "#33a852", "#18a99a", "#2f7de1", "#7d4cdb", "#c543c9", "#f27ab0", "#ffffff"];

const hash = (a, b = 0, c = 0) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const GRASS = ["#a6e05c", "#7fca45", "#66b43a", "#529d31", "#3e8027"].map(rgb), DIRT = ["#9a6b40", "#86592f", "#a87b4d"].map(rgb), TIP = rgb("#c4ef7a"), OUTLINE = rgb("#1c3a17");

export function createTower(root) {
  root.innerHTML = `<div class="tw-sky" aria-hidden="true"></div>
<div class="tw-view"><div class="tw-cam">
  <canvas class="tw-stars" aria-hidden="true"></canvas>
  <div class="tw-far"></div><div class="tw-far-lit tw-lit"></div><div class="tw-air"></div><div class="tw-back"></div>
  <canvas class="tw-trim" aria-hidden="true"></canvas>
  <div class="tw-wall" role="button" tabindex="0" aria-label="The tower wall, click to paint"><canvas class="tw-bricks" aria-hidden="true"></canvas><div class="tw-tiles"></div></div>
  <div class="tw-mid"></div>
  <canvas class="tw-ground" aria-hidden="true"></canvas><div class="tw-river"><div class="tw-water"></div></div>
  <div class="tw-low"></div><div class="tw-plot"><nav class="spots" aria-label="Places by the tower"></nav></div>
  <div class="tw-front"></div>
</div></div>
<canvas class="tw-ov" aria-hidden="true"></canvas><div class="tw-who" aria-hidden="true"></div><i class="tw-brush" hidden></i><span class="tw-tag" aria-hidden="true"></span>
<header class="tw-top"><a class="tw-logo" href="/tower/" aria-label="gzowo labs"><img src="/assets/gzowo-labs-logo-white.svg" alt="gzowo labs"></a><span class="sp"></span>
  <nav class="tw-nav" aria-label="Places">${NAV.map(([k, n, e]) => `<button type="button" data-nav="${k}"><span aria-hidden="true">${e}</span>${n}</button>`).join("")}</nav></header>
<div class="tw-lift" aria-label="Height"><button type="button" class="tw-up" data-step="-1" aria-label="Up"></button><div class="tw-track"><i class="tw-knob"></i></div><button type="button" class="tw-dn" data-step="1" aria-label="Down"></button>
  <div class="tw-stops">${STOPS.map(([n, y], i) => `<button type="button" data-stop="${i}">${n}</button>`).join("")}</div></div>
<div class="tw-bar"><p class="tw-hint"><span aria-hidden="true">↕</span> Drag to ride up and down <i>•</i> Click anything <i>•</i> Spray the Wall!</p>
  <div class="tw-pal">${PALETTE.map((c) => `<button type="button" data-paint="${c}" style="background:${c}" aria-label="Paint with ${c}"></button>`).join("")}</div>
  <button class="tw-chip tw-snap" type="button" data-snap aria-label="Take a postcard of the tower"><span aria-hidden="true">📷</span>Postcard</button>
  <div class="tw-radio" data-radio></div>
  <button class="tw-coins tray-w" type="button" data-wallet title="Your wallet">${icon("cone", 20)}<span data-szy>Wallet</span></button></div>
<div class="tw-bubble" data-bubble hidden><b>Launch control</b><span>press START</span><button type="button" data-start>START</button></div>`;
  const $ = (s) => root.querySelector(s);
  const camEl = $(".tw-cam"), far = $(".tw-far"), air = $(".tw-air"), back = $(".tw-back"), mid = $(".tw-mid"), front = $(".tw-front"), low = $(".tw-low"), plot = $(".tw-plot"), farLit = $(".tw-far-lit"), wall = $(".tw-wall"), bricks = $(".tw-bricks"), tilesEl = $(".tw-tiles");
  const trim = $(".tw-trim"), ground = $(".tw-ground"), river = $(".tw-river"), stars = $(".tw-stars"), sky = $(".tw-sky");
  const ov = $(".tw-ov"), whoEl = $(".tw-who"), brush = $(".tw-brush"), tag = $(".tw-tag"), knob = $(".tw-knob"), track = $(".tw-track"), bubble = $("[data-bubble]");

  let yHome = 0, W = 1, H = 1, dpr = 1, z0 = 1, zWall = 2, port = false, mode = "look", anim = null, raf = 0, aimPt = null, painting = false, lodT = 0;
  const C = { x: HX, y: 0, z: 1 }, V = { x: 0, y: 0 };
  const base = [], detail = new Map(), jobs = new Set();
  let rBase = 1, ovKey = "", ovCam = "", rocket = null, launching = false, painted = false, launches = null;
  const boxes = new Map(), arts = {};

  const holder = document.createElement("div");
  const core = createMural(holder, { headless: true, onExit() {} });
  const api = core.attach({ aim: () => aimPt, pick() {}, sync() { dock.sync(); }, roll(q) { dock.roll(q); } });
  const dock = createDock(root, api, { zoom: (f) => zoomAt(f, W / 2, H / 2, true), exit: leaveWall, center: () => { const r = root.getBoundingClientRect(); setAim({ clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.42 }); } });

  const toWorld = (x, y) => [C.x + (x - W / 2) / C.z, C.y + (y - H / 2) / C.z];
  const toScreen = (x, y) => [W / 2 + (x - C.x) * C.z, H / 2 + (y - C.y) * C.z];
  const toWall = (x, y) => { const [wx, wy] = toWorld(x, y); return [(wx - WX0) / WS, wy / WS + WY]; };

  function build() {
    Object.assign(wall.style, { left: FX0 + "px", top: FTOP + "px", width: FX1 - FX0 + "px", height: -FTOP + "px" });
    const u0 = FU0 - FX0, u1 = FU1 - FX0, lw = FLOW - FTOP, b = -FTOP, w = FX1 - FX0;
    wall.style.clipPath = `polygon(${u0}px 0,${u1}px 0,${u1}px ${lw}px,${w}px ${lw}px,${w}px ${b}px,0 ${b}px,0 ${lw}px,${u0}px ${lw}px)`;
    drawBricks(); drawTrim(); drawGround(); drawStars();
    Object.assign(river.style, { left: -2000 + "px", top: "60px", width: SW + 4000 + "px", height: SB - 60 + 60 + "px" });
    SCENE.forEach(([name, cx, by, h, layer, o = {}]) => {
      const [w0, h0] = SPR[name], w1 = (h * w0) / h0, im = sprite(name, w1, h, o);
      im.style.left = (cx - w1 / 2).toFixed(1) + "px";
      im.style.top = (by - h).toFixed(1) + "px";
      if (!boxes.has(name)) boxes.set(name, { x: cx - w1 / 2, y: by - h, w: w1, h });
      if (o.walk && !calm) walker(im, o.walk, w1);
      (layer === "far" ? far : layer === "back" ? back : layer === "front" ? front : layer === "low" ? low : mid).append(im);
      if (name === "launch") rocketOn(im);
    });
    ARTS.forEach(([name, cx, by, h, open, label]) => {
      const a = art(name, h), box = { x: cx - a.w / 2, y: by - h, w: a.w, h, px: a.px, k: h / 100 };
      arts[name] = box;
      if (!open) return;
      Object.assign(a.im.style, { left: box.x.toFixed(1) + "px", top: box.y.toFixed(1) + "px" });
      a.im.classList.add("is-hot");
      a.im.alt = label;
      a.im.dataset.name = label;
      a.im.dataset[open === "exchange" ? "exchange" : "open"] = open === "exchange" ? "1" : open;
      mid.append(a.im);
    });
    FLYERS.forEach(([name, y, h, speed, dir, o = {}]) => {
      const [w0, h0] = SPR[name], w1 = (h * w0) / h0, im = sprite(name, w1, h, o), span = SW + 1200, dur = span / (speed * 16);
      const fl = document.createElement("div");
      fl.className = "tw-fly";
      fl.dataset.fly = name;
      fl.dataset.dir = dir;
      Object.assign(fl.style, { top: y - h / 2 + "px", left: (dir > 0 ? -600 : SW + 600 - w1) + "px", width: w1 + "px", height: h + "px" });
      im.style.left = im.style.top = "0";
      if (dir < 0 && /blimp|news|plane|heli/.test(name) === false) im.style.transform = "scaleX(-1)";
      fl.append(im);
      if (!calm) fl.animate([{ transform: "translateX(0)" }, { transform: `translateX(${dir * span}px)` }], { duration: dur * 1000, delay: -hash(name.length, y) * dur * 1000, iterations: Infinity, easing: "linear" });
      else fl.style.left = 200 + hash(y) * (SW - 400) + "px";
      air.append(fl);
    });
    RIVER.forEach(([name, y, h, speed], i) => {
      const [w0, h0] = SPR[name], w1 = (h * w0) / h0, im = sprite(name, w1, h, {});
      im.style.top = y - h + "px";
      im.style.left = 200 + i * 260 + "px";
      im.classList.add("tw-bob");
      im.style.animationDelay = -i * 0.7 + "s";
      if (speed && !calm) { const span = SW + 800, dir = i % 2 ? -1 : 1; im.style.left = (dir > 0 ? -400 : SW + 400) + "px"; if (dir < 0) im.style.scale = "-1 1"; im.animate([{ translate: "0 0" }, { translate: `${dir * span}px 0` }], { duration: (span / speed) * 1000, delay: -hash(i, 9) * (span / speed) * 1000, iterations: Infinity }); }
      front.append(im);
    });
  }
  function sprite(name, w, h, o) {
    const im = new Image();
    im.className = "tw-s" + (o.name ? " is-hot" : "");
    im.alt = o.name || "";
    im.draggable = false;
    im.decoding = "async";
    im.src = `/assets/tower/${name}.webp`;
    im.style.width = w.toFixed(1) + "px";
    im.style.height = h.toFixed(1) + "px";
    if (o.name) im.dataset.name = o.name;
    if (o.href) im.dataset.href = o.href;
    if (o.go) im.dataset.go = o.go;
    if (o.open) im.dataset.open = o.open;
    return im;
  }
  function walker(im, [a, b, speed], w) {
    const span = b - a - w, dur = (span / speed) * 1000;
    im.style.left = a + "px";
    im.animate([{ translate: "0 0", scale: "1 1", offset: 0 }, { translate: `${span}px 0`, scale: "1 1", offset: 0.49 }, { translate: `${span}px 0`, scale: "-1 1", offset: 0.5 }, { translate: "0 0", scale: "-1 1", offset: 0.99 }, { translate: "0 0", scale: "1 1", offset: 1 }],
      { duration: dur * 2, delay: -hash(a, b) * dur * 2, iterations: Infinity });
  }

  function drawBricks() {
    const k = 0.4, w = Math.round(1000 * k), h = Math.round((WY - Y0) * k);
    bricks.width = w; bricks.height = h;
    const c = bricks.getContext("2d"), img = c.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!inside(x / k + 0.5, Y0 + y / k + 0.5)) continue;
      const col = wallFace(x + 2, y + 11), i = (y * w + x) * 4;
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    Object.assign(bricks.style, { left: 0, top: 0, width: FX1 - FX0 + "px", height: -FTOP + "px" });
  }

  function drawTrim() {
    const x0 = FX0 - 230, x1 = FX1 + 40, y0 = FTOP - 20, y1 = 4, w = x1 - x0, h = y1 - y0;
    trim.width = w; trim.height = h;
    Object.assign(trim.style, { left: x0 + "px", top: y0 + "px", width: w + "px", height: h + "px" });
    const c = trim.getContext("2d"), X = (v) => v - x0, Y = (v) => v - y0;
    const side = (a, b, top, bot) => {
      const img = c.createImageData(b - a, bot - top), d = img.data;
      for (let y = 0; y < bot - top; y++) for (let x = 0; x < b - a; x++) {
        const col = wallFace(Math.floor(x * 0.8) + 7, Math.floor((top + y) * 0.8) + 300), f = 0.52 - (x / (b - a)) * 0.12, i = (y * (b - a) + x) * 4;
        d[i] = col[0] * f; d[i + 1] = col[1] * f; d[i + 2] = col[2] * f; d[i + 3] = 255;
      }
      c.putImageData(img, X(a), Y(top));
    };
    side(FU1, FU1 + 26, FTOP, FLOW);
    side(FX1, FX1 + 26, FLOW, 0);
    const slab = (a, b, y, t, col = "#9aa0a8") => {
      c.fillStyle = "#3b3d44"; c.fillRect(X(a - 4), Y(y - t - 1), b - a + 8, t + 2);
      c.fillStyle = col; c.fillRect(X(a - 3), Y(y - t), b - a + 6, t - 2);
      c.fillStyle = "#c6cbd2"; c.fillRect(X(a - 3), Y(y - t), b - a + 6, 2);
      c.fillStyle = "#6f747c"; c.fillRect(X(a - 3), Y(y - 3), b - a + 6, 1);
    };
    slab(FX0, FU0, FLOW, 9); slab(FU1, FX1 + 26, FLOW, 9); slab(FU0, FU1 + 26, FTOP, 12);
    for (let x = FU0 - 2; x < FU1 + 26; x += 22) { c.fillStyle = "#3b3d44"; c.fillRect(X(x), Y(FTOP - 24), 4, 12); c.fillStyle = "#9aa0a8"; c.fillRect(X(x + 1), Y(FTOP - 23), 2, 11); }
    c.fillStyle = "#3b3d44"; c.fillRect(X(FU0 - 4), Y(FTOP - 26), FU1 - FU0 + 34, 3);
    const deck = FLOW, dx0 = 452, dx1 = FX0;
    c.fillStyle = "#2c2f37"; c.fillRect(X(dx0), Y(deck - 2), dx1 - dx0, 10);
    c.fillStyle = "#5b6170"; c.fillRect(X(dx0), Y(deck - 2), dx1 - dx0, 3);
    for (let x = dx0 + 6; x < dx1; x += 18) { c.fillStyle = "#7c8494"; c.fillRect(X(x), Y(deck + 3), 2, 2); }
    c.fillStyle = "#5b6170";
    c.fillRect(X(dx0), Y(deck - 30), dx1 - dx0, 3);
    for (let x = dx0; x <= dx1 - 3; x += 24) c.fillRect(X(x), Y(deck - 30), 3, 28);
    c.fillStyle = "#30333b"; c.fillRect(X(FX0 - 3), Y(0) - 10, FX1 - FX0 + 32, 10);
    c.fillStyle = "#8a8f97"; c.fillRect(X(FX0 - 3), Y(0) - 10, FX1 - FX0 + 32, 3);
  }

  function drawGround() {
    const k = 2, x0 = -2000, w = Math.ceil((SW + 4000) / k), h = Math.ceil(64 / k);
    ground.width = w; ground.height = h;
    Object.assign(ground.style, { left: x0 + "px", top: "-6px", width: w * k + "px", height: h * k + "px" });
    const c = ground.getContext("2d"), img = c.createImageData(w, h), d = img.data;
    for (let x = 0; x < w; x++) {
      const tuft = hash(x, 1) < 0.5 ? 1 + Math.floor(hash(x, 2) * 2) : 0;
      for (let y = 0; y < h; y++) {
        const v = y - 3;
        let col = null;
        if (v < 0) { if (-v <= tuft) col = -v === tuft ? TIP : GRASS[1]; else if (-v === tuft + 1 && tuft) col = OUTLINE; }
        else if (v < 9) col = GRASS[v < 2 ? 0 : v < 5 ? 1 : hash(x, y, 4) < 0.2 ? 3 : 2];
        else if (v < 11) col = GRASS[hash(x, 5) < 0.5 ? 3 : 4];
        else if (v < 19) col = DIRT[hash(x, y, 6) < 0.15 ? 1 : hash(x, y, 7) < 0.1 ? 2 : 0];
        else if (v < 22) col = GRASS[hash(x, v, 8) < 0.5 ? 2 : 3];
        else if (v < 26) col = v === 22 ? [120, 124, 132] : hash(Math.floor(x / 6) + (v > 24 ? 3 : 0), v > 24 ? 1 : 0, 9) < 0.5 ? [146, 150, 158] : [130, 134, 142];
        else col = [62, 64, 72];
        if (!col) continue;
        const i = (y * w + x) * 4;
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  }

  function drawStars() {
    const w = 900, h = 450;
    stars.width = w; stars.height = h;
    Object.assign(stars.style, { left: "-1000px", top: ST - 200 + "px", width: SW + 2000 + "px", height: 900 + "px" });
    const c = stars.getContext("2d");
    for (let i = 0; i < 520; i++) {
      const x = hash(i, 1) * w, y = hash(i, 2) * h, a = (1 - y / h) * (0.4 + hash(i, 3) * 0.6);
      c.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
      c.fillRect(Math.floor(x), Math.floor(y), 1, 1);
    }
  }

  function rocketOn(pad) {
    const [rw0, rh0] = SPR.rocket, h = 430, w = (h * rw0) / rh0, im = sprite("rocket", w, h, { name: "GSP rocket, press START", go: "launch" });
    const cx = 1668, by = -66;
    im.style.left = cx - w / 2 + "px"; im.style.top = by - h + "px";
    im.classList.add("tw-rocket");
    back.append(im);
    rocket = { im, w, h, cx, by };
  }
  const bubbleIdle = () => { bubble.querySelector("span").textContent = launches === null ? "press START" : `${launches} ${launches === 1 ? "launch" : "launches"}, press START`; };
  fetch(`${DB}/${PLOT}/launches.json`).then((r) => r.json()).then((n) => { launches = typeof n === "number" ? n : 0; if (!launching) bubbleIdle(); }).catch(() => {});
  function launch() {
    if (launching || !rocket) return;
    launching = true;
    bubble.querySelector("span").textContent = "Lift off!";
    dispatchEvent(new CustomEvent("gz:launch"));
    fetch(`${DB}/${PLOT}.json`, { method: "PATCH", body: JSON.stringify({ launches: { ".sv": { increment: 1 } } }) })
      .then((r) => r.json()).then((o) => { if (o && typeof o.launches === "number") launches = o.launches; }).catch(() => {});
    const { im } = rocket, [fw, fh] = SPR["rocket-fire"], h2 = (rocket.h * fh) / (SPR.rocket[1] * 0.84), w2 = (h2 * fw) / fh;
    im.src = "/assets/tower/rocket-fire.webp";
    Object.assign(im.style, { width: w2 + "px", height: h2 + "px", left: rocket.cx - w2 / 2 + "px", top: rocket.by - h2 + h2 * 0.16 + "px" });
    const up = im.animate([{ translate: "0 0" }, { translate: "0 -14px", offset: 0.12 }, { translate: "0 -2200px" }], { duration: calm ? 10 : 6200, easing: "cubic-bezier(.55,0,.9,.6)", fill: "forwards" });
    up.onfinish = () => {
      im.src = "/assets/tower/rocket.webp";
      Object.assign(im.style, { width: rocket.w + "px", height: rocket.h + "px", left: rocket.cx - rocket.w / 2 + "px", top: rocket.by - rocket.h + "px" });
      const [cw, ch] = SPR.chute, chute = sprite("chute", 150, (150 * ch) / cw * 0.72, {});
      chute.classList.add("tw-chute");
      Object.assign(chute.style, { left: rocket.cx - 75 + "px", top: rocket.by - rocket.h - 92 + "px" });
      back.append(chute);
      const kf = [{ translate: "0 -1900px" }, { translate: "0 0" }], opt = { duration: calm ? 10 : 9000, easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" };
      im.animate(kf, opt);
      chute.animate(kf, opt).onfinish = () => { chute.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: "forwards" }).onfinish = () => chute.remove(); im.getAnimations().forEach((a) => a.cancel()); launching = false; bubbleIdle(); dispatchEvent(new CustomEvent("gz:landed")); };
    };
  }

  function layout() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    port = H > W * 1.1;
    z0 = port ? W / 640 : Math.max(0.55, Math.min(1.15, W / HOME));
    zWall = port ? (W - 16) / (FX1 - FX0 + 30) : Math.min((W - 220) / (FX1 - FX0 + 40), (H - 150) / 420);
    yHome = SB - H / 2 / z0;
    if (mode === "look") C.z = z0;
    else C.z = Math.max(zWall, Math.min(zWall * ZMAX, C.z));
    clampCam();
    makeBase();
    apply();
  }

  function bounds() {
    const hw = W / 2 / C.z, hh = H / 2 / C.z;
    if (mode === "wall") return [FX0 - 120 + hw, FX1 + 120 - hw, FTOP - 70 + hh, 40 - hh];
    return [hw, SW - hw, ST + hh, SB - hh];
  }
  function clampCam() {
    const [a, b, c, d] = bounds();
    C.x = a > b ? (a + b) / 2 : Math.max(a, Math.min(b, C.x));
    C.y = c > d ? (c + d) / 2 : Math.max(c, Math.min(d, C.y));
  }

  function apply() {
    camEl.style.transform = `translate(${(W / 2 - C.x * C.z).toFixed(2)}px,${(H / 2 - C.y * C.z).toFixed(2)}px) scale(${C.z.toFixed(4)})`;
    far.style.transform = farLit.style.transform = `translateY(${((C.y - yHome) * 0.4).toFixed(1)}px)`;
    const t = Math.max(0, Math.min(1, (C.y - (ST + 400)) / (SB - 300 - ST - 400)));
    sky.style.setProperty("--t", t.toFixed(3));
    const [, , c, d] = bounds(), q = c > d ? 0.5 : (C.y - c) / (d - c);
    knob.style.top = (q * 100).toFixed(2) + "%";
    if (mode === "look" && rocket) {
      const [x, y] = toScreen(1445, -90), on = x > -60 && x < W + 60 && y > 60 && y < H - 40;
      bubble.hidden = !on;
      if (on) bubble.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    } else bubble.hidden = true;
  }

  function tileOf(i, j, r, kind) {
    const x0 = i * TU, y0 = Y0 + j * TU, cv = document.createElement("canvas");
    cv.width = cv.height = Math.round(TU * r);
    Object.assign(cv.style, { left: x0 * WS + "px", top: (y0 - Y0) * WS + "px", width: TU * WS + "px", height: TU * WS + "px" });
    const t = { ext: true, mode: "wall", ready: true, kind, i, j, cv, c: cv.getContext("2d"), v: { x0, y0, r }, x1: x0 + TU, y1: y0 + TU, last: "", dirty: false, job: null, again: false, want: r, redraw() { queue(t); } };
    return t;
  }
  const near = (i, j) => {
    const a = i * TU, b = a + TU, c = Y0 + j * TU, d = c + TU;
    return (d > LOW && c < WY && b > 0 && a < 1000) || (c < LOW && d > Y0 && b > UX0 && a < UX1);
  };
  function makeBase() {
    const want = Math.max(1, Math.min(2, 2 ** Math.ceil(Math.log2(Math.max(0.5, z0 * WS * dpr) - 1e-6))));
    if (base.length && want === rBase) return;
    rBase = want;
    base.forEach((t) => { api.tiles.delete(t); jobs.delete(t); t.cv.remove(); });
    base.length = 0;
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < 8; i++) {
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
    const r = t.want || t.v.r, bk = document.createElement("canvas");
    bk.width = bk.height = Math.round(TU * r);
    t.job = { list: api.ops(t.v.x0 - 1, t.v.y0 - 1, t.x1 + 1, t.y1 + 1), i: 0, back: bk, c: bk.getContext("2d"), v: { x0: t.v.x0, y0: t.v.y0, r } };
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
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < 8; i++) {
      if (!near(i, j)) continue;
      if ((i + 1) * TU < ux0 || i * TU > ux1 || Y0 + (j + 1) * TU < uy0 || Y0 + j * TU > uy1) continue;
      out.push([i, j]);
    }
    return out;
  }
  function lod() {
    lodT = 0;
    const dp = C.z * WS * dpr, cap = TOUCH ? 4 : 8;
    const want = mode === "wall" && dp > rBase * 1.35 ? Math.min(cap, 2 ** Math.ceil(Math.log2(dp) - 0.15)) : 0;
    if (!want) { detail.forEach(dropDetail); detail.clear(); return; }
    const vis = new Set(visibleTiles().map(([i, j]) => i + "," + j));
    detail.forEach((t, k) => { if (!vis.has(k)) { dropDetail(t); detail.delete(k); } else if (t.v.r !== want && !t.job) { t.want = want; queue(t); } });
    vis.forEach((k) => {
      if (detail.has(k)) return;
      const [i, j] = k.split(",").map(Number), t = tileOf(i, j, want, "detail");
      t.cv.width = t.cv.height = 1;
      tilesEl.append(t.cv);
      detail.set(k, t);
      api.tiles.add(t);
      queue(t);
    });
  }
  function dropDetail(t) { api.tiles.delete(t); jobs.delete(t); t.job = null; t.cv.remove(); }
  const lodSoon = () => { clearTimeout(lodT); lodT = setTimeout(lod, 140); };

  function shapePath(c, ox, oy, k) {
    const P = [[UX0, Y0], [UX1, Y0], [UX1, LOW], [1000, LOW], [1000, WY], [0, WY], [0, LOW], [UX0, LOW]];
    c.beginPath();
    P.forEach(([x, y], i) => { const [a, b] = toScreen(sx(x), sy(y)); (i ? c.lineTo : c.moveTo).call(c, (a - ox) * k, (b - oy) * k); });
    c.closePath();
  }
  function overlay() {
    const key = api.propsKey() + "|" + api.inkV() + "|" + api.liveKey(), camKey = `${C.x.toFixed(2)},${C.y.toFixed(2)},${C.z.toFixed(4)},${W},${H}`;
    if (key === ovKey && camKey === ovCam) return;
    ovKey = key; ovCam = camKey;
    const inks = api.inks(), boxes = api.propBoxes(), live = api.liveBox();
    const [ax, ay] = toScreen(FX0, FTOP), [bx, by] = toScreen(FX1, 0);
    const x0 = Math.max(0, Math.floor(ax)), y0 = Math.max(0, Math.floor(ay)), x1 = Math.min(W, Math.ceil(bx)), y1 = Math.min(H, Math.ceil(by));
    if (mode !== "wall" || (!inks.length && !boxes.length && !live) || x1 <= x0 || y1 <= y0) { if (ov.width > 1) ov.width = ov.height = 1; return; }
    const cw = Math.round((x1 - x0) * dpr), ch = Math.round((y1 - y0) * dpr);
    if (ov.width !== cw || ov.height !== ch) { ov.width = cw; ov.height = ch; }
    Object.assign(ov.style, { left: x0 + "px", top: y0 + "px", width: x1 - x0 + "px", height: y1 - y0 + "px" });
    const c = ov.getContext("2d"), [ux, uy] = toWall(x0, y0), v = { x0: ux, y0: uy, r: C.z * WS * dpr };
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, cw, ch);
    c.save();
    shapePath(c, x0, y0, dpr);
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
      const [x, y] = toScreen(sx(o.x), sy(o.y));
      if (x < 0 || y < 0 || x > W || y > H) return;
      seen.add(o.sid);
      let m = marks.get(o.sid);
      if (!m) { m = document.createElement("span"); m.innerHTML = "<i></i><b></b>"; whoEl.append(m); marks.set(o.sid, m); }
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
    } else if (!drag && (Math.abs(V.x) > 0.02 || Math.abs(V.y) > 0.02)) {
      C.x += V.x * 16 / C.z; C.y += V.y * 16 / C.z; V.x *= 0.92; V.y *= 0.92;
      const px = C.x, py = C.y;
      clampCam();
      if (px !== C.x) V.x = 0;
      if (py !== C.y) V.y = 0;
      if (mode === "wall") lodSoon();
      more = true;
    }
    apply();
    if (jobs.size) { pump(7); more = true; }
    if (mode === "wall") { overlay(); others(); more = true; }
    if (more && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function target(to, m) {
    const km = mode, kc = { ...C };
    mode = m; Object.assign(C, to); clampCam();
    const b = { ...C };
    Object.assign(C, kc); mode = km;
    return b;
  }
  function fly(to, ms, ease, done, m) {
    const b = target(to, m || (mode === "fly" ? "look" : mode));
    V.x = V.y = 0;
    anim = { a: { ...C }, b, t0: performance.now(), ms: calm ? 1 : ms, ease, done };
    wake();
  }
  const easeOut = (k) => 1 - Math.pow(2, -10 * k);
  const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

  function enterWall(at) {
    if (mode !== "look") return;
    painted = false;
    life && life.pause(true);
    plotApi && plotApi.pause(true);
    const [x, y] = at || [C.x, C.y];
    mode = "fly";
    root.classList.add("is-wall");
    tag.classList.remove("on");
    fly({ x: Math.max(FX0, Math.min(FX1, x)), y: Math.min(-40, y), z: zWall }, 760, easeInOut, () => { mode = "wall"; dock.show(); lodSoon(); wake(); }, "wall");
  }
  function leaveWall() {
    if (mode !== "wall") return;
    if (painting) { api.up(true); painting = false; }
    dock.hide();
    api.leave();
    life && life.pause(false);
    plotApi && plotApi.pause(false);
    if (painted) setTimeout(() => dispatchEvent(new CustomEvent("gz:painted")), 900);
    brush.hidden = true;
    marks.forEach((m) => m.remove()); marks.clear();
    ov.width = ov.height = 1;
    mode = "fly";
    root.classList.remove("is-wall");
    fly({ x: C.x, y: C.y, z: z0 }, 700, easeInOut, () => { mode = "look"; lod(); wake(); }, "look");
  }
  function goTo(y, x) {
    if (mode === "fly") return;
    const m = mode;
    fly({ x: x ?? C.x, y, z: C.z }, 900, easeInOut, () => { if (m === "wall") lodSoon(); }, m);
  }

  function zoomAt(f, px, py, smooth) {
    if (mode !== "wall") return;
    const [wx, wy] = toWorld(px, py), z = Math.max(zWall, Math.min(zWall * ZMAX, C.z * f));
    const to = { x: wx - (px - W / 2) / z, y: wy - (py - H / 2) / z, z };
    if (smooth) fly(to, 320, easeOut, lodSoon);
    else { Object.assign(C, to); clampCam(); apply(); lodSoon(); wake(); }
  }
  function panBy(dx, dy) {
    if (mode === "fly") return;
    C.x += dx / C.z; C.y += dy / C.z;
    clampCam(); apply(); if (mode === "wall") lodSoon(); wake();
  }

  function setAim(e) {
    const [ux, uy] = toWall(e.clientX, e.clientY);
    aimPt = { x: ux, y: uy, ppu: C.z * WS * HOST };
    return aimPt;
  }
  const onWall = (e) => { const [ux, uy] = toWall(e.clientX, e.clientY); return inside(ux, uy); };
  function brushAt(e) {
    if (TOUCH || mode !== "wall" || !onWall(e)) { brush.hidden = true; return; }
    setAim(e);
    const st = api.get(), d = Math.max(4, api.width() * C.z * WS);
    brush.hidden = false;
    brush.classList.toggle("roll", st.tool === "roller" || st.tool === "wipe");
    Object.assign(brush.style, { width: d + "px", height: d + "px", transform: `translate(${(e.clientX - d / 2).toFixed(1)}px,${(e.clientY - d / 2).toFixed(1)}px)` });
  }

  const touches = new Map();
  let drag = null, pinch = null;
  const two = () => { const p = [...touches.values()]; return { x: (p[0][0] + p[1][0]) / 2, y: (p[0][1] + p[1][1]) / 2, d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) || 1 }; };
  const ui = (e) => e.target.closest && e.target.closest(".tw-top, .tw-lift, .tw-bar, .dk, .tw-bubble");

  root.addEventListener("pointerdown", (e) => {
    if (ui(e)) return;
    if (e.pointerType === "touch") touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size >= 2) {
      if (painting) { api.up(true); painting = false; }
      pinch = two(); drag = null;
      return;
    }
    V.x = V.y = 0;
    if (mode === "wall") {
      dock.shut();
      if (onWall(e) && e.button === 0 && !e.altKey) {
        e.preventDefault();
        try { root.setPointerCapture(e.pointerId); } catch (err) {}
        setAim(e);
        api.down();
        painting = api.painting() || api.busy();
        if (painting) painted = true;
        drag = { id: e.pointerId, paint: true };
        wake();
        return;
      }
    }
    if (mode === "fly") return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, last: performance.now(), vx: 0, vy: 0 };
  });
  root.addEventListener("pointermove", (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch) {
      if (touches.size < 2 || mode !== "wall") return;
      const now = two(), [wx, wy] = toWorld(pinch.x, pinch.y);
      C.z = Math.max(zWall, Math.min(zWall * ZMAX, (C.z * now.d) / pinch.d));
      C.x = wx - (now.x - W / 2) / C.z; C.y = wy - (now.y - H / 2) / C.z;
      clampCam(); apply(); pinch = now; lodSoon(); wake();
      return;
    }
    if (drag && drag.paint && e.pointerId === drag.id) {
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const ev of list.length ? list : [e]) { setAim(ev); api.move(); }
      brushAt(e); wake();
      return;
    }
    if (!drag || e.pointerId !== drag.id) {
      if (mode === "wall") { if (!e.buttons && onWall(e)) { setAim(e); api.hover(); } brushAt(e); }
      else hover(e);
      return;
    }
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) {
      drag.moved = true; tag.classList.remove("on"); root.classList.add("is-dragging");
      try { root.setPointerCapture(e.pointerId); } catch (err) {}
      eat = true;
    }
    if (!drag.moved) return;
    const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly, now = performance.now(), dt = Math.max(1, now - drag.last);
    drag.vx = drag.vx * 0.6 + (-dx / dt) * 0.4; drag.vy = drag.vy * 0.6 + (-dy / dt) * 0.4;
    drag.lx = e.clientX; drag.ly = e.clientY; drag.last = now;
    panBy(-dx, -dy);
  });
  const up = (e) => {
    touches.delete(e.pointerId);
    if (pinch) { if (touches.size < 2) pinch = null; return; }
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    root.classList.remove("is-dragging");
    if (d.paint) { api.up(e.type === "pointercancel"); painting = false; wake(); return; }
    if (d.moved) { if (performance.now() - d.last < 90) { V.x = d.vx * C.z; V.y = d.vy * C.z; wake(); } return; }
    if (e.type !== "pointerup") return;
    if (mode === "wall") { leaveWall(); return; }
    if (e.target.closest && e.target.closest(".tw-s.is-hot, .tw-plot *, .tw-low *, [data-hot]")) return;
    if (onWall(e)) enterWall(toWorld(e.clientX, e.clientY));
  };
  let eat = false;
  root.addEventListener("click", (e) => { if (eat) { eat = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  root.addEventListener("pointerdown", () => { eat = false; }, true);
  root.addEventListener("pointerup", up);
  root.addEventListener("pointercancel", up);
  root.addEventListener("pointerleave", () => { brush.hidden = true; });

  function act(s) {
    if (s.dataset.href) { cards.route(s.dataset.href); return; }
    const g = s.dataset.go;
    if (g === "launch") { launch(); return; }
    if (g === "news") { setTimeout(() => blog.open(), 0); return; }
    if (s.dataset.fish) { const d = plot.querySelector(".spot-dock"); if (d) d.click(); return; }
    if (g && SPOTS[g]) goTo(SPOTS[g][1], SPOTS[g][0]);
  }
  function hover(e) {
    const b = e.target.closest && e.target.closest(".tw-s.is-hot");
    if (!b || mode !== "look") { tag.classList.remove("on"); root.classList.toggle("is-hotwall", mode === "look" && onWall(e)); return; }
    root.classList.remove("is-hotwall");
    const r = b.getBoundingClientRect();
    tag.textContent = b.dataset.name;
    tag.style.left = r.left + r.width / 2 + "px";
    tag.style.top = Math.max(70, r.top - 6) + "px";
    tag.classList.add("on");
  }

  root.addEventListener("wheel", (e) => {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1;
    if (mode === "wall") {
      const mouse = e.deltaMode === 1 || (Math.abs(e.deltaY) >= 40 && e.deltaX === 0 && Number.isInteger(e.deltaY));
      if (e.ctrlKey) { zoomAt(Math.exp(-e.deltaY * unit * 0.012), e.clientX, e.clientY, false); brushAt(e); return; }
      if (mouse && !e.shiftKey) { panBy(0, e.deltaY * unit); brushAt(e); return; }
      panBy(e.deltaX * unit, e.deltaY * unit); brushAt(e);
      return;
    }
    if (mode !== "look") return;
    tag.classList.remove("on");
    panBy((e.shiftKey ? e.deltaY : e.deltaX) * unit, (e.shiftKey ? 0 : e.deltaY) * unit);
  }, { passive: false });

  root.addEventListener("click", (e) => {
    const hot = e.target.closest(".tw-s.is-hot");
    if (hot && mode === "look") { act(hot); return; }
    const n = e.target.closest("button[data-nav]");
    if (n) {
      const k = n.dataset.nav;
      if (k === "wall") { if (mode === "look") enterWall(SPOTS.wall); return; }
      if (k === "street" && mode === "look") { goTo(SPOTS.street[1], SPOTS.street[0]); return; }
      if (mode === "wall") leaveWall();
      setTimeout(() => goTo(SPOTS[k][1], SPOTS[k][0]), mode === "look" ? 0 : 720);
      return;
    }
    const s = e.target.closest("[data-stop]");
    if (s) { goTo(STOPS[+s.dataset.stop][1]); return; }
    const st = e.target.closest("[data-step]");
    if (st) { panBy(0, +st.dataset.step * H * 0.6); return; }
    const p = e.target.closest("[data-paint]");
    if (p) { api.set({ tool: "spray", color: p.dataset.paint, keep: p.dataset.paint }); enterWall([C.x, C.y]); return; }
    if (e.target.closest("[data-start]")) launch();
  });

  let liftDrag = null;
  track.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    liftDrag = e.pointerId;
    try { track.setPointerCapture(e.pointerId); } catch (err) {}
    liftTo(e);
  });
  track.addEventListener("pointermove", (e) => { if (liftDrag === e.pointerId) liftTo(e); });
  const liftUp = (e) => { if (liftDrag === e.pointerId) liftDrag = null; };
  track.addEventListener("pointerup", liftUp);
  track.addEventListener("pointercancel", liftUp);
  function liftTo(e) {
    if (mode === "fly") return;
    const r = track.getBoundingClientRect(), q = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)), [, , c, d] = bounds();
    C.y = c + (d - c) * q; V.y = 0;
    clampCam(); apply(); if (mode === "wall") lodSoon(); wake();
  }

  wall.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && mode === "look") { e.preventDefault(); enterWall(SPOTS.wall); } });
  addEventListener("keydown", (e) => {
    const tn = (e.target && e.target.tagName) || "";
    if (tn === "INPUT" || tn === "TEXTAREA") return;
    const k = e.key.toLowerCase(), step = 70;
    if (mode === "wall") {
      if (e.key === "Escape") { if (dock.fan) dock.shut(); else leaveWall(); return; }
      if ((e.metaKey || e.ctrlKey) && k === "z") { e.preventDefault(); if (e.shiftKey) api.redo(); else api.undo(); dock.sync(); return; }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (k === "e" || k === "=" || k === "+") { zoomAt(1.4, W / 2, H / 2, true); return; }
      if (k === "q" || k === "-") { zoomAt(1 / 1.4, W / 2, H / 2, true); return; }
    }
    if (mode === "fly" || e.metaKey || e.ctrlKey || e.altKey) return;
    if (k === "a" || e.key === "ArrowLeft") panBy(-step, 0);
    else if (k === "d" || e.key === "ArrowRight") panBy(step, 0);
    else if (k === "w" || e.key === "ArrowUp") panBy(0, -step);
    else if (k === "s" || e.key === "ArrowDown") panBy(0, step);
    else if (e.key === "PageUp") panBy(0, -H * 0.8);
    else if (e.key === "PageDown") panBy(0, H * 0.8);
  });

  addEventListener("resize", () => { layout(); lodSoon(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  build();
  layout();
  C.y = 9999; clampCam(); apply();
  wake();
  let ctx = null, ctxP = null;
  const data = () => (ctx ? Promise.resolve(ctx) : ctxP || (ctxP = fetch("/assets/data.json").then((r) => r.json()).then((d) => (ctx = d))));
  const cards = createCards({ data, onOpen() { tag.classList.remove("on"); } });
  const blog = createBlog(document.body, { data });
  const T = {
    root, plot, low, mid, air, front, back, camEl, far, farLit, trim, ground, river, stars, sky, bricks, tilesEl, SW, HOME, HX, FX0, FX1, FU0, FU1, FLOW, FTOP, SPR, sprite, art: arts, data, cards, blog, calm,
    boxOf: (n) => boxes.get(n), view: () => ({ x0: C.x - W / 2 / C.z, x1: C.x + W / 2 / C.z, y0: C.y - H / 2 / C.z, y1: C.y + H / 2 / C.z, z: C.z, W, H }),
    toScreen, go: goTo, mode: () => mode, wake, api, launching: () => launching,
  };
  const plotApi = createPlot(T);
  const life = createTowerLife(T);
  window.gzTower = { enter: (y) => enterWall([900, y ?? -300]), leave: leaveWall, mode: () => mode, cam: () => ({ ...C, z0, zWall }), api, go: goTo, launch, T };
  return window.gzTower;
}

createTower(document.getElementById("tw"));
