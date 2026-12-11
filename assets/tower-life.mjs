/* The Tower life: the real sun over Gzowo (night lights windows and lamps), the season (snow caps, a frozen Narew, flowers, leaves),
   drones, gulls and jumping fish, banners on the blimps and the plane, a daily parachute crate, the radio and the postcard camera.
   Everything is drawn once and moved by CSS or WAAPI; the clock ticks once a minute. */

import { sky } from "/assets/night.mjs";
import { SEASON, FROZEN } from "/assets/season.mjs";
import * as V from "/assets/views.mjs";

const R = (a, b) => a + Math.random() * (b - a);
const NOSNOW = /^(launch|scaf-|control|mast|dish|antenna|windsock|lamp|rail|fence)/;
const LIT = ["arcade", "lab", "workshop", "control", "factory", "wtower", "lamp", "lamp-b", "reviews"];
const BARE = /^(walker|jogger|runner|girl|boy|kid|man-|sit-|wave-|binoc|tourist|fixer|worker|sci-|bot-|fisher|duck|fish|gull|dog|kayak|cloud|blimp|news|plane|heli|birds|drone|rocket|chute|sun|moon|reeds)/;
const TRACKS = [
  ["Juhani Junkala", "Stage 1", "/assets/radio/stage1.mp3"],
  ["Juhani Junkala", "Stage 2", "/assets/radio/stage2.mp3"],
  ["Juhani Junkala", "Stage Select", "/assets/radio/select.mp3"],
  ["Juhani Junkala", "Boss Fight", "/assets/radio/boss.mp3"],
];
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Warsaw" });
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

function load(im) { return im.complete && im.naturalWidth ? Promise.resolve(im) : new Promise((res) => { im.addEventListener("load", () => res(im), { once: true }); im.addEventListener("error", () => res(null), { once: true }); }); }
const nameOf = (im) => (im.src.match(/\/tower\/([a-z0-9-]+)\.webp/) || [])[1] || "";

function pixels(im) {
  const cv = document.createElement("canvas"), w = (cv.width = im.naturalWidth), h = (cv.height = im.naturalHeight), c = cv.getContext("2d", { willReadFrequently: true });
  c.drawImage(im, 0, 0);
  return { cv, c, w, h, d: c.getImageData(0, 0, w, h) };
}
function overlayFor(im, cv, cls) {
  const o = document.createElement("canvas");
  o.width = cv.width; o.height = cv.height;
  o.getContext("2d").drawImage(cv, 0, 0);
  o.className = cls;
  ["left", "top", "width", "height", "transform"].forEach((k) => (o.style[k] = im.style[k]));
  return o;
}

function litMask(im) {
  const { cv, c, d } = pixels(im), px = d.data;
  let n = 0;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], g = px[i + 1], b = px[i + 2], a = px[i + 3];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510, dl = mx - mn;
    let h = 0;
    if (dl) h = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4;
    h = (h * 60 + 360) % 360;
    const glass = a > 200 && h >= 180 && h <= 225 && dl >= 50 && l >= 0.5 && l <= 0.95;
    const lamp = a > 200 && h >= 35 && h <= 62 && dl >= 110 && l >= 0.55;
    const neon = a > 200 && (h >= 280 || h <= 15) && dl >= 140 && l >= 0.45;
    if (glass) { px[i] = 255; px[i + 1] = 214 - Math.round((0.95 - l) * 90); px[i + 2] = 118; px[i + 3] = 235; n++; }
    else if (lamp || neon) { px[i] = Math.min(255, r + 40); px[i + 1] = Math.min(255, g + 40); px[i + 2] = Math.min(255, b + 40); px[i + 3] = 255; n++; }
    else px[i + 3] = 0;
  }
  if (n < 6) return null;
  c.putImageData(d, 0, 0);
  return cv;
}

function snowCap(im) {
  const { cv, c, w, h, d } = pixels(im), px = d.data, out = c.createImageData(w, h), o = out.data, A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : px[(y * w + x) * 4 + 3]);
  const t = Math.max(2, Math.round(h / 45));
  let n = 0;
  const tops = [];
  for (let x = 0; x < w; x++) { let y = 0; while (y < h && A(x, y) < 160) y++; tops.push(y < h ? y : -1); }
  const run = Math.max(6, Math.round(w / 40));
  for (let x = 0; x < w; ) {
    if (tops[x] < 0) { x++; continue; }
    let b = x;
    while (b + 1 < w && tops[b + 1] >= 0 && Math.abs(tops[b + 1] - tops[b]) <= 2) b++;
    if (b - x + 1 >= run) for (let q = x; q <= b; q++) {
      const y = tops[q], deep = t + ((q * 7) % 3 === 0 ? 1 : 0);
      for (let k = 0; k < deep; k++) {
        if (A(q, y + k) < 160) break;
        const i = ((y + k) * w + q) * 4, sh = k === deep - 1 ? 214 : 248;
        o[i] = sh; o[i + 1] = Math.min(255, sh + 3); o[i + 2] = 255; o[i + 3] = 255;
        n++;
      }
    }
    x = b + 1;
  }
  if (n < 8) return null;
  c.putImageData(out, 0, 0);
  return cv;
}

export function createTowerLife(T) {
  const { root, air, mid, back, low, front, far, farLit, calm, SW } = T;
  const html = document.documentElement;
  let paused = false, was = null;

  const lights = document.createElement("div");
  lights.className = "tw-lit tw-near-lit";
  T.front.after(lights);

  function tick() {
    const s = sky();
    html.style.setProperty("--nt", s.nt.toFixed(3));
    html.style.setProperty("--warm", s.warm.toFixed(3));
    html.classList.toggle("tw-dark", s.nt > 0.04);
    window.gzNight = { night: s.night, nt: s.nt };
    if (was !== null && was !== s.night) dispatchEvent(new CustomEvent("gz:night", { detail: { night: s.night } }));
    was = s.night;
    sun.style.translate = `0 ${Math.round(-Math.max(-12, Math.min(40, s.alt)) * 9)}px`;
    sun.hidden = s.alt < -3;
    moon.hidden = s.nt < 0.35;
  }
  const sun = T.sprite("sun", 46, 46, {}), moon = T.sprite("moon", 52, 52, {});
  sun.classList.add("tw-sun"); moon.classList.add("tw-moon");
  Object.assign(sun.style, { left: "1460px", top: "-1000px" });
  Object.assign(moon.style, { left: "300px", top: "-1380px" });
  T.stars.after(sun, moon);

  async function lightUp() {
    const list = [...far.querySelectorAll("img.tw-s"), ...back.querySelectorAll("img.tw-s"), ...mid.querySelectorAll("img.tw-s")].filter((im) => LIT.includes(nameOf(im)));
    for (const im of list) {
      if (!(await load(im))) continue;
      const m = litMask(im);
      if (!m) continue;
      (far.contains(im) ? farLit : lights).append(overlayFor(im, m, "tw-glow"));
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  async function season() {
    if (SEASON === "winter") {
      T.river.classList.add("is-ice");
      const list = [...back.querySelectorAll("img.tw-s"), ...mid.querySelectorAll("img.tw-s"), ...low.querySelectorAll("img.tw-s"), ...front.querySelectorAll("img.tw-s")].filter((im) => !BARE.test(nameOf(im)) && !NOSNOW.test(nameOf(im)));
      for (const im of list) {
        if (!(await load(im))) continue;
        const m = snowCap(im);
        if (m) im.after(overlayFor(im, m, "tw-snow"));
        await new Promise((r) => setTimeout(r, 0));
      }
      groundBand("#f4f8ff", "#d6e2f2", 0.9);
    } else if (SEASON === "spring" || SEASON === "summer") groundBand(null, null, SEASON === "spring" ? 1 : 0.35);
    else leaves();
  }
  function groundBand(top, edge, flowers) {
    const k = 2, x0 = -2000, w = Math.ceil((SW + 4000) / k), h = 14, cv = document.createElement("canvas"), c = cv.getContext("2d");
    cv.width = w; cv.height = h;
    cv.className = "tw-band";
    Object.assign(cv.style, { left: x0 + "px", top: "-8px", width: w * k + "px", height: h * k + "px" });
    const cols = ["#ffffff", "#ffe14d", "#ffb3d6", "#d7b8ff", "#ffffff"];
    for (let x = 0; x < w; x++) {
      if (top) {
        const d = 3 + ((x * 13) % 7 === 0 ? 1 : 0) + ((x * 5) % 11 === 0 ? -1 : 0);
        c.fillStyle = top; c.fillRect(x, 2, 1, d);
        c.fillStyle = edge; c.fillRect(x, 2 + d, 1, 1);
        if ((x * 31) % 17 === 0) { c.fillStyle = top; c.fillRect(x, 1, 1, 1); }
      } else if (Math.random() < 0.05 * flowers) {
        c.fillStyle = "#2f7d2a"; c.fillRect(x, 4, 1, 2);
        c.fillStyle = cols[(x * 7) % cols.length]; c.fillRect(x, 3, 1, 1);
      }
    }
    T.ground.after(cv);
  }
  function leaves() {
    if (calm) return;
    const cols = ["#d97b35", "#b85a26", "#e3b82e", "#c98a2a"];
    [...far.querySelectorAll("img.tw-s"), ...mid.querySelectorAll("img.tw-s")].filter((im) => /^(trees|pines)$/.test(nameOf(im)) && !far.contains(im)).forEach((t) => {
      const x = parseFloat(t.style.left), y = parseFloat(t.style.top), w = parseFloat(t.style.width), h = parseFloat(t.style.height);
      for (let n = 0; n < 3; n++) {
        const l = document.createElement("i");
        l.className = "tw-leaf";
        Object.assign(l.style, { left: x + w * R(0.2, 0.8) + "px", top: y + h * R(0.2, 0.4) + "px", background: cols[n % 4] });
        l.animate([{ translate: "0 0", rotate: "0deg", opacity: 1 }, { translate: `${R(-30, 30)}px ${h * 0.6}px`, rotate: "300deg", opacity: 0 }], { duration: R(5000, 9000), delay: R(0, 6000), iterations: Infinity });
        mid.append(l);
      }
    });
  }

  function critters() {
    if (calm) return;
    [["drone", -360, 30, 1, 0.9], ["drone-cam", -760, 30, -1, 0.7], ["gull-a", 22, 26, 1, 1.3], ["gull-a", 40, 22, -1, 1.1]].forEach(([name, y, h, dir, sp], i) => {
      const [w0, h0] = T.SPR[name], w = (h * w0) / h0, im = T.sprite(name, w, h, {}), span = SW + 900, dur = (span / (sp * 30)) * 1000;
      Object.assign(im.style, { left: (dir > 0 ? -400 : SW + 400) + "px", top: y - h + "px" });
      if (dir < 0) im.style.scale = "-1 1";
      im.animate([{ transform: "translate(0,0)" }, { transform: `translate(${dir * span * 0.5}px,${i < 2 ? -40 : -8}px)` }, { transform: `translate(${dir * span}px,0)` }], { duration: dur, delay: -R(0, dur), iterations: Infinity });
      (i < 2 ? air : front).append(im);
    });
    if (!FROZEN) {
      const jump = () => {
        setTimeout(jump, R(7000, 15000));
        if (paused || document.hidden) return;
        const v = T.view(), x = R(Math.max(40, v.x0 + 60), Math.min(SW - 40, v.x1 - 60));
        if (v.y1 < 40) return;
        const name = Math.random() < 0.5 ? "fish-a" : "fish-b", h = 22, [w0, h0] = T.SPR[name], w = (h * w0) / h0, im = T.sprite(name, w, h, {});
        Object.assign(im.style, { left: x + "px", top: "96px" });
        const d = Math.random() < 0.5 ? 1 : -1;
        if (d < 0) im.style.scale = "-1 1";
        front.append(im);
        im.animate([{ transform: "translate(0,0) rotate(0deg)" }, { transform: `translate(${d * 22}px,-46px) rotate(${d * 40}deg)`, offset: 0.5 }, { transform: `translate(${d * 44}px,4px) rotate(${d * 110}deg)` }], { duration: 1100, easing: "ease-in-out" }).onfinish = () => { im.remove(); splash(x + d * 44 + w / 2); };
        splash(x + w / 2);
      };
      setTimeout(jump, 4000);
    }
    if (SEASON !== "winter") for (let i = 0; i < 3; i++) {
      const b = document.createElement("i");
      b.className = "tw-fly-b";
      b.style.left = 170 + i * 40 + "px"; b.style.top = -34 - i * 8 + "px";
      b.style.setProperty("--c", ["#ffffff", "#ffd84a", "#ffb3d6"][i]);
      b.animate([{ translate: "0 0" }, { translate: "18px -14px" }, { translate: "-10px -22px" }, { translate: "-20px -6px" }, { translate: "0 0" }], { duration: 7000 + i * 1300, iterations: Infinity, easing: "ease-in-out" });
      mid.append(b);
    }
    const beacon = document.createElement("i");
    beacon.className = "tw-beacon";
    const m = T.boxOf("mast-b");
    if (m) { Object.assign(beacon.style, { left: m.x + m.w / 2 - 2 + "px", top: m.y - 2 + "px" }); mid.append(beacon); }
  }
  function splash(x) {
    for (let i = 0; i < 5; i++) {
      const s = document.createElement("i");
      s.className = "tw-drop";
      Object.assign(s.style, { left: x + "px", top: "96px" });
      front.append(s);
      s.animate([{ translate: "0 0", opacity: 1 }, { translate: `${R(-14, 14)}px ${R(-18, -8)}px`, opacity: 1, offset: 0.4 }, { translate: `${R(-18, 18)}px 4px`, opacity: 0 }], { duration: 600 }).onfinish = () => s.remove();
    }
  }

  function banner(fly, text, cls, go) {
    if (!fly) return null;
    const b = document.createElement("div"), dir = +fly.dataset.dir;
    b.className = `tw-banner ${cls}${go ? " tw-s is-hot" : ""}`;
    b.innerHTML = text;
    if (go) { b.dataset.go = go; b.dataset.name = fly.querySelector("img").dataset.name || ""; }
    b.classList.add(dir > 0 ? "is-left" : "is-right");
    fly.append(b);
    return b;
  }
  async function banners() {
    const d = await T.data().catch(() => null);
    if (!d) return;
    const tag = V.esc(d.site.tagline).replace(/\. /, ".<br>");
    banner(air.querySelector('[data-fly="blimp"]'), `<b>GZOWO LABS</b><span>${tag}</span>`, "is-cream", "");
    const news = d.projects.slice(0, 3).map((p) => V.esc(p.name)).join(" • ");
    banner(air.querySelector('[data-fly="news"]'), `<b>NEWS:</b><span>${news}</span>`, "is-white", "news");
    const plane = air.querySelector('[data-fly="plane"]');
    if (plane) banner(plane, `<b>NEW: ${V.esc(d.projects[0].name)}</b>`, "is-tow", "");
  }

  function drop() {
    if (calm || store.get("gl-drop", "") === today()) return;
    setTimeout(function fall() {
      if (paused || T.mode() !== "look" || document.hidden) { setTimeout(fall, 8000); return; }
      const v = T.view(), x = Math.max(80, Math.min(SW - 80, R(v.x0 + 120, v.x1 - 120))), base = x > 640 && x < 1160 ? 40 : 8;
      if (v.y1 < -200) { setTimeout(fall, 8000); return; }
      const [cw, ch] = T.SPR.chute, h = 64, w = (h * cw) / ch, box = document.createElement("button");
      box.type = "button";
      box.className = "tw-crate";
      box.setAttribute("aria-label", "Supply crate, open it");
      box.dataset.hot = "1";
      box.innerHTML = `<img src="/assets/tower/chute.webp" alt="" draggable="false" style="width:${w}px;height:${h}px">`;
      Object.assign(box.style, { left: x - w / 2 + "px", top: base - h + "px", width: w + "px", height: h + "px" });
      T.plot.append(box);
      const top = Math.max(v.y0 - 80, base - 900) - base;
      box.animate([{ translate: `-30px ${top}px`, rotate: "-8deg" }, { translate: `20px ${top * 0.5}px`, rotate: "7deg" }, { translate: `-10px ${top * 0.15}px`, rotate: "-4deg" }, { translate: "0 0", rotate: "0deg" }], { duration: 9000, easing: "linear" })
        .onfinish = () => { box.classList.add("is-down"); };
      box.addEventListener("click", (e) => {
        e.preventDefault();
        if (!box.classList.contains("is-down") || box.classList.contains("is-open")) return;
        box.classList.add("is-open");
        store.set("gl-drop", today());
        dispatchEvent(new CustomEvent("gz:drop"));
        box.animate([{ scale: "1", opacity: 1 }, { scale: "1.3", opacity: 0 }], { duration: 500, fill: "forwards" }).onfinish = () => box.remove();
      });
    }, R(15000, 35000));
  }

  const radioEl = root.querySelector("[data-radio]");
  let audio = null, track = +store.get("gl-radio-t", 0) % TRACKS.length;
  function radioUi() {
    const on = audio && !audio.paused, [by, name] = TRACKS[track];
    radioEl.innerHTML = `<button type="button" class="tw-chip" data-radio-play aria-pressed="${on}"><span aria-hidden="true">${on ? "♪" : "▶"}</span>${on ? `Now playing: ${V.esc(name)}` : "Radio"}</button>` +
      (on ? `<button type="button" class="tw-chip tw-mute" data-radio-next aria-label="Next track" title="${V.esc(by)}, CC0">⏭</button>` : "");
  }
  function play(next) {
    if (!audio) {
      audio = new Audio();
      audio.volume = 0.45;
      audio.addEventListener("ended", () => play(true));
    }
    if (next) { track = (track + 1) % TRACKS.length; store.set("gl-radio-t", track); }
    if (next || !audio.src) audio.src = TRACKS[track][2];
    audio.play().catch(() => {});
    radioUi();
  }
  radioEl.addEventListener("click", (e) => {
    if (e.target.closest("[data-radio-next]")) { play(true); return; }
    if (!e.target.closest("[data-radio-play]")) return;
    if (audio && !audio.paused) { audio.pause(); radioUi(); } else play(false);
  });
  radioUi();

  async function postcard() {
    const S = 0.6, X0 = 0, X1 = T.HOME, Y0 = -1500, Y1 = 210, w = Math.round((X1 - X0) * S), h = Math.round((Y1 - Y0) * S) + 70;
    const cv = document.createElement("canvas"), c = cv.getContext("2d");
    cv.width = w; cv.height = h;
    c.imageSmoothingEnabled = false;
    const nt = parseFloat(getComputedStyle(html).getPropertyValue("--nt")) || 0;
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, nt > 0.5 ? "#0b1030" : "#2c4c9c"); g.addColorStop(0.55, nt > 0.5 ? "#1b2250" : "#7fb6ea"); g.addColorStop(1, nt > 0.5 ? "#2b3a7a" : "#d6ecff");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const at = (el) => { const b = el.getBoundingClientRect(), cam = T.camEl.getBoundingClientRect(), z = T.view().z; return [(b.left - cam.left) / z, (b.top - cam.top) / z, b.width / z, b.height / z]; };
    const draw = (el, dx = 0, dy = 0) => {
      if (!el || el.hidden || getComputedStyle(el).display === "none") return;
      const [x, y, ww, hh] = at(el);
      if (x + ww < X0 || x > X1 || y + hh < Y0 || y > Y1) return;
      try { c.drawImage(el, (x - X0 + dx) * S, (y - Y0 + dy) * S, ww * S, hh * S); } catch (e) {}
    };
    const farDy = -(new DOMMatrix(getComputedStyle(far).transform).f || 0);
    if (nt > 0.4) draw(T.stars);
    far.querySelectorAll("img").forEach((im) => draw(im, 0, farDy));
    air.querySelectorAll(".tw-fly img").forEach((im) => draw(im));
    back.querySelectorAll("img").forEach((im) => draw(im));
    draw(T.trim);
    draw(T.bricks);
    T.tilesEl.querySelectorAll("canvas").forEach((t) => draw(t));
    mid.querySelectorAll("img, canvas").forEach((im) => draw(im));
    draw(T.ground);
    c.fillStyle = FROZEN ? "#cfe3f2" : "#3f7fc4";
    c.fillRect(0, (60 - Y0) * S, w, (Y1 - 60) * S);
    low.querySelectorAll("img").forEach((im) => draw(im));
    T.plot.querySelectorAll("img, canvas").forEach((im) => draw(im));
    front.querySelectorAll("img").forEach((im) => draw(im));
    if (nt > 0.04) { c.fillStyle = `rgba(10,16,48,${(nt * 0.5).toFixed(2)})`; c.fillRect(0, 0, w, h - 70); lights.querySelectorAll("canvas").forEach((m) => draw(m)); }
    c.fillStyle = "#1b2250"; c.fillRect(0, h - 70, w, 70);
    c.fillStyle = "#ffffff"; c.font = "bold 26px ui-rounded, system-ui, sans-serif"; c.textBaseline = "middle";
    c.fillText("Greetings from the Tower, Gzowo", 24, h - 35);
    c.textAlign = "right"; c.font = "18px ui-rounded, system-ui, sans-serif"; c.fillStyle = "#c6cbe8";
    c.fillText("gzowo.fun  " + new Date().toLocaleDateString("en-GB"), w - 24, h - 35);
    return cv;
  }
  async function snap() {
    const flash = document.createElement("i");
    flash.className = "tw-flash";
    root.append(flash);
    flash.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 500 }).onfinish = () => flash.remove();
    const cv = await postcard();
    cv.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      T.cards.extra && window.gzDesk.open({ id: "postcard", title: "Postcard from the Tower", icon: "globe", cls: "w-postcard",
        body: `<div class="tw-post"><img src="${url}" alt="The tower with everyone's paint"><p class="acts"><a class="btn go" href="${url}" download="gzowo-tower-postcard.png">Download</a></p></div>` });
    }, "image/png");
  }
  root.addEventListener("click", (e) => { if (e.target.closest("[data-snap]")) snap(); });

  tick();
  setInterval(tick, 60000);
  lightUp();
  season();
  critters();
  banners();
  drop();
  return { pause(on) { paused = on; }, snap };
}
