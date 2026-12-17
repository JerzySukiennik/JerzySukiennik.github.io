/* Gzowo Labs launch: the red button sounds the alarm, three astronauts walk out of the Lab, ride the lift, cross the walkway and climb in.
   Then the countdown, fire, smoke, sparks, a shaking camera and a trail up the sky. The rocket lands itself and the crew walks home. */

import { DB, PLOT, LOCAL, R, clamp, emit, wait, calm } from "/assets/util.mjs";
import { Sprite, sheet } from "/assets/sprite.mjs";

const disc = new Map();
function blob(r, col) {
  r = Math.max(1, Math.round(r));
  const key = r + col;
  if (disc.has(key)) return disc.get(key);
  const c = document.createElement("canvas"); c.width = c.height = r * 2 + 1;
  const x = c.getContext("2d"); x.fillStyle = col;
  for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt((r + 0.35) ** 2 - y * y)); x.fillRect(r - w, y + r, w * 2 + 1, 1); }
  disc.set(key, c);
  return c;
}
const FIRE = ["#ffffff", "#fff6c2", "#ffe25a", "#ffb52e", "#ff7a1a", "#d9441a", "#7a2f2a"];
const SMOKE = [["#b7642f", "#ffb765", "#ffe7a8"], ["#9a8d93", "#d8cfcf", "#fff6e6"], ["#8e9ab8", "#d3dbea", "#ffffff"], ["#97a6c6", "#dbe4f1", "#f7fbff"]];

export function create({ stage, world }) {
  let g = null, busy = false, skip = false, cv = null, c = null, k = 2, ox = 0, oy = 0, P = [], fire = null, raf = 0, last = 0, shake = 0, crew = [], plat = null, hatch = null, mount = null, count = null, sounds = {};
  const rocket = () => stage.querySelector('[data-place="rocket"]'), btn = () => stage.querySelector('[data-place="console"]');
  const sheets = () => Promise.all(["a", "b", "c"].map((n) => sheet("astro-" + n)));
  const div = (cls) => { const e = document.createElement("i"); e.className = cls; stage.append(e); return e; };
  const sound = (n, vol = 0.6, loop = false) => { try { const a = sounds[n] || (sounds[n] = new Audio(`/assets/sfx/${n}.mp3`)); a.volume = vol; a.loop = loop; a.currentTime = 0; a.play().catch(() => {}); return a; } catch (e) { return null; } };
  const hush = (n, ms = 600) => { const a = sounds[n]; if (!a) return; const v = a.volume, t0 = performance.now(); (function f() { const u = (performance.now() - t0) / ms; if (u >= 1) { a.pause(); return; } a.volume = v * (1 - u); requestAnimationFrame(f); })(); };

  /* particles */
  function open() {
    if (cv) return;
    cv = document.createElement("canvas"); cv.className = "vfx"; k = Math.max(1.5, g.k * 1.2);
    const tall = g.mode === "tall"; ox = 0; oy = tall ? Math.max(0, g.rocket.y - innerHeight) : 0;
    const w = g.W, h = (tall ? g.places.tower.base + 130 * g.s : g.H) - oy;
    cv.width = Math.ceil(w / k); cv.height = Math.ceil(h / k);
    cv.style.cssText = `left:0;top:${oy}px;width:${cv.width * k}px;height:${cv.height * k}px;z-index:${Math.round(g.places.tower.base) + 3}`;
    stage.append(cv); c = cv.getContext("2d"); c.imageSmoothingEnabled = false;
  }
  const X = (x) => (x - ox) / k, Y = (y) => (y - oy) / k, U = () => g.s / k;
  const add = (o) => { if (P.length < 1100) P.push({ a: 0, ...o }); };
  function smoke(x, y, vx, vy, r, life, hot = 2, grow = 1.6) { add({ t: "s", x, y, vx, vy, r, r1: r * grow + 2, life, hot, n: R(0, 6.28) }); }
  function burn(dt) {
    const u = U(), f = fire, ground = Y(g.places.tower.base - 4 * g.s), nx = X(f.x), ny = Y(f.y), n = Math.round(f.power * 620 * dt), high = ground - ny;
    for (let i = 0; i < n; i++) add({ t: "f", x: nx + R(-13, 13) * u, y: ny + R(0, 10) * u, vx: R(-26, 26) * u, vy: R(380, 640) * u * (0.6 + f.power * 0.4), r: R(6, 15) * u, life: R(0.2, 0.52) });
    if (high < 260 * u) { const m = Math.round((f.power * (1 - high / (260 * u)) * 120 + 6) * dt + Math.random()); for (let i = 0; i < m; i++) { const d = Math.random() < 0.5 ? -1 : 1; smoke(nx + d * R(6, 40) * u, ground - R(0, 10) * u, d * R(90, 420) * u, -R(4, 60) * u, R(9, 18) * u, R(1.8, 4.2), 0, 2.5); } }
    if (high > 250 * u) { const m = Math.round((f.down ? 16 : 40) * f.power * dt + Math.random()); for (let i = 0; i < m; i++) smoke(nx + R(-10, 10) * u, ny + R(170, 240) * u, R(-18, 18) * u, R(10, 70) * u, R(8, 13) * u, f.down ? R(0.5, 0.9) : R(2.4, 4.6), 1, 1.9); }
    if (Math.random() < f.power * 34 * dt) add({ t: "p", x: nx, y: Math.min(ground, ny + 40 * u), vx: R(-330, 330) * u, vy: -R(60, 330) * u, r: 1, life: R(0.5, 1.2) });
  }
  function frame(now) {
    raf = 0;
    if (!cv) return;
    const dt = Math.min(0.04, (now - last) / 1000 || 0.016), u = U(), ground = Y(g.places.tower.base + 4 * g.s); last = now;
    if (fire && !document.hidden) burn(dt);
    c.clearRect(0, 0, cv.width, cv.height);
    const S = [], F = [], E = [];
    P = P.filter((p) => {
      p.a += dt; if (p.a >= p.life) return false;
      if (p.t === "s") { const q = Math.exp(-1.5 * dt); p.vx *= q; p.vy = p.vy * q - 9 * u * dt; p.x += p.vx * dt + Math.sin(p.n + p.a * 1.4) * 4 * u * dt; p.y += p.vy * dt; S.push(p); }
      else if (p.t === "f") { p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > ground) { p.y = ground; p.vx = (Math.random() < 0.5 ? -1 : 1) * R(160, 420) * u; p.vy = -R(0, 30) * u; } F.push(p); }
      else { p.vy += 520 * u * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > ground) { p.y = ground; p.vy *= -0.35; p.vx *= 0.6; } E.push(p); }
      return true;
    });
    if (fire) { const f = fire, x = X(f.x), y = Y(f.y) + 26 * u; [[190, 0.1], [130, 0.14], [80, 0.2]].forEach(([r, a]) => { c.globalAlpha = a * f.power * R(0.8, 1.1); const b = blob(r * u, "#ffcf6a"); c.drawImage(b, x - b.width / 2 | 0, y - b.height / 2 | 0); }); c.globalAlpha = 1; }
    const size = (p) => { const t = p.a / p.life, grow = Math.min(1, p.a * 1.9); return (p.r + (p.r1 - p.r) * (1 - (1 - grow) ** 2)) * (t > 0.62 ? 1 - (t - 0.62) / 0.38 : 1); }, tone = (p) => SMOKE[Math.min(3, p.hot + (p.a > 0.28 ? 1 : 0) + (p.a > 0.8 ? 1 : 0))];
    for (let pass = 0; pass < 3; pass++) for (const p of S) { const r = size(p); if (r < 0.8) continue; const q = pass === 0 ? r : pass === 1 ? r * 0.84 : r * 0.46, o = pass === 0 ? 0 : pass === 1 ? r * 0.15 : r * 0.36, b = blob(q, tone(p)[pass]); c.drawImage(b, (p.x - o - b.width / 2) | 0, (p.y - o - b.height / 2) | 0); }
    F.sort((a, b) => b.a / b.life - a.a / a.life);
    for (const p of F) { const t = p.a / p.life, b = blob(p.r * (1 - t * 0.75), FIRE[Math.min(6, Math.floor(t * 7))]); c.drawImage(b, (p.x - b.width / 2) | 0, (p.y - b.height / 2) | 0); }
    for (const p of E) { const l = Math.max(1, Math.hypot(p.vx, p.vy) * 0.014); c.fillStyle = p.a / p.life < 0.5 ? "#fff3b0" : "#ff9a2e"; for (let i = 0; i < l; i++) c.fillRect((p.x - (p.vx * 0.014 * i) / l) | 0, (p.y - (p.vy * 0.014 * i) / l) | 0, 1, 1); }
    if (!document.documentElement.classList.contains("painting")) world.style.translate = shake > 0.05 ? `${R(-shake, shake).toFixed(1)}px ${R(-shake, shake).toFixed(1)}px` : "";
    if (P.length || fire) raf = requestAnimationFrame(frame); else if (!busy) shut();
  }
  function go_() { if (!raf && cv) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function shut() { if (cv) cv.remove(); cv = null; world.style.translate = ""; }
  const tween = (ms, f) => new Promise((res) => { const t0 = performance.now(), m = g; (function s(n) { if (m !== g) return res(); const u = clamp((n - t0) / ms); f(u); u < 1 ? requestAnimationFrame(s) : res(); })(t0); });
  const nap = async (ms) => { const t = performance.now(); while (performance.now() - t < ms && !skip) await wait(40); };

  /* crew */
  let crewRaf = 0, crewLast = 0;
  function crewLoop(n) { crewRaf = 0; const dt = Math.min(0.05, (n - crewLast) / 1000 || 0.016); crewLast = n; crew.forEach((a) => { if (a.todo.length && a.todo[0](dt)) a.todo.shift(); a.sp.step(dt); }); if (crew.length) crewRaf = requestAnimationFrame(crewLoop); }
  const walk = (a, x, y, v, z) => (dt) => { const dx = x - a.sp.x, dy = y - a.sp.y, d = Math.hypot(dx, dy), st = v * g.s * dt * (skip ? 6 : 1); if (d <= st) { a.sp.at(x, y, z); a.sp.play("idle", 6); return true; } a.sp.play("walk" + (Math.abs(dx) > Math.abs(dy) * 0.6 ? (dx > 0 ? "R" : "L") : dy > 0 ? "F" : "B"), Math.max(9, (v / 92) * 14)); a.sp.at(a.sp.x + (dx / d) * st, a.sp.y + (dy / d) * st, z); return false; };
  const done = (a) => new Promise((r) => a.todo.push(() => { r(); return true; }));
  const fade = (a, to) => { a.sp.el.animate([{ opacity: 1 - to }, { opacity: to }], { duration: 240, fill: "forwards" }); };
  const inLift = (i) => [g.crew.lift[0] + (i - 1) * 21 * g.s, g.crew.lift[1]];
  const behind = () => Math.round(g.places.tower.base) - 3;

  async function board() {
    const S = await sheets(), [dx, dy] = g.crew.door, way = g.crew.route, front = Math.round(g.places.lab.base) + 1;
    crew = S.map((s) => ({ sp: new Sprite(s, stage, "astro"), todo: [] }));
    crew.forEach((a, i) => { a.sp.scale(g.person / 64); a.sp.play("walkF", 14); a.sp.at(dx, dy - 5 * g.s, front); a.sp.el.style.opacity = 0; });
    if (!crewRaf) { crewLast = performance.now(); crewRaf = requestAnimationFrame(crewLoop); }
    emit("gz:crew");
    const V = 148;
    await Promise.all(crew.map(async (a, i) => {
      await nap(i * 620); fade(a, 1);
      const off = (i - 1) * 7 * g.s, [lx, ly] = inLift(i);
      a.todo.push(walk(a, dx, dy + 12 * g.s, V * 0.7, front + 2)); way.forEach(([x, y]) => a.todo.push(walk(a, x, y + off, V)));
      a.todo.push(walk(a, lx, g.places.tower.base + 8 * g.s, V)); a.todo.push(walk(a, lx, ly, V * 0.7, behind())); a.todo.push(() => { a.sp.play("idle", 6); return true; });
      await done(a);
    }));
    plat = plat || div("lift"); plat.hidden = false;
    const w = 92 * g.s, up = g.crew.floor, y0 = g.crew.lift[1];
    plat.style.cssText = `left:${g.crew.lift[0] - w / 2}px;width:${w}px;height:${7 * g.s}px;top:0;z-index:${behind()}`;
    const ride = (a, b, ms) => tween(skip ? 300 : ms, (u) => { const e = u * u * (3 - 2 * u), y = a + (b - a) * e; plat.style.transform = `translateY(${y}px)`; crew.forEach((q) => q.sp.at(q.sp.x, y, behind())); });
    await ride(y0, up, 2300);
    hatch = hatch || div("hatch"); const r = g.rocket; hatch.hidden = false;
    hatch.style.cssText = `left:${r.x + r.w * 0.635}px;top:${r.y + r.h * 0.364}px;width:${r.w * 0.215}px;height:${r.h * 0.15}px;z-index:${behind() - 1}`;
    for (const [i, a] of crew.entries()) {
      a.todo.push(walk(a, g.crew.hatch + 12 * g.s, up, V * 0.85, behind()));
      const last_ = i === 2;
      done(a).then(async () => { if (last_ && !skip) { a.sp.play("wave", 12); await nap(1700); } a.todo.push(walk(a, g.crew.hatch - 9 * g.s, up, V * 0.6, behind())); fade(a, 0); await wait(260); a.gone = true; });
      await nap(520);
    }
    while (!crew.every((a) => a.gone)) await wait(60);
    crew.forEach((a) => (a.sp.el.style.visibility = "hidden"));
    hatch.hidden = true;
    tween(1400, (u) => { plat.style.transform = `translateY(${up + (y0 - up) * u}px)`; });
    return { ride, up, y0, V };
  }

  async function home(m) {
    if (!m || !crew.length) return;
    hatch.hidden = false; await wait(300);
    crew.forEach((a, i) => { a.todo = []; a.sp.el.style.visibility = ""; a.sp.at(g.crew.hatch - 6 * g.s, m.up, behind()); });
    plat.style.transform = `translateY(${m.up}px)`;
    await Promise.all(crew.map(async (a, i) => { await wait((2 - i) * 480); fade(a, 1); a.todo.push(walk(a, inLift(i)[0], m.up, m.V, behind())); await done(a); }));
    hatch.hidden = true;
    await m.ride(m.up, m.y0, 2100);
    const back = [...g.crew.route].reverse(), [dx, dy] = g.crew.door;
    await Promise.all(crew.map(async (a, i) => { await wait(i * 380); a.todo.push(walk(a, a.sp.x, g.places.tower.base + 8 * g.s, 120)); back.forEach(([x, y]) => a.todo.push(walk(a, x, y + (i - 1) * 7 * g.s, 130))); a.todo.push(walk(a, dx, dy - 4 * g.s, 100, Math.round(g.places.lab.base) + 1)); await done(a); fade(a, 0); await wait(260); }));
    crew.forEach((a) => a.sp.remove()); crew = []; plat.hidden = true;
  }

  const look = (y, smooth = true) => { if (g.mode === "tall") scrollTo({ top: y, behavior: smooth && !calm ? "smooth" : "instant" }); };
  async function go() {
    if (busy) { skip = true; return; }
    busy = true; skip = false;
    const b = btn(), rk = rocket(), r = g.rocket, me = g, deep = () => me !== g;
    b.classList.add("pressed"); sound("button", 0.8);
    look(g.places.lab.y - 40);
    const lab = stage.querySelector('[data-place="lab"]'); lab.classList.add("alarm"); sound("alarm", 0.28, true);
    if (!LOCAL) fetch(DB + "/" + PLOT + ".json", { method: "PATCH", body: JSON.stringify({ launches: { ".sv": { increment: 1 } } }) }).catch(() => {});
    let m = null;
    try {
      if (calm) { rk.animate([{ opacity: 1 }, { opacity: 0 }, { opacity: 1 }], 2400); await wait(2400); return; }
      await nap(700);
      if (g.mode === "tall") setTimeout(() => look(g.rocket.y - 90), 2600);
      m = await board(); if (deep()) return;
      hush("alarm"); lab.classList.remove("alarm");
      open(); go_();
      count = count || div("count"); count.hidden = false;
      const u = () => U(), ny = r.y + r.h * 0.965, vent = setInterval(() => { for (const d of [-1, 1]) smoke(X(r.cx + d * 30 * g.s), Y(ny), d * R(60, 130) * u(), -R(0, 20) * u(), 5 * u(), R(0.7, 1.3), 2, 2); go_(); }, 70);
      for (const n of [3, 2, 1]) { count.textContent = n; count.style.cssText = `left:${r.cx}px;top:${Math.max(g.mode === "tall" ? r.y - 70 * g.s : 60 * g.s, r.y - 58 * g.s)}px;font-size:${96 * g.s}px`; count.getAnimations().forEach((a) => a.cancel()); count.animate([{ transform: "translate(-50%,-50%) scale(1.7)", opacity: 0 }, { transform: "translate(-50%,-50%) scale(1)", opacity: 1, offset: 0.22 }, { transform: "translate(-50%,-50%) scale(1)", opacity: 1, offset: 0.75 }, { transform: "translate(-50%,-50%) scale(.8)", opacity: 0 }], { duration: 880, fill: "forwards", easing: "cubic-bezier(.2,.8,.2,1)" }); sound("tick", 0.5); await wait(900); }
      clearInterval(vent); count.hidden = true; if (deep()) return;
      sound("launch", 0.9);
      fire = { x: r.cx, y: ny, power: 0.35 }; go_();
      const fl = div("flash"); fl.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 520, easing: "ease-out" }).finished.then(() => fl.remove());
      const set = (dy, jig = 0) => { rk.style.transform = `translate(${jig ? R(-jig, jig).toFixed(1) : 0}px,${dy.toFixed(1)}px)`; if (fire) fire.y = ny + dy; };
      await tween(1250, (q) => { fire.power = 0.35 + q * 0.65; shake = (1 + q * 4.2) * g.s; set(0, 1.4 * g.s); });
      emit("gz:liftoff");
      const top = -(r.y + r.h + 60 * g.s), from = g.mode === "tall" ? scrollY : 0;
      await tween(3400, (q) => { const e = q * q * (0.35 + 0.65 * q); set(top * e, 1.2 * g.s * (1 - q)); shake = 5 * g.s * Math.max(0, 1 - q * 1.35); if (g.mode === "tall") scrollTo(0, Math.max(0, Math.min(from, r.y + top * e - innerHeight * 0.3))); });
      fire = null; shake = 0; hush("launch", 1600);
      await wait(2400); if (deep()) return;
      look(r.y - 90); await wait(g.mode === "tall" ? 500 : 0);
      open(); sound("landing", 0.6);
      fire = { x: r.cx, y: 0, power: 0.45, down: true }; set(top); go_();
      await tween(3600, (q) => { const e = 1 - (1 - q) ** 2.4; set(top * (1 - e)); fire.power = 0.35 + 0.5 * Math.sin(Math.min(1, q * 1.1) * Math.PI * 0.5) * (q > 0.96 ? (1 - q) / 0.04 : 1); shake = q > 0.72 ? 2 * g.s * (1 - q) / 0.28 : 0; });
      fire = null; shake = 0; hush("landing", 900); rk.style.transform = ""; emit("gz:landed");
      rk.animate([{ transform: "none" }, { transform: `translateY(${3 * g.s}px)` }, { transform: "none" }], { duration: 260 });
      await wait(700);
      b.classList.remove("pressed"); await home(m);
    } finally {
      fire = null; shake = 0; rk.style.transform = ""; b.classList.remove("pressed"); lab.classList.remove("alarm"); hush("alarm", 200); crew.forEach((a) => a.sp.remove()); crew = [];
      [plat, hatch, count].forEach((e) => e && (e.hidden = true)); busy = false; go_(); if (!P.length) shut();
    }
  }
  return { go, layout(geo) { g = geo; P = []; fire = null; shut(); } };
}
