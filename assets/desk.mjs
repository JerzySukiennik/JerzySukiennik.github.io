/* Gzowo Labs: the whole plot on one screen, one window at a time that grows out of the building you clicked, sections in the bar below. */

import * as V from "/assets/views.mjs";
import { layoutScene, paintGround, SPRITES } from "/assets/scene.mjs";
import { LOCAL, DB, calm, emit, store, pick } from "/assets/util.mjs";
import { createLife } from "/assets/life.mjs";

const root = document.documentElement, $ = (s, e = document) => e.querySelector(s);
const desk = $("#desk"), world = $("#world"), stage = $("#stage"), props = $("#props"), ground = $("canvas.ground"), wins = $("#wins"), startMenu = $("#start-menu"), startBtn = $("[data-start]"), clock = $("[data-clock]");
const HOME = desk.dataset.title;
let geo = null, ctx = null, ctxP = null, from = null, mural = null, muralP = null, painting = false, sizeT = 0, lastSize = "";

const data = () => ctx ? Promise.resolve(ctx) : ctxP || (ctxP = fetch(desk.dataset.src).then((r) => r.json()).then((d) => (ctx = d)));
const isTall = () => innerWidth < 760 || (innerWidth < innerHeight && innerWidth < 1000);
const box = (el, b, z) => { el.style.cssText = `left:${b.x.toFixed(1)}px;top:${b.y.toFixed(1)}px;width:${b.w.toFixed(1)}px;height:${b.h.toFixed(1)}px;z-index:${Math.round(z ?? b.y + b.h)}`; };

const wallEl = $(".spot-wall");
world.insertBefore(wallEl, stage);

/* lazily loaded parts */
const mods = {};
const load = (name) => mods[name] || (mods[name] = import(`/assets/${name}.mjs`).then((m) => { const x = m.create({ world, stage, desk: api, data }); if (geo && x.layout) x.layout(geo); x.ok = true; mods[name].value = x; return x; }).catch((e) => { delete mods[name]; throw e; }));
const run = (name, fn = "open", ...a) => load(name).then((m) => m[fn](...a)).catch(() => toast("That did not load. Check your connection and try again."));
const life = createLife({ world, stage });
window.gzLoad = load; window.gzRipple = life.ripple;

function layout() {
  const phone = isTall(), key = innerWidth + "x" + (phone ? 0 : innerHeight) + phone;
  if (key === lastSize) return;
  lastSize = key;
  root.classList.toggle("tall", phone);
  const V0 = root.clientWidth || innerWidth, bar = $(".taskbar").offsetHeight;
  geo = layoutScene(V0, innerHeight - (phone ? 0 : bar), phone);
  world.style.height = geo.H + "px";
  world.style.setProperty("--s", geo.s.toFixed(3));
  paintGround(ground, geo);
  world.querySelectorAll(".spot[data-place]").forEach((el) => {
    const n = el.dataset.place, b = n === "wall" ? geo.wall : n === "rocket" ? geo.rocket : geo.places[n];
    box(el, b, n === "wall" ? 0 : n === "rocket" ? geo.places.tower.base - 6 : undefined);
  });
  const list = [geo.mount, ...geo.props].map((o) => { const im = new Image(o.w, o.h); im.alt = ""; im.decoding = "async"; im.draggable = false; im.className = "prop"; im.loading = phone ? "lazy" : "eager"; im.src = `/assets/map/${o.sprite}.webp`; box(im, o, o.z); return im; });
  props.replaceChildren(...list);
  life.layout(geo);
  root.classList.add("laid");
  Object.values(mods).forEach((m) => m.value && m.value.layout && m.value.layout(geo));
  if (mural) mural.resize();
}

/* windows */
const winOf = (id) => $(`.win[data-win="${CSS.escape(id)}"]`);
const current = () => $(".win:not([hidden]):not(.is-out)", wins);
const routeId = (p) => { const m = p.match(/^\/p\/([a-z0-9-]+)\/$/), s = p.match(/^\/(rockets|printing|games|software)\/$/); return m ? "p-" + m[1] : s ? "sec-" + s[1] : ""; };
function make(spec, dynamic = true) {
  const t = document.createElement("template");
  t.innerHTML = V.win(spec).trim();
  const el = t.content.firstElementChild;
  if (dynamic) el.dataset.dynamic = "1";
  el.hidden = true;
  wins.append(el);
  return el;
}
function origin(el) {
  const r = from && from.isConnected ? from.getBoundingClientRect() : null;
  from = null;
  const b = el.getBoundingClientRect();
  return r && r.width ? [r.left + r.width / 2 - b.left - b.width / 2, r.top + r.height / 2 - b.top - b.height / 2, Math.max(0.12, Math.min(0.9, r.width / b.width))] : [0, 26, 0.96];
}
const SPRING = CSS.supports("transition-timing-function", "linear(0,1)") ? "linear(0,.009,.035,.141,.281,.43,.565,.68,.773,.843,.894,.93,.954,.971,.982,.989,.994,.998,1)" : "cubic-bezier(.2,.9,.25,1)";
function show(el) {
  const old = current();
  if (old === el) return el;
  if (old) hide(old, true);
  el.hidden = false;
  el.classList.remove("is-out");
  root.classList.add("has-win");
  const [x, y, s] = old ? [0, 14, 0.985] : origin(el);
  el.getAnimations().forEach((a) => a.cancel());
  if (!calm) el.animate([{ transform: `translate(${x}px,${y}px) scale(${s})`, opacity: old ? 0 : 0.2 }, { opacity: 1, offset: 0.35 }, { transform: "none", opacity: 1 }], { duration: old ? 300 : 460, easing: SPRING });
  el.dataset.o = [x, y, s].join();
  document.querySelectorAll("[data-tab]").forEach((t) => t.toggleAttribute("aria-current", t.dataset.tab === el.dataset.sec));
  el.querySelector(".wb").scrollTop = el.dataset.top || 0;
  if (matchMedia("(hover:hover)").matches) el.setAttribute("tabindex", "-1"), el.focus({ preventScroll: true });
  emit("gz:open", el.dataset.win);
  return el;
}
function hide(el, swap = false) {
  el.dataset.top = el.querySelector(".wb").scrollTop;
  el.querySelectorAll("video").forEach((v) => v.pause());
  const gone = () => { if (!el.classList.contains("is-out")) return; el.classList.remove("is-out"); if (el.dataset.dynamic && !el.dataset.win.startsWith("sec-")) el.remove(); else el.hidden = true; };
  el.classList.add("is-out");
  if (!swap) { root.classList.remove("has-win"); document.querySelectorAll("[data-tab]").forEach((t) => t.removeAttribute("aria-current")); }
  emit("gz:close", el.dataset.win);
  if (calm) { gone(); return; }
  const [x, y, s] = swap ? [0, 0, 1] : (el.dataset.o || "0,26,.96").split(",").map(Number);
  el.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${x}px,${y}px) scale(${s})`, opacity: 0 }], { duration: swap ? 140 : 260, easing: "cubic-bezier(.4,0,.7,.2)", fill: "forwards" }).finished.then((a) => { gone(); a.cancel(); }).catch(() => {});
}
const title = (el) => { document.title = el && el.dataset.route ? el.getAttribute("aria-label") + " | Gzowo Labs" : HOME; };
async function go(path, push = true) {
  menu(false);
  if (painting) leaveWall();
  if (path === "/") { const c = current(); if (c) hide(c); if (push && location.pathname !== "/") history.pushState({}, "", "/"); title(null); return; }
  let el = winOf(routeId(path));
  if (!el) {
    const spec = V.routeWindow(await data(), path);
    if (!spec) { location.href = path; return; }
    el = winOf(spec.id) || make(spec);
  }
  show(el);
  if (push && location.pathname !== path) history.pushState({}, "", path);
  title(el);
}
function close() {
  const c = current();
  if (!c) return;
  hide(c);
  if (c.dataset.route && location.pathname !== "/") history.pushState({}, "", "/");
  title(null);
}
addEventListener("popstate", () => go(location.pathname, false));

const api = {
  open(spec) { menu(false); return show(winOf(spec.id) || make(spec)); },
  find: winOf, close, go, isOpen: () => !!current(), painting: () => painting, geo: () => geo, toast: (t) => toast(t),
};

async function extra(id) {
  menu(false);
  let el = winOf(id);
  if (!el) {
    const d = await data();
    el = id === "about" ? make({ id, title: "About Gzowo Labs", icon: "computer", cls: "w-small", body: V.aboutBody(d) }) : make({ id: "newest", title: "What is new", icon: "folder", cls: "w-explorer", body: V.newestBody(d) });
  }
  show(el);
}

/* windows move by their title bar */
wins.addEventListener("pointerdown", (e) => {
  const bar = e.target.closest(".tb"), w = bar && bar.closest(".win");
  if (!w || geo.mode === "tall" || e.button || e.target.closest("button,a")) return;
  const [px, py] = (w.style.translate || "0px 0px").split(" ").map(parseFloat), r = w.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
  bar.setPointerCapture(e.pointerId);
  const move = (m) => { const dx = Math.max(90 - r.right, Math.min(innerWidth - 90 - r.left, m.clientX - x0)), dy = Math.max(-r.top, Math.min(innerHeight - 100 - r.top, m.clientY - y0)); w.style.translate = `${px + dx}px ${(py || 0) + dy}px`; };
  const up = () => { bar.removeEventListener("pointermove", move); bar.removeEventListener("pointerup", up); bar.removeEventListener("pointercancel", up); };
  bar.addEventListener("pointermove", move); bar.addEventListener("pointerup", up); bar.addEventListener("pointercancel", up);
});

/* start menu */
function menu(open) {
  if (startMenu.hidden === !open) return;
  startBtn.setAttribute("aria-expanded", String(open));
  if (open) { startMenu.hidden = false; $("[data-mascot-on]").textContent = store("gzowoAvatarOff") === "1" ? "off" : "on"; }
  startMenu.getAnimations().forEach((a) => a.cancel());
  const K = [{ transform: "translateY(24px) scale(.96)", opacity: 0 }, { transform: "none", opacity: 1 }];
  if (calm) { startMenu.hidden = !open; return; }
  const a = startMenu.animate(open ? K : K.slice().reverse(), { duration: open ? 320 : 130, easing: open ? SPRING : "ease-in" });
  if (!open) a.finished.then(() => { startMenu.hidden = true; }).catch(() => {});
}
let toastT = 0;
function toast(text) {
  let t = $(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
  t.textContent = text; t.classList.add("on");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 3200);
}

/* the wall: the camera moves in, the plot in front slides past it, then the tools arrive */
const wallMod = () => muralP || (muralP = Promise.all([import("/assets/mural.mjs"), fetch(desk.dataset.snap).then((r) => r.json()).catch(() => null), css("/assets/wall.css")]).then(([m, snap]) => (mural = m.createMural($("[data-mural]"), { snap, onExit: leaveWall }))).catch((e) => { muralP = null; throw e; }));
const css = (href) => new Promise((res) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = desk.dataset.wallcss || href; l.onload = l.onerror = res; document.head.append(l); });
let camA = null;
function camera(inward) {
  const w = geo.wall, hole = mural.hole(), f = mural.entry(hole), u = w.w / 627, face = { x: w.x + 2 * u, y: w.y + 362 * u, w: 400 * u };
  const wr = world.getBoundingClientRect(), T = world.style.transform; world.style.transform = "none"; const base = world.getBoundingClientRect(); world.style.transform = T;
  const s = (f.ppu * 1000) / face.w, tx = hole.left + f.left - base.left - face.x * s, ty = hole.top + f.top - base.top - face.y * s;
  const fx = face.x + face.w / 2, fy = w.y + w.h * 0.6, to = `translate(${tx}px,${ty}px) scale(${s})`, dur = calm ? 1 : inward ? 820 : 620, ease = inward ? "cubic-bezier(.6,0,.2,1)" : "cubic-bezier(.35,0,.15,1)";
  [world, stage].forEach((e) => e.getAnimations().forEach((a) => a.cancel()));
  world.style.transformOrigin = "0 0"; stage.style.transformOrigin = `${fx}px ${fy}px`;
  const A = [{ transform: "none" }, { transform: to }], B = [{ transform: "none", opacity: 1 }, { opacity: 1, offset: 0.45 }, { transform: "scale(2.6) translateY(90px)", opacity: 0 }];
  const o = { duration: dur, easing: ease, fill: "forwards", direction: inward ? "normal" : "reverse" };
  camA = [world.animate(A, o), stage.animate(B, o)];
  return camA[0].finished;
}
async function enterWall() {
  if (painting) return;
  menu(false); close();
  painting = true;
  root.classList.add("to-wall");
  try { await wallMod(); } catch (e) { painting = false; root.classList.remove("to-wall"); toast("The wall did not load. Check your connection and try again."); return; }
  if (geo.mode === "tall") { const y = geo.wall.y + geo.wall.h / 2 - innerHeight / 2; if (Math.abs(scrollY - y) > 40) { scrollTo({ top: y, behavior: calm ? "auto" : "smooth" }); await new Promise((r) => setTimeout(r, calm ? 0 : 420)); } }
  root.classList.add("painting");
  emit("gz:wall", true);
  mural.warm();
  await camera(true).catch(() => {});
  if (painting) mural.enter(0);
}
async function leaveWall() {
  if (!painting) return;
  painting = false;
  const made = mural.made();
  mural.exit();
  await camera(false).catch(() => {});
  camA.forEach((a) => a.cancel());
  root.classList.remove("painting", "to-wall");
  emit("gz:wall", false);
  if (made) emit("gz:painted");
}

/* search and the finder, inside Arcade and Lab */
document.addEventListener("input", (e) => { if (e.target.matches("[data-search]")) run("finder", "search", e.target.closest(".win"), e.target.value); });

document.addEventListener("click", (e) => {
  const t = e.target, hit = (s) => t.closest(s);
  if (!startMenu.hidden && !hit("#start-menu") && !hit("[data-start]")) { menu(false); if (!hit(".taskbar,.win,.spot")) return; }
  const plain = !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0, nav = hit("a[data-nav]");
  if (nav && nav.origin === location.origin && plain) { e.preventDefault(); from = hit(".spot") || hit(".place"); if (nav.dataset.tab && current() && current().dataset.win === "sec-" + nav.dataset.tab) close(); else go(nav.pathname); return; }
  const spot = hit(".spot");
  if (spot) from = spot;
  const act = [["[data-open]", (x) => extra2(x.dataset.open)], ["[data-wall]", enterWall], ["[data-book]", () => run("book")], ["[data-cinema]", () => run("billboard")], ["[data-fish]", () => run("fishing", "start")],
    ["[data-launch]", () => { close(); run("launch", "go"); }], ["[data-robot]", () => run("chat", "toggle")], ["[data-finder]", (x) => run("finder", "toggle", x.closest(".win"))], ["[data-surprise]", () => data().then((d) => go(`/p/${pick(d.projects).slug}/`))],
    ["[data-start]", () => menu(startMenu.hidden)], ["[data-close]", close], ["[data-rocket]", (x) => data().then((d) => { const r = d.rockets.fleet.find((q) => q.id === x.dataset.rocket); if (r) show(winOf("rocket-" + r.id) || make({ id: "rocket-" + r.id, sec: "rockets", title: r.name, cls: "w-project", back: ["/rockets/", "Rockets"], body: V.rocketBody(d, r.id) })); })],
    ["[data-mascot]", () => { const off = store("gzowoAvatarOff") === "1"; store("gzowoAvatarOff", off ? "0" : "1"); menu(false); run("jurek", "set", off); }]].find(([s]) => hit(s));
  if (act) { e.preventDefault(); const el = hit(act[0]); if (!hit("[data-start]")) menu(false); act[1](el); return; }
});
const extra2 = (id) => (id === "reviews" ? (menu(false), show(winOf("reviews"))) : extra(id));
document.addEventListener("keydown", (e) => {
  if (painting) return;
  if (e.key === "Escape") { if (!startMenu.hidden) menu(false); else if (current()) close(); }
  if (e.key === "/" && !e.target.closest("input,textarea")) { const s = current() && $("[data-search]", current()); if (s) { e.preventDefault(); s.focus(); } }
});

/* visitors, clock and the parts that can wait */
const tick = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };
function visit() {
  if (LOCAL) return;
  try { if (sessionStorage.getItem("gl-counted")) return; sessionStorage.setItem("gl-counted", "1"); } catch (e) {}
  fetch(DB + "/.json", { method: "PATCH", body: JSON.stringify({ hits: { ".sv": { increment: 1 } } }) }).catch(() => {});
}
const idle = (fn, ms) => setTimeout(() => (window.requestIdleCallback || ((f) => setTimeout(f, 50)))(fn, { timeout: 2000 }), ms);

layout();
const first = $(".win[data-route]:not([hidden])", wins);
if (first) { root.classList.add("has-win"); const t = $(`[data-tab="${first.dataset.sec}"]`); if (t) t.setAttribute("aria-current", ""); }
tick(); setInterval(tick, 20000);
addEventListener("resize", () => { clearTimeout(sizeT); sizeT = setTimeout(layout, 100); });
const pics = [...world.querySelectorAll("img.spr, .prop")].filter((i) => { const r = i.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 && r.width; });
Promise.race([Promise.all(pics.map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 4000))]).then(() => {
  root.classList.add("ready");
  idle(() => { load("chat"); load("pets"); if (store("gzowoAvatarOff") !== "1" && !calm) load("jurek"); }, 250);
  idle(() => load("billboard"), 900);
  idle(visit, 2500);
  idle(() => wallMod().then(() => idle(() => !painting && mural.warm(), 300)).catch(() => {}), 7000);
  if (location.hash === "#guestbook") run("book");
});
wallEl.addEventListener("pointerenter", () => wallMod().catch(() => {}), { once: true });
