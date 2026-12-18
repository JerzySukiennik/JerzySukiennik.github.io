/* Build step: data/*.json -> every page of gzowo.fun, plus assets/data.json for the browser, the guide's knowledge,
   sitemap and robots. Each URL is the same plot with its own window already open. Ends with the em-dash lint and refuses to finish when a dash is anywhere on the site.

   Usage: node tools/build.mjs
*/

import { writeFileSync, mkdirSync, rmSync, readFileSync, existsSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { root, site as loadSite, loadProjects, checkProject, lintRepo, SECTIONS, sectionOf, rocketsFile, readJson } from "./lib.mjs";
import { esc, win, routeWindow, reviewsWin, startMenu, menuButton, spots, iconSprite, STATUS } from "../assets/views.mjs";

const S = loadSite();
const SITE = S.url;

const all = loadProjects().projects;
const projects = all.filter((p) => !p.hidden);
const R = readJson(rocketsFile);
const SEC = S.sections;

let broken = 0;
for (const p of projects) {
  const r = checkProject(p);
  if (r.errors.length) { broken++; console.error(`BAD ENTRY ${p.slug}: ${r.errors.join("; ")}`); }
  if (r.need.length) console.warn(`gap in ${p.slug}: missing ${r.need.join("; ")}`);
}
if (broken) process.exit(1);

const fill = (text, vars = {}) => String(text).replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`));
const ver = (file) => createHash("md5").update(readFileSync(join(root, file))).digest("hex").slice(0, 8);

const THUMBS = join(root, "assets/thumb");
mkdirSync(THUMBS, { recursive: true });
const todo = projects.filter((p) => p.image).map((p) => [join(root, p.image), join(THUMBS, p.slug + ".webp")]).filter(([a, b]) => !existsSync(b) || statSync(b).mtimeMs < statSync(a).mtimeMs);
if (todo.length) execFileSync("python3", ["-c", "import sys,json\nfrom PIL import Image\nfor a,b in json.loads(sys.argv[1]):\n  i=Image.open(a).convert('RGB'); r=4/3; w,h=i.size; nw=min(w,round(h*r)); nh=min(h,round(w/r)); i=i.crop(((w-nw)//2,(h-nh)//2,(w+nw)//2,(h+nh)//2)).resize((480,360),Image.LANCZOS); i.save(b,'WEBP',quality=78,method=6)", JSON.stringify(todo)]);

const ctx = {
  site: {
    url: SITE, owner: S.owner, tagline: S.tagline, eyebrow: fill(S.eyebrow, { owner: S.owner }), email: S.email, github: S.github,
    contact: S.contact, industries: S.industriesNote, nowPlaying: S.nowPlaying, webring: S.webring, chatUrl: S.chatUrl || "",
  },
  order: SECTIONS,
  sections: Object.fromEntries(SECTIONS.map((k) => [k, { label: SEC[k].label, title: SEC[k].title, tag: SEC[k].tag, note: SEC[k].note, door: SEC[k].door }])),
  projects: projects.map((p) => ({
    slug: p.slug, name: p.name, category: p.category, status: p.status, year: p.year, blurb: p.blurb, body: p.body || [],
    stack: p.stack || [], url: p.url || "", repo: p.repo || "", image: p.image || "", thumb: p.image ? `/assets/thumb/${p.slug}.webp` : "", download: p.download || null, section: sectionOf(p),
  })),
  rockets: R,
};

writeFileSync(join(root, "assets/data.json"), JSON.stringify(ctx));
writeFileSync(join(root, "assets/icons.svg"), iconSprite());

const MODS = ["desk", "views", "scene", "map", "feet", "ground", "util", "life", "pad", "sprite", "jurek", "pets", "chat", "finder", "book", "player", "billboard", "fishing", "launch", "mural", "stencil", "wall"];
const CSS = readFileSync(join(root, "assets/site.css"), "utf8").replace(/\/\*[^]*?\*\//g, "").replace(/\n+/g, "");
/* the same logo as single strokes, so it can write itself when the page opens */
const DRAW = `<g class="draw"><path d="M113 -53.62A49.75 43.5 0 1 0 13.5 -53.62A49.75 43.5 0 1 0 113 -53.62" style="--l:297;--d:0.08s"/><path d="M113 -53.62L113 10.5A17 17 0 0 1 96 27.5L13.5 27.5" style="--l:177;--d:0.28s"/><path d="M151.5 -93.75L250.8 -93.75L151.5 -13.5L250.8 -13.5" style="--l:330;--d:0.165s"/><path d="M327.8 -97.12A43.5 43.5 0 1 0 327.8 -10.12A43.5 43.5 0 1 0 327.8 -97.12" style="--l:277;--d:0.25s"/><path d="M401.3 -93.75L416.46 -25.59A18 18 0 0 0 449.79 -20.8L485.74 -85.95A18 18 0 0 1 517.26 -85.95L553.21 -20.8A18 18 0 0 0 586.54 -25.59L601.7 -93.75" style="--l:418;--d:0.335s"/><path d="M675.2 -97.12A43.5 43.5 0 1 0 675.2 -10.12A43.5 43.5 0 1 0 675.2 -97.12" style="--l:277;--d:0.42s"/><path d="M805.2 -131L805.2 -13.5" style="--l:122;--d:0.505s"/><path d="M943 -53.62A49.75 43.5 0 1 0 843.5 -53.62A49.75 43.5 0 1 0 943 -53.62" style="--l:297;--d:0.59s"/><path d="M943 -53.62L943 0" stroke-linecap="butt" style="--l:58;--d:0.79s"/><path d="M980.8 -131L980.8 -53.62" style="--l:81;--d:0.675s"/><path d="M980.8 -53.62A43.5 43.5 0 1 1 1067.8 -53.62A43.5 43.5 0 1 1 980.8 -53.62" style="--l:277;--d:0.875s"/><path d="M1172.3 -93.75L1122.36 -93.75A20.06 20.06 0 0 0 1102.3 -73.69L1102.3 -73.69A20.06 20.06 0 0 0 1122.36 -53.62L1156.24 -53.62A20.06 20.06 0 0 1 1176.3 -33.56L1176.3 -33.56A20.06 20.06 0 0 1 1156.24 -13.5L1106.3 -13.5" style="--l:264;--d:0.76s"/></g>`;
const LOGO = readFileSync(join(root, "assets/gzowo-labs-logo-white.svg"), "utf8").replace(/ width="[^"]*" height="[^"]*"/, "").replace('<g fill="#FFFFFF">', '<g class="full">').replace("</svg>", `${DRAW}</svg>`);

function head({ title, description, url, image }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#1f7fe8">
<meta name="color-scheme" content="light">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(S.titleSuffix)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image)}">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<style>${CSS}</style>
<script>document.documentElement.classList.add("js")</script>
${MODS.slice(0, 10).map((m) => `<link rel="modulepreload" href="/assets/${m}.mjs?v=${ver(`assets/${m}.mjs`)}">`).join("\n")}
<link rel="preload" as="image" href="/assets/map/arcade.webp" fetchpriority="high">
</head>`;
}

function scripts() {
  const map = Object.fromEntries(MODS.map((m) => [`/assets/${m}.mjs`, `/assets/${m}.mjs?v=${ver(`assets/${m}.mjs`)}`]));
  return `<script type="importmap">${JSON.stringify({ imports: map })}</script>
<script type="module" src="/assets/desk.mjs?v=${ver("assets/desk.mjs")}"></script>
<script src="/assets/reviews.js?v=${ver("assets/reviews.js")}" defer></script>`;
}

function page(route, meta, extra = "") {
  const w = routeWindow(ctx, route);
  const links = SECTIONS.map((k) => `<a href="/${k}/">${esc(SEC[k].label)}</a>`).join(" | ");
  return `${head(meta)}
<body>
<div class="desk" id="desk" data-route="${esc(route)}" data-src="/assets/data.json?v=${ver("assets/data.json")}" data-snap="/assets/wall/wall.json?v=${ver("assets/wall/wall.json")}" data-wallcss="/assets/wall.css?v=${ver("assets/wall.css")}" data-chat="${esc(S.chatUrl)}" data-title="${esc(S.homeTitle)}">
<main class="world" id="world" aria-label="The Gzowo Labs plot">
<h1 class="vh">Gzowo Labs</h1>
<canvas class="ground" aria-hidden="true"></canvas>
<div class="stage" id="stage"><div class="props" id="props" aria-hidden="true"></div>${spots(ctx)}</div>
</main>
<a class="logo" href="/" data-nav aria-label="Gzowo Labs, back to the plot">${LOGO}</a>
</div>
<div class="wins" id="wins">
${route === "/" ? "" : win(w)}${extra}
${reviewsWin()}
</div>
${menuButton()}
${startMenu(ctx)}
<noscript><p class="nojs">The map needs JavaScript. Everything is still here: ${links} | <a href="mailto:${esc(S.email)}">E-mail</a></p></noscript>
${scripts()}
</body>
</html>
`;
}

const pagesDir = join(root, "p");
rmSync(pagesDir, { recursive: true, force: true });
for (const key of SECTIONS) rmSync(join(root, key), { recursive: true, force: true });

const homeImage = `${SITE}/${projects[0]?.image || "assets/og.png"}`;
writeFileSync(join(root, "index.html"), page("/", { title: S.homeTitle, description: S.tagline, url: SITE + "/", image: homeImage }));
/* GitHub Pages serves 404.html for any address that does not exist: the plot with a small window, and closing it rewrites the address to / */
const lostWin = win({ id: "lost", route: "/lost/", title: "Not found", icon: "computer", cls: "w-small", body: `<div class="xb lost"><p><b>Nothing lives at this address.</b></p><p>The page may have moved when the plot was rebuilt. Everything is still on the map.</p><p class="lost-go"><a class="btn go" href="/" data-nav>Back to the plot</a>${SECTIONS.map((k) => `<a class="btn" href="/${k}/" data-nav>${esc(SEC[k].label)}</a>`).join("")}</p></div>` });
writeFileSync(join(root, "404.html"), page("/", { title: `Not found | ${S.titleSuffix}`, description: S.tagline, url: SITE + "/", image: homeImage }, lostWin).replace("<head>", '<head>\n<meta name="robots" content="noindex">').replace(/<link rel="canonical"[^>]*>\n?/, ""));

for (const key of SECTIONS) {
  const list = projects.filter((p) => sectionOf(p) === key);
  const image = key === "rockets" ? R.fleet[0].image : `${SITE}/${list[0]?.image || "assets/og.png"}`;
  const description = key === "rockets" ? R.lead : SEC[key].note;
  mkdirSync(join(root, key), { recursive: true });
  writeFileSync(join(root, key, "index.html"), page(`/${key}/`, { title: `${SEC[key].title} | ${S.titleSuffix}`, description, url: `${SITE}/${key}/`, image }));
}

mkdirSync(join(root, "wall"), { recursive: true });
writeFileSync(join(root, "wall", "index.html"), `<!doctype html><html lang="en"><meta charset="utf-8"><title>${esc(S.titleSuffix)}</title><link rel="canonical" href="${SITE}/"><meta http-equiv="refresh" content="0; url=/#wall"></html>\n`);

for (const p of projects) {
  mkdirSync(join(pagesDir, p.slug), { recursive: true });
  writeFileSync(join(pagesDir, p.slug, "index.html"), page(`/p/${p.slug}/`, {
    title: `${p.name} | ${S.titleSuffix}`, description: p.blurb, url: `${SITE}/p/${p.slug}/`, image: `${SITE}/${p.image || "assets/og.png"}`,
  }));
}

const clip = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + "..." : t);
const knowledge = [
  `SITE: Gzowo Labs (${SITE}), the personal site of ${S.owner} (Gzowo, Poland, since 2025). Tagline: ${S.tagline}`,
  "The site is one sunny pixel plot by the river Narew. Buildings: the Arcade (Games, /games/), the Lab (Software and AI, /software/), the Workshop (3D Printing, /printing/) and the launch pad (Rockets, /rockets/). The Menu in the top right corner holds everything. In the Arcade the button 'Find me a game' asks who is playing, the mood and how long, and drops everything that does not fit; in the Lab it is 'Find the right app'. There is also a search box (press /).",
  "Things to do on the plot: paint on the brick wall with everyone (click it; spray, chalk, neon, roller, tape and stencils; A and D walk along it, the wheel zooms, undo with Cmd or Ctrl Z); there is an easter egg, a red button on a yellow desk: hint at it but do not spoil it; watch films on the billboard; sign the guestbook on the lectern; click the dock and Jurek walks over to fish, then click when the float dips; send him out in a kayak; pet the cat Beethoven, the dogs Dropsik and Kropka and the goat. It is always summer here. There is no money, shop, card game or folk maker on the site any more.",
  "",
  "ROCKETS (Gzowo Space Program, GSP):",
  clip(R.lead, 400),
  ...R.fleet.map((r) => `- ${r.name} (${r.state}): ${clip(r.blurb || "", 220)} ${(r.spec || []).map((s) => s.join(": ")).join("; ")}`),
  "",
  "PROJECTS (page = " + SITE + "/p/<slug>/):",
  ...projects.map((p) =>
    [
      `- ${p.name} [${p.category}, ${STATUS[p.status] || p.status}${p.year ? ", " + p.year : ""}] page: ${SITE}/p/${p.slug}/`,
      p.blurb ? clip(p.blurb, 200) : "",
      p.body && p.body.length ? clip(p.body.join(" "), 420) : "",
      p.stack && p.stack.length ? "Built with " + p.stack.join(", ") + "." : "",
      p.url ? "Play/open: https://" + String(p.url).replace(/^https?:\/\//, "") : "",
    ].filter(Boolean).join(" "),
  ),
].join("\n");
mkdirSync(join(root, "tools/chat-worker/src"), { recursive: true });
writeFileSync(join(root, "tools/chat-worker/src/knowledge.mjs"), `export const KNOWLEDGE = ${JSON.stringify(knowledge)};\n`);

const urls = ["/", ...SECTIONS.map((k) => `/${k}/`), "/islands/", ...projects.map((p) => `/p/${p.slug}/`)];
writeFileSync(
  join(root, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join("\n") +
    `\n</urlset>\n`,
);
writeFileSync(join(root, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /tools/\n\nSitemap: ${SITE}/sitemap.xml\n`);

console.log(`Built index.html, ${SECTIONS.length} section pages, ${projects.length} project pages, data.json, sitemap.xml and robots.txt.`);

const dashes = lintRepo();
if (dashes.length) {
  console.error(`\nLINT FAILED: ${dashes.length} em dash(es) on the site. Fix the text, then build again:`);
  console.error(dashes.slice(0, 40).join("\n"));
  process.exit(1);
}
console.log("Lint ok: no em dashes.");
