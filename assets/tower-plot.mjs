/* The Tower plot: the riverside under the tower as a map the old plot modules understand, so walking Jurek, the guests' folks,
   the pets, fishing, the garden, the cinema, the claw machine, the wallet, the exchange and the card kiosk all live here unchanged. */

import { finishGeo, drawKayak } from "/assets/map.mjs";
import { FROZEN } from "/assets/season.mjs";
import { SKATES } from "/assets/life.mjs";
import { createFolks } from "/assets/folks.mjs";
import { createPets } from "/assets/pets.mjs";
import { createFishing } from "/assets/fishing.mjs";
import { createGarden } from "/assets/garden.mjs";
import { createCinema } from "/assets/cinema.mjs";
import { createClaw } from "/assets/claw.mjs";
import { createBank } from "/assets/bank.mjs";
import { createExchange } from "/assets/exchange.mjs";
import { createCards as createKiosk } from "/assets/cards.mjs";
import { TICKER } from "/assets/map.mjs";
import { artSrc, artBox } from "/assets/tower-art.mjs";

const SCREEN = { x: 21 / 260, y: 40 / 216, w: 204 / 260, h: 121 / 216 };
const R = (a, b) => a + Math.random() * (b - a);

export function createPlot(T) {
  const { plot, boxOf, art: A } = T;
  const spots = plot.querySelector(".spots");

  const path = (() => {
    const P = [[30, 8], [200, 8], [380, 8], [520, 8], [600, 10], [640, 22], [690, 38], [760, 41], [900, 40], [1040, 41], [1110, 38], [1160, 22], [1200, 10], [1280, 8],
      [1450, 8], [1650, 8], [1820, 8], [2000, 8], [2200, 8], [2400, 8], [2580, 8]];
    const pts = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let s = 0; s < 10; s++) {
        const t = s / 10, t2 = t * t, t3 = t2 * t;
        pts.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
      }
    }
    pts.push(P[P.length - 1]);
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, len, total: len[len.length - 1] };
  })();

  const B = (n) => { const b = boxOf(n); return b ? { x: b.x, y: b.y, w: b.w, h: b.h, k: b.h / 100 } : null; };
  const cin = A.cinema, scr = { x: cin.x + 5 * cin.px, y: cin.y + 5 * cin.px, w: 76 * cin.px, h: 30 * cin.px };
  const cinemaBox = { w: scr.w / SCREEN.w, h: scr.h / SCREEN.h };
  Object.assign(cinemaBox, { x: scr.x - cinemaBox.w * SCREEN.x, y: scr.y - cinemaBox.h * SCREEN.y, k: 1 });
  const ex = A.exchange, led = { x: ex.x + 2 * ex.px, y: ex.y + 2 * ex.px, w: 32 * ex.px, h: 10 * ex.px };
  const exBox = { w: led.w / TICKER.w, h: led.h / TICKER.h };
  Object.assign(exBox, { x: led.x - exBox.w * TICKER.x, y: led.y - exBox.h * TICKER.y, k: 1 });

  const places = {
    printing: B("workshop"), games: B("arcade"), software: B("lab"), reviews: B("reviews"), guestbook: B("mailbox"), rockets: B("launch"),
    about: A.sign34, starnet: A.dome, cinema: cinemaBox, exchange: exBox, kiosk: A.kiosk, booth: A.booth, claw: A.claw,
  };
  const dock = B("dock"), deck = dock.y + 53 * (dock.h / 146), stand = [dock.x + 50 * (dock.w / 262), deck];
  const kb = (cx, base) => ({ x: cx - 26, y: base - 12, w: 52, h: 12, k: 52 / 120 });
  const kayaks = [kb(612, 76), kb(668, 86)];
  const g = {
    mode: "land", V: T.HOME, W: T.SW, H: 210, s: 0.46, k: 2, horizon: -400, river: [60, 210], places,
    mural: { sprite: "wall", x: T.FX0, y: T.FTOP, w: T.FX1 - T.FX0, h: -T.FTOP, k: 1 }, path, pathWidth: 14, props: [], clouds: [],
    sun: { x: 0, y: -1400, w: 20, h: 20 }, console: B("control"), garden: { x: 180, y: -30, w: 100, h: 28 },
    river_props: [dock], boats: [], gull: { x: -999, y: 0, w: 1, h: 1 }, kayaks,
    spurDown: [[stand[0], 16], [stand[0], 26]], lane: [40, T.SW - 40], person: 42, speed: 55,
    sky: { x: 0, y: -1400, w: T.SW, h: 400 },
  };
  finishGeo(g);
  const top = path.pts.reduce((b, q) => (Math.abs(q[0] - stand[0]) < Math.abs(b[0] - stand[0]) ? q : b));
  const ti = path.pts.indexOf(top);
  g.trip = { s: path.len[ti], down: [top, [stand[0], 16], [stand[0], 26], stand], walk: [stand, [stand[0] + 90 * (dock.w / 262), deck]], deck };
  g.fish = { stand, side: -1, bob: [stand[0] - 52, 96], route: g.trip.down };
  g.spurs = [g.trip.down];
  g.petZones = {
    cat: { x0: 560, x1: 630, y0: 7, y1: 9 }, dropsik: { x0: 190, x1: 520, y0: 8, y1: 10 },
    kropka: { x0: 1470, x1: 1760, y0: 7, y1: 9 }, goat: { x0: 2470, x1: 2590, y0: 7, y1: 9 },
  };
  g.cinemaSeats = [0.18, 0.34, 0.5, 0.66, 0.82].map((f) => [cin.x + cin.w * f, 9]);

  const pan = { get scrollLeft() { return Math.max(0, T.view().x0); } };
  window.gzMap = { geo: g, world: plot, pan };

  const boats = kayaks.map((b, n) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "spot spot-kayak";
    el.dataset.kayak = String(n);
    el.setAttribute("aria-label", (n ? "Teal" : "Orange") + " kayak, take Jurek out on the river");
    el.innerHTML = `<span class="bob lv"><canvas class="spr"></canvas></span>`;
    drawKayak(el.querySelector("canvas"), n, true);
    el.addEventListener("click", (e) => { e.preventDefault(); dispatchEvent(new CustomEvent("gz:kayak", { detail: n })); });
    Object.assign(el.style, { left: b.x + "px", top: b.y + "px", width: b.w + "px", height: b.h + "px", zIndex: Math.round(b.y + b.h) });
    el.style.setProperty("--s", b.k.toFixed(3));
    el.hidden = FROZEN;
    spots.append(el);
    return el;
  });
  if (FROZEN) {
    const sk = document.createElement("button"), b = kayaks[0], w = b.w * 0.42, h = w * (10 / 14);
    sk.type = "button";
    sk.className = "spot spot-skates";
    sk.setAttribute("aria-label", "Ice skates, take Jurek skating on the frozen Narew");
    sk.innerHTML = `<i class="sk-art" style="--sk:${SKATES}"></i>`;
    Object.assign(sk.style, { left: b.x + b.w * 0.3 + "px", top: b.y + b.h - h + "px", width: w + "px", height: h + "px", zIndex: Math.round(b.y + b.h) });
    sk.addEventListener("click", (e) => { e.preventDefault(); dispatchEvent(new CustomEvent("gz:skate")); });
    spots.append(sk);
  }

  const folks = createFolks(plot), pets = createPets(plot), fishing = createFishing(plot), garden = createGarden(plot);
  const cinema = createCinema(plot), claw = createClaw(plot), bank = createBank(plot), exchange = createExchange(plot), kiosk = createKiosk(plot);
  const ART = { booth: "booth", claw: "claw", kiosk: "kiosk", cinema: "cinema" };
  const spotBox = { booth: A.booth, claw: A.claw, kiosk: A.kiosk, cinema: A.cinema, exchange: exBox };
  spots.querySelectorAll(".spot[data-place]").forEach((s) => {
    const key = s.dataset.place, b = spotBox[key];
    if (!b) { s.hidden = true; return; }
    const img = s.querySelector("img.spr");
    if (img && ART[key]) { img.src = artSrc(ART[key]); img.classList.add("tw-px"); }
    Object.assign(s.style, { left: b.x + "px", top: b.y + "px", width: b.w + "px", height: b.h + "px", zIndex: Math.round(b.y + b.h) });
    s.style.setProperty("--s", ((b.k || 1)).toFixed(3));
  });
  const mods = [folks, pets, fishing, garden, cinema, claw, bank, exchange, kiosk];
  const layout = () => { mods.forEach((m) => m && m.layout && m.layout(g)); dispatchEvent(new CustomEvent("gz:map", { detail: { geo: g, world: plot, pan } })); };
  layout();
  return { geo: g, folks, pause(on) { folks.pause && folks.pause(on); }, boats };
}
