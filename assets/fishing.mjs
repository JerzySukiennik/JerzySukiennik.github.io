/* Gzowo Labs fishing: Jurek walks to the end of the dock, casts and waits. When the float dips, click anywhere to hook the fish. */

import { DB, PLOT, R, bad, esc, emit, wait, calm } from "/assets/util.mjs";
import { pix } from "/assets/life.mjs";

const SPECIES = [
  ["roach", "Roach", 30, 12, 35, "#aeb8c2", "#eef2f5", "#e3843a", "", 2.7],
  ["perch", "Perch", 24, 10, 45, "#9bb05a", "#e6e2b0", "#f09a3a", "stripes", 2.4],
  ["bream", "Bream", 12, 25, 70, "#b39256", "#e2d1a2", "#6b5a3a", "", 2.0],
  ["chub", "Chub", 10, 20, 60, "#8f9a8a", "#dfe3d8", "#c8873e", "", 2.9],
  ["crucian", "Crucian carp", 10, 10, 35, "#d6a23a", "#f1d68a", "#a8742a", "", 2.1],
  ["ide", "Ide", 6, 25, 70, "#b8a36a", "#efe4c2", "#d9873a", "", 2.7],
  ["pike", "Pike", 7, 40, 130, "#5d7f3a", "#d8e0b0", "#7a8a3a", "spots", 4.3],
  ["zander", "Zander", 5, 35, 90, "#8a9a86", "#e2e6d8", "#6f7a6a", "stripes", 3.7],
  ["asp", "Asp", 4, 40, 90, "#a9b6c2", "#eef2f6", "#7d8a96", "", 3.4],
  ["eel", "Eel", 3, 40, 120, "#4d5a3a", "#b8b088", "#3f4a2e", "", 9],
  ["catfish", "Catfish", 2, 60, 220, "#4a4f55", "#a8a39a", "#3a3f44", "whiskers", 4.6],
  ["boot", "Old boot", 4, 28, 30, "#5b3a20", "#3a2412", "#8a5a36", "boot", 1],
  ["golden", "Golden fish", 0.7, 15, 30, "#ffd84a", "#fff2a8", "#f0a81e", "shine", 2.4],
];
const BOB = pix([[".W.", "WWW", "OOO", ".O."]], { W: "#ffffff", O: "#e2463c" });

function fishArt(cv, sp) {
  const [, , , , , body, belly, fin, mark, shape] = sp, k = 6, W = 40, H = 18;
  cv.width = W * k; cv.height = H * k;
  const c = cv.getContext("2d");
  const px = (x, y, col) => { c.fillStyle = col; c.fillRect(Math.round(x) * k, Math.round(y) * k, k, k); };
  if (mark === "boot") {
    for (let y = 2; y < 16; y++) for (let x = 12; x < 22; x++) px(x, y, y < 4 ? fin : body);
    for (let y = 11; y < 16; y++) for (let x = 6; x < 22; x++) px(x, y, y === 15 ? belly : body);
    for (let x = 6; x < 22; x += 3) px(x, 15, "#1d140f");
    px(14, 6, "#d8c6a8"); px(16, 8, "#d8c6a8"); px(14, 10, "#d8c6a8");
    return;
  }
  const L = 30, h = Math.max(3, L / shape), cy = H / 2, x0 = 3;
  for (let x = 0; x < L; x++) {
    const t = x / L, half = (h / 2) * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, t * 1.05)))) * (t > 0.82 ? 1 - (t - 0.82) * 2.6 : 1);
    for (let y = -half; y <= half; y += 1) {
      const yy = cy + y;
      let col = y > half * 0.2 ? belly : body;
      if (mark === "stripes" && Math.floor(x / 4) % 2 === 0 && y < half * 0.2 && x > 4) col = "#3d4a2e";
      if (mark === "spots" && y < half * 0.3 && (x * 7 + Math.round(y) * 13) % 9 === 0) col = belly;
      if (Math.abs(y) > half - 1) col = "#1d2a35";
      px(x0 + x, yy, col);
    }
  }
  const tx = x0 + L - 1;
  for (let i = 0; i < 6; i++) for (let y = -i; y <= i; y++) px(tx + i, cy + y * 0.9, i === 5 || Math.abs(y) === i ? "#1d2a35" : fin);
  for (let i = 0; i < 6; i++) px(x0 + L * 0.4 + i, cy - h / 2 - Math.min(i, 5 - i) * 0.6 - 0.5, fin);
  px(x0 + L * 0.45, cy + h / 2 + 0.5, fin); px(x0 + L * 0.5, cy + h / 2 + 0.5, fin);
  px(x0 + 3, cy - h * 0.15, "#ffffff"); px(x0 + 3, cy - h * 0.15 + 0.01, "#ffffff");
  px(x0 + 4, cy - h * 0.15, "#111111");
  if (mark === "whiskers") for (let i = 0; i < 5; i++) { px(x0 - i, cy + 1 + i * 0.5, "#2a2e33"); px(x0 - i, cy - 0.5 - i * 0.3, "#2a2e33"); }
  if (mark === "shine") [[8, -1], [16, 1], [22, -2], [12, 2]].forEach(([x, y]) => px(x0 + x, cy + y, "#ffffff"));
}

function pickFish() {
  const total = SPECIES.reduce((a, s) => a + s[2], 0);
  let r = Math.random() * total;
  const sp = SPECIES.find((s) => (r -= s[2]) < 0) || SPECIES[0];
  const cm = Math.round(sp[3] + (sp[4] - sp[3]) * Math.random() ** 2.2);
  return { sp, cm };
}


export function create({ stage, desk }) {
  let g = null, state = "idle", run = 0, float = null, line = null, tip = null, at = [0, 0], raf = 0, hooked = null, mod = null;
  const jurek = () => import("/assets/jurek.mjs").then(() => window.gzLoad("jurek"));
  const put = (cls) => { const e = document.createElement("i"); e.className = cls; stage.append(e); return e; };

  function draw() {
    raf = 0;
    if (!float) return;
    const [tx, ty] = tip(), dx = at[0] - tx, dy = at[1] - ty;
    line.style.cssText = `left:${tx}px;top:${ty}px;width:${Math.hypot(dx, dy)}px;transform:rotate(${Math.atan2(dy, dx)}rad)`;
    float.style.transform = `translate(${at[0]}px,${at[1]}px)`;
    raf = requestAnimationFrame(draw);
  }
  function clear() { if (float) { float.remove(); line.remove(); } float = line = null; state = "idle"; hooked = null; }
  const fly = (a, b, ms, arc) => new Promise((res) => { const t0 = performance.now(), me = run; (function f(n) { const u = Math.min(1, (n - t0) / ms); if (me !== run) return res(); at = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * arc]; u < 1 ? requestAnimationFrame(f) : res(); })(t0); });

  async function start() {
    if (state === "bite") { hooked && hooked(true); return; }
    if (state !== "idle") return;
    const me = ++run, J = await jurek().catch(() => null);
    desk.close();
    if (!J) return; mod = J;
    J.set(true); state = "walking";
    await J.ready;
    if (!(await J.walkToDock()) || me !== run) { if (me === run) state = "idle"; return; }
    for (let left = 2; left--; ) {
    state = "casting";
    tip = await J.cast();
    if (me !== run) return;
    const to = [g.pier.end[0] + g.pier.dir * g.person * (g.mode === "tall" ? 0.95 : 1.25) + R(-8, 8) * g.s, g.pier.pond ? g.places.dock.base + 4 * g.s : g.river[0] + (g.river[1] - g.river[0]) * 0.62];
    float = put("float"); float.style.backgroundImage = BOB; line = put("line"); at = tip(); draw();
    await fly(tip(), to, 520, g.person * 0.7);
    if (me !== run) return;
    window.gzRipple(to[0], to[1], 46 * g.s);
    state = "waiting";
    const bite = R(2400, 6500); let t = 0;
    while (t < bite) { const d = Math.min(bite - t, R(800, 1600)); await wait(d); while (document.hidden && me === run) await wait(300); if (me !== run) return; t += d; if (t < bite) { float.classList.remove("nib"); void float.offsetWidth; float.classList.add("nib"); } }
    state = "bite"; float.classList.add("bite"); window.gzRipple(at[0], at[1], 70 * g.s); emit("gz:bite");
    const ok = await new Promise((res) => { hooked = res; setTimeout(() => res(false), 1400); });
    if (me !== run) return;
    /* after a miss the line comes in, he sighs and tries once more by himself, then walks back */
    if (!ok) { emit("gz:fish", "miss"); float.classList.remove("bite"); await fly(at.slice(), tip(), 300, g.person * 0.25); if (me !== run) return; clear(); await wait(700); if (me !== run) return; if (left) continue; J.leaveDock(); return; }
    window.gzRipple(at[0], at[1], 80 * g.s);
    await fly(at.slice(), tip(), 420, g.person * 0.5);
    clear(); show(pickFish()); return;
    }
  }
  /* any other wish ends the fishing */
  function cancel() { if (state === "idle" && !float) { if (mod) mod.leaveDock(); return; } run++; clear(); if (mod) mod.leaveDock(); }
  document.addEventListener("pointerdown", (e) => {
    if (state !== "bite" || desk.isOpen()) return; e.preventDefault(); e.stopPropagation(); hooked(true);
    const eat = (c) => { c.preventDefault(); c.stopPropagation(); }; addEventListener("click", eat, { capture: true, once: true }); setTimeout(() => removeEventListener("click", eat, true), 400);
  }, true);
  addEventListener("gz:open", (e) => { if (e.detail !== "fishing" && state !== "idle") cancel(); });
  addEventListener("gz:wish", () => { if (state !== "idle" || float) { run++; clear(); } });

  function say(body, again) {
    const el = desk.open({ id: "fishing", title: "Fishing", cls: "w-dialog", body: "<div></div>" });
    el.querySelector(".wb").innerHTML = `<div class="xb center">${body}<p class="acts"><button class="btn go" type="button" data-again>${again}</button><button class="btn" type="button" data-top>Records</button></p></div>`;
    return el;
  }
  document.addEventListener("click", (e) => {
    if (!e.target.closest('[data-win="fishing"]')) return;
    if (e.target.closest("[data-again]")) { desk.close(); setTimeout(start, 60); } else if (e.target.closest("[data-top]")) records();
  });
  addEventListener("gz:close", (e) => { if (e.detail === "fishing") setTimeout(() => { if (state === "idle") jurek().then((J) => J.leaveDock()); }, 500); });

  async function top() {
    try {
      const d = await (await fetch(`${DB}/${PLOT}/fish.json?orderBy=%22c%22&limitToLast=10`)).json();
      return Object.values(d || {}).filter((v) => v && typeof v.c === "number").sort((a, b) => b.c - a.c);
    } catch (e) { return null; }
  }

  async function show({ sp, cm }) {
    emit("gz:fish", sp[0] === "boot" ? "boot" : "caught");
    const what = sp[0] === "boot" ? "an old boot" : sp[0] === "golden" ? "the golden fish!" : `${/^[aeiou]/i.test(sp[1]) ? "an" : "a"} ${sp[1].toLowerCase()}`;
    const b = say(`<canvas class="fish-art"></canvas><p class="big">You caught ${what}</p><p>${sp[0] === "boot" ? "Size 44. Somebody is missing a boot." : `${cm} cm`}</p><div data-fish-rec></div>`, "Fish again");
    fishArt(b.querySelector("canvas"), sp);
    if (sp[0] === "boot") return;
    const list = await top();
    if (!list || !b.isConnected) return;
    if (list.length >= 10 && cm <= list[list.length - 1].c) return;
    const rec = b.querySelector("[data-fish-rec]");
    rec.innerHTML = `<form class="fish-form"><p><b>That is a top 10 catch!</b> Your name for the records:</p><p><input name="n" maxlength="16" required autocomplete="nickname" aria-label="Your name"> <button class="btn" type="submit">Save</button></p><p class="fish-note"></p></form>`;
    rec.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const n = String(new FormData(e.target).get("n") || "").trim().slice(0, 16), note = rec.querySelector(".fish-note");
      if (!n || bad(n) || !/^[\p{L}\p{N} ._'-]+$/u.test(n)) { note.textContent = "Pick a different name."; return; }
      e.target.querySelector("button").disabled = true;
      fetch(`${DB}/${PLOT}/fish.json`, { method: "POST", body: JSON.stringify({ n, s: sp[0], c: cm, t: { ".sv": "timestamp" } }) })
        .then((r) => { if (!r.ok) throw r.status; return r.json(); })
        .then((d) => { return records(); })
        .catch(() => { note.textContent = "The records are offline, try later."; e.target.querySelector("button").disabled = false; });
    });
  }

  async function records() {
    const here = desk.find("fishing"); if (here && here.classList.contains("is-out")) return;
    const b = say(`<p class="big">Biggest catches</p><table class="fish-top"><tbody><tr><td>Loading...</td></tr></tbody></table>`, "Go fishing");
    const list = await top();
    if (!b.isConnected) return;
    const name = (k) => (SPECIES.find((s) => s[0] === k) || [k, k])[1];
    b.querySelector("tbody").innerHTML = !list ? "<tr><td>The records are offline.</td></tr>" : !list.length ? "<tr><td>Nobody has caught anything yet. Be the first!</td></tr>"
      : list.map((v, i) => `<tr><td>${i + 1}.</td><td>${esc(v.n)}</td><td>${esc(name(v.s))}</td><td>${v.c} cm</td></tr>`).join("");
  }

  return { start, cancel, layout(geo) { g = geo; run++; clear(); } };
}
