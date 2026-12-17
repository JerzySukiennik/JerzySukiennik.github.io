/* Gzowo Labs: Jurek walks the plot, talks in bubbles, reacts to what you open, fishes from the dock and paddles a kayak. */

import { Sprite, sheet } from "/assets/sprite.mjs";
import { SPRITES, spline } from "/assets/scene.mjs";
import { R, pick, clamp, emit } from "/assets/util.mjs";

const LINES = {
  tower: ["Real rockets. They really fly.", "Press the red one. You know you want to.", "Parachutes: usually."], console: ["Do not press the red button. Kidding. Press it.", "The crew is ready when you are."], workshop: ["Smells like hot plastic. In a good way.", "Layer by layer. Very patient work.", "Measure twice, print once."],
  arcade: ["Press start. I dare you.", "One more round. I swear.", "My high score is classified."], lab: ["It was trained from scratch. I was impressed.", "Small brain, big dreams.", "It learns. I wish I did."], lectern: ["Sign the book. I read every page.", "I signed it twice."], billboard: ["I cut that one on the beat.", "Popcorn is on the house."], signpost: ["Gzowo 34. Best address there is.", "Welcome to the plot."],
  think: ["What if the next one had two engines?", "I should water something.", "Is it lunch yet?", "That cloud looks like a bug report."], poke: ["Hey! Personal space!", "Boop!", "Hands off the hoodie!"], kayakGo: ["Paddle time!", "To the river!"], kayak: ["Wheee!", "I can see a fish!", "Best office in Gzowo."], back: ["That was refreshing.", "Back to work."],
  fishGo: ["Let me grab my rod.", "Fishing time!"], bite: ["Bite! Click now!", "Something is pulling! Click!"], miss: ["It got away...", "Too slow!"], caught: ["What a catch!", "Look at this one!"], boot: ["A boot? Really?"], launch: ["Go, go, go!", "Look at her fly!"], crew: ["There goes my crew!", "Suit up, it is launch day!"], landed: ["Perfect landing."], painted: ["Nice art!", "The wall looks better already."],
  "sec-games": ["Good pick! Have fun."], "sec-software": ["Science!"], "sec-printing": ["Printed with love and PLA."], "sec-rockets": ["Real launches, real smoke."], project: ["Ooh, good one.", "I made that!"], busy: ["One thing at a time!"],
};

export function create({ stage, world }) {
  let g = null, sp = null, raf = 0, last = 0, on = true, paused = false, job = null, state = "idle", until = 0, s = 0, target = 0, goal = "", bubT = 0, bw = 0, bh = 0, alive = null;
  const bub = document.createElement("div"); bub.className = "say"; bub.setAttribute("aria-hidden", "true"); stage.append(bub);
  const boats = [0, 1, 2].map((n) => { const b = document.createElement("button"); b.type = "button"; b.className = "spot sm kayak"; if (n) b.setAttribute("aria-label", (n === 1 ? "Teal" : "White") + " kayak, send Jurek out on the river"); b.innerHTML = `<img class="spr" src="/assets/map/kayak${n + 1}.webp" alt="" draggable="false">${n ? "" : '<span class="lb"><b>Kayaks</b> <em>paddle the Narew</em></span>'}`; b.addEventListener("click", () => kayak(n)); stage.append(b); return b; });
  const rims = boats.map((b, n) => { const r = document.createElement("span"); r.innerHTML = `<img src="/assets/map/kayak${n + 1}.webp" alt="">`; r.className = "rim"; r.hidden = true; stage.append(r); return r; }), SEAT = [0.458, 0.49, 0.51], BOW = [1, 1, -1], FRONT = ["", "", "polygon(0 35%,26% 56%,57% 67%,65% 70%,68% 40%,100% 30%,100% 110%,0 110%)"];
  let oar = null;
  const ready = sheet("jurek").then((S) => { sp = new Sprite(S, stage, "jurek"); oar = new Sprite(S, stage, "jurek"); oar.el.hidden = true; sp.el.hidden = !on; if (g) place(); sp.play("idle", 5); alive = true; wake(); });

  function say(list, ms = 2400) { bub.textContent = pick(list); bub.classList.remove("on"); bw = bub.offsetWidth; bh = bub.offsetHeight; bub.classList.add("on"); bubT = performance.now() + ms; follow(); }
  function follow() { if (!sp || !bub.classList.contains("on")) return; const w = bw, x = clamp(sp.x - 22, 6, g.W - w - 6); bub.style.transform = `translate(${x.toFixed(0)}px,${(sp.y - g.person * 1.4 - bh - 10).toFixed(0)}px)`; bub.style.setProperty("--tail", clamp(sp.x - x, 14, w - 20) + "px"); }
  const on_ = (d) => { const { pts, len, total } = g.track; d = clamp(d, 0, total); let a = 0, b = len.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (len[m] < d) a = m; else b = m; } const t = (d - len[a]) / (len[b] - len[a] || 1); return [pts[a][0] + (pts[b][0] - pts[a][0]) * t, pts[a][1] + (pts[b][1] - pts[a][1]) * t]; };
  const face = (dx, dy) => (Math.abs(dx) > Math.abs(dy) * 0.7 ? (dx > 0 ? "R" : "L") : dy > 0 ? "F" : "B");
  const gait = (kind, v) => Math.max(8, v / g.person * (kind === "run" ? 9 : 13.5));

  const onDock = (x, y) => { const d = g.places.dock; return y > d.y - 3 && Math.abs(x - d.cx) < d.w / 2 ? Math.round(Math.max(d.base, d.zi)) + 2 : Math.round(y); };
  function moveTo(x, y, v, dt, kind = "walk", z = onDock(sp.x, sp.y)) { const dx = x - sp.x, dy = y - sp.y, d = Math.hypot(dx, dy), st = v * dt; if (d <= st) { sp.at(x, y, z); return true; } const f = face(dx, dy); sp.play((kind === "run" && (f === "R" || f === "L") ? "run" : "walk") + f, gait(kind, v)); sp.at(sp.x + dx / d * st, sp.y + dy / d * st, z); return false; }
  function route(pts, v, kind, z) { let i = 0; return (dt) => { if (i >= pts.length) return true; if (moveTo(pts[i][0], pts[i][1], v, dt, kind, z)) i++; return i >= pts.length; }; }
  function along(to, v, kind) { return (dt) => { const away = job && g.mode === "tall" && (sp.y < scrollY - 20 || sp.y - g.person > scrollY + innerHeight), d = to - s, st = Math.min(Math.abs(d), v * (away ? 9 : 1) * dt), [x0, y0] = on_(s); s += Math.sign(d) * st; const [x, y] = on_(s), f = face(x - x0, y - y0); if (st > 0.01) sp.play((kind === "run" && (f === "R" || f === "L") ? "run" : "walk") + f, gait(kind, v)); sp.at(x, y); return Math.abs(to - s) < 0.5; }; }
  const hold = (anim, ms, fps, loop = true) => { let t = 0; return (dt) => { if (!t) sp.play(anim, fps, loop); t += dt * 1000; return t >= ms; }; };
  const then = (fn) => () => { fn(); return true; };

  function start(steps, name) { job = { steps, i: 0, name }; wake(); }
  const pierDown = () => g.pier.down.slice(1), pierUp = () => [...g.pier.down].reverse();

  const nearest = (x) => { let b = 0, bd = Infinity; for (let i = 0; i <= 80; i++) { const d = (g.track.total * i) / 80, p = on_(d), q = Math.hypot(p[0] - x, (g.river[0] - p[1]) * 0.6); if (q < bd) { bd = q; b = d; } } return b; };
  function kayak(n) {
    if (!sp || !g) return;
    if (!on) show(true);
    if (job) { say(LINES.busy, 1600); return; }
    const el = boats[n], rim = rims[n], [hx, hy] = g.kayaks[n], far = hx > g.V / 2 ? g.V * 0.12 : g.V * 0.88, w = el.offsetWidth, sit = hy - 12 * g.s, left = hx < g.places.dock.cx, reach = !g.places.dock.off && Math.hypot(hx - g.places.dock.cx, hy - g.places.dock.base) < g.places.dock.w * 1.3, side = !reach ? [hx, g.river[0] - 3 * g.s] : left !== g.pier.dir < 0 ? g.pier.near : g.pier.end, RUN = g.speed * (g.mode === "tall" ? 3.6 : 2);
    /* from a pond he paddles down the canal to the river and back, or just around the pond when there is no canal */
    const pond = hy < g.river[0] - 10 * g.s, way = !pond ? [[hx, hy], [hx + Math.sign(far - hx) * w * 0.9, g.drift], [far, g.drift]] : g.canal.length ? [[hx, hy], ...g.canal, [far, g.drift]] : [[hx, hy], [hx + (hx > g.places.dock.cx ? -1 : 1) * w * 0.35, hy + 4 * g.s]];
    const P = spline(way, 12), D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const whole = D[D.length - 1], here = (d) => { let i = 1; while (i < D.length - 1 && D[i] < d) i++; const u = clamp((d - D[i - 1]) / (D[i] - D[i - 1] || 1)); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u]; };
    let x = hx, y = hy, t = 0, dir = 1;
    const draw = () => { const Z = Math.round(y) + 2, bob = Math.sin(t * 2.4) * 1.6 * g.s + y - hy; el.style.zIndex = Z; rim.style.zIndex = Z + 2; el.style.transform = rim.style.transform = `translate(${x - hx}px,${bob}px) scaleX(${dir * BOW[n]})`; sp.at(x + (SEAT[n] - 0.5) * w * dir * BOW[n], sit + bob + sp.a.hip * sp.k, Z + 1); oar.el.hidden = false; oar.play(sp.anim + "f", 13); oar.t = sp.t; oar.draw(); oar.at(sp.x, sp.y, Z + 3); sp.el.style.clipPath = `inset(0 0 ${((sp.a.h - sp.a.ay + sp.a.hip - 3) * sp.k).toFixed(1)}px 0)`; };
    const row = (out) => { let T = 0; return (dt) => { T += dt; t += dt; const u = clamp(T / (whole / (95 * g.s))), e = u * u * (3 - 2 * u), d = whole * (out ? e : 1 - e), [nx, ny] = here(d), ahead = here(clamp(d + (out ? 1 : -1) * 14 * g.s, 0, whole))[0] - nx; if (Math.abs(ahead) > 3 * g.s) dir = ahead > 0 ? 1 : -1; sp.play(dir > 0 ? "rowR" : "rowL", 13); x = nx; y = ny; draw(); return u >= 1; }; };
    say(LINES.kayakGo, 1600);
    /* a kayak away from the dock waits by the bank: he leaves the path where he is closest to it */
    const at_ = reach ? g.pier.s : nearest(hx), down = !reach ? [side] : side === g.pier.near ? pierDown() : [...pierDown(), side], up = !reach ? [side, on_(at_)] : pierUp();
    start([along(at_, RUN, "run"), route(down, RUN * 0.7, "run"), leap(() => [hx, sit + g.person * 0.3]), then(() => { el.classList.add("out"); rim.hidden = false; window.gzRipple(hx, hy, w * 0.8); say(LINES.kayak); }), row(true), row(false), then(() => { el.classList.remove("out"); rim.hidden = true; oar.el.hidden = true; el.style.transform = ""; el.style.zIndex = Math.round(hy); sp.el.style.clipPath = ""; }), leap(() => side), then(() => say(LINES.back)), route(up, g.speed, "walk"), then(() => { s = at_; })], "kayak");
  }
  function leap(to) { let a, t = 0; return (dt) => { if (!a) { a = [sp.x, sp.y]; sp.play(to()[0] > a[0] ? "runR" : "runL", 12); } t += dt / 0.5; const u = clamp(t), b = to(); sp.at(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * g.person * 0.5, Math.max(a[1], b[1], Math.max(g.places.dock.base, g.places.dock.zi) + 2)); return u >= 1; }; }

  /* Fishing: he always walks to the end of the dock first. The caller gets the rod tip only once he stands there. */
  let fishing = null;
  function tip() { const a = sp.a, q = a && a.tip && a.tip[sp.frame]; return q ? [sp.x + (q[0] - a.ax) * sp.k, sp.y + (q[1] - a.ay) * sp.k] : [sp.x, sp.y - g.person]; }
  function walkToDock() {
    if (fishing && fishing.there) return Promise.resolve(true);
    if (job && job.name !== "fish") { say(LINES.busy, 1600); return Promise.resolve(false); }
    if (fishing) return fishing.p;
    const f = (fishing = { there: false, leave: false }); f.p = new Promise((res) => (f.res = res));
    say(LINES.fishGo, 1800);
    start([along(g.pier.s, g.speed * (g.mode === "tall" ? 3.6 : 2.1), "run"), route([...pierDown(), g.pier.end], g.speed * 1.5, "run"), then(() => { f.there = true; sp.play(g.pier.dir < 0 ? "fishL" : "fishR", 5); f.res(true); }), () => f.leave, then(() => { fishing = null; say(LINES.back); }), route(pierUp(), g.speed, "walk"), then(() => { s = g.pier.s; })], "fish");
    return f.p;
  }
  function cast() { sp.play("idle"); sp.play(g.pier.dir < 0 ? "castL" : "castR", 14, false); return new Promise((r) => setTimeout(() => { if (fishing) sp.play(g.pier.dir < 0 ? "fishL" : "fishR", 5); r(tip); }, 480)); }

  function brain(now, dt) {
    if (job) { const f = job.steps[job.i]; if (!f) { job = null; state = "idle"; until = now + 1500; sp.play("idle", 5); } else if (f(dt)) job.i++; return; }
    if (state === "walk") { if (go(dt)) { state = "talk"; until = now + 3200; sp.play(Math.random() < 0.5 ? "wave" : "idle", sp.anim === "wave" ? 10 : 6); if (!quiet && !document.documentElement.classList.contains("has-win")) say(LINES[goal] || LINES.think, 2600); } return; }
    if (now > until) { if (state === "talk") { state = "idle"; sp.play("idle", 5); until = now + R(1500, 5000); return; } const st = pick(g.stations.filter((q) => q.key !== goal && (g.mode === "wide" || Math.abs(on_(q.s)[1] - scrollY - innerHeight / 2) < innerHeight * 0.9))); if (!st) { until = now + 1000; return; } goal = st.key; go = along(st.s, g.speed, "walk"); state = "walk"; }
  }
  let go = null, quiet = false;
  function loop(now) {
    raf = 0;
    if (!on || paused || document.hidden || !sp || !g) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    brain(now, dt); sp.step(dt);
    if (bub.classList.contains("on")) { if (now > bubT) bub.classList.remove("on"); else follow(); }
    raf = requestAnimationFrame(loop);
  }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function place() {
    if (fishing) { fishing.res(false); fishing = null; } job = null; state = "idle"; until = performance.now() + 800;
    boats.forEach((b, n) => { const K = SPRITES["kayak" + (n + 1)], h = K.t * g.s, w = (h * K.w) / K.h, [x, y] = g.kayaks[n]; b.style.cssText = `left:${x - w / 2}px;top:${y - h}px;width:${w}px;height:${h}px;z-index:${Math.round(y)}${g.off.has("kayak" + n) ? ";visibility:hidden" : ""}`; rims[n].style.cssText = b.style.cssText; rims[n].firstChild.style.clipPath = FRONT[n]; rims[n].style.zIndex = Math.round(y) + 2; rims[n].hidden = true; b.classList.remove("out"); });
    if (!sp) return;
    sp.el.style.clipPath = ""; sp.scale(g.person / 64); oar.scale(g.person / 64); oar.el.hidden = true; s = g.stations[0].s + 40; const [x, y] = on_(s); sp.play("idle", 5); sp.at(x, y); wake();
  }
  world.addEventListener("click", (e) => { if (!sp || e.target.closest(".spot")) return; const r = sp.el.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { say(LINES.poke, 1600); if (!job) { state = "talk"; until = performance.now() + 2300; sp.play("wave", 10); } } });
  document.addEventListener("visibilitychange", wake);
  const heard = (ev, key, f) => addEventListener(ev, (e) => { if (on && sp && !document.hidden) { const k = f ? f(e) : key; if (k && LINES[k]) say(LINES[k]); } });
  addEventListener("gz:crew", () => { quiet = true; }); addEventListener("gz:landed", () => setTimeout(() => { quiet = false; }, 4000));
  heard("gz:open", "", (e) => (Math.random() < 0.6 ? (String(e.detail).startsWith("p-") ? "project" : e.detail) : "")); heard("gz:painted", "painted"); heard("gz:crew", "crew"); heard("gz:liftoff", "launch"); heard("gz:landed", "landed"); heard("gz:bite", "bite"); heard("gz:fish", "", (e) => e.detail);
  addEventListener("gz:wall", (e) => { paused = e.detail; if (!paused) wake(); });
  window.gzWho = () => (sp && on ? { x: sp.x, y: sp.y, busy: !!job || state === "walk", trip: !!job } : null);
  /* taken off the map he still comes when someone wants to fish or paddle */
  let away = false;
  function show(v) { on = v; if (sp) sp.el.hidden = !v; bub.classList.remove("on"); if (v) wake(); }
  return {
    ready, walkToDock, cast, tip, leaveDock() { if (fishing) fishing.leave = true; }, where: () => (sp ? [sp.x, sp.y, !!job, state] : null),
    set: show,
    layout(geo) { g = geo; if (g.off.has("jurek") !== away) { away = !away; show(!away); } place(); },
  };
}
