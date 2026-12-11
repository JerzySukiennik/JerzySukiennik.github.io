/* Build step: data/*.json -> every page of gzowo.fun, plus assets/data.json for the browser, the guide's knowledge,
   sitemap and robots. Look: a Windows 98 desktop over a pixel map of the plot in Gzowo; each URL is that same desktop
   with its own window already open. Ends with the em-dash lint and refuses to finish when a dash is anywhere on the site.

   Usage: node tools/build.mjs
*/

import { writeFileSync, mkdirSync, rmSync, readFileSync, existsSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { root, site as loadSite, loadProjects, checkProject, lintRepo, SECTIONS, sectionOf, rocketsFile, readJson } from "./lib.mjs";
import { esc, win, routeWindow, newsWin, reviewsWin, guestbookWin, guideWin, startMenu, taskbar, spots, iconSprite, STATUS } from "../assets/views.mjs";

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

const ctx = {
  site: {
    url: SITE, owner: S.owner, tagline: S.tagline, eyebrow: fill(S.eyebrow, { owner: S.owner }), email: S.email, github: S.github,
    contact: S.contact, industries: S.industriesNote, nowPlaying: S.nowPlaying, webring: S.webring, chatUrl: S.chatUrl || "",
  },
  order: SECTIONS,
  sections: Object.fromEntries(SECTIONS.map((k) => [k, { label: SEC[k].label, title: SEC[k].title, tag: SEC[k].tag, note: SEC[k].note, door: SEC[k].door }])),
  projects: projects.map((p) => ({
    slug: p.slug, name: p.name, category: p.category, status: p.status, year: p.year, blurb: p.blurb, body: p.body || [],
    stack: p.stack || [], url: p.url || "", repo: p.repo || "", image: p.image || "", download: p.download || null, section: sectionOf(p),
  })),
  rockets: R,
};

writeFileSync(join(root, "assets/data.json"), JSON.stringify(ctx));
writeFileSync(join(root, "assets/icons.svg"), iconSprite());

const CD = readJson(join(root, "data/cards.json"));
const labsRarity = (slug) => {
  for (const r of ["legendary", "epic", "rare"]) if (CD.labsRarity[r].includes(slug)) return r;
  return "common";
};
function cardArt(p) {
  const src = join(root, p.image), out = `assets/cards/p-${p.slug}.jpg`, dst = join(root, out);
  try {
    if (!existsSync(dst) || statSync(dst).mtimeMs < statSync(src).mtimeMs) execFileSync("/usr/bin/sips", ["-Z", "640", "-s", "format", "jpeg", "-s", "formatOptions", "80", src, "--out", dst], { stdio: "ignore" });
    return "/" + out;
  } catch (e) { return "/" + p.image; }
}
mkdirSync(join(root, "assets/cards"), { recursive: true });
const cards = [
  ...projects.filter((p) => p.image).map((p) => ({ id: "p-" + p.slug, set: "labs", rarity: labsRarity(p.slug), name: p.name, text: p.blurb, tag: `${p.category}, ${p.year}`, img: cardArt(p), href: `/p/${p.slug}/` })),
  ...CD.gzowo.map((c) => ({ id: c.id, set: "gzowo", rarity: c.rarity, name: c.name, text: c.text, tag: c.tag, img: `/assets/cards/${c.id}.jpg`, full: !c.wide })),
  ...CD.map.map((c) => ({ id: c.id, set: "map", rarity: c.rarity, name: c.name, text: c.text, tag: c.tag, sprite: c.sprite ? `/assets/map/${c.sprite}.webp` : "", icon: c.icon || "", bg: c.bg })),
];
writeFileSync(join(root, "assets/cards.json"), JSON.stringify({ cards }));

function head({ title, description, url, image }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#008080">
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
<link rel="stylesheet" href="/assets/site.css?v=${ver("assets/site.css")}">
<script>try{if(!sessionStorage.getItem("gl-boot")&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("booting")}catch(e){}</script>
</head>`;
}

function importmap() {
  const map = {
    three: "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/",
  };
  for (const f of ["views.mjs", "map.mjs", "mural.mjs", "life.mjs", "boot.mjs", "weather.mjs", "glass.mjs", "rocket.mjs", "garden.mjs", "fishing.mjs", "hangar.mjs", "board.mjs", "claw.mjs", "folks.mjs", "bank.mjs", "exchange.mjs", "museum.mjs", "paint.mjs", "coaster.mjs", "stencil.mjs", "blimps.mjs", "wall3d.mjs", "season.mjs", "blog.mjs", "cards.mjs", "night.mjs", "camp.mjs", "cinema.mjs", "pets.mjs", "printer.mjs", "oldwall.mjs", "tower.mjs", "dock.mjs", "tower-sprites.mjs"]) map[`/assets/${f}`] = `/assets/${f}?v=${ver("assets/" + f)}`;
  return `<script type="importmap">${JSON.stringify({ imports: map })}</script>`;
}

function scripts() {
  return `${importmap()}
<script type="module" src="/assets/desk.mjs?v=${ver("assets/desk.mjs")}"></script>
<script src="/assets/reviews.js?v=${ver("assets/reviews.js")}" defer></script>
<script src="/assets/guestbook.js?v=${ver("assets/guestbook.js")}" defer></script>${
    S.chatUrl ? `\n<script src="/assets/chat.js?v=${ver("assets/chat.js")}" data-chat="${esc(S.chatUrl)}" defer></script>` : ""
  }
<script type="module" src="/assets/agentation.js"></script>
<script type="module" src="/assets/avatar.mjs?v=${ver("assets/avatar.mjs")}"></script>`;
}

function page(route, meta) {
  const w = routeWindow(ctx, route);
  const links = SECTIONS.map((k) => `<a href="/${k}/">${esc(SEC[k].label)}</a>`).join(" | ");
  return `${head(meta)}
<body>
<div class="boot" id="boot" aria-hidden="true"><div class="boot-box"><svg class="boot-ico" viewBox="0 0 16 16" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true"><rect x="7" y="0" width="2" height="1"/><rect x="6" y="1" width="4" height="1"/><rect x="6" y="2" width="1" height="1"/><rect x="9" y="2" width="1" height="1"/><rect x="5" y="3" width="2" height="1"/><rect x="9" y="3" width="2" height="1"/><rect x="5" y="4" width="1" height="1"/><rect x="10" y="4" width="1" height="1"/><rect x="5" y="5" width="1" height="1"/><rect x="7" y="5" width="2" height="1"/><rect x="10" y="5" width="1" height="1"/><rect x="5" y="6" width="1" height="1"/><rect x="7" y="6" width="2" height="1"/><rect x="10" y="6" width="1" height="1"/><rect x="5" y="7" width="1" height="1"/><rect x="10" y="7" width="1" height="1"/><rect x="5" y="8" width="1" height="1"/><rect x="10" y="8" width="1" height="1"/><rect x="4" y="9" width="2" height="1"/><rect x="10" y="9" width="2" height="1"/><rect x="3" y="10" width="3" height="1"/><rect x="10" y="10" width="3" height="1"/><rect x="2" y="11" width="2" height="1"/><rect x="5" y="11" width="1" height="1"/><rect x="10" y="11" width="1" height="1"/><rect x="12" y="11" width="2" height="1"/><rect x="2" y="12" width="1" height="1"/><rect x="5" y="12" width="6" height="1"/><rect x="13" y="12" width="1" height="1"/><rect x="2" y="13" width="4" height="1"/><rect x="7" y="13" width="2" height="1"/><rect x="10" y="13" width="4" height="1"/><rect x="7" y="14" width="2" height="1"/><rect x="6" y="15" width="1" height="1"/><rect x="9" y="15" width="1" height="1"/></svg><b>Welcome to Gzowo Labs</b></div></div>
<div class="desk" id="desk" data-route="${esc(route)}" data-src="/assets/data.json?v=${ver("assets/data.json")}" data-title="${esc(S.homeTitle)}">
<div class="pan" id="pan">
<main class="world" id="world" aria-label="Map of the Gzowo Labs plot">
<canvas class="map" aria-hidden="true"></canvas>
<canvas class="map map-r" aria-hidden="true"></canvas>
<canvas class="map map-r" aria-hidden="true"></canvas>
<nav class="spots" aria-label="Places on the map">${spots(ctx)}</nav>
<div class="mural" data-mural aria-hidden="true"><canvas></canvas></div>
</main>
</div>
<button class="pan-go" type="button" data-pan="1" aria-label="Walk to the other half of the plot" hidden><span></span></button>
<div class="wins" id="wins">
${win(w)}
${route === "/" ? newsWin(ctx) : ""}
${reviewsWin()}
${guestbookWin()}
${S.chatUrl ? guideWin() : ""}
</div>
${startMenu(ctx)}
${taskbar(ctx)}
</div>
<noscript><p class="nojs">The map needs JavaScript. Everything is still here: ${links} | <a href="mailto:${esc(S.email)}">E-mail</a></p></noscript>
${scripts()}
</body>
</html>
`;
}

function wallPage() {
  const title = "The Big Wall | " + S.titleSuffix, description = "The shared spray wall of Gzowo Labs as a 3D pixel world: twelve meters tall, a scissor lift to the top, a photo drone and a boombox. Paint it together with everyone online.";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#000080">
<meta name="color-scheme" content="light">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(SITE)}/wall/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(S.titleSuffix)}">
<meta property="og:url" content="${esc(SITE)}/wall/">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(homeImage)}">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css?v=${ver("assets/site.css")}">
</head>
<body class="w3-body">
<main class="w3" id="w3" aria-label="The Big Wall"><canvas class="w3-cv" aria-label="The wall in 3D, click to play"></canvas></main>
<noscript><p class="nojs">The big wall needs JavaScript. <a href="/">Back to the map</a></p></noscript>
${importmap()}
<script type="module" src="/assets/wall3d.mjs?v=${ver("assets/wall3d.mjs")}"></script>
</body>
</html>
`;
}

function planetPage(kind) {
  const old = kind === "old", tower = kind === "tower";
  const title = (old ? "The Old Wall | " : tower ? "The Tower | " : "Planet Gzowo | ") + S.titleSuffix;
  const description = old ? "The endless spray wall of Gzowo Labs from before the tower, kept as a look-only archive." : tower ? "Gzowo Labs as one tall brick tower by the river Narew: everyone paints its wall together, rockets launch next door." : "Gzowo Labs as a tiny round planet: the town turns around a round wall that everyone paints together.";
  const path = old ? "/old-wall/" : tower ? "/tower/" : "/planet/";
  if (tower) return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#16204a">
<meta name="robots" content="noindex">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(SITE + path)}">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css?v=${ver("assets/site.css")}">
<link rel="stylesheet" href="/assets/tower.css?v=${ver("assets/tower.css")}">
</head>
<body class="tw-body">
<main class="tw" id="tw" aria-label="The Tower"></main>
<noscript><p class="nojs">This page needs JavaScript. <a href="/">Back to Gzowo Labs</a></p></noscript>
${importmap()}
<script type="module" src="/assets/tower.mjs?v=${ver("assets/tower.mjs")}"></script>
</body>
</html>
`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0b1030">
<meta name="color-scheme" content="dark">
<meta name="robots" content="noindex">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(SITE + path)}">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css?v=${ver("assets/site.css")}">
<link rel="stylesheet" href="/assets/oldwall.css?v=${ver("assets/oldwall.css")}">
</head>
<body class="${old ? "ow-body" : "pl-body"}">
${old ? `<div class="mural" data-mural hidden><canvas></canvas></div>` : `<main class="pl" id="pl" aria-label="Planet Gzowo"></main>`}
<noscript><p class="nojs">This page needs JavaScript. <a href="/">Back to Gzowo Labs</a></p></noscript>
${importmap()}
<script type="module" src="/assets/${old ? "oldwall" : "planet"}.mjs?v=${ver(old ? "assets/oldwall.mjs" : "assets/planet.mjs")}"></script>
</body>
</html>
`;
}

const pagesDir = join(root, "p");
rmSync(pagesDir, { recursive: true, force: true });
for (const key of SECTIONS) rmSync(join(root, key), { recursive: true, force: true });

const homeImage = `${SITE}/${projects[0]?.image || "assets/og.png"}`;
writeFileSync(join(root, "index.html"), page("/", { title: S.homeTitle, description: S.tagline, url: SITE + "/", image: homeImage }));

for (const key of SECTIONS) {
  const list = projects.filter((p) => sectionOf(p) === key);
  const image = key === "rockets" ? R.fleet[0].image : `${SITE}/${list[0]?.image || "assets/og.png"}`;
  const description = key === "rockets" ? R.lead : SEC[key].note;
  mkdirSync(join(root, key), { recursive: true });
  writeFileSync(join(root, key, "index.html"), page(`/${key}/`, { title: `${SEC[key].title} | ${S.titleSuffix}`, description, url: `${SITE}/${key}/`, image }));
}

mkdirSync(join(root, "wall"), { recursive: true });
writeFileSync(join(root, "wall", "index.html"), wallPage());
mkdirSync(join(root, "old-wall"), { recursive: true });
writeFileSync(join(root, "old-wall", "index.html"), planetPage("old"));
mkdirSync(join(root, "tower"), { recursive: true });
writeFileSync(join(root, "tower", "index.html"), planetPage("tower"));

for (const p of projects) {
  mkdirSync(join(pagesDir, p.slug), { recursive: true });
  writeFileSync(join(pagesDir, p.slug, "index.html"), page(`/p/${p.slug}/`, {
    title: `${p.name} | ${S.titleSuffix}`, description: p.blurb, url: `${SITE}/p/${p.slug}/`, image: `${SITE}/${p.image || "assets/og.png"}`,
  }));
}

const clip = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + "..." : t);
const knowledge = [
  `SITE: Gzowo Labs (${SITE}), the personal site of ${S.owner} (Gzowo, Poland, since 2025). Tagline: ${S.tagline}`,
  "The site looks like a Windows 98 desktop over a pixel map of the family plot in Gzowo. Buildings on the map: the launch pad (Rockets, /rockets/), the workshop (3D Printing, /printing/), the arcade (Games, /games/) and the lab (Software and AI, /software/). There is also a billboard with a random visitor review, a mailbox that opens the guestbook, a signpost about Gzowo 34, and a brick wall: click it, the view zooms in and anyone can paint on it with a spray can in 60 colors, any color, or shiny chrome and gold, with nine spray caps (standard, skinny, fat, flat, splatter, dripper, airbrush, dust and a clean brush with no mist or drips), with dusty chalk, glowing neon, a rainbow spray that lays seven bands at once, or a wide paint roller that covers big areas in one move; the roller runs dry after a few roller lengths and leaves streaks, and letting go dips it in the bucket again (the gauge on its button shows the paint left); the Wipe roller next to the eraser rubs paint off in the same wide band and never runs dry. Masking tape keeps paint off a strip, and you peel it off like a sticker by grabbing its end, leaving a crisp edge; let go halfway and it stays half peeled for everyone. Cardboard stencils (star, heart, lightning, rocket, pine cone, crown, arrow, smiley, circle, square, GZOWO and GSP, your own cut with a knife, a hole punch, glue and letters on a cutting board, or one cut automatically from any picture, or one Haiku draws from a few words you type, like a cat in sunglasses, five a day, with gaps between its colors and the rim of every hole drawn in the color it was cut from) give clean sprayed shapes, a stencil cut from a picture is split into color layers (its Detail slider goes from rough to finest: more detail means more colors and finer shapes, so more layers to spray; a color square in its corner opens one layer at a time and picks its color, so spraying the layers in turn paints the whole picture), and they peel off like stickers from the folded corner, staying half peeled if you let go. Tape and stencils are shared: everyone on the wall sees them and anyone can rip them off, and you see other painters' cursors with their wallet names and their strokes live as they spray. To sell a drawing, press Sell at the top of the wall and draw a loop around it: only strokes you painted yourself (in this browser, or with the wallet you are logged into) count, and everything that will be sold lights up. Haiku, the AI art buyer, then looks at it, rates it from 1 to 10, says what it thinks and offers up to 100 szyszki, bigger and better pieces earning more; you pick payment in szyszki, GZM or GZF, confirm once more, and the sold paint disappears from the wall, five sales a day per wallet. Every Monday Haiku picks a new theme of the week for the wall: press Theme at the top to see it, the leaderboard and the prizes, then draw a loop around your own drawing to enter it (three entries a week, your best one counts) and Haiku scores how well it fits. The top three of the week fly straight into the gold frames of the Wall Gallery, the dark green museum wall high up at the start of the wall where nobody can paint, shrunk to fit, with plaques naming the painters; a drawing pushed out of the top three goes back to where it was painted. Whoever is still in the frames when the week ends stays there for good and wins 60, 40 or 25 szyszki. To change what the wall is made of (red, white, dark or yellow brick, cinder block, concrete, plaster, a white wall, pink stucco, fieldstone, sandstone, marble, a wood fence, plywood, a log wall, corrugated metal, a steel shutter, diamond plate, rusty steel, white or green tiles, glass blocks or a blackboard), press Material at the top, pick one, then drag the box over bare wall, pull its corners to size it and press Use: the wall inside the box changes for everyone. The box cannot cover paint, but paint that was rubbed out completely counts as bare. The timelapse button replays how the part of the wall in view got painted, stroke by stroke, with the date of each. The paint window has a Big wall button: gzowo.fun/wall/ opens the same wall as a 3D pixel world you walk in on a computer (W A S D and the mouse, hold the left button to spray, closer to the wall sprays thinner). The wall is twelve meters tall everywhere: the paint window first shows all of it (zoom in to paint details, W and S climb), and on the map it stands behind everything else. In 3D the top is reached from a yellow scissor lift (E to get on, Space up, Shift down). Every tool works there too, other painters stand at the wall as pixel people with their names, a photo drone (F) flies back and saves a picture of the wall, and a boombox (B) plays free CC0 songs, all with real recorded sounds. The wall never ends to the right (A and D walk along it, two fingers on a phone) and zooms in forever (the mouse wheel or a pinch), so whole pictures fit inside one brick, hold still and the paint drips, the eraser rubs out any paint and Ctrl+Z takes back your own strokes. Two kayaks float at the dock on the Narew river (in winter the river is frozen and there are ice skates instead: Jurek skates out on the ice, spins and comes back): click one and the small 3D Jurek runs down to the dock, jumps in, paddles around and comes back after 10 to 20 seconds. That Jurek walks the path, talks in speech bubbles, thinks in cloud bubbles and reacts to what happens. The map is alive: clouds, birds, butterflies, jumping fish, and the rocket on the launch pad does an engine test now and then. The plot follows the real seasons by the date in Gzowo: fresh green and blossom in spring, golden and rusty trees with falling leaves in autumn, and in winter (December to February) snow on the ground and on every roof, bare trees and a frozen Narew. It also shows the real weather in Gzowo, checked every 15 minutes: when it really rains or snows there it does on the map, it goes grey when the sky is overcast, fog rolls in in real fog and a thunderstorm flashes; the tray next to the clock shows the temperature in Gzowo right now. Click a cloud and it starts to rain: the sky goes grey, dark clouds roll in, rain splashes on the grass and rings the river, drops stick to the screen like on a window and run down, Jurek opens an umbrella, and when the rain stops a rainbow comes out. Click more clouds for heavier rain; in winter clicking a cloud makes it snow. Next to the launch pad there is a launch control desk: press START, it counts down and the GSP rocket takes off for real, then comes back down on a parachute onto the pad; every launch is counted. Between the mailbox and the wall there is a garden where anyone can plant a tulip, sunflower, daisy, lavender, berry bush, little tree, mushroom or pumpkin once a minute, and the plants grow over the next days. Click the dock and Jurek goes fishing on the Narew: click when the float dips to hook a fish (roach, perch, pike, catfish, even a golden fish or an old boot), and the biggest catches go into a records table. The plot is three screens wide: scroll sideways or click the arrow tab on the edge (on a phone, swipe sideways between the three parts). The middle part has the GSP hangar: click it, the doors slide open on the whole rocket fleet drawn in pixels, and clicking a rocket opens its page. Next to it stands a cork board where anyone can pin a card with a short note, a tiny drawing or both; cards stay up for a week. Then a claw machine: three free tries a day (more cost 15 szyszki each), steer the claw, drop it, and if it holds on you win a wearable prize (a crown, top hat, space helmet, sunglasses, cape, jetpack, wings and more, 15 in total). The changing booth opens the Folk Maker: build your own little pixel person from parts (head, hair, face, top, bottom, shoes, hat), recolor every part, paint over any pixel, give it a name and something to say, and let it out on the plot. Up to 10 folks walk around at once: they wave, greet each other, shake hands with Jurek and visit the attractions; every folk ever made stays in the Folks index, and anyone can let any of them out again with one click (the one that has been out the longest goes home). Claw prizes can be put on your own folks with Dress up. The third part is Gzowo Street, the plot's own Wall Street. The money there is szyszki, pixel pine cones: you get 50 when you open a wallet (no sign up, just a 12 word code that opens the same wallet on any device, kept on the server), 20 more every day, and you earn them on the plot by planting, fishing, launching rockets, pinning cards, spraying the wall, winning at the claw machine, letting out a new folk, and from three daily quests; every way to earn has a daily cap. The tray next to the clock shows your szyszki and opens the wallet. The Gzowo Street Exchange trades two coins: Gzowium (GZM), whose price follows real data (the level of the Narew river at Pultusk from IMGW, how busy the site is, how much Jurek pushes on GitHub) plus what players buy and sell, and Gzofajfus (GZF), the wilder rocket coin, driven by launches on the site and the real wind in Gzowo; the exchange shows a chart, explains why the price is where it is, and there is a top 25 of the richest wallets. The Gzowo Store sells sky shows everyone on the site sees (fireworks, a hot air balloon with your name, a plane towing your message), extra claw tries, coaster tickets, outfits for folks (six of them only sold there), and Ideas for Jurek: send him a suggestion that lands in his own inbox. The Gzowo Museum opens full screen: a hall of paintings by visitors with a plaque above each (title, painter, description, price) and spotlights, filters for all, for sale, most sold and mine. At the easel you paint in Gzowo Paint, an MS Paint style editor with 22 tools (pencil, brush, airbrush, eraser, fill, color picker, text, line, curve, rectangle, ellipse, rounded rectangle, polygon, select and move, magnifier, rainbow brush, dither brush, sparkle, gradient, stamps, replace color and mirror drawing), undo, flips and a grid. Hanging a painting pays 20 szyszki (three a day); a quick safety check runs on every painting, but there is no score. Every painting can be bought; the owner sets the price, the painter gets 10 percent of every resale, and each painting keeps its ownership history. High above Gzowo Street floats the Gzowo Coaster: a pixel roller coaster in the sky with a chain lift, a steep drop, a vertical loop and camelback hills, and a train of folks and Jurek riding it on real physics. A ticket (12 szyszki) gives a ride seen from the front seat. Two pixel blimps drift over the whole plot, one with the Gzowo Labs welcome and one with the news; click one and it pops until the page is loaded again. The wall's paint window has a ribbon of labeled tools at the top, a size slider that goes from a hairline to a huge brush (a roller can be wider than a whole wall panel) and a color picker that starts from your color, with lighter and darker shades, recent colors and a dropper that takes a color from the wall. The first visit opens with a Mac System 7 style screen: the plot appears in black and white like a drop falling into water, then the colors ripple in. On the grass in front of Gzowo Street stands the Card Kiosk (Start menu, Card Kiosk): it sells foil packs of Gzowo cards for szyszki, 25 for a Labs Pack (the projects), a Gzowo Pack (real photos from the plot) or a Map Pack (pixel things from the map) and 80 for a Golden Pack with all three sets and one Epic or better. You tear a pack open by swiping across its top, then tap to flip its five cards one by one; cards are Common, Rare, Epic or Legendary, the rare ones are holographic, and the last card in a pack is always Rare or better. The album in the kiosk shows which of the cards you have and which are missing, and extra copies can be traded back in for szyszki. Drawings that Haiku buys from the wall and paintings that get sold in the museum come back as Gallery cards: the artist gets the first copy right away, everyone else can pull the card from a Gallery Pack (25 szyszki, it opens once five drawings have been sold) or a Golden Pack, and the score Haiku gives decides how rare the card is. The plot has real day and night: it follows the sun over Gzowo, so around sunset the light turns warm, then it gets dark, the street lamps and windows light up, stars come out and the moon shows its real phase; on summer nights fireflies blink over the grass. On the grass in the middle part there is a campfire: click it to light it, it burns for everyone for ten minutes and every click adds a log, up to half an hour; folks come and sit on the logs, Jurek walks over, smoke rises by day and sparks fly at night. Four animals from Gzowo live on the plot: Beethoven the deaf white cat naps in front of the wall and runs to the dock when somebody catches a fish, Dropsik the dog follows Jurek around, Kropka the little dog guards the hangar and barks when its doors open, and the goat grazes on Gzowo Street; click one to pet it (one szyszka each, four a day), and at night they sleep. In front of Gzowo Street stands the outdoor cinema (Start menu, Outdoor Cinema): its screen shows the reels and films of Gzowo Labs on a programme that is the same for everyone (Cube Breakers, Gzofajfus 4, Arbuz Express, Fajfuzzy, Gzowo Glass, Interstellar and Wire Choir), folks sit down in front of it, and clicking it opens the cinema window with the film and its sound. Near the folk booth is the Guest Printer (Start menu, Guest Printer): design a figure from 8 by 8 by 8 blocks, layer by layer, in twelve filament colors, with fill, copy the layer below, mirror and a preview you can turn, give it a name and press Print it; the printer on the plot prints the queue for everyone, one figure every two and a half minutes, the newest finished one stands on a pedestal and the Shelf tab shows them all; three prints a day, and the first one of the day pays 4 szyszki. The garden has a harvest: a plant is ripe a day after planting and sparkles (real rain in Gzowo makes everything grow faster), click it to pick it into your basket, up to six a day; for the first two days only the wallet that planted it can pick it, after that anyone can; the Store buys the basket in its Produce tab at prices that change every day (tulip bouquets, daisies, lavender, sunflower seeds, mushrooms, berries, apples and pumpkins). Your own folk can work a shift: click it on the plot, press Send to work and pick a job (fishing at the dock, weeding the garden, sweeping the hangar, minding the store, selling popcorn at the cinema or sorting cards at the kiosk); a shift costs 30 szyszki and takes three hours, the folk stands at its job where everyone can see it and comes back with the pay, usually 34 to 70, sometimes only about a dozen and rarely 110; two shifts a day, one at a time. The Card Kiosk gives one free card every day, and the album pays for progress in each set: 10 szyszki at 25 percent, 25 at half, 50 at 75 percent and 150 for a full set, which also puts a card badge next to your name in the Top 25. The Start menu in the corner lists everything and the visitor counter sits next to the clock.",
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

const urls = ["/", ...SECTIONS.map((k) => `/${k}/`), "/islands/", "/wall/", ...projects.map((p) => `/p/${p.slug}/`)];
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
