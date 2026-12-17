/* Gzowo Labs billboard: the films play on the angled screen on the plot, in its own perspective. A click opens the film with sound. */

import { esc, calm } from "/assets/util.mjs";
import { SCREEN } from "/assets/scene.mjs";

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
  const spot = stage.querySelector('[data-place="billboard"]'), v = document.createElement("video");
  v.className = "screen"; v.muted = v.loop = v.playsInline = true; v.preload = "none"; v.tabIndex = -1; v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
  spot.insertBefore(v, spot.querySelector(".lb"));
  let seen = false, hold = false, now = -1;
  const run = () => { const go = seen && !hold && !document.hidden && !calm; if (go) { if (!v.src) v.src = "/assets/cinema/program.mp4"; v.play().then(() => v.classList.add("on")).catch(() => {}); } else v.pause(); };
  new IntersectionObserver((l) => { seen = l[0].isIntersecting; run(); }).observe(spot);
  document.addEventListener("visibilitychange", run);
  addEventListener("gz:wall", (e) => { hold = e.detail; run(); });
  addEventListener("gz:open", () => { hold = true; run(); });
  addEventListener("gz:close", () => { hold = desk.isOpen(); run(); });

  function play(el, i) {
    const f = FILMS[i], p = el.querySelector("video"); now = i;
    p.classList.toggle("tall", !!f.tall); p.poster = `/assets/cinema/${f.id}.jpg`; p.src = `/assets/cinema/${f.id}.mp4`; p.play().catch(() => {});
    el.querySelector(".film-now").innerHTML = `<b>${esc(f.name)}</b>${f.page ? `<a class="btn" href="${f.page}" data-nav>Open the project</a>` : ""}`;
    el.querySelectorAll("[data-film]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.film === i)));
  }
  return {
    open() {
      const old = desk.find("films"), el = desk.open({ id: "films", title: "Films", icon: "film", cls: "w-films", body: `<div class="films"><div class="film-stage"><video controls playsinline preload="metadata"></video></div><p class="film-now"></p><div class="film-list">${FILMS.map((f, i) => `<button type="button" data-film="${i}" aria-pressed="false"><img src="/assets/cinema/${f.id}.jpg" alt="" width="128" height="72" loading="lazy"><b>${esc(f.name)}</b><em>${clock(f.d)}</em></button>`).join("")}</div></div>` });
      if (old === el) return;
      el.addEventListener("click", (e) => { const b = e.target.closest("[data-film]"); if (b) play(el, +b.dataset.film); });
      el.querySelector("video").addEventListener("ended", () => play(el, (now + 1) % FILMS.length));
      play(el, 0);
    },
    layout(g) { const b = g.places.billboard; v.style.transform = onto(320, 180, SCREEN.map(([x, y]) => [x * b.w, y * b.h])); run(); },
  };
}
