/* One-off: lifts every drawing off the old tall wall so it can be hung again on the low one. node tools/bake/collage.mjs <out dir>
   Writes the whole old wall as transparent strips (one per section, 3 px per unit). Only reads the live wall. */
import { chromium } from "playwright-core"; import http from "node:http"; import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
const root = new URL("../../", import.meta.url).pathname, out = process.argv[2]; mkdirSync(out, { recursive: true });
const data = await (await fetch("https://raft-e8d47-default-rtdb.firebaseio.com/muralWall.json")).json(); writeFileSync(out + "/wall-backup.json", JSON.stringify(data));
const srv = http.createServer((q, s) => { const u = q.url.split("?")[0]; if (u === "/data") { s.writeHead(200, { "content-type": "application/json" }); return s.end(JSON.stringify(data)); } const f = root + u.slice(1); if (u.includes("..") || !existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": /mjs$/.test(u) ? "text/javascript" : /html$/.test(u) ? "text/html" : "application/octet-stream" }); s.end(readFileSync(f)); }).listen(0);
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" }), p = await b.newPage(); p.on("pageerror", (e) => console.error(String(e)));
await p.route(/firebaseio/, (r) => r.abort()); await p.goto(`http://localhost:${srv.address().port}/tools/bake/wall.html`);
await p.evaluate(async () => { const { createMural } = await import("/assets/mural.mjs"), d = await (await fetch("/data")).json(); window.shot = createMural(document.querySelector("#m"), {}).bake(d); });
for (const n of Object.keys(data).filter((k) => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b)) writeFileSync(`${out}/${n}.png`, Buffer.from((await p.evaluate((n) => window.shot(n, -877, 1200, 3).toDataURL("image/png"), n)).split(",")[1], "base64"));
let last = ""; for (const [k, v] of Object.entries(data)) if (/^\d+$/.test(k)) for (const id of Object.keys(v)) if (id > last) last = id; writeFileSync(out + "/cut.txt", last); console.log("cut", last); await b.close(); srv.close();
