/* Gzowo Labs views: pure functions that turn site data into window HTML, shared by tools/build.mjs and the browser. */

export const STATUS = { live: "Live", building: "Building", archive: "Archive", flown: "Flown", planned: "Planned" };
const BY_CATEGORY = { Game: "games", "Web app": "software", Experiment: "software", "AI model": "software", Hardware: "printing" };
export const sectionOf = (p) => p.section || BY_CATEGORY[p.category] || "software";
export const SICON = { rockets: "rocket", printing: "printer", games: "pad", software: "chip" };

export const esc = (v = "") =>
  String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const extern = (v = "") => {
  const s = String(v).trim();
  if (!s) return "";
  if (/^(https?:|mailto:|\/\/|\/|#)/i.test(s)) return s;
  return "https://" + s;
};

export const inSec = (ctx, key) => ctx.projects.filter((p) => sectionOf(p) === key);
export const countLabel = (ctx, key) => {
  if (key === "rockets") return `${ctx.rockets.fleet.length} rockets`;
  const n = inSec(ctx, key).length;
  return `${n} ${n === 1 ? "thing" : "things"}`;
};

const cdnImg = (url, w) => url.replace("/image/upload/", `/image/upload/w_${w},q_auto,f_auto/`);
const cdnVideo = (url) => url.replace("/video/upload/", "/video/upload/f_mp4,q_auto,w_720/").replace(/\.(mov|mp4)$/i, "") + ".mp4";
const cdnPoster = (url) => url.replace("/video/upload/", "/video/upload/so_1,w_720,f_jpg/").replace(/\.(mov|mp4)$/i, "") + ".jpg";

const ICONS = {
  sound: ["................", ".......kk.......", "......kak...k...", ".....kaak....k..", ".kkkkkaak..k..k.", ".kaaaaaak...k.k.", ".kaaaaaak...k.k.", ".kaaaaaak...k.k.", ".kaaaaaak...k.k.", ".kaaaaaak...k.k.", ".kkkkkaak..k..k.", ".....kaak....k..", "......kak...k...", ".......kk.......", "................", "................"],
  film: ["................", "kkkkkkkkkkkkkkkk", "kwkwkwkwkwkwkwkk", "kkkkkkkkkkkkkkkk", "kaaaaaaaaaaaaaak", "kaaaaaawaaaaaaak", "kaaaaaawwaaaaaak", "kaaaaaawwwaaaaak", "kaaaaaawwwwaaaak", "kaaaaaawwwaaaaak", "kaaaaaawwaaaaaak", "kaaaaaawaaaaaaak", "kaaaaaaaaaaaaaak", "kkkkkkkkkkkkkkkk", "kwkwkwkwkwkwkwkk", "kkkkkkkkkkkkkkkk"],
  rocket: [".......kk.......", "......kaak......", ".....kaaaak.....", ".....kwwwwk.....", ".....kwbbwk.....", ".....kwbbwk.....", ".....kwwwwk.....", ".....kwwwwk.....",
    "....kkwwwwkk....", "...kakwwwwkak...", "..kaakwwwwkaak..", "..kaakkkkkkaak..", "..kkk.kcck.kkk..", "......kcck......", ".......cc.......", "................"],
  printer: ["kkkkkkkkkkkkkkkk", "kggggggggggggggk", "kgkkkkkkkkkkkkgk", "kgk..........kgk", "kgk.kkkkkk...kgk", "kgk....kk....kgk", "kgk....kk....kgk", "kgk.....c....kgk",
    "kgk....aaa...kgk", "kgk...aaaaa..kgk", "kgk..aaaaaaa.kgk", "kgkkkkkkkkkkkkgk", "kggggggggggggggk", "kgggggggggbbgggk", "kkkkkkkkkkkkkkkk", "................"],
  pad: ["................", "................", "................", "...kkkkkkkkkk...", "..kggggggggggk..", ".kggkggggggaggk.", "kggkkkggggbgbggk", "kgggkggggggagggk",
    "kggggggggggggggk", "kgggggkkkkgggggk", "kggggk....kggggk", ".kggk......kggk.", "..kk........kk..", "................", "................", "................"],
  chip: ["................", "....k.k..k.k....", "....k.k..k.k....", "...kkkkkkkkkk...", ".kkkwwwwwwwwkkk.", "...kwaaaaaawk...", ".kkkwakkkkawkkk.", "...kwakwwkawk...",
    ".kkkwakwwkawkkk.", "...kwakkkkawk...", ".kkkwaaaaaawkkk.", "...kwwwwwwwwk...", "...kkkkkkkkkk...", "....k.k..k.k....", "....k.k..k.k....", "................"],
  book: ["................", "...kkkkkkkkkk...", "..kaaaaaaaaaak..", "..kaawwwwwwaak..", "..kaakkkkkkaak..", "..kaawwwwwwaak..", "..kaaaaaaaaaak..", "..kaaaaaaaaaak..",
    "..kaaaaaaaaaak..", "..kaaaaaaaaaak..", "..kaaaaaaaaaak..", "..kaaaaaaaaaak..", "..kkkkkkkkkkkk..", "..kwwwwwwwwwwk..", "..kkkkkkkkkkkk..", "................"],
  bricks: ["................", "................", "gggggggggggggggg", "rrrgrrrrrrrgrrrr", "rrrgrrrrrrrgrrrr", "gggggggggggggggg", "rrrrrrrgrrrrrrrg", "rrrrrrrgrrrrrrrg",
    "gggggggggggggggg", "rrrgrrrrrrrgrrrr", "rrrgrrrrrrrgrrrr", "gggggggggggggggg", "rrrrrrrgrrrrrrrg", "rrrrrrrgrrrrrrrg", "gggggggggggggggg", "................"],
  bubble: ["................", "...kkkkkkkkkk...", "..kwwwwwwwwwwk..", ".kwwwwkkkkwwwwk.", ".kwwwkwwwwkwwwk.", ".kwwwwwwwkwwwwk.", ".kwwwwwwkwwwwwk.", ".kwwwwwkwwwwwwk.",
    ".kwwwwwkwwwwwwk.", ".kwwwwwwwwwwwwk.", "..kwwwwkwwwwwk..", "...kkwwkkkkkk...", "....kwk.........", "....kk..........", "................", "................"],
  computer: ["................", ".kkkkkkkkkkkkkk.", ".kggggggggggggk.", ".kgkkkkkkkkkkgk.", ".kgkbbbbbbbbkgk.", ".kgkbcbbbbbbkgk.", ".kgkbbbbbbbbkgk.", ".kgkbbbbbbbbkgk.",
    ".kgkkkkkkkkkkgk.", ".kggggggggggggk.", ".kgggggggggaggk.", ".kkkkkkkkkkkkkk.", ".....kggggk.....", "...kkkkkkkkkk...", "...kggggggggk...", "...kkkkkkkkkk..."],
  search: ["................", "....kkkkk.......", "...kbbbbbk......", "..kbwbbbbbk.....", ".kbwbbbbbbbk....", ".kbbbbbbbbbk....", ".kbbbbbbbbbk....", ".kbbbbbbbbbk....", "..kbbbbbbbk.....", "...kbbbbbk......", "....kkkkkkk.....", ".........kck....", "..........kck...", "...........kck..", "............kk..", "................"],
  mail: ["................", "................", "................", ".kkkkkkkkkkkkkk.", ".kkwwwwwwwwwwkk.", ".kwkwwwwwwwwkwk.", ".kwwkwwwwwwkwwk.", ".kwwwkwwwwkwwwk.",
    ".kwwwwkkkkwwwwk.", ".kwwwwwwwwwwwwk.", ".kwwwwwwwwwwwwk.", ".kwwwwwwwwwwwwk.", ".kkkkkkkkkkkkkk.", "................", "................", "................"],
  globe: ["................", ".....kkkkkk.....", "...kkbbeebbkk...", "..kbbbeeeebbbk..", ".kbbbeeeeebbbbk.", ".kbbbbeeebbeebk.", "kbbbbbeebbeeeebk", "kbbbbbbbbbeeeebk",
    "kbbeebbbbbbeebbk", "kbeeeebbbbbbbbbk", ".kbeeeebbbbbbbk.", ".kbbeeebbbbbbbk.", "..kbbeebbbbbbk..", "...kkbbbbbbkk...", ".....kkkkkk.....", "................"],
  folder: ["................", "................", ".kkkkkk.........", "kccccccckkkkkkk.", "kcccccccccccccck", "kckkkkkkkkkkkkck", "kcccccccccccccck", "kcccccccccccccck",
    "kcccccccccccccck", "kcccccccccccccck", "kcccccccccccccck", "kcccccccccccccck", "kcccccccccccccck", "kkkkkkkkkkkkkkkk", "................", "................"],
  floppy: ["kkkkkkkkkkkkkkk.", "kaakggggggkaaak.", "kaakggkkggkaaak.", "kaakggkkggkaaaak", "kaakggggggkaaaak", "kaaakkkkkkaaaaak", "kaaaaaaaaaaaaaak", "kaakkkkkkkkkkaak",
    "kaakwwwwwwwwkaak", "kaakwkkkkkkwkaak", "kaakwwwwwwwwkaak", "kaakwkkkkkwwkaak", "kaakwwwwwwwwkaak", "kkkkkkkkkkkkkkkk", "................", "................"],
  star: ["................", ".......kk.......", "......kcck......", "......kcck......", ".....kcccck.....", "kkkkkkcccckkkkkk", ".kcccccccccccck.", "..kcccccccccck..",
    "...kcccccccck...", "....kcccccck....", "...kccckkccck...", "...kcck..kcck...", "..kcck....kcck..", "..kck......kck..", "..kk........kk..", "................"],
  doc: ["..kkkkkkkkk.....", "..kwwwwwwwkk....", "..kwwwwwwwkgk...", "..kwkkkkkwkkkk..", "..kwwwwwwwwwwk..", "..kwkkkkkkkkwk..", "..kwwwwwwwwwwk..", "..kwkkkkkkkkwk..",
    "..kwwwwwwwwwwk..", "..kwkkkkkkkkwk..", "..kwwwwwwwwwwk..", "..kwkkkkkkwwwk..", "..kwwwwwwwwwwk..", "..kkkkkkkkkkkk..", "................", "................"],
  person: ["................", ".....kkkkkk.....", "....kcccccck....", "....kckcckck....", "....kcccccck....", "....kcckkcck....", ".....kkkkkk.....", "......kbbk......",
    "...kkkkkkkkkk...", "..kbbbbbbbbbbk..", "..kbbbbbbbbbbk..", "..kbkbbbbbbkbk..", "..kbkbbbbbbkbk..", "..kkkaaaaaakkk..", "....kaakkaak....", "....kkk..kkk...."],
};
const PAL = { k: "#000000", w: "#ffffff", g: "#c0c0c0", d: "#808080", a: "#000080", b: "#008080", c: "#ffff00", e: "#008000", r: "#aa5500" };
function rects(name) {
  let out = "";
  ICONS[name].forEach((row, y) => {
    let x = 0;
    while (x < 16) {
      const ch = row[x];
      if (ch === ".") { x++; continue; }
      let run = 1;
      while (x + run < 16 && row[x + run] === ch) run++;
      out += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${PAL[ch]}"/>`;
      x += run;
    }
  });
  return out;
}

export const iconSprite = () =>
  `<svg xmlns="http://www.w3.org/2000/svg">${Object.keys(ICONS).map((n) => `<symbol id="i-${n}" viewBox="0 0 16 16" shape-rendering="crispEdges">${rects(n)}</symbol>`).join("")}</svg>\n`;

export const icon = (name, size = 16) =>
  `<svg class="px" viewBox="0 0 16 16" width="${size}" height="${size}" aria-hidden="true"><use href="/assets/icons.svg#i-${ICONS[name] ? name : "folder"}"/></svg>`;

export function win(o) {
  return `<section class="win${o.cls ? " " + o.cls : ""}" data-win="${esc(o.id)}"${o.route ? ` data-route="${esc(o.route)}"` : ""}${o.sec ? ` data-sec="${esc(o.sec)}"` : ""} role="dialog" aria-label="${esc(o.title)}"${o.hidden ? " hidden" : ""}>
<header class="tb">${o.back ? `<a class="tb-back" href="${esc(o.back[0])}" data-nav aria-label="Back to ${esc(o.back[1])}"><svg viewBox="0 0 8 8" width="14" height="14" shape-rendering="crispEdges" aria-hidden="true"><path d="M5 0v1h-1v1h-1v1h-1v2h1v1h1v1h1v1h1v-8z" fill="currentColor"/></svg><span>${esc(o.back[1])}</span></a>` : `<span class="tb-i">${icon(o.icon || "folder")}</span>`}<h2 class="tb-t">${esc(o.title)}</h2><button class="tb-x" type="button" data-close aria-label="Close"></button></header>
<div class="wb">${o.body}</div></section>`;
}

const btn = (href, label, cls = "") =>
  `<a class="btn${cls ? " " + cls : ""}" href="${esc(href)}"${/^https?:|^mailto:/.test(href) ? ' target="_blank" rel="noopener"' : href.startsWith("/") ? " data-nav" : ""}>${label}</a>`;
const PLAY_IC = `<svg class="ic" viewBox="0 0 12 12" width="14" height="14" aria-hidden="true"><path d="M2 1l9 5-9 5z" fill="currentColor"/></svg>`;

function shotTag(p, w, h, lazy = true) {
  const small = (p.thumb || p.image || "").replace(/^\//, "");
  return p.image
    ? `<img src="/${esc(w > 700 ? p.image : small)}" alt="" width="${w}" height="${h}"${lazy ? ' loading="lazy"' : ""} decoding="async">`
    : `<span class="noshot">${icon(SICON[sectionOf(p)] || "folder", 48)}<em>No picture yet</em></span>`;
}

export function card(p, big = false) {
  const flag = p.status === "live" ? "" : `<span class="flag">${esc(STATUS[p.status] || p.status)}</span>`;
  return `<a class="card${big ? " card-big" : ""}" href="/p/${esc(p.slug)}/" data-nav data-slug="${esc(p.slug)}"><span class="card-i">${shotTag(p, big ? 640 : 320, big ? 480 : 240, !big)}${flag}</span><span class="card-t"><b>${esc(p.name)}</b>${big ? `<em>Newest</em><span>${esc(p.blurb)}</span>` : ""}</span></a>`;
}

const FIND = { games: ["Find me a game", "Search games"], software: ["Find the right app", "Search apps and AI"] };
export function explorer(ctx, key) {
  const s = ctx.sections[key], list = inSec(ctx, key), f = FIND[key];
  const tools = f ? `<div class="tools"><button class="btn go" type="button" data-finder aria-expanded="false">${icon("star", 20)}${f[0]}</button><label class="find">${icon("search", 20)}<input type="search" placeholder="${f[1]}" aria-label="${f[1]}" data-search autocomplete="off" spellcheck="false"></label></div><div class="finder" data-finder-box hidden></div>` : "";
  return `<div class="xb"><p class="lead"><b>${esc(s.tag)}</b> ${esc(s.note)}</p>${tools}<div class="cards" data-cards>${list.map((p, i) => card(p, i === 0 && list.length > 6)).join("")}</div><p class="none" data-none hidden>Nothing matches that. Try fewer words.</p>${key === "printing" ? `<p class="lead">${esc(ctx.site.industries)}</p>` : ""}</div>`;
}

export function rocketsBody(ctx) {
  const R = ctx.rockets, kit = inSec(ctx, "rockets");
  const fleet = R.fleet.map((r) => `<button class="card card-tall" type="button" data-rocket="${esc(r.id)}"><span class="card-i"><img src="${esc(cdnImg(r.image, 480))}" alt="" width="320" height="240" loading="lazy" decoding="async"><span class="flag">${esc(STATUS[r.state] || r.state)}</span></span><span class="card-t"><b>${esc(r.name)}</b></span></button>`).join("");
  const missions = R.missions.map((m) => `<tr><td>${esc(m.date ? m.date.split("-").reverse().join(".") : "date lost to time")}</td><td><b>${esc(m.name)}</b><br>${esc(m.note)}</td><td>${m.result === "success" ? "Success" : esc(m.result)}</td></tr>`).join("");
  return `<div class="xb"><p class="lead">${esc(R.lead)}</p>
<h3>The fleet</h3><div class="cards">${fleet}</div>
<dl class="facts">${R.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
<h3>Mission log</h3><table class="grid"><tbody>${missions}</tbody></table>
<h3>Crew</h3><ul class="crew">${R.team.map(([n, role]) => `<li><b>${esc(n)}</b> ${esc(role)}</li>`).join("")}</ul>
${kit.length ? `<h3>Brand</h3><div class="cards">${kit.map((p) => card(p)).join("")}</div>` : ""}
<p class="lead">Questions or launch invitations: <a href="mailto:kontakt@gspaerospace.pl">kontakt@gspaerospace.pl</a></p></div>`;
}

const facts = (list) => `<table class="pj-facts"><tbody>${list.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</tbody></table>`;
export function rocketBody(ctx, id) {
  const r = ctx.rockets.fleet.find((x) => x.id === id);
  if (!r) return "";
  const photos = (r.photos || []).map(([u, cap]) => `<figure><img src="${esc(cdnImg(u, 640))}" alt="${esc(cap)}" loading="lazy" decoding="async"><figcaption>${esc(cap)}</figcaption></figure>`).join("");
  const videos = (r.videos || []).map(([u, cap]) => `<figure><video controls preload="none" playsinline poster="${esc(cdnPoster(u))}" src="${esc(cdnVideo(u))}"></video><figcaption>${esc(cap)}</figcaption></figure>`).join("");
  return `<div class="pj"><figure class="pj-shot"><img src="${esc(cdnImg(r.image, 900))}" alt="${esc(r.name)}" decoding="async"></figure><div class="pj-side"><p class="pj-lead">${esc(r.blurb)}</p><p>${esc(r.line)}</p>${facts([["Status", STATUS[r.state] || r.state], ...r.spec])}</div>${photos || videos ? `<div class="media">${photos}${videos}</div>` : ""}</div>`;
}

export function projectBody(p) {
  const dl = p.download, game = p.category === "Game";
  const play = dl ? `<a class="btn go xl" href="${esc(dl.url)}" download>Download for ${esc(dl.platform || "Windows")}</a>`
    : p.url ? btn(extern(p.url), `${PLAY_IC}${game ? "Play now" : "Open"}`, "go xl") : `<span class="btn xl" aria-disabled="true">Not public yet</span>`;
  const list = [["Status", STATUS[p.status] || p.status], ["Kind", p.category], ["Year", p.year], ["Built with", (p.stack || []).join(", ")]].concat(dl ? [["Download", [dl.version, dl.size, dl.note].filter(Boolean).join(", ")]] : []).filter(([, v]) => v);
  return `<div class="pj"><figure class="pj-shot">${shotTag(p, 1200, 900, false)}</figure><div class="pj-side"><p class="pj-lead">${esc(p.blurb)}</p><p class="pj-acts">${play}${p.repo ? btn(extern(p.repo), "Source code", "xl") : ""}</p>${facts(list)}</div><div class="pj-text">${(p.body || []).map((t) => `<p>${esc(t)}</p>`).join("")}</div></div>`;
}

export function aboutBody(ctx) {
  return `<div class="xb about"><h1><img src="/assets/gzowo-labs-logo-black.svg" alt="Gzowo Labs" width="430" height="67"></h1><p class="tagline">${esc(ctx.site.tagline)}</p>
<p class="lead">This is our plot by the Narew in Gzowo. Everything I make lives here: click a building to walk in, paint on the wall with everyone, and look around. Some things do more than they say.</p>
<ul class="links">${ctx.site.contact.map(([n, u]) => `<li>${btn(u, esc(n))}</li>`).join("")}</ul></div>`;
}

export function reviewsWin() {
  return win({ id: "reviews", title: "Reviews", icon: "star", hidden: true, cls: "w-small", body:
`<div class="xb rev" data-rev><p class="rev-score" data-rev-score>Loading reviews</p>
<form class="rev-form" data-rev-form><div class="rev-stars" data-rev-stars role="group" aria-label="Your rating">${[1, 2, 3, 4, 5].map((n) => `<button type="button" aria-pressed="false" aria-label="${n} star${n > 1 ? "s" : ""}">&#9733;</button>`).join("")}</div>
<input type="text" name="n" maxlength="30" placeholder="Your name" aria-label="Your name"><textarea name="m" maxlength="400" rows="3" placeholder="What did you think?" aria-label="Your review"></textarea>
<button class="btn go" type="submit">Post review</button><p class="rev-note" data-rev-note></p></form>
<div class="rev-list" data-rev-list></div></div>` });
}

export function routeWindow(ctx, path) {
  const m = path.match(/^\/p\/([a-z0-9-]+)\/$/);
  if (m) {
    const p = ctx.projects.find((x) => x.slug === m[1]);
    if (!p) return null;
    const sec = sectionOf(p);
    return { id: "p-" + p.slug, route: path, sec, title: p.name, cls: "w-project", back: [`/${sec}/`, ctx.sections[sec].title], body: projectBody(p) };
  }
  const s = path.match(/^\/(rockets|printing|games|software)\/$/);
  if (s) return { id: "sec-" + s[1], route: path, sec: s[1], title: ctx.sections[s[1]].title, icon: SICON[s[1]], cls: "w-explorer", body: s[1] === "rockets" ? rocketsBody(ctx) : explorer(ctx, s[1]) };
  return { id: "about", route: "/", title: "About Gzowo Labs", icon: "computer", cls: "w-small", hidden: true, body: aboutBody(ctx) };
}

export function startMenu(ctx) {
  const item = (attrs, ic, label, tail = "") => `<li><a ${attrs} role="menuitem">${icon(ic, 24)}<span>${label}</span>${tail}</a></li>`;
  return `<div class="start-m" id="start-menu" role="menu" hidden><ul>
${["games", "software", "printing", "rockets"].map((k) => item(`href="/${k}/" data-nav`, SICON[k], esc(ctx.sections[k].label), `<em>${k === "rockets" ? ctx.rockets.fleet.length : inSec(ctx, k).length}</em>`)).join("\n")}
<li class="sep"></li>
${item('href="#" data-open="newest"', "folder", "What is new")}
${item('href="#" data-surprise', "globe", "Surprise me", "<em>random project</em>")}
<li class="sep"></li>
${item('href="#" data-wall', "bricks", "Paint on the wall")}
${item('href="#" data-cinema', "film", "Watch the films")}
${item('href="#guestbook" data-book', "book", "Sign the guestbook")}
${item('href="#" data-open="reviews"', "star", "Reviews")}
<li class="sep"></li>
${item('href="#" data-open="about"', "computer", "About Gzowo Labs")}
${item(`href="mailto:${esc(ctx.site.email)}"`, "mail", "E-mail me")}
${item(`href="${esc(ctx.site.github)}" target="_blank" rel="noopener"`, "floppy", "Source code")}
${item('href="#" data-mascot', "person", "Walking Jurek", "<em data-mascot-on>on</em>")}${item('href="#" data-sound', "sound", "Sound", "<em data-sound-on>on</em>")}
</ul></div>`;
}

export function newestBody(ctx) { return `<div class="xb"><div class="cards">${ctx.projects.slice(0, 12).map((p) => card(p)).join("")}</div></div>`; }

export function menuButton() { return `<button class="menu-b" type="button" data-start aria-expanded="false" aria-controls="start-menu"><i></i><span>Menu</span></button>`; }

export const PLACES = [
  { key: "arcade", sec: "games", name: "Arcade", sub: (n) => `${n} games` }, { key: "lab", sec: "software", name: "Lab", sub: (n) => `${n} apps and AI models` },
  { key: "workshop", sec: "printing", name: "Workshop", sub: () => "3D printing" }, { key: "pad", sec: "rockets", name: "Launch pad", sub: (n, c) => `${c.rockets.fleet.length} rockets` },
];
export function spots(ctx) {
  const big = new Set(["arcade", "signpost"]), label = (n, s) => `<span class="lb"><b>${n}</b>${s ? ` <em>${s}</em>` : ""}</span>`, art = (n) => `<img class="spr" src="/assets/map/${n}.webp" alt="" draggable="false" decoding="async"${big.has(n) ? "" : ' loading="lazy"'}>`;
  const b = (key, attrs, name, sub, img = true) => `<button class="spot sm" type="button" data-place="${key}" ${attrs}>${img ? `<span class="art">${art(key)}</span>` : ""}${label(name, sub)}</button>`;
  return PLACES.map((p) => { const s = p.sub(inSec(ctx, p.sec).length, ctx); return `<a class="spot" href="/${p.sec}/" data-place="${p.key}" data-nav>${p.key === "pad" ? "" : `<span class="art">${art(p.key)}</span>`}${label(p.name, s)}</a>`; }).join("") +
    `<button class="spot spot-wall" type="button" data-place="wall" data-wall><img class="spr" src="/assets/wall/map.webp" alt="" draggable="false" decoding="async" fetchpriority="high"><span class="mural" data-mural aria-hidden="true"><canvas></canvas></span>${label("The Wall", "paint with everyone")}</button>` +
    b("billboard", "data-cinema", "Films", "now showing") + b("signpost", 'data-open="about"', "Gzowo 34", "about us") + b("lectern", "data-book", "Guestbook", "sign it") + `<span class="spot still" data-place="console"><span class="art"><img class="spr" src="/assets/map/console.webp" alt="" draggable="false" decoding="async"><button class="cap" type="button" data-launch aria-label="A red button"></button></span></span>` + b("dock", "data-fish", "Fishing", "cast a line");
}
