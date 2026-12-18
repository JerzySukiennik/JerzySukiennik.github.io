/* Gzowo Labs: Jurek walks the plot, talks in bubbles, reacts to what you open, fishes from the dock and paddles a kayak. */

import { Sprite, sheet } from "/assets/sprite.mjs";
import { SPRITES, spline, soilAt } from "/assets/scene.mjs";
import { R, pick, clamp, emit, calm } from "/assets/util.mjs";

const LINES = {
  tower: ["Real rockets. They really fly.", "Press the red one. You know you want to.", "Parachutes: usually."], console: ["Do not press the red button. Kidding. Press it.", "The crew is ready when you are."], workshop: ["Smells like hot plastic. In a good way.", "Layer by layer. Very patient work.", "Measure twice, print once."],
  arcade: ["Press start. I dare you.", "One more round. I swear.", "My high score is classified."], lab: ["It was trained from scratch. I was impressed.", "Small brain, big dreams.", "It learns. I wish I did."], lectern: ["Sign the book. I read every page.", "I signed it twice."], billboard: ["I cut that one on the beat.", "Popcorn is on the house."], signpost: ["Gzowo 34. Best address there is.", "Welcome to the plot."],
  think: ["What if the next one had two engines?", "I should water something.", "Is it lunch yet?", "That cloud looks like a bug report."], poke: ["Hey! Personal space!", "Boop!", "Hands off the hoodie!"], kayakGo: ["Paddle time!", "To the river!"], kayak: ["Wheee!", "I can see a fish!", "Best office in Gzowo."], back: ["That was refreshing.", "Back to work."],
  fishGo: ["Let me grab my rod.", "Fishing time!"], bite: ["Bite! Click now!", "Something is pulling! Click!"], miss: ["It got away...", "Too slow!"], caught: ["What a catch!", "Look at this one!"], boot: ["A boot? Really?"], launch: ["Go, go, go!", "Look at her fly!"], crew: ["There goes my crew!", "Suit up, it is launch day!"], landed: ["Perfect landing."], painted: ["Nice art!", "The wall looks better already."],
  "sec-games": ["Good pick! Have fun."], "sec-software": ["Science!"], "sec-printing": ["Printed with love and PLA."], "sec-rockets": ["Real launches, real smoke."], project: ["Ooh, good one.", "I made that!"], hop: ["Switching boats!", "Hop!"], home: ["Coming back!", "Okay, okay."],
};

export function create({ stage, world }) {
  let g = null, sp = null, raf = 0, last = 0, on = true, paused = false, until = 0, s = 0, goal = "", bubT = 0, bw = 0, bh = 0, alive = null;
  const bub = document.createElement("div"); bub.className = "say"; bub.setAttribute("aria-hidden", "true"); stage.append(bub);
  const boats = [0, 1, 2].map((n) => { const b = document.createElement("button"); b.type = "button"; b.className = "spot sm kayak"; if (n) b.setAttribute("aria-label", (n === 1 ? "Teal" : "White") + " kayak, send Jurek out on the river"); b.innerHTML = `<img class="spr" src="/assets/map/kayak${n + 1}.webp" alt="" draggable="false">${n ? "" : '<span class="lb"><b>Kayaks</b> <em>paddle the Narew</em></span>'}`; b.addEventListener("click", () => ask({ type: "kayak", n })); stage.append(b); return b; });
  const rims = boats.map((b, n) => { const r = document.createElement("span"); r.innerHTML = `<img src="/assets/map/kayak${n + 1}.webp" alt="">`; r.className = "rim"; r.hidden = true; stage.append(r); return r; }), SEAT = [0.458, 0.49, 0.51], BOW = [1, 1, -1], FRONT = ["", "", "polygon(0 35%,26% 56%,57% 67%,65% 70%,68% 40%,100% 30%,100% 110%,0 110%)"];
  let oar = null;
  const ready = sheet("jurek").then((S) => { sp = new Sprite(S, stage, "jurek"); oar = new Sprite(S, stage, "jurek"); oar.el.hidden = true; sp.el.hidden = !on; const jk = document.createElement("b"); jk.className = "jk"; jk.addEventListener("click", (e) => { e.stopPropagation(); poked(); }); sp.el.append(jk); if (g) place(); sp.play("idle", 5); alive = true; wake(); });

  function say(list, ms = 2400) { bub.textContent = pick(list); bub.classList.remove("on"); bw = bub.offsetWidth; bh = bub.offsetHeight; bub.classList.add("on"); bubT = performance.now() + ms; follow(); }
  function follow() { if (!sp || !bub.classList.contains("on")) return; const w = bw, x = clamp(sp.x - 22, 6, g.W - w - 6); bub.style.transform = `translate(${x.toFixed(0)}px,${(sp.y - g.person * 1.4 - bh - 10).toFixed(0)}px)`; bub.style.setProperty("--tail", clamp(sp.x - x, 14, w - 20) + "px"); }
  const on_ = (d) => { const { pts, len, total } = g.track; d = clamp(d, 0, total); let a = 0, b = len.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (len[m] < d) a = m; else b = m; } const t = (d - len[a]) / (len[b] - len[a] || 1); return [pts[a][0] + (pts[b][0] - pts[a][0]) * t, pts[a][1] + (pts[b][1] - pts[a][1]) * t]; };
  const face = (dx, dy) => (Math.abs(dx) > Math.abs(dy) * 0.7 ? (dx > 0 ? "R" : "L") : dy > 0 ? "F" : "B");
  const gait = (kind, v) => Math.max(8, v / g.person * (kind === "run" ? 9 : 13.5));

  /* He does one thing at a time, but the latest wish always wins:
     free  stands, talks or strolls between the buildings      go    on his way to something
     leap  in the air between the bank and a boat              boat  paddling
     fish  at the end of the dock, until the fishing lets him go */
  let entered = false, mode = "free", talk = "idle", want = null, boat = null, air = null, dry = null, ramp = 0, quiet = false, moved = false, away = false;
  const trail = [], drift = new Map(), rock = [9, 9, 9], pos = [], water = () => [g.river[0], g.river[1]];
  const VMAX = 150, VFAST = 235, ACC = 120, BRAKE = 160;

  /* on land */
  const onDock = (x, y) => { const d = g.places.dock; return y > d.y - 3 && Math.abs(x - d.cx) < d.w / 2 ? Math.round(Math.max(d.base, d.zi)) + 2 : Math.round(y); };
  const steps = (dx, dy, v, run) => { const f = face(dx, dy); sp.play((run && (f === "R" || f === "L") ? "run" : "walk") + f, gait(run ? "run" : "walk", Math.max(v, g.speed * 0.5))); };
  function moveTo(x, y, v, dt, run) { const dx = x - sp.x, dy = y - sp.y, d = Math.hypot(dx, dy), st = v * dt; moved = true; if (d <= st || d < 0.4) { sp.at(x, y, onDock(x, y)); return true; } steps(dx, dy, v, run); sp.at(sp.x + (dx / d) * st, sp.y + (dy / d) * st, onDock(sp.x, sp.y)); return false; }
  /* one frame on the way to a goal: off the last side path, along the main path, out on the next one */
  function walk(G, dt) {
    const hidden = g.mode === "tall" && mode === "go" && G.run && (sp.y < scrollY - 20 || sp.y - g.person > scrollY + innerHeight), top = G.run ? g.speed * (g.mode === "tall" ? 3.6 : 2.2) : g.speed;
    ramp = Math.min(1, ramp + dt / 0.18); const v = top * (hidden ? 9 : 1) * (0.25 + 0.75 * ramp);
    let same = 0; while (same < G.off.length && trail[same + 1] && trail[same + 1][0] === G.off[same][0] && trail[same + 1][1] === G.off[same][1]) same++;
    const past = trail.length - 1 > same || (trail.length === 1 && Math.abs(G.s - s) > 1) || (trail.length && !G.off.length);
    if (past) { const t = trail[trail.length - 1]; if (moveTo(t[0], t[1], v * 0.8, dt, G.run)) trail.pop(); return false; }
    if (!trail.length && Math.abs(G.s - s) > 0.5) { const left = G.s - s, slow = G.off.length ? 1 : Math.min(1, 0.22 + Math.abs(left) / (top * 0.24)), st = Math.min(Math.abs(left), v * slow * dt), [x0, y0] = on_(s); s += Math.sign(left) * st; const [x, y] = on_(s); moved = true; if (st > 0.01) steps(x - x0, y - y0, v * slow, G.run); sp.at(x, y); return false; }
    if (!trail.length && G.off.length) trail.push(on_(s));
    if (same < G.off.length) { if (moveTo(G.off[same][0], G.off[same][1], v * 0.75, dt, G.run)) trail.push(G.off[same]); return false; }
    return true;
  }
  const nearest = (x, y, flat = 1) => { let b = 0, bd = Infinity; for (let i = 0; i <= 120; i++) { const d = (g.track.total * i) / 120, p = on_(d), q = Math.hypot(p[0] - x, (p[1] - y) * flat); if (q < bd) { bd = q; b = d; } } return b; };
  /* where he stands to step into a kayak, and how he gets there */
  function landing(n) { const [hx, hy] = g.kayaks[n], d = g.places.dock; if (!d.off && Math.hypot(hx - d.cx, hy - d.base) < d.w * 1.3) { const atNear = (hx < d.cx) !== g.pier.dir < 0, deck = g.pier.down.slice(1); return { s: g.pier.s, off: atNear ? deck : [...deck, g.pier.end] }; } return { s: nearest(hx, g.river[0], 0.6), off: [[hx, g.river[0] - 3 * g.s]] }; }

  /* on water: every kayak has its way from home to the open river */
  const wide = (n) => (SPRITES["kayak" + (n + 1)].w / SPRITES["kayak" + (n + 1)].h) * SPRITES["kayak" + (n + 1)].t * g.s;
  const pond = (n) => g.kayaks[n][1] < g.river[0] - 10 * g.s, closed = (n) => pond(n) && !g.canal.length;
  const way = (n) => { const [x, y] = g.kayaks[n]; return spline(closed(n) ? [[x, y], [x + (x > g.places.dock.cx ? -1 : 1) * wide(n) * 0.35, y + 4 * g.s]] : pond(n) ? [[x, y], ...g.canal, [g.canal[g.canal.length - 1][0] + (g.canal[g.canal.length - 1][0] < g.V / 2 ? 1 : -1) * 40 * g.s, g.drift]] : [[x, y], [x + (x < g.V / 2 ? 1 : -1) * wide(n) * 0.9, g.drift]], 10); };
  const open_ = () => Math.abs(boat.y - g.drift) < 3;
  const closest = (W) => { let b = 0, bd = Infinity; W.forEach((q, i) => { const d = Math.hypot(q[0] - boat.x, q[1] - boat.y); if (d < bd) { bd = d; b = i; } }); return b; };
  const toRiver = () => { if (open_()) return []; const W = way(boat.n); return W.slice(closest(W) + 1); };
  const toHome = (m) => { const W = way(m); if (m === boat.n) return open_() ? [...W].reverse() : W.slice(0, closest(W)).reverse(); const side = boat.x < g.kayaks[m][0] ? -1 : 1, [x, y] = g.kayaks[m]; return [...toRiver(), ...W.slice(1).reverse(), [x + side * wide(m) * 0.62, y + 3 * g.s]]; };
  function line(pts) { const P = [[boat.x, boat.y], ...pts], D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, D, whole: D[D.length - 1] }; }
  const along = (L, d) => { const { P, D } = L; let i = 1; while (i < D.length - 1 && D[i] < d) i++; if (P.length < 2) return P[0]; const u = clamp((d - D[i - 1]) / (D[i] - D[i - 1] || 1)); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u]; };
  /* a new course: when it leads back he first brakes, so the boat never turns on the spot at full speed */
  const steer = (build, fast, done) => { boat.next = { build, fast, done }; };
  function paddle(dt) {
    const B = boat;
    if (B.next) { const L = line(B.next.build()), q = along(L, 24 * g.s), back = B.line && B.v > 25 && (q[0] - B.x) * B.dir < -2; if (!back) { B.line = L; B.d = 0; B.fast = B.next.fast; B.done = B.next.done; B.next = null; } else { B.v = Math.max(0, B.v - BRAKE * g.s * 1.4 * dt); if (B.v < 25 * g.s) B.v = 0; } }
    if (!B.next) { const left = B.line.whole - B.d, top = Math.min((B.fast ? VFAST : VMAX) * g.s, Math.sqrt(2 * BRAKE * g.s * Math.max(0, left)) + 4); B.v = B.v < top ? Math.min(top, B.v + ACC * g.s * dt) : Math.max(top, B.v - BRAKE * 1.6 * g.s * dt); }
    B.d = Math.min(B.line.whole, B.d + B.v * dt); const [x, y] = along(B.line, B.d), go_ = x - B.x; if (Math.abs(go_) > 0.05 && Math.abs(along(B.line, Math.min(B.line.whole, B.d + 16 * g.s))[0] - x) > 4 * g.s) { const dir = go_ > 0 ? 1 : -1; if (dir !== B.dir) { B.from = B.dir; B.dir = dir; B.turn = 0; window.gzRipple(x, y, wide(B.n) * 0.6); } }
    B.x = x; B.y = y; B.t += dt; B.turn = Math.min(1, B.turn + dt / 0.36); B.sit = Math.min(1, B.sit + dt / 0.14);
    if (!B.next && B.line.whole - B.d < 1.5) { B.v = 0; const f = B.done; B.done = null; if (f) f(); else if (B.rest > 0) B.rest -= dt; else if (B.rest !== undefined) { B.rest = undefined; home(false); } }
  }
  function seat() {
    const B = boat, n = B.n, w = wide(n), u = B.turn * B.turn * (3 - 2 * B.turn), c = Math.cos(Math.PI * u), f = B.turn < 1 ? (Math.abs(c) < 0.35 ? 0.35 * (u < 0.5 ? 1 : -1) : c) * B.from : B.dir, bob = Math.sin(B.t * 2.4) * 1.6 * g.s, Z = Math.round(B.y) + 2;
    pos[n] = { x: B.x, y: B.y, f, bob, z: Z }; const side = f > 0 ? "rowR" : "rowL"; sp.play(side); sp.fps = B.v < 15 * g.s ? 0.001 : 7 + 6 * Math.min(1, B.v / (VMAX * g.s)); sp.at(B.x + (SEAT[n] - 0.5) * w * f * BOW[n], B.y - 12 * g.s + bob + sp.a.hip * sp.k - (1 - B.sit) * 20 * g.s, Z + 1);
    oar.el.hidden = B.t < 0.18; oar.play(side + "f"); oar.t = sp.t; oar.draw(); oar.at(sp.x, sp.y, Z + 3); sp.el.style.clipPath = `inset(0 0 ${((sp.a.h - sp.a.ay + sp.a.hip - 3) * sp.k).toFixed(1)}px 0)`;
  }
  /* every boat that is not simply lying at home */
  function afloat(dt) {
    drift.forEach((q, n) => { q.t = Math.min(1, q.t + dt / q.T); const e = q.t * q.t * (3 - 2 * q.t), [x, y] = along(q.line, q.line.whole * e); pos[n] = { x, y, f: pos[n] ? pos[n].f : 1, bob: Math.sin(q.t * 9) * g.s, z: Math.round(y) + 1 }; if (q.t >= 1) { drift.delete(n); pos[n] = null; rest(n); } });
    boats.forEach((el, n) => { rock[n] += dt; const q = pos[n], a = rock[n] < 1 ? 3.5 * Math.exp(-4 * rock[n]) * Math.sin(11 * rock[n]) : 0, dip = rock[n] < 1 ? 6 * g.s * Math.exp(-5 * rock[n]) : 0; if (!q) { if (rock[n] < 1) el.style.transform = `translateY(${dip.toFixed(1)}px) rotate(${a.toFixed(2)}deg)`; else if (rock[n] < 1.2) el.style.transform = ""; return; } const [hx, hy] = g.kayaks[n], T = `translate(${(q.x - hx).toFixed(1)}px,${(q.y - hy + q.bob + dip).toFixed(1)}px) rotate(${a.toFixed(2)}deg) scaleX(${(q.f * BOW[n]).toFixed(3)})`; el.style.transform = rims[n].style.transform = T; el.style.zIndex = q.z; rims[n].style.zIndex = q.z + 2; });
  }
  function rest(n) { const el = boats[n]; el.classList.remove("out"); rims[n].hidden = true; el.style.transform = ""; el.style.zIndex = Math.round(g.kayaks[n][1]); }

  /* a jump: he ducks, flies in a low arc and the boat feels it */
  function leap(to, z, done) { sp.el.style.clipPath = ""; oar.el.hidden = true; air = { a: [sp.x, sp.y], to, z, done, t: -0.09 }; mode = "leap"; sp.play(to()[0] > sp.x ? "runR" : "runL", 12); }
  function fly(dt) { const A = air; A.t += dt; const u = clamp(A.t / 0.42), b = A.to(); sp.el.style.scale = A.t < 0 ? "1.04 .94" : ""; sp.at(A.a[0] + (b[0] - A.a[0]) * u, A.a[1] + (b[1] - A.a[1]) * u - Math.sin(u * Math.PI) * g.person * 0.35, A.z); if (u >= 1) { air = null; A.done(); } }
  const step_ = (n) => () => { const q = pos[n], [hx, hy] = g.kayaks[n]; return [q ? q.x : hx, (q ? q.y : hy) - 12 * g.s + g.person * 0.3]; };
  function board(n) {
    const [hx, hy] = g.kayaks[n]; drift.delete(n);
    leap(step_(n), Math.round(hy) + 3, () => { const q = pos[n] || { x: hx, y: hy, f: BOW[n] }; trail.length = 0; mode = "boat"; rock[n] = 0; boats[n].classList.add("out"); rims[n].hidden = false; window.gzRipple(q.x, q.y, wide(n) * 0.8); boat = { n, x: q.x, y: q.y, d: 0, v: 0, t: 0, dir: BOW[n], from: BOW[n], turn: 1, sit: 0, line: null }; boat.line = line([[q.x + BOW[n], q.y]]); if (!settle()) { say(LINES.kayak); trip(); } });
  }
  /* out to the far end of the river and back, unless somebody wants something else */
  function trip() { const far = g.kayaks[boat.n][0] > g.V / 2 ? g.V * 0.12 : g.V * 0.88; steer(() => (closed(boat.n) ? way(boat.n).slice(1) : [...toRiver(), [far, g.drift]]), false, () => home(false)); }
  function home(fast) { steer(() => toHome(boat.n), fast, () => ashore()); }
  function ashore() {
    const n = boat.n, L = landing(n), end = L.off[L.off.length - 1]; s = L.s; trail.length = 0; trail.push(on_(s), ...L.off); sp.at(...step_(n)()); pos[n] = null; boat = null; rest(n); rock[n] = 0;
    leap(() => end, onDock(...end), () => { sp.at(end[0], end[1], onDock(...end)); mode = "free"; talk = "idle"; if (!settle()) { say(LINES.back); begin({ type: "spot", s: L.s }); } });
  }
  function hop(m) { const a = boat, L = line(toHome(a.n)); drift.set(a.n, { line: L, t: 0, T: clamp(L.whole / (230 * g.s), 1.8, 7) }); rims[a.n].hidden = true; boat = null; board(m); rock[a.n] = 0; }

  /* wishes */
  const settle = () => { if (!want) return false; const w = want; want = null; begin(w); return true; };
  const drop = (w) => { if (w && w.res) w.res(false); };
  function ask(w) {
    if (!sp || !g) { drop(w); return; } if (!on) show(true);
    if (want) drop(want); want = null; if (mode === "fish" && w.type !== "dock") { mode = "free"; emit("gz:wish"); }
    if (mode === "leap") want = w; else begin(w); wake();
  }
  function begin(w) {
    if (dry && dry !== w) { drop(dry); dry = null; }
    if (mode === "boat") {
      boat.rest = undefined;
      if (w.type === "kayak" && w.n !== boat.n && !closed(w.n) && !closed(boat.n)) { say(LINES.hop, 1400); steer(() => toHome(w.n), true, () => hop(w.n)); return; }
      if (w.type === "water" && !closed(boat.n)) { boat.rest = 8; steer(() => [...toRiver(), [clamp(w.x, 40 * g.s, g.V - 40 * g.s), g.drift]], true, null); return; }
      if (w.type !== "home" && w.type !== "kayak") want = w; else if (w.type === "kayak" && w.n !== boat.n) want = w;
      say(LINES.home, 1200); home(true); return;
    }
    if (w.type === "kayak") { say(LINES.kayakGo, 1600); const L = landing(w.n); go = { ...L, run: true, done: () => board(w.n) }; mode = "go"; }
    if (w.type === "dock") { dry = w; say(LINES.fishGo, 1800); go = { s: g.pier.s, off: [...g.pier.down.slice(1), g.pier.end], run: true, done: () => { mode = "fish"; dry = null; sp.play(g.pier.dir < 0 ? "fishL" : "fishR", 5); w.res(true); } }; mode = "go"; }
    if (w.type === "spot") { go = { s: w.s, off: [], run: !!w.run, done: () => { mode = "free"; talk = "talk"; until = performance.now() + (w.stay || 1500); sp.play("idle", 5); } }; mode = "go"; }
  }
  let go = null;
  function poked() { if (mode === "boat") { ask({ type: "home" }); return; } if (mode === "fish") { mode = "free"; emit("gz:wish"); begin({ type: "spot", s: g.pier.s }); return; } say(LINES.poke, 1600); if (mode === "free" || mode === "go") { if (mode === "go" && go.run) return; mode = "free"; talk = "talk"; until = performance.now() + 2300; sp.play("wave", 10); } }

  /* Fishing: he always walks to the end of the dock first. The caller gets the rod tip only once he stands there. */
  function tip() { const a = sp.a, q = a && a.tip && a.tip[sp.frame]; return q ? [sp.x + (q[0] - a.ax) * sp.k, sp.y + (q[1] - a.ay) * sp.k] : [sp.x, sp.y - g.person]; }
  function walkToDock() { if (mode === "fish") return Promise.resolve(true); return new Promise((res) => ask({ type: "dock", res })); }
  function cast() { sp.play("idle"); sp.play(g.pier.dir < 0 ? "castL" : "castR", 14, false); return new Promise((r) => setTimeout(() => { if (mode === "fish") sp.play(g.pier.dir < 0 ? "fishL" : "fishR", 5); r(tip); }, 480)); }
  function leaveDock() { if (dry) { drop(dry); dry = null; if (mode === "go") mode = "free"; } if (mode === "fish") { mode = "free"; say(LINES.back); begin({ type: "spot", s: g.pier.s }); } }

  function brain(now, dt) {
    moved = false;
    if (mode === "leap") fly(dt); else if (mode === "boat") { paddle(dt); if (mode === "boat") seat(); } else if (mode === "go") { if (walk(go, dt)) { const f = go.done; f(); } }
    else if (mode === "free") {
      if (talk === "walk") { if (walk(go, dt)) { talk = "talk"; until = now + 3200; sp.play(Math.random() < 0.5 ? "wave" : "idle", sp.anim === "wave" ? 10 : 6); if (!quiet && !document.documentElement.classList.contains("has-win")) say(LINES[goal] || LINES.think, 2600); } }
      else if (now > until && !calm) { if (talk === "talk") { talk = "idle"; sp.play("idle", 5); until = now + R(1500, 5000); } else { const st = pick(g.stations.filter((q) => q.key !== goal && (g.mode === "wide" || Math.abs(on_(q.s)[1] - scrollY - innerHeight / 2) < innerHeight * 0.9))); if (!st) until = now + 1000; else { goal = st.key; go = { s: st.s, off: [], run: false }; talk = "walk"; } } }
    }
    if (!moved) ramp = 0; afloat(dt);
  }
  function loop(now) {
    raf = 0;
    if (!on || paused || document.hidden || !sp || !g) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    brain(now, dt); sp.step(dt);
    if (bub.classList.contains("on")) { if (now > bubT) bub.classList.remove("on"); else follow(); }
    raf = requestAnimationFrame(loop);
  }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  let part = null;
  function place() {
    if (dry) { drop(dry); dry = null; } if (want) { drop(want); want = null; } if (mode === "fish") emit("gz:wish");
    mode = "free"; talk = "idle"; boat = null; air = null; drift.clear(); trail.length = 0; until = performance.now() + 800; pos.length = 0;
    boats.forEach((b, n) => { const K = SPRITES["kayak" + (n + 1)], h = K.t * g.s, w = (h * K.w) / K.h, [x, y] = g.kayaks[n]; b.style.cssText = `left:${x - w / 2}px;top:${y - h}px;width:${w}px;height:${h}px;z-index:${Math.round(y)}${g.off.has("kayak" + n) ? ";visibility:hidden" : ""}`; rims[n].style.cssText = b.style.cssText; rims[n].firstChild.style.clipPath = FRONT[n]; rims[n].style.zIndex = Math.round(y) + 2; rims[n].hidden = true; b.classList.remove("out"); });
    if (!sp) return;
    sp.el.style.clipPath = sp.el.style.scale = ""; sp.scale(g.person / 64); oar.scale(g.person / 64); oar.el.hidden = true; s = part === null ? (g.stations.length > 1 ? (g.stations[0].s + g.stations[1].s) / 2 : g.track.total * 0.4) : part * g.track.total; const [x, y] = on_(s); sp.play("idle", 5); sp.at(x, y); wake();
    /* the first time he walks in from the edge of the plot */
    if (!entered && part === null && g.mode === "wide" && !calm) { entered = true; const goal_ = s; s = 0; sp.at(...on_(0)); go = { s: goal_, off: [], run: false, done: () => { mode = "free"; talk = "talk"; until = performance.now() + 1200; sp.play("wave", 10); say(["Welcome to the plot.", "Hi! Look around."], 2200); } }; mode = "go"; }
  }
  /* the ground: he walks to where you click, in a boat he paddles there, and empty water splashes */
  world.addEventListener("click", (e) => {
    const d = document.documentElement; if (!g || e.target.closest(".spot,.pet,.jk,a,button") || d.matches(".has-win,.painting,.flying,.to-wall")) return;
    const q = world.getBoundingClientRect(), x = e.clientX - q.left, y = e.clientY - q.top; if (y < g.horizon) return;
    const river = y > g.river[0] + 4 * g.s, wet = river || soilAt(g, x, y) === "water"; if (wet) window.gzRipple(x, y, 44 * g.s);
    if (!sp || !on) return; if (mode === "boat" && river) ask({ type: "water", x }); else if (!wet && (mode === "free" || (mode === "go" && !go.run))) ask({ type: "spot", s: nearest(x, y) });
  });
  const DOOR = { "sec-games": "arcade", "sec-software": "lab", "sec-printing": "workshop", films: "billboard", about: "signpost", book: "lectern" };
  addEventListener("gz:open", (e) => { const st = g && sp && on && DOOR[e.detail] && g.stations.find((q) => q.key === DOOR[e.detail]); if (st && (mode === "free" || (mode === "go" && !go.run))) { goal = st.key; ask({ type: "spot", s: st.s, stay: 3000 }); } });
  document.addEventListener("visibilitychange", wake);
  const heard = (ev, key, f) => addEventListener(ev, (e) => { if (on && sp && !document.hidden) { const k = f ? f(e) : key; if (k && LINES[k]) say(LINES[k]); } });
  addEventListener("gz:crew", () => { quiet = true; }); addEventListener("gz:landed", () => setTimeout(() => { quiet = false; }, 4000));
  heard("gz:open", "", (e) => (Math.random() < 0.6 ? (String(e.detail).startsWith("p-") ? "project" : e.detail) : "")); heard("gz:painted", "painted"); heard("gz:crew", "crew"); heard("gz:liftoff", "launch"); heard("gz:landed", "landed"); heard("gz:bite", "bite"); heard("gz:fish", "", (e) => e.detail);
  addEventListener("gz:wall", (e) => { paused = e.detail; if (!paused) wake(); });
  window.gzWho = () => (sp && on ? { x: sp.x, y: sp.y, busy: mode !== "free" || talk === "walk", trip: mode === "boat" || mode === "leap" || mode === "fish" || (mode === "go" && go.run) } : null);
  /* taken off the map he still comes when someone wants to fish or paddle */
  function show(v) { on = v; if (sp) sp.el.hidden = !v; bub.classList.remove("on"); if (v) wake(); }
  return {
    ready, walkToDock, cast, tip, leaveDock, where: () => (sp ? [sp.x, sp.y, mode !== "free", mode, boat && boat.n] : null),
    set: show,
    layout(geo) { part = g && sp ? s / g.track.total : null; if (g && g.mode !== geo.mode) part = null; g = geo; if (g.off.has("jurek") !== away) { away = !away; show(!away); } place(); },
  };
}
