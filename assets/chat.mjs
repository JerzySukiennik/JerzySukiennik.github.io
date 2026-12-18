/* Gzowo Labs helper: the robot holds up its sign on the plot. A click opens a chat bubble that talks to the guide's worker. */

import { Sprite, sheet } from "/assets/sprite.mjs";
import { calm } from "/assets/util.mjs";

const CHIPS = ["What should I play first?", "Show me something weird", "How do the rockets fly?", "What can I do here?"];
const HELLO = "Hi! Tell me what you are in the mood for and I will point you to the right thing.";

export function create({ stage, desk, data }) {
  const URL_ = document.getElementById("desk").dataset.chat;
  let g = null, sp = null, seen = true, t = 0, box = null, log = null, input = null, busy = false, hist = [], hi = 0, loop = 0;
  try { hist = JSON.parse(sessionStorage.getItem("gl-chat") || "[]").slice(-12); } catch (e) {}
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "spot sm robot"; btn.dataset.robot = ""; btn.setAttribute("aria-label", "Need help? Ask the robot"); btn.setAttribute("aria-expanded", "false");
  stage.append(btn);
  sheet("robot").then((S) => { sp = new Sprite(S, btn, "bot"); sp.play("hi", 11); hi = 1; if (g) place(); btn.classList.add("on"); run(); });
  function run() { clearTimeout(loop); if (!sp || calm || document.hidden || !seen || document.documentElement.classList.contains("painting")) return; const n = performance.now(); sp.step(Math.min(0.2, (n - t) / 1000)); t = n; if (hi && sp.anim === "hi" && sp.t >= sp.a.n * hi) { hi = 0; sp.play("idle", 9); } loop = setTimeout(run, 70); }
  new IntersectionObserver((l) => { seen = l[0].isIntersecting; run(); }).observe(btn);
  document.addEventListener("visibilitychange", run); addEventListener("gz:wall", () => setTimeout(run));
  function place() { const a = sp.S.a.idle, k = (g.person / 64) * 1.02 * g.robot.k; sp.scale(k); const w = a.w * k, h = a.h * k; btn.style.cssText = `left:${g.robot.x - w / 2}px;top:${g.robot.y - h + 4 * k}px;width:${w}px;height:${h}px;z-index:${Math.round(g.robot.zi)}${g.robot.off ? ";visibility:hidden" : ""}`; sp.el.style.transform = ""; }

  let names = null; setTimeout(() => data().then((d) => (names = Object.fromEntries(d.projects.map((p) => [p.slug, p.name])))).catch(() => {}), 3000);
  /* a link in an answer opens its window and the chat steps aside */
  addEventListener("gz:open", () => { if (box && !box.hidden) shut(); });
  function link(p, text) {
    const re = /\[([^\]]+)\]\((https:\/\/gzowo\.fun[^)\s]*|\/[^)\s]*)\)|(https:\/\/gzowo\.fun\/[^\s)]*)/g; let last = 0, m;
    while ((m = re.exec(text))) { p.append(text.slice(last, m.index)); let h = "/"; try { h = new URL((m[2] || m[3]).replace(/[.,]+$/, ""), location.href).pathname; } catch (e) {} const slug = (h.match(/^\/p\/([a-z0-9-]+)\/?$/) || [])[1], pj = slug && names && names[slug]; const a = document.createElement("a"); a.href = h; a.dataset.nav = ""; a.textContent = m[1] || pj || m[3].replace("https://", "").replace(/[.,]+$/, ""); if (!m[1] && /[.,]$/.test(m[3])) { p.append(a); p.append(m[3].slice(-1)); last = re.lastIndex; continue; } p.append(a); last = re.lastIndex; }
    p.append(text.slice(last));
  }
  function bubble(who, text) { const e = document.createElement("div"); e.className = "msg " + who; if (who === "bot") link(e, text); else e.textContent = text; log.append(e); if (!calm) e.animate([{ transform: "translateY(10px) scale(.96)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 240, easing: "cubic-bezier(.2,.9,.3,1)" }); log.scrollTop = log.scrollHeight; return e; }
  async function ask(text) {
    text = text.trim().slice(0, 300); if (!text || busy) return;
    const c = log.querySelector(".chips"); if (c) c.remove();
    bubble("me", text); hist.push({ role: "user", content: text }); busy = true; box.classList.add("busy");
    const wait = bubble("bot", ""); wait.classList.add("typing"); wait.innerHTML = "<i></i><i></i><i></i>";
    let out = "";
    try { const r = await fetch(URL_, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: hist.slice(-8) }) }), d = await r.json(); out = d.reply; if (r.ok && out) hist.push({ role: "assistant", content: out }); else hist.pop(); } catch (e) { hist.pop(); out = "I could not get through. Check your connection and ask again."; }
    wait.remove(); bubble("bot", out || "That did not work. Ask me again in a moment."); if (sp) { sp.play("hi", 11); hi = 1; }
    try { sessionStorage.setItem("gl-chat", JSON.stringify(hist.slice(-12))); } catch (e) {}
    busy = false; box.classList.remove("busy");
  }
  function build() {
    box = document.createElement("section"); box.className = "chat"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Ask the robot");
    box.innerHTML = `<header><b>Ask the robot</b><button type="button" class="tb-x" data-chat-x aria-label="Close chat"></button></header><div class="log" aria-live="polite"></div><form><input type="text" maxlength="300" placeholder="Ask anything about the site" aria-label="Your question" autocomplete="off"><button class="btn go" type="submit">Send</button></form><p class="fine">AI can be wrong.</p>`;
    document.body.append(box); log = box.querySelector(".log"); input = box.querySelector("input");
    bubble("bot", HELLO); hist.forEach((m) => bubble(m.role === "user" ? "me" : "bot", m.content));
    if (!hist.length) { const c = document.createElement("div"); c.className = "chips"; CHIPS.forEach((q) => { const b = document.createElement("button"); b.type = "button"; b.textContent = q; b.addEventListener("click", () => ask(q)); c.append(b); }); log.append(c); }
    box.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); const v = input.value; input.value = ""; ask(v); });
    box.querySelector("[data-chat-x]").addEventListener("click", shut);
    box.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); shut(); btn.focus(); } });
  }
  const K = () => { const r = btn.getBoundingClientRect(), b = box.getBoundingClientRect(); box.style.transformOrigin = `${Math.max(0, Math.min(b.width, r.left + r.width / 2 - b.left))}px ${Math.max(0, Math.min(b.height, r.top + r.height / 2 - b.top))}px`; return [{ transform: "scale(.6)", opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: "none", opacity: 1 }]; };
  function open() { if (!box) build(); desk.close(); box.hidden = false; btn.setAttribute("aria-expanded", "true"); const r = btn.getBoundingClientRect(); if (g.mode === "wide") { const w = box.offsetWidth, h = box.offsetHeight; box.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.right + 6 + w < innerWidth ? r.right + 6 : r.left - w - 6)) + "px"; box.style.top = Math.max(12, Math.min(innerHeight - h - 70, r.bottom - h)) + "px"; } else box.style.left = box.style.top = ""; box.getAnimations().forEach((a) => a.cancel()); if (!calm) box.animate(K(), { duration: 380, easing: "cubic-bezier(.2,1.2,.35,1)" }); log.scrollTop = 1e6; if (matchMedia("(hover:hover)").matches) input.focus({ preventScroll: true }); }
  function shut() { if (!box || box.hidden) return; btn.setAttribute("aria-expanded", "false"); if (calm) { box.hidden = true; return; } box.animate(K().reverse(), { duration: 180, easing: "ease-in" }).finished.then(() => { box.hidden = true; }).catch(() => {}); }
  addEventListener("gz:wall", (e) => { if (e.detail) shut(); });
  addEventListener("gz:open", () => { if (innerWidth < 1100) shut(); });
  return { isOpen: () => !!box && !box.hidden, close: shut, toggle() { box && !box.hidden ? shut() : open(); }, open, layout(geo) { g = geo; if (sp) place(); if (box && !box.hidden) shut(); } };
}
