/* Gzowo Labs finder: say who is playing, what mood you are in and how long you have. Everything that does not fit drops off the page, the best fit moves up. */

import { calm, esc } from "/assets/util.mjs";

const MOOD = { chill: "Calm", action: "Fast", funny: "Silly", puzzle: "Puzzles", build: "Building", create: "Creative", explore: "Exploring", scary: "Scary" };
const ASK = {
  games: [["who", "Who is playing?", [["solo", "Just me"], ["couch", "Us, one screen"], ["online", "Friends online"]]], ["mood", "What are you in the mood for?", Object.entries(MOOD)], ["time", "How long do you have?", [["5", "5 minutes"], ["20", "Half an hour"], ["60", "All evening"]]]],
  software: [["mood", "What do you want to do?", [["create", "Make something"], ["explore", "Learn and explore"], ["chill", "Relax"], ["funny", "Laugh"], ["action", "Make noise"]]], ["time", "How long do you have?", [["5", "5 minutes"], ["20", "Half an hour"], ["60", "All evening"]]]],
};
const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l");

export function create({ data }) {
  let tags = null;
  const state = new WeakMap(), get = (w) => state.get(w) || (state.set(w, { q: "", pick: {}, order: null }), state.get(w));
  const ready = () => tags ? Promise.resolve(tags) : fetch("/data/finder.json").then((r) => r.json()).then((d) => (tags = d));

  function score(p, S) {
    let n = 0; const words = norm(S.q).split(/\s+/).filter(Boolean), hay = norm([p.name, p.blurb, p.category, (p.stack || []).join(" "), (p.body || []).join(" ")].join(" ")), name = norm(p.name);
    for (const w of words) { if (name.startsWith(w)) n += 6; else if (name.includes(w)) n += 4; else if (hay.includes(w)) n += 1; else return -1; }
    const t = tags && tags[p.slug], K = S.pick;
    if (K.who || K.mood || K.time) {
      if (!t) return -1;
      if (K.who === "solo" && !t.solo) return -1; if (K.who === "couch" && !t.couch) return -1; if (K.who === "online" && !t.on) return -1;
      if (K.mood) { const m = t.m[K.mood] || 0; if (m < 0.4) return -1; n += m * 5; }
      if (K.time) { const d = Math.abs(Math.log2(t.t / +K.time)); if (d > 1.7) return -1; n += 2 - d; }
      n += t.q * 0.3;
    }
    return n;
  }
  async function apply(w) {
    const S = get(w), d = await data(), grid = w.querySelector("[data-cards]"), cards = [...grid.querySelectorAll(".card")], by = new Map(d.projects.map((p) => [p.slug, p])), active = !!(S.q.trim() || S.pick.who || S.pick.mood || S.pick.time);
    if (!S.order) S.order = cards.slice();
    const was = new Map(cards.map((c) => [c, c.hidden ? null : c.getBoundingClientRect()]));
    const rank = S.order.map((c, i) => ({ c, i, n: active ? score(by.get(c.dataset.slug), S) : 0 })), keep = rank.filter((r) => r.n >= 0).sort((a, b) => b.n - a.n || a.i - b.i), wb = w.querySelector(".wb").getBoundingClientRect();
    const drops = calm ? [] : rank.filter((r) => r.n < 0 && was.get(r.c) && was.get(r.c).bottom > wb.top && was.get(r.c).top < wb.bottom).slice(0, 24).map((r) => { const b = was.get(r.c), k = r.c.cloneNode(true); k.classList.add("drop"); k.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`; return k; });
    grid.classList.toggle("found", active);
    rank.forEach((r) => { r.c.hidden = r.n < 0; r.c.classList.remove("best"); });
    grid.append(...keep.map((r) => r.c), ...rank.filter((r) => r.n < 0).map((r) => r.c));
    if (active && keep[0] && (S.pick.who || S.pick.mood || S.pick.time)) keep[0].c.classList.add("best");
    w.querySelector("[data-none]").hidden = keep.length > 0;
    const c = w.querySelector(".finder-n"); if (c) c.textContent = active ? `${keep.length} ${keep.length === 1 ? "fits" : "fit"}` : "";
    if (calm) return;
    keep.slice(0, 24).forEach(({ c }) => { const a = was.get(c), b = c.getBoundingClientRect(); if (b.top > innerHeight) return; c.getAnimations().forEach((x) => x.cancel()); c.animate(a ? [{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: "none" }] : [{ transform: "scale(.9)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,.9,.25,1)" }); });
    drops.forEach((k, i) => { document.body.append(k); const s = i % 2 ? 1 : -1; k.animate([{ transform: "none" }, { transform: `translateY(-14px) rotate(${s * 3}deg)`, offset: 0.2, easing: "cubic-bezier(.5,0,.9,.6)" }, { transform: `translate(${s * 40}px,${innerHeight}px) rotate(${s * (18 + i * 2)}deg)` }], { duration: 620 + i * 18, delay: i * 14 }).finished.finally(() => k.remove()); });
  }
  return {
    async search(w, q) { get(w).q = q; await ready().catch(() => {}); apply(w); },
    async toggle(w) {
      const b = w.querySelector("[data-finder]"), f = w.querySelector("[data-finder-box]"), S = get(w), open = f.hidden;
      b.setAttribute("aria-expanded", String(open));
      if (!open) { const done = () => { f.hidden = true; if (Object.keys(S.pick).length) { S.pick = {}; apply(w); } }; if (calm) return done(); f.getAnimations().forEach((a) => a.cancel()); f.animate([{ height: f.offsetHeight + "px", opacity: 1 }, { height: 0, opacity: 0 }], { duration: 240, easing: "cubic-bezier(.4,0,.2,1)" }).finished.then(done).catch(() => {}); return; }
      f.innerHTML = ASK[w.dataset.sec].map(([k, t, o]) => `<fieldset data-k="${k}"><legend>${t}</legend>${o.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${S.pick[k] === v}">${esc(l)}</button>`).join("")}</fieldset>`).join("") + `<p class="finder-n" role="status"></p>`;
      f.hidden = false;
      if (!calm) f.animate([{ height: 0, opacity: 0 }, { height: f.offsetHeight + "px", opacity: 1 }], { duration: 300, easing: "cubic-bezier(.2,.9,.25,1)" });
      if (!f.dataset.on) { f.dataset.on = "1"; f.addEventListener("click", async (e) => { const v = e.target.closest("[data-v]"); if (!v) return; const k = v.closest("[data-k]").dataset.k, P = get(w).pick; if (P[k] === v.dataset.v) delete P[k]; else P[k] = v.dataset.v; f.querySelectorAll("[data-v]").forEach((x) => x.setAttribute("aria-pressed", String(P[x.closest("[data-k]").dataset.k] === x.dataset.v))); await ready().catch(() => {}); apply(w); if (document.documentElement.classList.contains("tall") && Object.keys(P).length === ASK[w.dataset.sec].length) { const c = w.querySelector("[data-cards]"); if (c) c.scrollIntoView({ behavior: "smooth", block: "start" }); } }); }
      ready().catch(() => {});
    },
  };
}
