/* Gzowo Labs billboard: the films play on the angled screen on the plot, in its own perspective. A click opens the film with sound. */

import { esc, calm } from "/assets/util.mjs";
import { SCREEN } from "/assets/scene.mjs";
import { controls } from "/assets/player.mjs";

const FILMS = [
  { id: "cube-breakers", name: "Cube Breakers", d: 24.6, tall: true, page: "/p/cube-breakers/" }, { id: "gzofajfus-4", name: "Gzofajfus 4", d: 50, tall: true }, { id: "arbuz-express", name: "Arbuz Express", d: 30.2, tall: true, page: "/p/arbuz-express/" },
  { id: "fajfuzzy", name: "Fajfuzzy", d: 90.8 }, { id: "gzowo-glass", name: "Gzowo Glass", d: 60, page: "/p/gzowo-glass/" }, { id: "interstellar", name: "Interstellar", d: 137, page: "/p/interstellar/" }, { id: "wire-choir", name: "Wire Choir", d: 54, tall: true, page: "/p/wire-choir/" },
];
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/* the 3D transform that lays a w x h rectangle onto four points */
function onto(w, h, q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dy1 = y1 - y2, dx2 = x3 - x2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1, a = (sx * dy2 - dx2 * sy) / D, b = (dx1 * sy - sx * dy1) / D;
  return `matrix3d(${[(x1 - x0 + a * x1) / w, (y1 - y0 + a * y1) / w, 0, a / w, (x3 - x0 + b * x3) / h, (y3 - y0 + b * y3) / h, 0, b / h, 0, 0, 1, 0, x0, y0, 0, 1].map((v) => +v.toFixed(8)).join()})`;
}

export function create({ stage, desk }) {
  const spot = stage.querySelector('[data-place="billboard"]'), tv = document.createElement("span"), v = document.createElement("video");
  tv.className = "tv"; tv.dataset.tv = ""; v.muted = v.loop = v.playsInline = true; v.preload = "none"; v.tabIndex = -1; v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
  tv.append(v); spot.querySelector(".art").append(tv);
  /* the loop on the billboard is all films one after another, so the clock says which one is on */
  const onNow = () => { let t = v.currentTime || 0, i = 0; while (i < FILMS.length - 1 && t > FILMS[i].d) t -= FILMS[i++].d; return [i, t]; };
  let seen = false, hold = false, gone = false, now = -1, el = null;
  controls(v, tv, { small: true, label: () => FILMS[onNow()[0]].name, onOpen: () => { spot.animate([{ transform: "none" }, { transform: "scale(1.02,.955)", offset: 0.28 }, { transform: "scale(.99,1.025)", offset: 0.62 }, { transform: "none" }], { duration: 340, easing: "ease-out" }); open(); } });
  /* the picture itself opens the big screen; on a phone the first tap only shows the buttons */
  tv.style.backgroundImage = `url(/assets/cinema/${FILMS[0].id}.jpg)`;
  tv.addEventListener("click", (e) => { if (e.target.closest("[data-pl]")) return; e.stopPropagation(); if (matchMedia("(hover:hover)").matches || tv.classList.contains("show")) { tv.classList.remove("show"); spot.animate([{ transform: "none" }, { transform: "scale(1.02,.955)", offset: 0.28 }, { transform: "scale(.99,1.025)", offset: 0.62 }, { transform: "none" }], { duration: 340, easing: "ease-out" }); open(); } else tv.classList.add("show"); });
  let seen_ = null; addEventListener("gz:close", (e) => { if (e.detail === "films" && el) { const p = el.querySelector("video"); if (p && now >= 0) seen_ = { i: now, t: p.currentTime || 0 }; } });
  document.addEventListener("keydown", (e) => { const w = desk.find("films"); if (!w || w.hidden || w.classList.contains("is-out") || e.target.closest("input,textarea,button")) return; const p = w.querySelector("video"); if (e.key === " ") { e.preventDefault(); p.paused ? p.play().catch(() => {}) : p.pause(); } if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); p.currentTime = Math.max(0, p.currentTime + (e.key === "ArrowRight" ? 5 : -5)); } });
  /* the loop waits for the visitor to move or for a few quiet seconds, and small screens get a small copy */
  let awake = false; const wake_ = () => { if (awake) return; awake = true; run(); }; ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"].forEach((e) => addEventListener(e, wake_, { once: true, passive: true })); setTimeout(wake_, 6000);
  const run = () => { const go = awake && seen && !hold && !gone && !document.hidden && !calm && !v.dataset.held; if (go) { if (!v.src) v.src = innerWidth < 760 || devicePixelRatio < 1.5 && innerWidth < 1200 ? "/assets/cinema/program-s.mp4" : "/assets/cinema/program.mp4"; v.play().then(() => tv.classList.add("on")).catch(() => {}); } else if (!v.paused) v.pause(); };
  new IntersectionObserver((l) => { seen = l[0].isIntersecting; run(); }).observe(spot);
  document.addEventListener("visibilitychange", run);
  addEventListener("gz:wall", (e) => { hold = e.detail; run(); });
  addEventListener("gz:open", (e) => { if (e.detail === "films") { hold = true; run(); } });
  addEventListener("gz:close", (e) => { if (e.detail === "films") { hold = false; run(); } });

  function play(el, i, from = 0) {
    const f = FILMS[i], p = el.querySelector("video"); now = i;
    p.classList.toggle("tall", !!f.tall); const stage_ = el.querySelector(".film-stage"); stage_.style.backgroundImage = `url(/assets/cinema/${f.id}.jpg)`; p.style.opacity = 0; p.addEventListener("playing", () => (p.style.opacity = 1), { once: true }); p.poster = `/assets/cinema/${f.id}.jpg`; p.src = `/assets/cinema/${f.id}.mp4`; p.addEventListener("loadedmetadata", () => { if (from > 1 && from < p.duration - 2) p.currentTime = from; p.play().catch(() => {}); }, { once: true });
    el.querySelector(".film-now").innerHTML = `<b>${esc(f.name)}</b>${f.page ? `<a class="btn" href="${f.page}" data-nav>Open the project</a>` : ""}`;
    el.querySelectorAll("[data-film]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.film === i)));
  }
  function open() {
    const [i, t] = seen_ ? [seen_.i, seen_.t] : onNow(), old = desk.find("films"); seen_ = null;
    el = desk.open({ id: "films", title: "Films", icon: "film", cls: "w-films", body: `<div class="films"><div class="film-stage"><video playsinline preload="metadata"></video></div><p class="film-now"></p><div class="film-list">${FILMS.map((f, n) => `<button type="button" data-film="${n}" aria-pressed="false"><img src="/assets/cinema/${f.id}.jpg" alt="" width="128" height="72" loading="lazy"><b>${esc(f.name)}</b><em>${clock(f.d)}</em></button>`).join("")}</div></div>` });
    if (old !== el) {
      const p = el.querySelector("video"), next = () => play(el, (now + 1) % FILMS.length);
      controls(p, el.querySelector(".film-stage"), { onNext: next }); p.addEventListener("ended", next);
      el.addEventListener("click", (e) => { const b = e.target.closest("[data-film]"); if (b) play(el, +b.dataset.film); });
    }
    play(el, i, t);
  }
  return { open, layout(g) { const b = g.places.billboard; gone = b.off; tv.style.transform = onto(320, 180, (b.flip ? [1, 0, 3, 2].map((i) => [1 - SCREEN[i][0], SCREEN[i][1]]) : SCREEN).map(([x, y]) => [x * b.w, y * b.h])); run(); } };
}
