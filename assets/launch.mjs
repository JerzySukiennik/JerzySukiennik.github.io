/* Gzowo Labs launch. A red button raises the alarm, the Lab door slides up and three astronauts duck out, walk to the pad, take the lift and board Starship.
   The booster lifts the ship out of sight, flies back and is caught by the tower, then the ship falls in on its belly, flips, is caught and stacked again.
   Only then does the crew come down and walk home. The camera follows the people, pulls back for the flight and returns. */

import { DB, PLOT, LOCAL, R, clamp, emit, wait, calm, store } from "/assets/util.mjs";
import { PAD } from "/assets/scene.mjs";
import { Sprite, sheet } from "/assets/sprite.mjs";

const disc = new Map();
function blob(r, col) {
  r = Math.max(1, Math.round(r)); const key = r + col; if (disc.has(key)) return disc.get(key);
  const c = document.createElement("canvas"); c.width = c.height = r * 2 + 1; const x = c.getContext("2d"); x.fillStyle = col;
  for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt((r + 0.35) ** 2 - y * y)); x.fillRect(r - w, y + r, w * 2 + 1, 1); }
  disc.set(key, c); return c;
}
const FIRE = ["#ffffff", "#f3fbff", "#fff3b8", "#ffd24a", "#ff9a2e", "#f0641e", "#8e3a2a"], SMOKE = [["#b7642f", "#ffb765", "#ffe7a8", "#7a3a1c"], ["#9a8d93", "#d8cfcf", "#fff6e6", "#6e6470"], ["#8e9ab8", "#d3dbea", "#ffffff", "#6a7596"], ["#97a6c6", "#dbe4f1", "#f7fbff", "#74829f"]];
const ease = (u) => u * u * (3 - 2 * u), out3 = (u) => 1 - (1 - u) ** 3, lerp = (a, b, u) => a + (b - a) * u;

export function create({ stage, world, desk }) {
  const pad = desk.pad, A = pad.R, html = document.documentElement;
  let g = null, busy = false, skip = false, cv = null, c = null, k = 2, oy = 0, P = [], jets = [], raf = 0, last = 0, shake = 0, sounds = {}, crew = [], cam = { x: 0, y: 0, z: 1 }, live = 0;
  const div = (cls, host = stage) => { const e = document.createElement("i"); e.className = cls; host.append(e); return e; };
  const sound = (n, vol = 0.6, loop = false) => { if (store("gzowoQuiet") === "1" || (busy && live !== run)) return null; try { const a = sounds[n] || (sounds[n] = new Audio(`/assets/sfx/${n}.mp3`)); a.volume = vol; a.loop = loop; a.currentTime = 0; a.play().catch(() => {}); return a; } catch (e) { return null; } };
  const hush = (n, ms = 600) => { const a = sounds[n]; if (!a || a.paused) return; const v = a.volume, t0 = performance.now(); (function f() { const u = (performance.now() - t0) / ms; if (u >= 1) { a.pause(); return; } a.volume = v * (1 - u); requestAnimationFrame(f); })(); };
  addEventListener("gz:quiet", () => Object.keys(sounds).forEach((n) => hush(n, 200)));
  const dead = () => live !== run; let run = 0;
  /* the launch has its own clock: a click runs it six times faster until the next big moment, and a hidden tab stops it */
  let pace = 1, calmCam = false; const beat = () => { pace = 1; skip = false; };
  const tween = (ms, f) => new Promise((res) => { let t = 0, l = performance.now(); const me = live; (function s(n) { if (me !== live || (busy && live !== run)) return res(); t += Math.min(50, n - l) * pace; l = n; const u = clamp(t / ms); f(u); u < 1 ? requestAnimationFrame(s) : res(); })(l); });
  const nap = (ms) => tween(ms, () => {});

  /* camera: the point of the plot in the middle of the screen and how close it is */
  const home = () => ({ x: g.V / 2, y: g.mode === "tall" ? scrollY + innerHeight / 2 : g.H / 2, z: 1 });
  function aim() {
    if (html.classList.contains("painting")) return;
    if (calmCam) { const h = home(); cam.x += (h.x - cam.x) * 0.08; cam.y += (h.y - cam.y) * 0.08; cam.z += (1 - cam.z) * 0.08; }
    const top = g.mode === "tall" ? scrollY : 0, hw = innerWidth / 2 / cam.z, hh = innerHeight / 2 / cam.z, x = clamp(cam.x, hw, g.V - hw), y = clamp(cam.y, hh, g.H - hh), j = shake > 0.05 ? [R(-shake, shake), R(-shake, shake)] : [0, 0];
    world.style.transformOrigin = "0 0"; world.style.transform = cam.z === 1 && g.mode === "wide" && !shake ? "" : `translate(${(innerWidth / 2 - x * cam.z + j[0]).toFixed(1)}px,${(innerHeight / 2 - y * cam.z + top + j[1]).toFixed(1)}px) scale(${cam.z.toFixed(4)})`;
  }
  const fly = (to, ms, e = ease) => { const a = { ...cam }; return tween(ms, (u) => { const q = e(u), d = typeof to === "function" ? to() : to; cam.x = lerp(a.x, d.x, q); cam.y = lerp(a.y, d.y, q); cam.z = a.z * (d.z / a.z) ** q; aim(); }); };
  const back = (ms = 1400) => fly(() => (g.mode === "tall" ? { x: g.V / 2, y: scrollY + innerHeight / 2, z: 1 } : home()), ms);

  /* particles */
  function open() {
    if (cv) return; k = 1.5; oy = g.mode === "tall" ? Math.max(0, g.pad.y - g.pad.h - innerHeight * 0.7) : 0;
    const h = (g.mode === "tall" ? g.pad.y + 120 * g.s : g.H) - oy; cv = document.createElement("canvas"); cv.className = "vfx"; cv.width = Math.ceil(g.W / k); cv.height = Math.ceil(h / k);
    cv.style.cssText = `left:0;top:${oy}px;width:${cv.width * k}px;height:${cv.height * k}px;z-index:${Math.round(g.pad.zi) + 3}`; stage.append(cv); c = cv.getContext("2d"); c.imageSmoothingEnabled = false;
  }
  const X = (x) => x / k, Y = (y) => (y - oy) / k, U = () => g.pad.s / k, ground = () => Y(g.pad.y + 2 * g.s);
  const add = (o) => { if (P.length < 1300) P.push({ a: 0, ...o }); };
  const smoke = (x, y, vx, vy, r, life, hot = 2, grow = 1.8) => add({ t: "s", x, y, vx, vy, r, r1: r * grow + 2, life, hot, n: R(0, 6.28) });
  /* a jet is tied to a nozzle: { at: () => [x, y, angle], power, wide } and always burns from the very bottom of the engines */
  function burn(j, dt) {
    const u = U(), [jx, jy, an] = j.at(), x = X(jx), y = Y(jy), dx = -Math.sin(an), dy = Math.cos(an), n = Math.round(j.power * j.wide * 26 * dt * 1.0) + 1, high = (ground() - y) / u;
    for (let i = 0; i < n; i++) { const q = Math.random() * dt, v = R(300, 560) * u * (0.55 + j.power * 0.45), o = R(-0.5, 0.5) * j.wide * u * 0.86; add({ t: "f", x: x + dy * o + dx * v * q, y: y - dx * o + dy * v * q, vx: dx * v + R(-22, 22) * u, vy: dy * v, r: R(3, 6.5) * u * (j.wide / 34), life: R(0.14, 0.4) }); }
    if (high < 230) { const m = (1 - high / 230) * j.power * (j.wide * 2 + 60) * dt * 2.2 + Math.random(); for (let i = 0; i < Math.floor(m); i++) { const d = Math.random() < 0.5 ? -1 : 1; smoke(x + d * R(4, 40) * u, ground() - R(0, 12) * u, d * R(70, 380) * u, -R(4, 70) * u, R(8, 17) * u * (0.45 + j.wide / 60), R(1.6, 4), 0, 2.4); } }
    if (high > 190 && j.trail) { const m = j.trail * j.power * dt + Math.random(); for (let i = 0; i < Math.floor(m); i++) smoke(x + dx * 150 * u + R(-8, 8) * u, y + dy * R(130, 190) * u, R(-12, 12) * u, R(6, 50) * u, R(6, 11) * u, R(2, 4.2), 1, 2); }
    if (Math.random() < j.power * 26 * dt && high < 120) add({ t: "p", x, y: Math.min(ground(), y + 30 * u), vx: R(-330, 330) * u, vy: -R(60, 300) * u, life: R(0.5, 1.2) });
  }
  function flame(j) {
    const u = U(), [jx, jy, an] = j.at(), x = X(jx), y = Y(jy), dx = -Math.sin(an), dy = Math.cos(an), len = (58 + 70 * j.power) * R(0.9, 1.1), w = j.wide * 0.5 * u;
    for (let i = 13; i >= 0; i--) { const t = i / 13, r = w * (1 - t * 0.72) * (i ? 0.94 : 0.9), b = blob(r, t < 0.2 ? "#ffffff" : t < 0.42 ? "#eaf6ff" : t < 0.62 ? "#ffe680" : t < 0.82 ? "#ffb03a" : "#f4701f"); c.globalAlpha = 0.92 - t * 0.35; c.drawImage(b, (x + dx * len * u * t - b.width / 2) | 0, (y + dy * len * u * t - b.height / 2 + r * 0.5) | 0); } c.globalAlpha = 1;
  }
  function frame(now) {
    raf = 0; if (!cv) return; const dt = Math.min(0.04, (now - last) / 1000 || 0.016), u = U(), gy = ground(); last = now; if (!document.hidden) jets.forEach((j) => burn(j, dt)); c.clearRect(0, 0, cv.width, cv.height);
    const S = [], F = [], E = [];
    P = P.filter((p) => { p.a += dt; if (p.a >= p.life) return false;
      if (p.t === "s") { const q = Math.exp(-1.5 * dt); p.vx *= q; p.vy = p.vy * q - 8 * u * dt; p.x += p.vx * dt + Math.sin(p.n + p.a * 1.4) * 3 * u * dt; p.y += p.vy * dt; S.push(p); }
      else if (p.t === "f") { p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > gy) { p.y = gy; p.vx = (Math.random() < 0.5 ? -1 : 1) * R(160, 420) * u; p.vy = -R(0, 30) * u; } F.push(p); }
      else { p.vy += 520 * u * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > gy) { p.y = gy; p.vy *= -0.35; p.vx *= 0.6; } E.push(p); } return true; });
    const size = (p) => { const t = p.a / p.life, q = Math.min(1, p.a * 1.9); return (p.r + (p.r1 - p.r) * (1 - (1 - q) ** 2)) * (t > 0.62 ? 1 - (t - 0.62) / 0.38 : 1); }, tone = (p) => SMOKE[Math.min(3, p.hot + (p.a > 0.28 ? 1 : 0) + (p.a > 0.8 ? 1 : 0))];
    for (let pass = 0; pass < 3; pass++) for (const p of S) { const r = size(p); if (r < 0.8) continue; if (!pass) { const e = blob(r + 1, tone(p)[3]); c.drawImage(e, (p.x - e.width / 2) | 0, (p.y - e.height / 2 + 1) | 0); } const q = pass === 0 ? r : pass === 1 ? r * 0.84 : r * 0.46, o = pass === 0 ? 0 : pass === 1 ? r * 0.15 : r * 0.36, b = blob(q, tone(p)[pass]); c.drawImage(b, (p.x - o - b.width / 2) | 0, (p.y - o - b.height / 2) | 0); }
    jets.forEach((j) => { const [x, y] = j.at(); [[22, 0.22]].forEach(([r, al]) => { c.globalAlpha = al * j.power * R(0.8, 1.1); const b = blob(r * u, "#ffd98a"); c.drawImage(b, (X(x) - b.width / 2) | 0, (Y(y) + 24 * u - b.height / 2) | 0); }); c.globalAlpha = 1; });
    F.sort((a, b) => b.a / b.life - a.a / a.life); for (const p of F) { const t = p.a / p.life, b = blob(p.r * (1 - t * 0.7), FIRE[Math.min(6, Math.floor(t * 7))]); c.drawImage(b, (p.x - b.width / 2) | 0, (p.y - b.height / 2) | 0); }
    jets.forEach(flame);
    for (const p of E) { const l = Math.max(1, Math.hypot(p.vx, p.vy) * 0.014); c.fillStyle = p.a / p.life < 0.5 ? "#fff3b0" : "#ff9a2e"; for (let i = 0; i < l; i++) c.fillRect((p.x - (p.vx * 0.014 * i) / l) | 0, (p.y - (p.vy * 0.014 * i) / l) | 0, 1, 1); }
    if (shake > 0.05 || jets.length) aim();
    if (P.length || jets.length) raf = requestAnimationFrame(frame); else if (!busy) { cv.remove(); cv = null; }
  }
  const go_ = () => { if (!raf && cv) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  /* crew */
  let cr = 0, cl = 0; const door = { el: null, leaf: null };
  function loop(n) { cr = 0; const dt = Math.min(0.05, (n - cl) / 1000 || 0.016) * pace; cl = n; crew.forEach((a) => { if (a.todo.length && a.todo[0](dt)) a.todo.shift(); a.sp.step(dt); }); if (crew.length) cr = requestAnimationFrame(loop); }
  const size = 0.79;
  /* walk to a point while the size (k) and the crouch (b, 0..1) change on the way; clip keeps whoever stands in a doorway inside it */
  const walk = (a, x, y, o = {}) => { let x0, y0, k0, b0; return (dt) => {
    if (x0 === undefined) { x0 = a.x; y0 = a.y; k0 = a.k; b0 = a.b; } const D = Math.hypot(x - x0, y - y0) || 1, v = (o.v || 168) * g.s * Math.max(0.55, a.k) * (1 - a.b * 0.35), d = Math.hypot(x - a.x, y - a.y), st = Math.min(d, v * dt), f = Math.abs(x - x0) > Math.abs(y - y0) * 0.6 ? (x > x0 ? "R" : "L") : y > y0 ? "F" : "B"; if (d > 0.01) { a.x += ((x - a.x) / d) * st; a.y += ((y - a.y) / d) * st; }
    const u = 1 - Math.hypot(x - a.x, y - a.y) / D; a.k = lerp(k0, o.k ?? k0, u); a.b = o.duck ? Math.sin(Math.PI * clamp(u)) ** 0.6 : lerp(b0, o.b ?? 0, Math.min(1, u * 2.4)); const L = Math.round(a.b * 3); a.sp.play((L ? "duck" : "walk") + f + (L || ""), 15); put(a, o.z, o.clip); return d <= st + 0.01; }; };
  function put(a, z, clip) { const sc = (g.person / 64) * size * a.k; if (Math.abs(sc - a.sp.k) > 0.004) a.sp.scale(sc); a.sp.at(a.x, a.y, z ?? a.y + 2);
    if (clip) { const w = a.sp.a.w * a.sp.k, h = a.sp.a.h * a.sp.k, l = a.x - a.sp.a.ax * a.sp.k, t = a.y - a.sp.a.ay * a.sp.k; a.sp.el.style.clipPath = `inset(${Math.max(0, clip.y - t)}px ${Math.max(0, l + w - clip.x - clip.w)}px ${Math.max(0, t + h - clip.y - clip.h)}px ${Math.max(0, clip.x - l)}px)`; const dark = !clip.dark ? 0 : clamp((clip.y + clip.h - a.y) / (14 * g.s)); a.sp.el.style.filter = dark > 0.02 ? `brightness(${(1 - dark * 0.8).toFixed(2)})` : ""; } else if (a.sp.el.style.clipPath) { a.sp.el.style.clipPath = a.sp.el.style.filter = ""; } }
  const done = (a) => new Promise((r) => a.todo.push(() => { r(); return true; })), stand = (a, w) => a.todo.push(() => { a.sp.play(w || "idle", w === "wave" ? 12 : 6); put(a, a.z); return true; });
  const labDoor = () => { const d = g.door; return { x: d.x, y: d.y, w: d.w, h: d.h + 3 * g.s, dark: true }; };
  function doors() { const d = g.door; if (!door.el) { door.el = div("labdoor"); door.leaf = document.createElement("b"); door.el.append(door.leaf); } door.el.style.cssText = `left:${d.x}px;top:${d.y}px;width:${d.w}px;height:${d.h}px;z-index:${Math.round(d.base) + 1};transform:${d.css || "none"}${g.places.lab.off ? ";visibility:hidden" : ""}`; }
  const slide = (up, ms = 900) => { const a = door.leaf.animate([{ transform: up ? "none" : "translateY(-101%)" }, { transform: up ? "translateY(-101%)" : "none" }], { duration: calm ? 1 : ms, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" }); return a.finished; };
  const at = (u, h) => g.pad.at(u, h), tiny = () => g.lane[g.lane.length - 1][2];

  async function outOfLab() {
    const S = await Promise.all(["a", "b", "c"].map((n) => sheet("astro-" + n))), d = g.door, cx = d.x + d.w / 2, sill = d.y + d.h, zin = Math.round(d.base) + 1;
    crew = S.map((s) => { const a = { sp: new Sprite(s, stage, "astro"), todo: [], x: cx, y: sill - 13 * g.s, k: 0.84, b: 0.4 }; a.sp.scale(1); a.sp.play("walkF", 14); a.sp.el.style.visibility = "hidden"; return a; });
    if (!cr) { cl = performance.now(); cr = requestAnimationFrame(loop); } emit("gz:crew");
    await Promise.all(crew.map(async (a, i) => {
      await nap(i * 700); a.sp.el.style.visibility = ""; const clip = labDoor(), side = (i - 1) * 6 * g.s;
      a.todo.push(walk(a, cx, sill + 1 * g.s, { k: 1, b: 1, v: 62, clip, z: zin })); a.todo.push(walk(a, cx, sill + 12 * g.s, { k: 1, b: 0.5, v: 70 }));
      g.crew.forEach(([x, y, q]) => a.todo.push(walk(a, x, y + side, { k: q })));
      const n = g.lane.length; g.lane.forEach(([x, y, q], j) => a.todo.push(walk(a, x, y + side * q * (j < n - 1 ? 1 : 0), { k: q }))); stand(a); await done(a);
    }));
  }
  async function upTower() {
    const [dx, dy] = at(PAD.door[0], PAD.door[1] - 6), z = Math.round(g.pad.zi) + 5, q = tiny();
    for (const [i, a] of crew.entries()) { a.todo.push(walk(a, dx, dy, { k: q * 0.82, b: 0.7, z, v: 120, clip: { x: dx - 14 * g.s, y: dy - 34 * g.s, w: 28 * g.s, h: 60 * g.s } })); done(a).then(() => { a.sp.el.style.visibility = "hidden"; a.in = true; }); await nap(420); }
    while (!crew.every((a) => a.in) && !dead()) await wait(40);
    const car = div("car"); const [cx, y0] = at(136, 20), [, y1] = at(136, PAD.floor + 4); car.style.cssText = `left:${cx - 8 * g.s}px;top:0;width:${16 * g.s}px;height:${20 * g.s}px;z-index:${z}`;
    fly(() => ({ x: cx, y: y0 - 60 * g.s, z: cam.z }), 600); await nap(400);
    const z0 = cam.z; await tween(1800, (u) => { const y = lerp(y0, y1, ease(u)); car.style.transform = `translateY(${y - 20 * g.s}px)`; cam.z = z0 * (1 + 0.05 * ease(u)); cam.x = lerp(cx, at(70, 0)[0], ease(clamp(u * 1.4 - 0.4))); cam.y = y; aim(); }); car.remove();
    const floor = at(0, PAD.floor)[1], rail = z;
    for (const [i, a] of crew.entries()) {
      a.x = at(106, 0)[0]; a.y = floor; a.k = q * 0.82; a.b = 0; a.sp.el.style.visibility = ""; a.in = false;
      a.todo.push(walk(a, at(36 + i * 0, 0)[0], floor, { z: rail, v: 125 }));
      done(a).then(async () => { if (i === 2 && pace === 1) { a.sp.play("wave", 12); await nap(1100); } a.todo.push(walk(a, at(PAD.room + 2, 0)[0], floor, { b: 1, z: rail, v: 70, clip: { x: at(PAD.room + 1, 0)[0], y: floor - 60 * g.s, w: 200 * g.s, h: 80 * g.s } })); await done(a); a.sp.el.style.visibility = "hidden"; a.in = true; });
      await nap(480);
    }
    while (!crew.every((a) => a.in) && !dead()) await wait(40);
  }
  async function comeHome() {
    A.crew = 1; pad.draw(); await nap(1500); const q = tiny(), z = Math.round(g.pad.zi) + 5, floor = at(0, PAD.floor)[1];
    back(1400); html.classList.remove("flying"); await nap(400);
    await Promise.all(crew.map(async (a, i) => { await nap((2 - i) * 620); a.x = at(PAD.room + 2, 0)[0]; a.y = floor; a.k = q * 0.82; a.b = 1; a.sp.el.style.visibility = ""; a.todo.push(walk(a, at(106, 0)[0], floor, { b: 0, z, v: 125, clip: { x: at(PAD.room + 1, 0)[0], y: floor - 60 * g.s, w: 84 * g.s, h: 80 * g.s } })); await done(a); a.sp.el.style.visibility = "hidden"; }));
    const car = div("car"), [cx, y0] = at(136, 20), [, y1] = at(136, PAD.floor + 4); car.style.cssText = `left:${cx - 8 * g.s}px;top:0;width:${16 * g.s}px;height:${20 * g.s}px;z-index:${z}`;
    await tween(2000, (u) => { const y = lerp(y1, y0, ease(u)); car.style.transform = `translateY(${y - 20 * g.s}px)`; }); car.remove();
    const [dx, dy] = at(PAD.door[0], PAD.door[1] - 6), d = g.door, cxx = d.x + d.w / 2, sill = d.y + d.h, lane = [...g.lane].reverse(), path = [...g.crew].reverse(); slide(true);
    const lead = crew[0]; let follow = false; (function f() { if (!follow || !busy) return; cam.x += (lead.x - cam.x) * 0.06; cam.y += (lead.y - 30 * g.s - cam.y) * 0.06; cam.z += (Math.min(g.mode === "tall" ? 1.6 : 2.3, 1.55 / Math.sqrt(lead.k)) - cam.z) * 0.04; aim(); requestAnimationFrame(f); })();
    await Promise.all(crew.map(async (a, i) => { await nap(i * 700); a.x = dx; a.y = dy; a.k = q * 0.82; a.b = 0.7; a.sp.el.style.visibility = ""; lane.forEach(([x, y, s]) => a.todo.push(walk(a, x, y, { k: s }))); path.forEach(([x, y, s]) => a.todo.push(walk(a, x, y, { k: s }))); a.todo.push(walk(a, cxx, sill + 12 * g.s, { k: 1, b: 0.4 })); a.todo.push(walk(a, cxx, sill, { b: 1, v: 70 })); a.todo.push(walk(a, cxx, sill - 13 * g.s, { k: 0.84, b: 0.6, v: 62, clip: labDoor(), z: Math.round(d.base) + 1 })); await done(a); a.sp.el.style.visibility = "hidden"; }));
    follow = false; slide(false); crew.forEach((a) => a.sp.remove()); crew = [];
  }

  /* flight */
  const nozzle = (which) => () => { const s = g.pad.s, b = which === "booster", h = PAD.seat + (b ? A.booster : PAD.booster - PAD.dock + A.ship) + (b ? 3 : 4), an = ((b ? A.bt : A.st) * Math.PI) / 180, sx = b ? A.bx : A.sx; return [g.pad.x + (PAD.cx + sx) * s, g.pad.y - h * s, an]; };
  const set = (o) => { Object.assign(A, o); pad.draw(); };
  async function flight() {
    const tall = g.mode === "tall", look = (u, h, z) => ({ x: at(u, 0)[0], y: at(0, h)[1], z }), top = (tall ? 1 : g.pad.y / g.s / 520) * 560 + 420;
    set({ crew: 0 }); await nap(900); fly(look(30, tall ? 190 : 150, tall ? 1.25 : 1.7), 1700); open(); go_();
    const vent = setInterval(() => { const [x, y] = at(PAD.cx, 60); for (const d of [-1, 1]) smoke(X(x + d * 22 * g.s), Y(y), d * R(40, 110) * U(), R(-6, 16) * U(), 4 * U(), R(0.7, 1.4), 2, 2.2); const [vx, vy] = at(PAD.cx + 20, 330 + R(-60, 60)); smoke(X(vx), Y(vy), R(20, 60) * U(), R(4, 20) * U(), 2.4 * U(), R(0.6, 1.2), 3, 2); go_(); }, 80);
    set({ open: 1 }); const n = div("count", document.body); for (const q of [3, 2, 1]) { n.textContent = q; n.getAnimations().forEach((a) => a.cancel()); n.animate([{ transform: "translate(-50%,-50%) scale(1.7)", opacity: 0 }, { transform: "translate(-50%,-50%)", opacity: 1, offset: 0.22 }, { transform: "translate(-50%,-50%)", opacity: 1, offset: 0.75 }, { transform: "translate(-50%,-50%) scale(.8)", opacity: 0 }], { duration: 950, fill: "forwards", easing: "cubic-bezier(.2,.8,.2,1)" }); sound("tick", 0.6); await nap(980); } n.remove(); clearInterval(vent);
    sound("launch", 0.95); const J = { at: nozzle("booster"), power: 0.3, wide: 33, trail: 34 }; jets = [J]; go_();
    const fl = div("flash"), [fx, fy] = at(PAD.cx, 0); fl.style.cssText = `left:${fx - 130 * g.s}px;top:${fy - 50 * g.s}px;width:${260 * g.s}px;height:${80 * g.s}px;z-index:${Math.round(g.pad.zi) + 4}`; fl.animate([{ opacity: 0.6 }, { opacity: 0.6, offset: 0.5 }, { opacity: 0 }], { duration: 160, easing: "steps(2)" }).finished.then(() => fl.remove());
    await tween(1700, (u) => { J.power = 0.3 + 0.7 * u; shake = (0.8 + 3.4 * u) * g.s; }); emit("gz:liftoff"); beat();
    const c0 = { ...cam }, wide = tall ? null : home();
    await tween(6400, (u) => { const h = top * (0.16 * u + 0.84 * u ** 3.1); set({ booster: h, ship: h }); shake = 3.6 * g.s * clamp(1 - u * 1.2); if (tall) { const y = clamp(at(0, 300 + h)[1], innerHeight / 2, g.H); cam.y = lerp(c0.y, y, ease(clamp(u * 2))); cam.z = lerp(c0.z, 1, ease(clamp(u * 1.6))); cam.x = lerp(c0.x, g.V / 2, ease(clamp(u * 1.6))); if (u > 0.2) scrollTo(0, Math.max(0, cam.y - innerHeight / 2)); } else { const q = ease(clamp(u * 1.5)); cam.x = lerp(c0.x, wide.x, q); cam.y = lerp(c0.y, wide.y, q); cam.z = lerp(c0.z, 1, q); } aim(); });
    jets = []; shake = 0; hush("launch", 1800); await nap(1200);

    /* the booster comes back on three engines, slides in from the left and hangs in the arms */
    if (tall) { scrollTo({ top: g.pad.y - g.pad.h - 120 * g.s, behavior: "smooth" }); await nap(700); cam = home(); aim(); } else fly(look(60, 300, 1.35), 1400);
    sound("boom", 0.5); await nap(400); sound("landing", 0.75);
    const hang = PAD.arms - PAD.catchBooster - PAD.seat + 34; set({ arms: PAD.arms + 34, open: 1, booster: top, bx: -150, bt: 7 });
    const B = { at: nozzle("booster"), power: 0.5, wide: 16, trail: 0 }; let lit = false;
    const bring = async (key, kx, kt, from, to, jet, ms) => tween(ms, (u) => { const q = 1 - (1 - u) ** 2.5, s = ease(clamp(u * 1.18 - 0.12)); set({ [key]: lerp(from.h, to + 26 * (1 - ease(clamp(u * 3 - 2))), q), [kx]: lerp(from.x, 0, s) + Math.sin(u * 9) * 3 * (1 - u), [kt]: lerp(from.t, 0, ease(clamp(u * 1.25))) + Math.sin(u * 13) * 1.6 * (1 - u) }); if (u > 0.12 && !lit) { lit = true; jets = [jet]; go_(); } jet.power = 0.42 + 0.4 * Math.sin(Math.PI * Math.min(1, u * 1.1)); shake = u > 0.6 ? 1.3 * g.s * (u - 0.6) : 0; if (u > 0.74) set({ open: 1 - ease((u - 0.74) / 0.26) }); });
    await bring("booster", "bx", "bt", { h: top, x: -150, t: 7 }, hang, B, 5000); sound("clank", 0.8); emit("gz:caught"); beat(); await tween(420, (u) => { B.power = 0.3 * (1 - u); set({ booster: hang - Math.sin(u * Math.PI) * 3 }); }); jets = []; shake = 0; hush("landing", 900); await nap(900);
    await tween(1600, (u) => { const q = ease(u); set({ booster: hang * (1 - q), arms: lerp(PAD.arms + 34, PAD.arms + 34 - hang, q) }); }); sound("clank", 0.5); await nap(300);
    const low = A.arms; await tween(600, (u) => set({ open: ease(u) })); const shipBase = PAD.seat + PAD.booster - PAD.dock, catchH = 46, armH = shipBase + PAD.catchShip + catchH - 12; await tween(1000, (u) => set({ arms: lerp(low, armH, ease(u)) })); await nap(700);

    /* the ship falls flat on its belly, lights up, swings upright and is set on top */
    sound("boom", 0.35); const peak = top - 60; set({ ship: peak, sx: -235, st: 84 });
    await tween(3000, (u) => set({ ship: lerp(peak, 330, u ** 0.9 * 0.97), sx: lerp(-235, -120, u), st: 84 + Math.sin(u * 8) * 3 })); const h1 = A.ship, x1 = A.sx; sound("landing", 0.8);
    const T = { at: nozzle("ship"), power: 0.9, wide: 22, trail: 0 }; jets = [T]; go_(); shake = 0.8 * g.s;
    await tween(1500, (u) => { const q = ease(u); set({ st: 84 * (1 - q) - Math.sin(q * Math.PI) * 9, ship: lerp(h1, 190, out3(u)), sx: lerp(x1, -26, ease(u)) }); T.power = 0.9 - 0.3 * u; });
    const h2 = A.ship, x2 = A.sx; await tween(3000, (u) => { const q = 1 - (1 - u) ** 2; set({ ship: lerp(h2, catchH, q), sx: lerp(x2, 0, ease(clamp(u * 1.2))), st: Math.sin(u * 10) * 1.2 * (1 - u) }); T.power = 0.6 - 0.15 * u; if (u > 0.66) set({ open: 1 - ease((u - 0.66) / 0.34) }); });
    sound("clank", 0.8); await tween(380, (u) => { T.power = 0.4 * (1 - u); set({ ship: catchH - Math.sin(u * Math.PI) * 3 }); }); jets = []; shake = 0; hush("landing", 900); aim(); await nap(800);
    const a0 = A.arms; await tween(1600, (u) => { const q = ease(u); set({ ship: catchH * (1 - q), arms: a0 - catchH * q }); }); sound("clank", 0.55); emit("gz:landed"); beat(); if (!tall) fly(home(), 1600); await nap(300); const a1 = A.arms; await tween(1000, (u) => set({ open: ease(u) })); await tween(1200, (u) => set({ arms: lerp(a1, PAD.arms, ease(u)) })); pad.reset(); set({ crew: 0 });
  }

  async function go() {
    if (busy) { pace = 6; skip = true; return; }
    emit("gz:wish"); busy = true; calmCam = false; beat(); run = ++live; const lab = stage.querySelector('[data-place="lab"]'); html.classList.add("flying"); sound("button", 0.8); cam = home();
    if (!LOCAL) fetch(DB + "/" + PLOT + ".json", { method: "PATCH", body: JSON.stringify({ launches: { ".sv": { increment: 1 } } }) }).catch(() => {});
    try {
      if (g.pad.off) { await wait(600); return; }
      if (calm) { pad.box.animate([{ opacity: 1 }, { opacity: 0 }, { opacity: 1 }], 2400); await wait(2400); return; }
      /* without the Lab there is nobody to walk out, so the ship flies alone */
      if (g.places.lab.off) { sound("siren", 0.4, true); if (g.mode === "tall") { scrollTo({ top: g.pad.y - g.pad.h - 120 * g.s, behavior: "smooth" }); await wait(700); cam = home(); } await wait(1600); hush("siren", 1600); await flight(); if (!dead()) await back(1500); return; }
      await nap(350); lab.classList.add("alarm"); sound("siren", 0.4, true); const L = g.door, tall = g.mode === "tall";
      if (tall) { scrollTo({ top: g.places.lab.y - 120, behavior: "smooth" }); await nap(700); cam = home(); }
      fly({ x: L.x + L.w, y: L.y + L.h * 0.4, z: tall ? 1.45 : 1.9 }, 1300); await nap(700); slide(true, 900); await nap(500);
      const walkers = outOfLab(); let follow = true; await nap(1600);
      (function f() { if (!follow || !busy || dead()) return; const a = crew[1] || crew[0]; if (a) { cam.x += (a.x + 30 * g.s - cam.x) * 0.05; cam.y += (a.y - 40 * g.s * a.k - cam.y) * 0.05; cam.z += (Math.min(tall ? 1.7 : 2.6, (tall ? 1.35 : 1.7) / Math.sqrt(a.k)) - cam.z) * 0.035; aim(); } requestAnimationFrame(f); })();
      setTimeout(() => { hush("siren", 1600); lab.classList.remove("alarm"); slide(false); }, 6200);
      await walkers; follow = false; await wait(40); if (dead()) return; await upTower(); if (dead()) return; beat(); await nap(400);
      await flight(); if (dead()) return; await comeHome();
    } finally {
      jets = []; shake = 0; lab.classList.remove("alarm"); hush("siren", 200); crew.forEach((a) => a.sp.remove()); crew = []; stage.querySelectorAll(".car").forEach((e) => e.remove()); pad.reset(); const T = world.style.transform; world.style.transform = ""; if (T && !calm) world.animate([{ transform: T }, { transform: "none" }], { duration: 500, easing: "cubic-bezier(.3,0,.2,1)" }); html.classList.remove("flying"); busy = false; calmCam = false; go_(); if (!P.length && cv) { cv.remove(); cv = null; }
    }
  }
  /* a click while the camera is close jumps ahead to the next part */
  document.addEventListener("click", (e) => { if (!busy || !html.classList.contains("flying") || !e.isTrusted || e.target.closest(".win,.menu-b,#start-menu")) return; e.preventDefault(); e.stopPropagation(); pace = 6; skip = true; }, true);
  /* Escape ends it, a window sends the camera back to the whole plot, and the phone cannot be scrolled away from it */
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && busy && !document.querySelector(".win:not([hidden]):not(.is-out)")) live++; });
  addEventListener("gz:open", () => { if (busy) calmCam = true; });
  addEventListener("scroll", () => { if (busy) aim(); }, { passive: true });
  const held = new Set(); document.addEventListener("visibilitychange", () => { if (document.hidden) Object.values(sounds).forEach((a) => { if (!a.paused) { a.pause(); held.add(a); } }); else { held.forEach((a) => a.play().catch(() => {})); held.clear(); } });
  return { go, layout(geo) { live++; g = geo; P = []; jets = []; shake = 0; if (cv) { cv.remove(); cv = null; } world.style.transform = ""; doors(); } };
}
