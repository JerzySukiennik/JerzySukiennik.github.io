/* The Tower cards: every window of the old desktop (projects, wallet, cards, guestbook, guide...) opens here as a small pixel card
   over the scene. Same markup and the same gzDesk calls as the Windows 98 desk, so the old modules run unchanged. */

import * as V from "/assets/views.mjs";

const PHONE = () => innerWidth < 760;

export function createCards({ data, onOpen }) {
  const wins = document.getElementById("wins");
  let z = 40, cascade = 0;

  const byId = (id) => wins.querySelector(`.win[data-win="${CSS.escape(id)}"]`);
  const open = () => [...wins.querySelectorAll(".win:not([hidden])")];
  const top = () => open().sort((a, b) => (+b.style.zIndex || 0) - (+a.style.zIndex || 0))[0];

  function place(el) {
    if (PHONE()) { el.style.left = el.style.top = ""; return; }
    if (el.dataset.placed) return keep(el);
    el.dataset.placed = "1";
    const r = el.getBoundingClientRect(), off = (cascade++ % 5) - 2;
    el.style.left = Math.round((innerWidth - r.width) / 2 + off * 28) + "px";
    el.style.top = Math.round(Math.max(64, (innerHeight - r.height) / 2 - 10 + off * 22)) + "px";
    keep(el);
  }
  function keep(el) {
    if (PHONE() || !el.dataset.placed) return;
    const r = el.getBoundingClientRect();
    el.style.left = Math.round(Math.max(8 - r.width + 80, Math.min(innerWidth - 80, r.left))) + "px";
    el.style.top = Math.round(Math.max(56, Math.min(innerHeight - 60, r.top))) + "px";
  }
  function focus(el) {
    wins.querySelectorAll(".win.on").forEach((w) => w !== el && w.classList.remove("on"));
    el.classList.add("on");
    el.style.zIndex = ++z;
  }
  function show(el) {
    el.hidden = false;
    el.classList.remove("is-min");
    place(el);
    focus(el);
    document.documentElement.classList.add("tw-carded");
    onOpen && onOpen(el.dataset.win);
    dispatchEvent(new CustomEvent("gz:open", { detail: el.dataset.win }));
    return el;
  }
  function close(el) {
    if (!el) return;
    el.querySelectorAll("video").forEach((v) => v.pause());
    if (el.dataset.dynamic) el.remove(); else el.hidden = true;
    el.classList.remove("on");
    if (el.dataset.route && (location.pathname === el.dataset.route || location.hash.slice(1) === el.dataset.route)) history.replaceState(null, "", "/" + location.search);
    if (!open().length) document.documentElement.classList.remove("tw-carded");
  }
  function create(spec) {
    const t = document.createElement("template");
    t.innerHTML = V.win(spec).trim();
    const el = t.content.firstElementChild;
    el.dataset.dynamic = "1";
    el.hidden = false;
    wins.append(el);
    return el;
  }
  function card(spec) { return show(byId(spec.id) || create(spec)); }

  async function route(path) {
    const d = await data();
    if (path === "/") return about();
    const spec = V.routeWindow(d, path);
    if (!spec || spec.id === "welcome") { if (path !== location.pathname) location.href = path; return; }
    spec.hidden = false;
    const el = card(spec);
    history.replaceState(null, "", path);
    return el;
  }
  async function about() {
    const d = await data();
    return card({ id: "about", title: "Gzowo 34", icon: "computer", cls: "w-about", body:
      `<div class="tw-about"><img src="/assets/gzowo-labs-logo-black.svg" alt="gzowo labs" width="300" height="47"><p class="eyebrow">${V.esc(d.site.eyebrow)}</p><p class="tagline">${V.esc(d.site.tagline)}</p>
<p>This is our plot at Gzowo 34, by the river Narew. The whole front of the tower is one wall everyone paints together. Ride up and down, click a building to walk in.</p>
<p class="acts"><a class="btn go" href="/games/" data-nav>Play a game</a><button class="btn" type="button" data-open="newest">What is new</button><a class="btn" href="mailto:${V.esc(d.site.email || "kalakasanyt@gmail.com")}">E-mail us</a></p></div>`,
      status: `<span>${d.projects.length} projects</span><span>Gzowo, Poland</span>` });
  }
  async function extra(id) {
    const el = byId(id);
    if (el) return show(el);
    if (id === "newest") {
      const d = await data();
      return card({ id, title: "What is new", icon: "folder", cls: "w-newest", body: V.newestBody(d), status: `<span>${d.projects.length} projects in total</span>` });
    }
    if (id === "starnet") return card({ id, title: "Gzowo StarNet", icon: "globe", cls: "w-starnet", body: '<iframe src="https://starnet.gzowo.fun/" title="Gzowo StarNet" allow="fullscreen"></iframe>',
      status: '<span>Every project in one net</span><span><a href="https://starnet.gzowo.fun/" target="_blank" rel="noopener">Open in a new tab</a></span>' });
    if (id === "about") return about();
  }

  document.addEventListener("click", (e) => {
    const t = e.target;
    const a = t.closest("a[data-nav]");
    if (a && a.origin === location.origin && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
      e.preventDefault();
      if (a.dataset.ring) { const ring = JSON.parse(a.dataset.ring); route("/p/" + ring[Math.floor(Math.random() * ring.length)] + "/"); return; }
      route(a.pathname);
      return;
    }
    const o = t.closest("[data-open]");
    if (o) { e.preventDefault(); extra(o.dataset.open); return; }
    const w = t.closest(".win");
    if (!w || !wins.contains(w)) return;
    if (t.closest("[data-close],[data-min]")) { close(w); return; }
    if (t.closest("[data-max]")) w.classList.toggle("is-max");
  });

  wins.addEventListener("pointerdown", (e) => {
    const w = e.target.closest(".win");
    if (!w) return;
    focus(w);
    const tb = e.target.closest(".tb");
    if (PHONE() || w.classList.contains("is-max") || !tb || tb.parentNode !== w || e.target.closest("button")) return;
    e.preventDefault();
    const r = w.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
    const mv = (ev) => { w.style.left = Math.round(ev.clientX - ox) + "px"; w.style.top = Math.round(Math.max(48, ev.clientY - oy)) + "px"; };
    const done = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", done); keep(w); };
    addEventListener("pointermove", mv);
    addEventListener("pointerup", done);
  });

  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || (e.target.closest && e.target.closest("input, textarea"))) return;
    const t = top();
    if (t) { e.stopImmediatePropagation(); close(t); }
  }, true);
  addEventListener("resize", () => open().forEach((w) => (PHONE() ? place(w) : keep(w))));

  window.gzDesk = {
    open(spec) { return card({ ...spec, hidden: false }); },
    close(id) { close(byId(id)); },
    find: byId,
    hideStart() {},
  };

  const start = location.pathname !== "/" ? location.pathname : location.hash.slice(1);
  if (/^\/(p\/[a-z0-9-]+|printing|games|software|rockets)\/$/.test(start)) setTimeout(() => route(start), 300);
  else if (location.hash === "#guestbook") setTimeout(() => extra("guestbook"), 300);

  return { route, extra, about, close: (id) => close(byId(id)), any: () => open().length > 0, top };
}
