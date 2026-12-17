"""Cuts the Starship pictures into moving parts: python3 -I tools/cut-star.py <folder> <assets/map>"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw
SRC, OUT = sys.argv[1:3]
def load(f):
    im = np.asarray(Image.open(os.path.join(SRC, f)).convert("RGB")).astype(float); r, g, b = im[..., 0], im[..., 1], im[..., 2]
    a = 1 - np.clip((np.minimum(r, b) - g - 62) / 90, 0, 1); al = np.maximum(a, .02)[..., None]; c = np.clip((im - (1 - al) * np.array([255, 0, 255.])) / al, 0, 255)
    over = (a < 1) & (np.minimum(c[..., 0], c[..., 2]) > c[..., 1] + 14); m = np.minimum(c[..., 0], c[..., 2]) - c[..., 1] - 8
    for ch in (0, 2): c[..., ch] = np.where(over, c[..., ch] - m, c[..., ch])
    o = Image.fromarray(np.dstack([c, np.where(a < .12, 0, a) * 255]).round().astype("uint8"), "RGBA"); return o.crop(o.getchannel("A").point(lambda v: 255 * (v > 120)).getbbox())
def save(im, name, scale, q=80):
    im = im.convert("RGBa").resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS).convert("RGBA"); im.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=q, alpha_quality=88, method=6); print(name, im.size, os.path.getsize(os.path.join(OUT, name + ".webp")) // 1024, "KB")
def body(im, y): a = np.asarray(im)[int(im.height * y), :, 3]; x = np.nonzero(a > 128)[0]; return x.min(), x.max() + 1
for n, y in (("ship", .5), ("booster", .5)):
    im = load(n + ".png"); x0, x1 = body(im, y); k = 150 / (x1 - x0); print(n, "body", round(x0 / im.width, 4), round(x1 / im.width, 4), "aspect", round(im.height / (x1 - x0), 3)); save(im, n, k)
b = load("base.png"); W, H = b.size; print("base", W, H); b.save("/tmp/base-cut.png")
save(load("stick.png"), "stick", .28)
# the launch site in parts: mount, crew arm, tower
b.save("/tmp/base-cut.png"); a = np.asarray(b).copy(); yy, xx = np.mgrid[0:H, 0:W]; fx, fy = xx / W, yy / H
olm = (fx < .598) & (fy > .79) & ~((fx > .578) & (fy < .845)) & ~((fx > .583) & (fy > .9) & (fy < .96)); arm = (fx < .584) & (fy > .135) & (fy < .222)
def part(m): c = a.copy(); c[..., 3] = np.where(m, c[..., 3], 0); im = Image.fromarray(c, "RGBA"); return im.crop(im.getchannel("A").point(lambda v: 255 * (v > 60)).getbbox())
save(part(olm), "olm", .62); save(part(arm), "carm", .8); save(part(~olm & ~arm & ~((fx < .59) & (fy > .8)) & ~((fx < .592) & (fy > .13) & (fy < .225))), "gantry", .62)
