/* Gzowo Labs guestbook: a real book that opens from the lectern. Turn the pages to read, sign on the last one. Entries can only be added. */

import { DB, LOCAL, bad, store, calm, esc } from "/assets/util.mjs";

const PATH = LOCAL ? "guestbookDev" : "guestbook", PER = 4, MAX = 300;
const when = (t) => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }); };

export function create({ desk }) {
  let list = null, at = 0, el = null, busy = false, pend = 0;
  const load = () => fetch(`${DB}/${PATH}.json?orderBy=%22$key%22&limitToLast=400`).then((r) => r.json()).then((d) => { list = Object.keys(d || {}).map((k) => d[k]).filter((e) => e && typeof e.n === "string" && typeof e.m === "string" && !bad(e.n) && !bad(e.m)).reverse(); });
  const narrow = () => innerWidth < 760;
  const pages = () => { const p = [signPage()]; const L = list || []; for (let i = 0; i < Math.max(1, Math.ceil(L.length / PER)); i++) p.push(readPage(L.slice(i * PER, i * PER + PER), i)); if (!narrow() && p.length % 2) p.push('<div class="pg-empty"></div>'); return p; };
  const readPage = (es, i) => (es.length ? es.map((e) => `<article><p>${esc(e.m)}</p><b>${esc(e.n)}</b><time>${when(e.t)}</time></article>`).join("") : `<p class="pg-note">${list ? "No one has signed yet. The first line is yours." : "Opening the book"}</p>`) + `<i class="pg-n">${i + 1}</i>`;
  const signPage = () => `<form class="sign"><h3>Sign the book</h3><label>Your name<input name="n" maxlength="30" autocomplete="nickname" value="${esc(store("gl-gb-name") || "")}"></label><label>Your message<textarea name="m" rows="5" maxlength="${MAX}"></textarea></label><button class="btn go" type="submit">Sign</button><p class="sign-s" role="status"></p></form>`;
  function draw() {
    if (!el) return;
    const P = pages(), n = narrow() ? 1 : 2; at = Math.max(0, Math.min(at, P.length - n)); if (n === 2) at -= at % 2;
    const old = el.querySelector("form"), keep = old ? [old.n.value, old.m.value] : null;
    el.querySelector(".book").innerHTML = `<div class="pg l">${P[at]}</div>${n === 2 ? `<div class="pg r">${P[at + 1]}</div>` : ""}`;
    if (keep) { const f = el.querySelector("form"); if (f) { f.n.value = keep[0] || f.n.value; f.m.value = keep[1]; } }
    el.querySelector("[data-prev]").disabled = at === 0; el.querySelector("[data-next]").disabled = at + n >= P.length;
    el.querySelector(".book-c").textContent = list ? `${list.length} ${list.length === 1 ? "signature" : "signatures"}` : "";
  }
  async function turn(d) {
    if (busy) { pend = d; return; } const n = narrow() ? 1 : 2, P = pages(), to = at + d * n; if (to < 0 || to >= P.length) return;
    if (calm) { at = to; draw(); return; }
    busy = true;
    const book = el.querySelector(".book"), leaf = document.createElement("div"); leaf.className = "leaf " + (d > 0 ? "next" : "prev") + (n === 1 ? " one" : "");
    const front = n === 1 ? P[d > 0 ? at : to] : d > 0 ? P[at + 1] : P[to + 1], back = n === 1 ? "" : d > 0 ? P[to] : P[at];
    leaf.innerHTML = `<div class="pg r">${front}</div><div class="pg l">${back}</div>`;
    const cur = at; at = to;
    if (d > 0) { draw(); if (n === 2) book.querySelector(".pg.l").innerHTML = P[cur]; } else if (n === 2) { draw(); book.querySelector(".pg.r").innerHTML = P[cur + 1]; }
    book.append(leaf); leaf.querySelectorAll("input,textarea,button").forEach((x) => (x.tabIndex = -1));
    const A = "rotateY(0)", B = n === 1 ? "rotateY(-125deg)" : "rotateY(-180deg)";
    await leaf.animate(d > 0 ? [{ transform: A }, { transform: B }] : [{ transform: B }, { transform: A }], { duration: 620, easing: "cubic-bezier(.45,.05,.2,1)", fill: "forwards" }).finished.catch(() => {});
    leaf.remove(); draw(); busy = false; if (pend) { const q = pend; pend = 0; setTimeout(() => turn(q), 30); }
  }
  async function sign(f) {
    const say = (t, b) => { const s = f.querySelector(".sign-s"); s.textContent = t; s.classList.toggle("bad", !!b); }, n = f.n.value.trim().replace(/\s+/g, " "), m = f.m.value.trim();
    if (!n) { say("Write your name first.", 1); f.n.focus(); return; } if (!m) { say("Write a few words first.", 1); f.m.focus(); return; }
    if (bad(n) || bad(m)) { say("That one cannot go in the book. Keep it friendly.", 1); return; }
    const left = 45000 - (Date.now() - (+store("gl-gb-last") || 0)); if (left > 0) { say(`You can sign again in ${Math.ceil(left / 1000)} seconds.`, 1); return; }
    const b = f.querySelector("button"); b.disabled = true; say("Signing");
    try { const r = await fetch(`${DB}/${PATH}.json`, { method: "POST", body: JSON.stringify({ n, m, t: { ".sv": "timestamp" } }) }); if (!r.ok) throw 0; store("gl-gb-last", String(Date.now())); store("gl-gb-name", n); (list = list || []).unshift({ n, m, t: Date.now() }); f.m.value = ""; draw(); const a = el.querySelector(".pg.r article"); if (a && !calm) a.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 900, easing: "cubic-bezier(.4,0,.2,1)" }); const s = el.querySelector(".sign-s"); if (s) s.textContent = "Signed. Thank you."; }
    catch (e) { b.disabled = false; say("That did not go through. Try again.", 1); }
  }
  return {
    open() {
      const was = desk.find("guestbook"); el = desk.open({ id: "guestbook", title: "Guestbook", icon: "book", cls: "w-book", body: `<div class="book-w"><div class="book"></div><div class="book-b"><button class="btn" type="button" data-prev>Back</button><span class="book-c"></span><button class="btn" type="button" data-next>Turn the page</button></div></div>` });
      if (was !== el) { at = 0; el.addEventListener("click", (e) => { if (e.target.closest("[data-next]")) turn(1); else if (e.target.closest("[data-prev]")) turn(-1); }); el.addEventListener("submit", (e) => { e.preventDefault(); sign(e.target); }); el.addEventListener("keydown", (e) => { if (e.target.matches("input,textarea")) return; if (e.key === "ArrowRight") turn(1); if (e.key === "ArrowLeft") turn(-1); }); }
      draw(); if (!list) load().then(draw).catch(() => { list = null; const p = el.querySelector(".pg-note"); if (p) p.textContent = "The book did not open. Close it and try again."; });
    },
  };
}
