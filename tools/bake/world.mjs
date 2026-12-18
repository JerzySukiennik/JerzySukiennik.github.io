/* Bakes the world sprites made in code: node tools/bake/world.mjs <out folder> [only] -> <name>.webp */
import { chromium } from "playwright-core"; import http from "node:http"; import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs"; import { execFileSync } from "node:child_process";
const here = new URL(".", import.meta.url).pathname, out = process.argv[2], only = process.argv[3] || ""; mkdirSync(out, { recursive: true });
const srv = http.createServer((q, s) => { const f = here + q.url.slice(1).split("?")[0]; if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": "text/html" }); s.end(readFileSync(f)); }).listen(0);
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--use-angle=metal"] }), p = await b.newPage(); p.on("pageerror", (e) => console.error(String(e))); p.on("console", (m) => m.type() === "error" && console.error(m.text()));
await p.goto(`http://localhost:${srv.address().port}/world.html${only ? "?only=" + only : ""}`); await p.waitForFunction(() => window.done, null, { timeout: 180000 });
const D = await p.evaluate(() => window.done); if (D.__meta) { writeFileSync(out + "/meta.json", D.__meta); delete D.__meta; }
for (const [n, u] of Object.entries(D)) { writeFileSync(out + "/" + n + ".png", Buffer.from(u.split(",")[1], "base64")); execFileSync("python3", ["-c", "import sys;from PIL import Image;Image.open(sys.argv[1]).save(sys.argv[2],'WEBP',lossless=True,quality=100,method=6)", out + "/" + n + ".png", out + "/" + n + ".webp"]); console.log(n); }
await b.close(); srv.close();
