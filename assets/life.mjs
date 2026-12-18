/* Gzowo Labs life on the map: drifting clouds, the sun, a sailboat, a gull, butterflies, glints and jumping fish. Plain CSS, nothing runs every frame. */

import { R, calm } from "/assets/util.mjs";

export function pix(frames, pal) {
  const w = frames[0][0].length, h = frames[0].length;
  let body = "";
  frames.forEach((rows, f) => rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const col = pal[row[x]]; if (!col) continue; let run = 1; while (row[x + run] === row[x]) run++; body += `<rect x="${x + f * w}" y="${y}" width="${run}" height="1" fill="${col}"/>`; x += run - 1; } }));
  return `url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * frames.length}" height="${h}" viewBox="0 0 ${w * frames.length} ${h}" preserveAspectRatio="none" shape-rendering="crispEdges">${body}</svg>`)}')`;
}
const FLY = (a, e) => pix([["AE...EA", "AAA.AAA", ".AABAA.", "..ABA..", ".AA.AA.", "......."], ["...E...", "..AAA..", "...B...", "..ABA..", "...A...", "......."]], { A: a, E: e, B: "#2b1d2e" });
const DRAG = pix([["..k....k..", "kbbk..kbbk", ".kbbkkbbk.", "...kddk...", "....dd....", "....dd....", "....d....."], ["..........", "kkkk..kkkk", "kbbbkkbbbk", "...kddk...", "....dd....", "....dd....", "....d....."]], { k: "#e8f8ff", b: "#9ee3ff", d: "#1f7fd1" });
const BIRD = pix([["k.....k", ".k...k.", "..k.k..", "...k..."], [".......", "kk...kk", "..k.k..", "...k..."]], { k: "#2b3445" });
const FISH = pix([["..LLLL...", ".XXXXXE.T", "XXXXXXXTT", ".DDDDDD.T", "..DDDD..."]], { L: "#e8f6ff", X: "#9ec7e6", D: "#5f93bd", E: "#1d2a35", T: "#7fb0d6" });

export function createLife({ world, stage }) {
  const sky = document.createElement("div"), low = document.createElement("div");
  sky.className = "life-sky"; low.className = "life"; sky.setAttribute("aria-hidden", "true"); low.setAttribute("aria-hidden", "true");
  world.insertBefore(sky, world.querySelector(".spot-wall") || stage); stage.append(low);
  let g = null;
  const add = (host, cls, b, css = "") => { const e = document.createElement("i"); e.className = cls; e.style.cssText = `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;${css}`; host.append(e); return e; };
  const img = (n) => `background-image:url(/assets/map/${n}.webp);`;

  function ripple(x, y, w) { const e = add(low, "splash", { x: x - w / 2, y: y - w * 0.15, w, h: w * 0.3 }, `z-index:${Math.round(y)}`); setTimeout(() => e.remove(), 900); }
  function jump() {
    setTimeout(jump, R(6000, 14000));
    if (!g || document.hidden || document.documentElement.classList.contains("painting")) return;
    const w = 34 * g.s, x = R(0.08, 0.86) * g.V, y = g.river[0] + (g.river[1] - g.river[0]) * R(0.45, 0.8), dir = Math.random() < 0.5 ? -1 : 1;
    const e = add(low, "fish", { x, y, w, h: w * 0.56 }, `background-image:${FISH};z-index:${Math.round(y)};--d:${dir};--j:${62 * g.s}px;--l:${80 * g.s * dir}px`);
    ripple(x + w / 2, y, w); setTimeout(() => ripple(x + 80 * g.s * dir + w / 2, y, w), 760); setTimeout(() => e.remove(), 900);
  }
  if (!calm) setTimeout(jump, 5000);

  return {
    ripple,
    layout(geo) {
      g = geo; sky.textContent = ""; low.textContent = "";
      if (!g.sun.off) add(sky, "sun", g.sun, img("sun"));
      g.clouds.forEach((c, i) => { const trip = g.W + c.w, T = trip / ((5 + (i % 3) * 2.2) * g.s); add(sky, "cloud", { ...c, x: -c.w }, `${img(c.sprite)}--trip:${trip}px;animation-duration:${T.toFixed(0)}s;animation-delay:${(-T * (c.x + c.w) / trip).toFixed(1)}s${calm ? `;transform:translateX(${(c.x + c.w).toFixed(0)}px)` : ""}`); });
      const [top, bot] = g.river;
      for (let i = 0; i < g.W / 95; i++) add(low, "glint", { x: R(0, g.W), y: top + (bot - top) * R(0.25, 0.9), w: R(7, 18) * g.s, h: Math.max(1, g.s) }, `z-index:${Math.round(top)};animation-delay:${-R(0, 5).toFixed(1)}s;animation-duration:${R(2.6, 5).toFixed(1)}s`);
      g.boats.forEach((b) => add(low, "boat", b, `${img(b.sprite)}z-index:${Math.round(b.zi)}`));
      if (!g.gull.off) add(low, "gull", g.gull, `${img("gull")}z-index:${Math.round(g.gull.base)}`);
      /* smoke from the workshop chimney, dragonflies over still water, now and then birds */
      const W_ = g.places.workshop; if (W_ && !W_.off && !calm) { const e = add(low, "smoke", { x: W_.x + W_.w * (W_.flip ? 0.695 : 0.305) - 6 * g.s, y: W_.y - 4 * g.s, w: 12 * g.s, h: 12 * g.s }, `z-index:${Math.round(W_.zi) + 1}`); e.innerHTML = "<b></b><b></b><b></b>"; }
      const pond = g.soil.filter((q) => q.m === "water" && q.p.every(([, y]) => y < g.river[0] - 10 * g.s)).sort((a, b) => b.r - a.r)[0];
      if (pond && !calm) for (let i = 0; i < 2; i++) { const [px, py] = pond.p[Math.floor(pond.p.length / 2)], d = 12 * g.s, e = add(low, "fly drag", { x: px + (i ? -1 : 1) * pond.r * 0.4, y: py - 26 * g.s - i * 10 * g.s, w: d * 1.4, h: d }, `z-index:${Math.round(py) + 80};animation-duration:${9 + i * 4}s;animation-delay:${-i * 3}s`); e.innerHTML = `<b style="background-image:${DRAG}"></b>`; }
      if (!calm) { const e = add(sky, "birds", { x: -60 * g.s, y: g.horizon * 0.28, w: 60 * g.s, h: 30 * g.s }, `--trip:${g.W + 140 * g.s}px`); e.innerHTML = [0, 1, 2, 3].map((i) => `<b style="left:${[0, 14, 26, 9][i] * g.s}px;top:${[8, 0, 12, 20][i] * g.s}px;background-image:${BIRD};animation-delay:${-i * 0.13}s"></b>`).join(""); }
      const f = 13 * g.s, spots = g.mode === "tall" ? [[273, 520], [136, 980], [312, 1600]] : [[0.3, 0.72], [0.66, 0.74], [0.5, 0.8]];
      spots.forEach(([x, y], i) => { const e = add(low, "fly", { x: g.px(x), y: g.py(y), w: f, h: f }, `z-index:${Math.round(g.py(y)) + 60};animation-duration:${11 + i * 3}s;animation-delay:${-i * 4}s`); e.innerHTML = `<b style="background-image:${i % 2 ? FLY("#ffd84a", "#c98a12") : FLY("#ffffff", "#8fa4d8")}"></b>`; });
    },
  };
}
