/* Bakes the characters into assets/act/*.webp and act.json: node tools/bake/bake.mjs */
import { chromium } from "playwright-core"; import http from "node:http"; import { readFileSync, writeFileSync, existsSync } from "node:fs"; import { execFileSync } from "node:child_process";
const here = new URL(".", import.meta.url).pathname, out = here + "../../assets/act/";
const srv = http.createServer((q, s) => { const f = here + q.url.slice(1).split("?")[0]; if (!/^\/[a-z.]+$/.test(q.url) || !existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": f.endsWith("html") ? "text/html" : "application/octet-stream" }); s.end(readFileSync(f)); }).listen(0);
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--use-angle=metal"] }), p = await b.newPage();
p.on("pageerror", (e) => console.error(String(e))); p.on("console", (m) => m.type() === "error" && console.error(m.text()));
await p.goto(`http://localhost:${srv.address().port}/page.html`); await p.waitForFunction(() => window.done, null, { timeout: 120000 });
const d = await p.evaluate(() => window.done), meta = {};
for (const [n, s] of Object.entries(d)) { writeFileSync(out + n + ".png", Buffer.from(s.png.split(",")[1], "base64")); execFileSync("python3", ["-c", "import sys;from PIL import Image;a=Image.open(sys.argv[1]).convert('RGBA');p=a.convert('RGB').quantize(56,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).convert('RGB');p.putalpha(a.getchannel('A').point(lambda v:255*(v>127)));b=Image.new('RGBA',a.size,(0,0,0,0));b.paste(p,(0,0),p);b.save(sys.argv[2],'WEBP',lossless=True,quality=100,method=6)", out + n + ".png", out + n + ".webp"]); execFileSync("rm", [out + n + ".png"]); meta[n] = s.meta; console.log(n, s.meta.w + "x" + s.meta.h); }
writeFileSync(out + "act.json", JSON.stringify(meta)); await b.close(); srv.close();
