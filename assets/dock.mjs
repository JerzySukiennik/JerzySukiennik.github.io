/* The Tower toolbar: a pixel-panel dock that slides up from the bottom while you paint the tower wall. Tools, a row of paint
   swatches, sizes, caps, undo, zoom and Done, all driven through the wall core's host api. */

import { wallIcon, paintOp, SIZE_TOP } from "/assets/mural.mjs";
import { picker, cutter } from "/assets/stencil.mjs";
import { api as bank, ensure } from "/assets/bank.mjs";

const TOOLS = [["spray", "Spray"], ["chalk", "Chalk"], ["neon", "Neon"], ["bands", "Rainbow"], ["roller", "Roller"], ["eraser", "Eraser"], ["wipe", "Wipe"], ["tape", "Tape"], ["stencil", "Stencils"]];
const PAL = ["#111111", "#e5352b", "#f28a1d", "#f5c518", "#33a852", "#18a99a", "#2f7de1", "#7d4cdb", "#c543c9", "#f27ab0", "#ffffff"];
const DOTS = [4, 6, 8, 11, 14, 18, 22, 26];
const METAL = { chrome: "linear-gradient(160deg,#f4f6f8,#8e959e 45%,#e7eaee 60%,#6d747d)", gold: "linear-gradient(160deg,#fff2b0,#c8962a 45%,#ffe08a 60%,#9a6a12)" };
const swatch = (c) => (c === "rainbow" ? "conic-gradient(#ff2d2d,#ff8a00,#ffe600,#38e03b,#00e5ff,#2f6bff,#b14bff,#ff2d2d)" : METAL[c] || c);
const PAINT = new Set(["spray", "chalk", "neon", "roller"]);

export function createDock(root, api, opts) {
  const el = document.createElement("div");
  el.className = "dk";
  el.hidden = true;
  el.setAttribute("role", "toolbar");
  el.setAttribute("aria-label", "Wall tools");
  el.innerHTML = `<div class="dk-pop" hidden></div>
<div class="dk-row">
  <div class="dk-g dk-tools">${TOOLS.map(([id, n]) => `<button type="button" class="dk-b" data-tool="${id}" aria-label="${n}" aria-pressed="false" title="${n}">${wallIcon(id, 24)}${id === "roller" ? '<span class="dk-gauge"><i></i></span>' : ""}</button>`).join("")}</div>
  <div class="dk-g dk-pal">${PAL.map((c) => `<button type="button" class="dk-sw" data-col="${c}" style="background:${c}" aria-label="Color ${c}"></button>`).join("")}<button type="button" class="dk-sw dk-more" data-pop="color" aria-label="More colors"><i></i></button></div>
  <div class="dk-g dk-side">
    <button type="button" class="dk-b dk-size" data-pop="size" aria-label="Brush size" title="Size"><i></i></button>
    <button type="button" class="dk-b" data-pop="caps" aria-label="Spray cap" title="Cap">${wallIcon("caps", 24)}</button>
    <button type="button" class="dk-b" data-act="undo" aria-label="Undo" title="Undo">${wallIcon("undo", 24)}</button>
    <button type="button" class="dk-b" data-act="redo" aria-label="Redo" title="Redo">${wallIcon("redo", 24)}</button>
    <button type="button" class="dk-b" data-act="zout" aria-label="Zoom out" title="Zoom out">${wallIcon("zout", 24)}</button>
    <button type="button" class="dk-b" data-act="zin" aria-label="Zoom in" title="Zoom in">${wallIcon("zin", 24)}</button>
    <button type="button" class="dk-done" data-act="done">Done</button>
  </div>
</div>`;
  const say = document.createElement("span");
  say.className = "dk-say";
  say.setAttribute("aria-live", "polite");
  const dlg = document.createElement("div");
  dlg.className = "dk-dlg";
  dlg.addEventListener("pointerdown", (e) => e.stopPropagation());
  root.append(el, say, dlg);
  let pick = null, cut = null;
  const place = (st) => { if (pick) pick.close(); api.set({ tool: "stencil" }); if (opts.center) opts.center(); api.stencil(st); shout(st.name || "Stencil"); sync(); };
  function stencils() {
    if (!pick) {
      pick = picker(dlg, { onPick: place, onCut: () => cut.open(), onPicture: (f) => cut.picture(f), onDescribe: () => cut.describe() });
      cut = cutter(dlg, { onSave: place, draw: (prompt) => ensure().then(() => bank("/wall/stencil", { prompt })) });
    }
    pick.toggle();
  }
  const pop = el.querySelector(".dk-pop");
  let open = false, fan = "", sayT = 0, closing = 0;

  function shout(t) {
    say.textContent = t;
    say.classList.add("on");
    clearTimeout(sayT);
    sayT = setTimeout(() => say.classList.remove("on"), 1100);
  }
  function shut() { fan = ""; pop.hidden = true; pop.innerHTML = ""; el.querySelectorAll("[data-pop]").forEach((b) => b.classList.remove("is-open")); }
  function openPop(id, btn) {
    if (fan === id) { shut(); return; }
    shut();
    fan = id;
    btn.classList.add("is-open");
    const st = api.get();
    if (id === "size") {
      pop.innerHTML = DOTS.map((px, i) => `<button type="button" class="dk-o${Math.round(st.size) === i ? " on" : ""}" data-v="${i}" aria-label="Size ${i + 1}"><i class="dk-dot" style="width:${px}px;height:${px}px"></i></button>`).join("");
    } else if (id === "caps") {
      pop.innerHTML = st.heads.map((h) => `<button type="button" class="dk-o dk-cap${h.id === st.head ? " on" : ""}" data-v="${h.id}" aria-label="${h.name}"><canvas data-cap="${h.id}"></canvas><span>${h.name}</span></button>`).join("");
      const col = st.tool === "spray" ? st.color : st.hex, d = Math.min(2, devicePixelRatio || 1);
      pop.querySelectorAll("[data-cap]").forEach((cv) => {
        cv.width = Math.round(52 * d); cv.height = Math.round(28 * d);
        const x = cv.getContext("2d"), pts = [], cap = cv.dataset.cap;
        x.fillStyle = "#a4503a"; x.fillRect(0, 0, cv.width, cv.height);
        for (let i = 0; i <= 20; i++) pts.push(7 * d + (i / 20) * 38 * d, 14 * d + Math.sin((i / 20) * Math.PI * 2) * 6 * d);
        paintOp({ id: "-dock-" + cap + col, p: 0, k: "d", c: /^#|chrome|gold|rainbow/.test(col) ? col : "#ffffff", h: cap === "std" ? undefined : cap, w: 4.5 * d, d: pts }, x, { x0: 0, y0: 0, r: 1 });
      });
    } else {
      const extra = ["chrome", "gold", ...(st.rainbow ? ["rainbow"] : []), ...(st.recent || []).filter((x) => /^#/.test(x) && !PAL.includes(x)).slice(0, 6)];
      pop.innerHTML = `<label class="dk-pick"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(st.cur) ? st.cur : "#e5352b"}"><span>Any color</span></label>` + extra.map((c) => `<button type="button" class="dk-sw" data-v="${c}" style="background:${swatch(c)}" aria-label="${c}"></button>`).join("");
      pop.querySelector("input").addEventListener("input", (e) => color(e.target.value, true));
    }
    pop.hidden = false;
    const r = btn.getBoundingClientRect(), er = el.getBoundingClientRect(), pw = pop.offsetWidth;
    pop.style.left = Math.max(6, Math.min(er.width - pw - 6, r.left - er.left + r.width / 2 - pw / 2)) + "px";
  }
  function color(c, quiet) {
    const st = api.get();
    api.set(st.tool === "eraser" || st.tool === "wipe" || st.tool === "tape" ? { tool: "spray", color: c, keep: c } : { color: c, keep: c });
    if (!quiet) shout(c === "chrome" ? "Chrome" : c === "gold" ? "Gold" : c === "rainbow" ? "Rainbow" : "Color");
    sync();
  }

  el.addEventListener("pointerdown", (e) => e.stopPropagation());
  el.addEventListener("click", (e) => {
    const o = e.target.closest(".dk-pop [data-v]");
    if (o) {
      const v = o.dataset.v;
      if (fan === "size") { api.set({ size: +v }); shout(`Size ${+v + 1} of ${SIZE_TOP + 1}`); }
      else if (fan === "caps") { api.set({ head: v, tool: "spray" }); const h = api.get().heads.find((x) => x.id === v); shout(h ? h.name + " cap" : "Cap"); }
      else color(v);
      shut(); sync(); return;
    }
    const b = e.target.closest("button");
    if (!b || !el.contains(b)) return;
    if (b.dataset.tool) {
      shut();
      const t = b.dataset.tool;
      if (t === "stencil") { if (!api.get().sheets || api.get().tool === "stencil") stencils(); }
      else if (pick) pick.close();
      api.set({ tool: t }); shout(b.getAttribute("aria-label")); sync(); return;
    }
    if (b.dataset.col) { shut(); color(b.dataset.col); return; }
    if (b.dataset.pop) { openPop(b.dataset.pop, b); return; }
    shut();
    const a = b.dataset.act;
    if (a === "undo") api.undo();
    else if (a === "redo") api.redo();
    else if (a === "zin") opts.zoom(1.6);
    else if (a === "zout") opts.zoom(1 / 1.6);
    else if (a === "done") opts.exit();
    sync();
  });

  function sync() {
    const st = api.get();
    el.querySelectorAll("[data-tool]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === st.tool)));
    const paint = PAINT.has(st.tool);
    el.querySelectorAll("[data-col]").forEach((b) => b.classList.toggle("on", paint && b.dataset.col === st.cur));
    const more = el.querySelector(".dk-more i");
    more.style.background = !PAL.includes(st.cur) ? swatch(st.cur) : "";
    more.parentNode.classList.toggle("on", paint && !PAL.includes(st.cur));
    const dot = el.querySelector(".dk-size i"), px = DOTS[Math.max(0, Math.min(7, Math.round(st.size)))];
    dot.style.width = dot.style.height = px + "px";
    el.querySelector('[data-act="redo"]').disabled = !st.redo;
    el.querySelector('[data-pop="caps"]').disabled = st.tool !== "spray";
  }

  return {
    get open() { return open; },
    get fan() { return !!fan; },
    show() { clearTimeout(closing); el.hidden = false; sync(); void el.offsetWidth; open = true; el.classList.add("on"); },
    hide() { shut(); if (pick) pick.close(); open = false; el.classList.remove("on"); say.classList.remove("on"); clearTimeout(closing); closing = setTimeout(() => { if (!open) el.hidden = true; }, 420); },
    shut,
    sync,
    shout,
    color,
    roll(q) { const g = el.querySelector(".dk-gauge i"); if (g) g.style.transform = `scaleX(${q})`; },
  };
}
