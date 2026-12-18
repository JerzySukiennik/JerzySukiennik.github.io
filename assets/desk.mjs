/* Gzowo Labs: the whole plot on one screen, one window at a time that grows out of the building you clicked, sections in the bar below. */

import * as V from "/assets/views.mjs";
import { layoutScene, groundOf, standing, soilAt, bendCss } from "/assets/scene.mjs";
import { paint, skirt } from "/assets/ground.mjs";
import { MAP } from "/assets/map.mjs";
import { LOCAL, DB, calm, emit, store, pick } from "/assets/util.mjs";
import { createLife } from "/assets/life.mjs";
import { createPad } from "/assets/pad.mjs";

const root = document.documentElement, $ = (s, e = document) => e.querySelector(s);
const desk = $("#desk"), world = $("#world"), stage = $("#stage"), props = $("#props"), ground = $("canvas.ground"), wins = $("#wins"), startMenu = $("#start-menu"), startBtn = $("[data-start]"), far = document.createElement("div"), tufts = document.createElement("div");
const HOME = desk.dataset.title;
let geo = null, ctx = null, ctxP = null, from = null, mural = null, muralP = null, painting = false, sizeT = 0, lastSize = "", map = MAP;

const data = () => ctx ? Promise.resolve(ctx) : ctxP || (ctxP = fetch(desk.dataset.src).then((r) => r.json()).then((d) => (ctx = d)));
const isTall = () => innerWidth < 760 || (innerWidth < innerHeight && innerWidth < 1000);
const box = (el, b, z) => { el.style.cssText = `left:${b.x.toFixed(1)}px;top:${b.y.toFixed(1)}px;width:${b.w.toFixed(1)}px;height:${b.h.toFixed(1)}px;z-index:${Math.round(z ?? b.zi ?? b.y + b.h)}${b.off ? ";visibility:hidden" : ""}`; };

const wallEl = $(".spot-wall");
world.insertBefore(wallEl, stage);
far.className = "far"; far.setAttribute("aria-hidden", "true"); world.insertBefore(far, wallEl); tufts.className = "tufts"; tufts.setAttribute("aria-hidden", "true"); stage.append(tufts);
const pad = createPad($("[data-place=pad]"));

/* lazily loaded parts */
const mods = {};
const load = (name) => mods[name] || (mods[name] = import(`/assets/${name}.mjs`).then((m) => { const x = m.create({ world, stage, desk: api, data }); if (geo && x.layout) x.layout(geo); x.ok = true; mods[name].value = x; return x; }).catch((e) => { delete mods[name]; throw e; }));
const run = (name, fn = "open", ...a) => load(name).then((m) => m[fn](...a)).catch(() => toast("That did not load. Check your connection and try again."));
const life = createLife({ world, stage });
$(".logo").addEventListener("click", (e) => { const l = e.currentTarget; l.classList.add("again"); void l.offsetWidth; l.classList.remove("again"); });
window.gzLoad = load; window.gzRipple = life.ripple;
if (LOCAL && window.frameElement) window.gzEdit = { set(m, o = {}) { map = m; layout(o); }, geo: () => geo, isTall };

/* The ground is painted by a worker at the sharpness of the screen. Until it is done the same sky, grass and river stand in as plain colour. */
let painter = null, busy = false, queued = null, asked = 0;
let landed = null; const ground1 = new Promise((ok) => (landed = ok));
function show_(r) { landed(); ground.width = r.w; ground.height = r.h; ground.getContext("2d", { alpha: false }).putImageData(new ImageData(new Uint8ClampedArray(r.D.buffer), r.w, r.h), 0, 0); }
function send(o) { if (painter === false) { show_(paint({ ...o, q: 1 })); return; } if (busy) { queued = o; return; } busy = true; painter.postMessage({ id: ++asked, o }); }
function paintGround(q) {
  const o = groundOf(geo, q || (devicePixelRatio > 1.2 ? 2 : 1)), a = (o.hz / o.H) * 100, b = (o.bank / o.H) * 100;
  ground.style.cssText = `left:${-o.bleed}px;width:${o.W + 2 * o.bleed}px;height:${o.H}px;background:linear-gradient(#1668dc,#8cc8f9 ${a * 0.75}%,#e9f6f7 ${a}%,#69be42 ${a}%,#459a34 ${b}%,#2b8fe4 ${b}%,#1867c6)`;
  if (painter === null) { try { const u = import.meta.resolve ? import.meta.resolve("/assets/ground.mjs") : "/assets/ground.mjs"; painter = new Worker(u, { type: "module" }); painter.onmessage = (e) => { busy = false; const next = queued; queued = null; if (!next || e.data.w) show_(e.data); if (next) send(next); }; painter.onerror = () => { painter = false; busy = false; send(queued || o); queued = null; }; } catch (e) { painter = false; } }
  send(o);
}
/* tufts of grass in front of everything that stands on the ground */
function skirts() {
  const q = devicePixelRatio > 1.2 ? 2 : 1, s = geo.s, L = standing(geo).filter((o) => o.n !== "olm" && o.n !== "gantry").map((o, n) => { const P = o.feet, pts = []; for (let i = 0; i < P.length; i++) { const [x, y] = P[i], [x2, y2] = P[i + 1] || P[i], d = Math.hypot(x2 - x, y2 - y), m = d > (o.w / 56) * 2.6 ? 1 : Math.max(1, Math.round(d / (2.6 * s))); for (let k = 0; k < m; k++) pts.push([x + ((x2 - x) * k) / m, y + ((y2 - y) * k) / m]); } return { z: Math.round(o.zi) + 1, n, pts }; });
  if (!geo.wall.off) { const pts = []; for (let x = geo.wall.x; x < geo.W; x += 2.6 * s) pts.push([x, geo.wall.y + geo.wall.h]); L.push({ z: 0, n: 77, pts }); }
  tufts.replaceChildren(...L.filter((o) => o.pts.length).map(({ z, n, pts }) => {
    const X = pts.map((p) => p[0]), Y = pts.map((p) => p[1]), x0 = Math.floor(Math.min(...X) - 12 * s), y0 = Math.floor(Math.min(...Y) - 18 * s), w = Math.ceil(Math.max(...X) + 12 * s) - x0, h = Math.ceil(Math.max(...Y) + 5 * s) - y0, deep = pts.filter((p) => soilAt(geo, ...p) === "dark").length > pts.length / 2;
    const r = skirt(w, h, q, s, pts.filter((p) => p[1] < geo.river[0] - 4 * s && !/water|sand|path/.test(soilAt(geo, ...p))).map(([x, y]) => [x - x0, y - y0]), n, deep), c = document.createElement("canvas"); c.className = "tuft"; c.width = r.w; c.height = r.h; c.style.cssText = `left:${x0}px;top:${y0}px;width:${w}px;height:${h}px;z-index:${z}`; c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(r.D.buffer), r.w, r.h), 0, 0); return c;
  }));
}

/* live is only for the map editor: things move at once, the ground and the characters follow when asked */
function layout(live) {
  const phone = isTall(), key = innerWidth + "x" + (phone ? 0 : innerHeight) + phone;
  if (key === lastSize && !live) return;
  lastSize = key;
  root.classList.toggle("tall", phone);
  const V0 = root.clientWidth || innerWidth;
  geo = layoutScene(V0, innerHeight, phone, map);
  world.style.height = geo.H + "px";
  world.style.setProperty("--s", geo.s.toFixed(3));
  if (!live || live.paint) paintGround(live && live.quick ? 1 : 0);
  world.querySelectorAll(".spot[data-place]").forEach((el) => {
    const n = el.dataset.place, p = geo.pad;
    if (n === "pad") box(el, { x: p.x, y: p.y - p.h, w: p.w, h: p.h, off: p.off }, p.zi); else if (n === "wall") box(el, geo.wall, 0); else { const o = geo.places[n], keep = n === "billboard"; box(el, o); el.firstElementChild.style.transform = bendCss(o, !keep); if (keep) el.querySelector(".spr").style.transform = o.flip ? "scaleX(-1)" : ""; }
  });
  pad.layout(geo); wallEl.style.setProperty("--u", (geo.wall.h / 147).toFixed(4));
  /* pictures that stay are kept, so nothing blinks */
  const fill = (host, list) => { list.forEach((o, i) => { const src = `/assets/map/${o.sprite}.webp`; let im = host.children[i]; if (!im) { im = new Image(); im.alt = ""; im.decoding = "async"; im.draggable = false; im.className = "prop"; im.loading = phone ? "lazy" : "eager"; host.append(im); } if (im.getAttribute("src") !== src) im.src = src; box(im, o); im.style.transform = bendCss(o); }); while (host.children.length > list.length) host.lastElementChild.remove(); };
  fill(props, geo.props); fill(far, geo.far); skirts();
  if (live && !live.all) return;
  life.layout(geo);
  if (!live || live.paint) root.classList.add("laid");
  Object.values(mods).forEach((m) => m.value && m.value.layout && m.value.layout(geo));
  if (mural) { mural.resize(); wallScene(); }
}
/* what stands around the wall on the map, told to the paint mode in wall units */
function wallScene() {
  const w = geo.wall, u = w.h / 147, X = (x) => (x - w.x - 2 * u) / u, it = (o) => ({ n: o.sprite, x: +X(o.cx).toFixed(1), y: +((o.base - w.y) / u).toFixed(1), w: +(o.w / u).toFixed(1), h: +(o.h / u).toFixed(1), flip: o.flip });
  mural.scene({ horizon: Math.round(Math.max(20, Math.min(140, (geo.horizon - w.y) / u))), unit: +Math.min(1.5, geo.s / u).toFixed(2), span: Math.max(1200, Math.round((geo.W - w.x) / u)), trees: geo.far.map(it), clouds: geo.clouds.map(it) });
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
/* a window grows out of its building and goes back into it, and can be turned round at any moment from where it is */
const toSrc = (el, src) => { const r = src && src.isConnected ? src.getBoundingClientRect() : null, b = el.getBoundingClientRect(); return r && r.width && b.width ? `translate(${r.left + r.width / 2 - b.left - b.width / 2}px,${r.top + r.height / 2 - b.top - b.height / 2}px) scale(${Math.max(0.45, Math.min(0.9, r.width / b.width))})` : "translate(0px,26px) scale(.96)"; };
const asIs = (el) => { const c = getComputedStyle(el); return { transform: c.transform === "none" ? "translate(0px,0px) scale(1)" : c.transform, opacity: +c.opacity }; };
const SPRING = CSS.supports("transition-timing-function", "linear(0,1)") ? "linear(0,.05,.159,.287,.414,.528,.627,.708,.775,.827,.868,.9,.925,.944,.958,.969,.977,.983,.987,.991,.993,.995,.996,.997,1)" : "cubic-bezier(.2,.9,.25,1)";
/* a picture flies from where it was to where it will be: card to project and back */
function flyPic(a, b) {
  const im = a && a.querySelector("img"), A = a && a.getBoundingClientRect(), B = b && b.getBoundingClientRect(); if (calm || !im || !A || !A.width || !B || !B.width) return;
  const f = im.cloneNode(); f.removeAttribute("loading"); f.className = "flypic"; f.style.cssText = `left:${A.left}px;top:${A.top}px;width:${A.width}px;height:${A.height}px`; document.body.append(f); b.style.visibility = "hidden";
  f.animate([{ transform: "none" }, { transform: `translate(${B.left - A.left}px,${B.top - A.top}px) scale(${B.width / A.width},${B.height / A.height})` }], { duration: 420, easing: SPRING, fill: "forwards" }).finished.then(() => { b.style.visibility = ""; f.remove(); }).catch(() => { b.style.visibility = ""; f.remove(); });
}
function show(el) {
  const old = current(), src = from; from = null;
  if (old === el) return el;
  const turned = el.classList.contains("is-out") ? asIs(el) : null;
  if (old) hide(old, true);
  el.hidden = false;
  el.classList.remove("is-out");
  root.classList.add("has-win");
  if (geo && geo.mode === "tall") el.style.translate = "";
  el.getAnimations().forEach((a) => a.cancel());
  el._src = old && !(src && src.matches(".spot")) ? old._src : src || (turned ? el._src : null);
  if (!calm) {
    const a = turned || { transform: old ? "translate(0px,14px) scale(.985)" : toSrc(el, el._src), opacity: 0 };
    el.animate([{ transform: a.transform }, { transform: "none" }], { duration: old ? 360 : 560, easing: SPRING });
    el.animate([{ opacity: a.opacity }, { opacity: 1 }], { duration: 120, easing: "linear" });
  }
  el.querySelector(".wb").scrollTop = el.dataset.top || 0;
  if (old) { const card = src && src.closest && src.closest(".card"), shot = el.querySelector(".pj-shot"); if (card && shot && old.contains(card)) flyPic(card.querySelector(".card-i"), shot); else if (old.querySelector(".pj-shot") && old.dataset.route) { const back = el.querySelector(`a.card[href="${CSS.escape(old.dataset.route)}"]`); if (back) flyPic(old.querySelector(".pj-shot"), back.querySelector(".card-i")); } }
  if (matchMedia("(hover:hover)").matches) el.setAttribute("tabindex", "-1"), el.focus({ preventScroll: true });
  emit("gz:open", el.dataset.win);
  return el;
}
function hide(el, swap = false) {
  el.dataset.top = el.querySelector(".wb").scrollTop;
  el.querySelectorAll("video").forEach((v) => v.pause());
  const gone = () => { if (!el.classList.contains("is-out")) return; el.classList.remove("is-out"); if (el.dataset.dynamic && !el.dataset.win.startsWith("sec-")) el.remove(); else el.hidden = true; };
  const a = asIs(el);
  el.classList.add("is-out");
  if (!swap) root.classList.remove("has-win");
  emit("gz:close", el.dataset.win);
  if (calm) { gone(); return; }
  el.getAnimations().forEach((q) => q.cancel());
  const to = swap ? "translate(0px,0px) scale(1)" : toSrc(el, el._src);
  el.animate([{ opacity: a.opacity }, { opacity: a.opacity, offset: swap ? 0 : 0.4 }, { opacity: 0 }], { duration: swap ? 140 : 300, fill: "forwards" });
  el.animate([{ transform: a.transform }, { transform: to }], { duration: swap ? 140 : 300, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" }).finished.then(() => { gone(); el.getAnimations().forEach((q) => q.cancel()); }).catch(() => {});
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
  if (push && location.pathname !== path) history.pushState({ from: location.pathname }, "", path);
  title(el);
}
function close() {
  const c = current();
  if (!c) return;
  const keys = c.contains(document.activeElement);
  hide(c);
  if (location.pathname !== "/") { if (history.state && history.state.from === "/") history.back(); else history.replaceState({}, "", "/"); }
  if (keys && c._src && c._src.isConnected) c._src.focus({ preventScroll: true });
  title(null);
}
addEventListener("popstate", () => go(location.pathname, false));

/* a window without an address of its own must not keep the address of the one it replaces */
const plain = () => { if (location.pathname !== "/") history.replaceState({}, "", "/"); };
const api = {
  pad,
  open(spec) { menu(false); plain(); return show(winOf(spec.id) || make(spec)); },
  find: winOf, close, go, isOpen: () => !!current(), painting: () => painting, geo: () => geo, toast: (t) => toast(t),
};

async function extra(id) {
  menu(false);
  let el = winOf(id);
  if (!el) {
    const d = await data();
    el = id === "about" ? make({ id, title: "About Gzowo Labs", icon: "computer", cls: "w-small", body: V.aboutBody(d) }) : make({ id: "newest", title: "What is new", icon: "folder", cls: "w-explorer", body: V.newestBody(d) });
  }
  plain();
  show(el);
}

/* windows move by their title bar */
wins.addEventListener("pointerdown", (e) => {
  const bar = e.target.closest(".tb"), w = bar && bar.closest(".win");
  if (!w || e.button || e.target.closest("button,a")) return;
  /* on a phone a window is a sheet: pull it down by its title bar to close it */
  if (geo.mode === "tall") { const y0 = e.clientY, hgt = w.offsetHeight; let dy = 0, last = [[e.timeStamp, 0]]; bar.setPointerCapture(e.pointerId);
    const mv = (m) => { const d = m.clientY - y0; dy = d < 0 ? -Math.pow(-d, 0.75) * 0.55 : d; w.style.translate = `0 ${dy}px`; last.push([m.timeStamp, d]); if (last.length > 5) last.shift(); };
    const up_ = () => { bar.removeEventListener("pointermove", mv); bar.removeEventListener("pointerup", up_); bar.removeEventListener("pointercancel", up_); const [t0, d0] = last[0], [t1, d1] = last[last.length - 1], v = (d1 - d0) / Math.max(1, t1 - t0); if (dy + v * 200 > hgt * 0.35) close(); else { w.animate([{ translate: `0 ${dy}px` }, { translate: "0 0" }], { duration: 320, easing: SPRING }); w.style.translate = ""; } };
    bar.addEventListener("pointermove", mv); bar.addEventListener("pointerup", up_); bar.addEventListener("pointercancel", up_); return; }
  const [px, py] = (w.style.translate || "0px 0px").split(" ").map(parseFloat), r = w.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
  bar.setPointerCapture(e.pointerId);
  const move = (m) => { const dx = Math.max(90 - r.right, Math.min(innerWidth - 90 - r.left, m.clientX - x0)), dy = Math.max(-r.top, Math.min(innerHeight - 100 - r.top, m.clientY - y0)); w.style.translate = `${px + dx}px ${(py || 0) + dy}px`; };
  const up = () => { bar.removeEventListener("pointermove", move); bar.removeEventListener("pointerup", up); bar.removeEventListener("pointercancel", up); };
  bar.addEventListener("pointermove", move); bar.addEventListener("pointerup", up); bar.addEventListener("pointercancel", up);
});

/* start menu */
let menuOpen = false;
function menu(open) {
  if (open === menuOpen) return; menuOpen = open;
  startBtn.setAttribute("aria-expanded", String(open));
  const a = startMenu.hidden ? { transform: "translateY(-14px) scale(.94)", opacity: 0 } : asIs(startMenu);
  if (open) { startMenu.hidden = false; $("[data-mascot-on]").textContent = store("gzowoAvatarOff") === "1" ? "off" : "on"; $("[data-sound-on]").textContent = store("gzowoQuiet") === "1" ? "off" : "on"; }
  startMenu.getAnimations().forEach((q) => q.cancel());
  if (calm) { startMenu.hidden = !open; return; }
  startMenu.animate([a, open ? { transform: "none", opacity: 1 } : { transform: "translateY(-10px) scale(.95)", opacity: 0 }], { duration: open ? 340 : 180, easing: open ? SPRING : "cubic-bezier(.4,0,.6,1)", fill: "forwards" }).finished.then((q) => { if (!open) startMenu.hidden = true; q.cancel(); }).catch(() => {});
}
/* the menu also closes when the click lands on something that keeps its clicks to itself, and arrows walk through it */
document.addEventListener("click", (e) => { if (menuOpen && e.target.closest(".pet,.tv")) menu(false); }, true);
startMenu.addEventListener("keydown", (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const L = [...startMenu.querySelectorAll("a,button")], i = L.indexOf(document.activeElement); L[(i + d + L.length) % L.length].focus(); });
let toastT = 0;
function toast(text) {
  let t = $(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
  t.textContent = text; t.classList.add("on");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 3200);
}

/* the wall: the camera moves in, the plot in front slides past it, then the tools arrive */
const wallMod = () => muralP || (muralP = Promise.all([import("/assets/mural.mjs"), fetch(desk.dataset.snap).then((r) => r.json()).catch(() => null), css("/assets/wall.css")]).then(([m, snap]) => (mural = m.createMural($("[data-mural]"), { snap, onExit: leaveWall }), wallScene(), mural)).catch((e) => { muralP = null; throw e; }));
const css = (href) => new Promise((res) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = desk.dataset.wallcss || href; l.onload = l.onerror = res; document.head.append(l); });
let camA = null, wallP = 0, entered = false;
function camera(inward, at) {
  const w = geo.wall, hole = mural.hole(), f = at || mural.entry(hole, wallP), p = at ? at.p : wallP, u = w.h / 147, face = { x: w.x + 2 * u, y: w.y + 13 * u, w: 400 * u };
  const base = desk.getBoundingClientRect();
  const s = (f.ppu * 1000) / face.w, tx = hole.left + f.left - base.left - face.x * s, ty = hole.top + f.top - base.top - face.y * s;
  const fx = face.x + face.w * (p + 0.5), fy = w.y + w.h * 0.6, to = `translate(${tx}px,${ty}px) scale(${s})`, dur = calm ? 1 : inward ? 820 : 700, ease = inward ? "cubic-bezier(.6,0,.2,1)" : "cubic-bezier(.35,0,.15,1)";
  [world, stage].forEach((e) => e.getAnimations().forEach((a) => a.cancel()));
  world.style.transformOrigin = "0 0"; stage.style.transformOrigin = `${fx}px ${fy}px`;
  const A = [{ transform: "none" }, { transform: to }], B = [{ transform: "none", opacity: 1 }, { opacity: 1, offset: 0.45 }, { transform: "scale(2.6) translateY(90px)", opacity: 0 }];
  const o = { duration: dur, easing: ease, fill: "forwards", direction: inward ? "normal" : "reverse" };
  camA = [world.animate(A, o), stage.animate(B, o)];
  return camA[0].finished;
}
async function enterWall(_, e) {
  if (painting) return;
  const r = wallEl.getBoundingClientRect(), u = geo.wall.h / 147; wallP = e && e.clientX > r.left && hitWall(e) ? Math.max(0, Math.min(4, Math.floor((e.clientX - r.left) / (400 * u)))) : 0;
  menu(false); close();
  painting = true;
  root.classList.add("to-wall");
  try { await wallMod(); } catch (e) { painting = false; root.classList.remove("to-wall"); toast("The wall did not load. Check your connection and try again."); return; }
  if (geo.mode === "tall") { const y = geo.wall.y + geo.wall.h / 2 - innerHeight / 2; if (Math.abs(scrollY - y) > 40) { scrollTo({ top: y, behavior: calm ? "auto" : "smooth" }); await new Promise((r) => setTimeout(r, calm ? 0 : 420)); } }
  root.classList.add("painting");
  emit("gz:wall", true);
  mural.warm();
  await camera(true).catch(() => {});
  if (painting) { entered = true; mural.enter(wallP); }
}
const hitWall = (e) => e.target.closest && !!e.target.closest(".spot-wall");
async function leaveWall() {
  if (!painting) return;
  painting = false;
  if (!mural) { root.classList.remove("painting", "to-wall"); return; }
  const made = entered && mural.made();
  if (entered) { let at = mural.now(); if (at.p < -0.5 || at.p > 4.5) { const q = Math.max(0, Math.min(4, Math.round(at.p))); at = { ...mural.entry(mural.hole(), q), p: q }; } mural.exit(); await camera(false, at).catch(() => {}); } else if (camA) { camA.forEach((a) => a.reverse()); await camA[0].finished.catch(() => {}); }
  entered = false; if (painting) return;
  if (camA) camA.forEach((a) => a.cancel());
  root.classList.remove("painting", "to-wall");
  emit("gz:wall", false);
  if (made) emit("gz:painted");
}

/* search and the finder, inside Arcade and Lab */
document.addEventListener("input", (e) => { if (e.target.matches("[data-search]")) run("finder", "search", e.target.closest(".win"), e.target.value); });

document.addEventListener("click", (e) => {
  const t = e.target, hit = (s) => t.closest(s);
  if (menuOpen && !hit("#start-menu") && !hit("[data-start]")) { menu(false); if (!hit(".win,.spot")) return; }
  const plain = !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0, nav = hit("a[data-nav]");
  if (nav && nav.origin === location.origin && plain) { e.preventDefault(); from = hit(".spot"); if (from && !e.detail) poke(from); if (!from) from = hit(".card-i,.card,a"); go(nav.pathname); return; }
  const spot = hit(".spot:not(.still)");
  if (spot) { from = spot; if (!e.detail) poke(spot); }
  const act = [["[data-open]", (x) => extra2(x.dataset.open)], ["[data-wall]", enterWall], ["[data-book]", () => run("book")], ["[data-tv]", () => {}], ["[data-cinema]", () => run("billboard")], ["[data-fish]", () => run("fishing", "start")],
    ["[data-launch]", () => { close(); run("launch", "go"); }], ["[data-robot]", () => run("chat", "toggle")], ["[data-finder]", (x) => run("finder", "toggle", x.closest(".win"))], ["[data-surprise]", () => data().then((d) => go(`/p/${pick(d.projects).slug}/`))],
    ["[data-start]", () => menu(!menuOpen)], ["[data-close]", close], ["[data-rocket]", (x) => data().then((d) => { const r = d.rockets.fleet.find((q) => q.id === x.dataset.rocket); if (r) show(winOf("rocket-" + r.id) || make({ id: "rocket-" + r.id, sec: "rockets", title: r.name, cls: "w-project", back: ["/rockets/", "Rockets"], body: V.rocketBody(d, r.id) })); })],
    ["[data-sound]", () => { store("gzowoQuiet", store("gzowoQuiet") === "1" ? "0" : "1"); menu(false); emit("gz:quiet"); }],
    ["[data-mascot]", () => { const off = store("gzowoAvatarOff") === "1"; store("gzowoAvatarOff", off ? "0" : "1"); menu(false); run("jurek", "set", off); }]].find(([s]) => hit(s));
  if (act) { e.preventDefault(); const el = hit(act[0]); if (!hit("[data-start]")) menu(false); act[1](el, e); return; }
});
/* on a touch screen, games that need a keyboard say so */
addEventListener("gz:open", (e) => { if (!/^sec-(games|software)$/.test(e.detail) || !matchMedia("(pointer:coarse)").matches) return; fetch("/data/finder.json").then((r) => r.json()).then((T) => document.querySelectorAll(`[data-win="${e.detail}"] a.card[data-slug]`).forEach((c) => { const t = T[c.dataset.slug]; if (t && t.mob === 0) c.classList.add("kbd"); })).catch(() => {}); });
/* returning visitors see what is new since their last visit */
let seenNow = null; const seenBefore = (() => { try { return JSON.parse(localStorage.getItem("gzSeen") || "null"); } catch (e) { return null; } })();
setTimeout(() => data().then((d) => { seenNow = d.projects.map((p) => p.slug); try { localStorage.setItem("gzSeen", JSON.stringify(seenNow)); } catch (e) {} }).catch(() => {}), 4000);
addEventListener("gz:open", (e) => { if (!seenBefore || !String(e.detail).startsWith("sec-")) return; document.querySelectorAll(`[data-win="${e.detail}"] a.card[data-slug]`).forEach((c) => { if (!seenBefore.includes(c.dataset.slug)) c.classList.add("fresh"); }); });
const extra2 = (id) => (id === "reviews" ? (menu(false), show(winOf("reviews"))) : extra(id));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && e.target.matches && e.target.matches("[data-search]") && e.target.value) { e.preventDefault(); e.stopPropagation(); e.target.value = ""; e.target.dispatchEvent(new Event("input", { bubbles: true })); return; }
  if (painting) { if (e.key === "Escape" && !entered) leaveWall(); return; }
  if (e.key === "Escape") { if (menuOpen) menu(false); else if (mods.chat && mods.chat.value && mods.chat.value.isOpen && mods.chat.value.isOpen()) mods.chat.value.close(); else if (current()) close(); else if (mods.fishing && mods.fishing.value) mods.fishing.value.cancel(); }
  if (e.key === "/" && !e.target.closest("input,textarea")) { const s = current() && $("[data-search]", current()); if (s) { e.preventDefault(); s.focus(); } }
});

/* pressing a place: it gives way a little and springs back */
function poke(el) { if (calm || el.matches(".spot-wall,.robot")) return; el.animate([{ transform: "none" }, { transform: "scale(1.02,.955)", offset: 0.28 }, { transform: "scale(.99,1.025)", offset: 0.62 }, { transform: "none" }], { duration: 340, easing: "ease-out" }); }

/* visitors and the parts that can wait */
function visit() {
  if (LOCAL) return;
  try { if (sessionStorage.getItem("gl-counted")) return; sessionStorage.setItem("gl-counted", "1"); } catch (e) {}
  fetch(DB + "/.json", { method: "PATCH", body: JSON.stringify({ hits: { ".sv": { increment: 1 } } }) }).catch(() => {});
}
/* heavy work waits until no window or menu is moving */
const still = (fn) => (document.getAnimations().some((a) => a.playState === "running" && a.effect.target && a.effect.target.closest && a.effect.target.closest(".win,.start-m")) ? setTimeout(() => still(fn), 500) : idle(fn, 60));
const idle = (fn, ms) => setTimeout(() => (window.requestIdleCallback || ((f) => setTimeout(f, 50)))(fn, { timeout: 2000 }), ms);

layout({ all: true });
const first = $(".win[data-route]:not([hidden])", wins);
if (first) root.classList.add("has-win");
addEventListener("resize", () => { clearTimeout(sizeT); sizeT = setTimeout(() => layout(), 100); });
/* the ground is painted in a task of its own, so the page answers sooner */
setTimeout(() => {
  /* a quick coarse ground first, the sharp one right after it */
  paintGround(1); if (devicePixelRatio > 1.2) ground1.then(() => idle(() => paintGround(2), 200)); root.classList.add("laid");
  const pics = [...world.querySelectorAll("img.spr, .prop")].filter((i) => { const r = i.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 && r.width; });
  Promise.race([Promise.all([...pics.map((i) => i.decode().catch(() => {})), Promise.race([ground1, new Promise((r) => setTimeout(r, 700))])]), new Promise((r) => setTimeout(r, 4000))]).then(() => {
    root.classList.add("ready");
    idle(() => { load("chat"); load("pets"); if (store("gzowoAvatarOff") !== "1") load("jurek"); }, 250);
    idle(() => load("billboard"), 900);
    idle(visit, 2500); idle(() => data(), 1500);
    idle(() => still(() => wallMod().then(() => still(() => !painting && mural.warm())).catch(() => {})), 7000);
    if (location.hash === "#guestbook") run("book");
  });
});
wallEl.addEventListener("pointerenter", () => wallMod().catch(() => {}), { once: true });
