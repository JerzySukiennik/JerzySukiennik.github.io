/* Gzowo Labs pets: the animals of Gzowo walk the plot. Beethoven the deaf white cat naps by the wall and comes running when a fish is caught,
   Dropsik follows Jurek around, Kropka guards the launch pad and the goat grazes by the wall. Click one to pet it.
   Modelled in 3D, baked to pixels and moved with plain CSS transitions, so nothing runs every frame. */

import { pix } from "/assets/life.mjs";
import { Sprite, sheet } from "/assets/sprite.mjs";

const HEART = pix([[".KK.KK.", "KRRKRRK", "KRRRRRK", "KRRRRRK", ".KRRRK.", "..KRK..", "...K..."]], { K: "#2a1418", R: "#f0506e" });
const ZED = pix([["KKKK...", "..K....", ".K..KKK", "KKKK.K.", "....KKK"]], { K: "#e8eeff" });
const BANG = pix([["..KKK..", "..KYK..", "..KYK..", "..KYK..", "..KKK..", "..KYK..", "..KKK.."]], { K: "#2a2020", Y: "#ffd84a" });
const PETS = [
  { key: "cat", name: "Beethoven", about: "Beethoven, the deaf white cat", sound: "meow", speed: 0.5, says: ["Meow.", "Mrrr.", "...", "Purr."] },
  { key: "dropsik", name: "Dropsik", about: "Dropsik, Jurek's dog", sound: "bark", speed: 1.15, says: ["Woof!", "Hau hau!", "*wags tail*"] },
  { key: "kropka", name: "Kropka", about: "Kropka, the hangar guard dog", sound: "woof", speed: 0.9, says: ["Wuf!", "Grr. Just kidding.", "*guards the hangar*"] },
  { key: "goat", name: "Koza", about: "The goat from the Narew", sound: "baa", speed: 0.4, says: ["Meee!", "Mee.", "*chews*"] },
];
const R = (a, b) => a + Math.random() * (b - a);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function create({ stage: world }) {
  let g = null, k = 2, night = false, heard = false, followT = 0;
  const sounds = {};
  const list = PETS.map((def) => {
        const el = document.createElement("button");
    el.type = "button";
    el.className = "pet pet-" + def.key;
    el.setAttribute("aria-label", def.about + ", pet it");
    el.innerHTML = `<i class="pet-e"></i>`;
    const P = { ...def, el, w: 50, h: 44, x: 0, y: 0, dir: 1, mode: "idle", t: 0, zone: null, home: null, busy: false, bub: null, sp: null };
    sheet(def.key).then((S) => { P.sp = new Sprite(S, el, "beast"); P.w = S.a.walk.w; P.h = S.a.walk.h - 3; if (g) { fit(P); place(P); pose(P, P.mode); } });
    world.append(el);
    return P;
  });
  const byKey = Object.fromEntries(list.map((P) => [P.key, P]));
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.hidden = true;
  world.append(tag);

  function fit(P) { Object.assign(P.el.style, { width: P.w * k + "px", height: (P.h + 3) * k + "px" }); P.el.style.setProperty("--k", k * 1.7); if (P.sp) P.sp.scale(k); }
  setInterval(() => { if (document.hidden || document.documentElement.classList.contains("painting")) return; list.forEach((P) => P.sp && P.sp.step(0.09)); }, 90);
  function place(P) {
    P.el.style.transform = `translate(${Math.round(P.x - (P.w * k) / 2)}px,${Math.round(P.y - P.h * k)}px)`;
    P.el.style.zIndex = Math.round(P.y);
  }
  function pose(P, mode) {
    P.mode = mode;
    P.el.dataset.pose = mode;
    if (P.sp) P.sp.play(mode, { walk: 11, idle: 6, sit: 5, sleep: 4 }[mode]);
    P.el.classList.toggle("is-left", P.dir < 0);
  }
  function emote(P, art, ms = 1500) {
    const e = P.el.querySelector(".pet-e");
    e.style.setProperty("--e", art);
    e.classList.remove("on");
    void e.offsetWidth;
    e.classList.add("on");
    clearTimeout(P.et);
    if (ms) P.et = setTimeout(() => e.classList.remove("on"), ms);
  }
  function say(P, line, ms = 2000) {
    if (!P.bub) {
      P.bub = document.createElement("div");
      P.bub.className = "say";
      P.bub.setAttribute("aria-hidden", "true");
            world.append(P.bub);
    }
    P.bub.textContent = line;
    P.bub.classList.remove("on");
    void P.bub.offsetWidth;
    P.bub.classList.add("on");
    const bw = P.bub.offsetWidth || 90, bh = P.bub.offsetHeight || 28, right = P.x - 14 + bw > g.W - 4;
    P.bub.dataset.side = right ? "l" : "r";
    P.bub.style.transform = `translate(${Math.round(right ? Math.max(4, P.x + 14 - bw) : Math.max(4, P.x - 14))}px,${Math.round(P.y - P.h * k - bh - 2)}px)`;
    clearTimeout(P.bt);
    P.bt = setTimeout(() => P.bub.classList.remove("on"), ms);
  }
  function voice(P) {
    if (!heard) return;
    try {
      const a = sounds[P.sound] || (sounds[P.sound] = new Audio(`/assets/sfx/pets/${P.sound}.mp3`));
      a.volume = 0.5;
      a.currentTime = 0;
      a.play().catch(() => {});
    } catch (e) {}
  }

  function go(P, x, y, then, fast = 1) {
    clearTimeout(P.t);
    const d = Math.hypot(x - P.x, y - P.y), T = Math.max(0.05, d / (g.speed * P.speed * fast));
    if (Math.abs(x - P.x) > 1) P.dir = x > P.x ? 1 : -1;
    P.el.style.transitionDuration = (calm ? 0 : T) + "s";
    pose(P, "walk");
    P.x = x; P.y = y;
    place(P);
    P.t = setTimeout(() => { pose(P, "idle"); if (then) then(); }, (calm ? 0.05 : T) * 1000 + 40);
  }
  function route(P, pts, then, fast = 1) {
    const [p, ...rest] = pts;
    if (!p) { if (then) then(); return; }
    go(P, p[0], p[1], () => route(P, rest, then, fast), fast);
  }
  const spot = (z) => [R(z.x0, z.x1), R(z.y0, z.y1)];

  function idle(P) {
    clearTimeout(P.t);
    if (!g || P.busy) return;
    if (night) {
      if (Math.hypot(P.home[0] - P.x, P.home[1] - P.y) > 4) { go(P, P.home[0], P.home[1], () => idle(P)); return; }
      pose(P, "sleep");
      emote(P, ZED, 0);
      P.t = setTimeout(() => idle(P), 30000);
      return;
    }
    P.el.querySelector(".pet-e").classList.remove("on");
    if (P.key === "dropsik" && follow(P)) return;
    const roll = Math.random();
    if (roll < 0.5) { const [x, y] = spot(P.zone); go(P, x, y, () => { pose(P, "idle"); P.t = setTimeout(() => idle(P), R(900, 3500)); }); }
    else if (roll < 0.86) { pose(P, "sit"); P.t = setTimeout(() => idle(P), R(5000, 14000)); }
    else { pose(P, "sleep"); P.t = setTimeout(() => idle(P), R(9000, 20000)); }
  }

  function follow(P) {
    const J = window.gzWho && window.gzWho();
    if (!J || !Number.isFinite(J.x)) return false;
    if (J.trip) { pose(P, "sit"); P.t = setTimeout(() => idle(P), 1500); return true; }
    const side = P.x <= J.x ? -1 : 1, tx = J.x + side * g.person * 0.75, ty = J.y + 2, d = Math.hypot(tx - P.x, ty - P.y);
    if (d > g.person * 0.45) { go(P, tx, ty, () => idle(P), d > g.person * 4 ? 2.2 : 1); return true; }
    P.dir = J.x >= P.x ? 1 : -1;
    pose(P, J.busy ? "idle" : "sit");
    P.t = setTimeout(() => idle(P), 700);
    return true;
  }

  function pet(P) {
    heard = true;
    voice(P);
    P.el.classList.remove("is-hop");
    void P.el.offsetWidth;
    P.el.classList.add("is-hop");
    if (P.mode === "sleep" && !night) pose(P, "sit");
    if (P.key === "cat" && Math.random() < 0.5) { say(P, "...", 900); setTimeout(() => { emote(P, HEART); say(P, "Oh! Purr.", 1700); }, 950); }
    else { emote(P, HEART); say(P, P.says[Math.floor(Math.random() * P.says.length)], 1800); }
    dispatchEvent(new CustomEvent("gz:pet", { detail: P.key }));
  }

  world.addEventListener("click", (e) => {
    const b = e.target.closest(".pet");
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    const P = list.find((x) => x.el === b);
    if (P) pet(P);
  });
  world.addEventListener("pointerover", (e) => {
    const b = e.target.closest && e.target.closest(".pet");
    if (!b) return;
    const P = list.find((x) => x.el === b);
    tag.textContent = P.name;
    tag.hidden = false;
    tag.style.cssText = `left:${Math.round(P.x)}px;top:${Math.round(P.y + 2)}px;z-index:${Math.round(P.y) + 1}`;
  });
  world.addEventListener("pointerout", (e) => { if (e.target.closest && e.target.closest(".pet")) tag.hidden = true; });
  addEventListener("pointerdown", () => { heard = true; }, { once: true });

  addEventListener("gz:fish", (e) => {
    const P = byKey.cat;
    if (e.detail !== "caught" || !g || P.busy || g.off.has("cat")) return;
    P.busy = true;
    const [dx, dy] = g.pier.end, top = g.pier.down[0], near = [dx - g.person * 0.55, dy];
    route(P, [[P.x, top[1]], top, near], () => {
      pose(P, "sit");
      emote(P, HEART, 2600);
      say(P, "Meow! Fish?", 2400);
      voice(P);
      P.t = setTimeout(() => route(P, [top, [P.home[0], top[1]], P.home], () => { P.busy = false; idle(P); }), 6000);
    }, 2.4);
  });

  return {
    layout(geo) {
      g = geo;
      k = Math.max(0.95, 1.36 * geo.s);
      const zone = ([x0, x1, y0, y1]) => ({ x0: g.px(x0), x1: g.px(x1), y0: g.py(y0), y1: g.py(y1) }), zones = Object.fromEntries(Object.entries(g.pets).map(([n, z]) => [n, zone(z)]));
      list.forEach((p) => {
        clearTimeout(p.t);
        p.busy = false;
        p.zone = zones[p.key];
        p.home = [(p.zone.x0 + p.zone.x1) / 2 + (p.key === "kropka" ? p.zone.x1 - p.zone.x0 : 0) * 0.3, p.zone.y1];
        p.el.style.transitionDuration = "0s"; p.el.style.visibility = g.off.has(p.key) ? "hidden" : ""; fit(p);
        [p.x, p.y] = night ? p.home : spot(p.zone);
        place(p);
        pose(p, "idle");
        p.t = setTimeout(() => idle(p), R(300, 2500));
      });
      clearInterval(followT);
      followT = setInterval(() => { const D = byKey.dropsik; if (!document.hidden && !night && !D.busy && D.mode !== "walk") idle(D); }, 2500);
    },
  };
}
