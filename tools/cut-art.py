"""Cuts the generated pictures (objects on magenta) into map sprites: python3 -I tools/cut-art.py <folder with pictures> <assets/map>"""
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
SRC, OUT = sys.argv[1:3]
# picture -> (sprite, height on the plot where a person is 92)
A = {"About-us": ("signpost", 124), "Arcade": ("arcade", 300), "Bench": ("bench", 70), "Cinema": ("billboard", 250), "Cloud2": ("cloud2", 118), "Lab": ("lab", 262), "Lectern": ("lectern", 108), "Light": ("lamp", 134),
     "Print": ("workshop", 172), "Start-button": ("console", 92), "apple-tree": ("tree3", 178), "big-tree": ("tree1", 262), "bird": ("gull", 48), "boat": ("sailboat", 150),
     "bush": ("bush", 70), "cloud": ("cloud1", 84), "cloud4": ("cloud3", 62), "cloud5": ("cloud4", 46), "dock": ("dock", 82), "tall-tree": ("pine", 300), "white-tree": ("tree2", 270), "wind-control": ("windsock", 138), "kayak-orange": ("kayak1", 30), "kayak-teal": ("kayak2", 30), "kayak-white": ("kayak3", 31), "sun": ("sun", 92), "mount": ("mount", 88)}
def comps(m):
    """label connected parts of a boolean mask (small flood fill on a reduced copy)"""
    h, w = m.shape; lab = np.zeros((h, w), int); n = 0; sizes = [0]
    for y, x in zip(*np.nonzero(m)):
        if lab[y, x]: continue
        n += 1; st = [(y, x)]; lab[y, x] = n; c = 0
        while st:
            a, b = st.pop(); c += 1
            for q, r in ((a+1, b), (a-1, b), (a, b+1), (a, b-1)):
                if 0 <= q < h and 0 <= r < w and m[q, r] and not lab[q, r]: lab[q, r] = n; st.append((q, r))
        sizes.append(c)
    return lab, np.array(sizes)
meta = {}
for f in sorted(os.listdir(SRC)):
    k = os.path.splitext(f)[0]
    if k not in A: continue
    name, t = A[k]
    im = np.asarray(Image.open(os.path.join(SRC, f)).convert("RGB")).astype(float)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]; m = np.minimum(r, b) - g
    a = 1 - np.clip((m - 62) / 90, 0, 1)
    a = np.minimum(a, np.asarray(Image.fromarray((a * 255).astype("uint8")).filter(ImageFilter.MinFilter(3))) / 255)
    al = np.maximum(a, 0.02)[..., None]
    c = np.clip((im - (1 - al) * np.array([255, 0, 255.])) / al, 0, 255)
    near = np.asarray(Image.fromarray(((a < .5) * 255).astype("uint8")).filter(ImageFilter.MaxFilter(9))) > 0
    lim = c[..., 1] + 8
    for ch in (0, 2):
        over = near & (np.minimum(c[..., 0], c[..., 2]) > lim + 6); c[..., ch] = np.where(over, np.minimum(c[..., ch], lim + (c[..., ch] - np.minimum(c[..., 0], c[..., 2]))), c[..., ch])
    s = 4; lab, sz = comps(a[::s, ::s] > .5); keep = np.isin(lab, np.nonzero(sz > max(8, sz[1:].max() * .002))[0]) & (lab > 0)
    keep = np.asarray(Image.fromarray((keep * 255).astype("uint8")).resize((im.shape[1], im.shape[0]), 0).filter(ImageFilter.MaxFilter(13))) > 0
    a = np.where(keep, a, 0); ys, xs = np.nonzero(a > .5); box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    o = Image.fromarray(np.dstack([c, a * 255]).round().astype("uint8"), "RGBA").crop(box)
    h = min(o.height, round(t * 2)); w = round(o.width * h / o.height)
    o = o.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")
    al = np.asarray(o).copy(); al[..., 3] = np.where(al[..., 3] < 24, 0, al[..., 3]); o = Image.fromarray(al, "RGBA")
    if name == "console":
        # the red cap becomes its own sprite so it can be pressed, its socket goes dark
        x0, y0, x1, y1 = int(.165 * w), int(.175 * h), int(.33 * w), int(.315 * h); na = np.asarray(o).copy(); ca = na[y0:y1, x0:x1].copy(); mask = Image.new("L", (x1 - x0, y1 - y0), 0); ImageDraw.Draw(mask).ellipse((1, 1, x1 - x0 - 2, y1 - y0 - 2), fill=255)
        k = (np.asarray(mask) > 0) & (ca[..., 0].astype(int) > ca[..., 1].astype(int) + 38); ca[..., 3] = np.where(k, 255, 0); Image.fromarray(ca, "RGBA").save(os.path.join(OUT, "cap.webp"), "WEBP", lossless=True); na[y0:y1, x0:x1][k] = [58, 20, 24, 255]; o = Image.fromarray(na, "RGBA")
    o.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=76, alpha_quality=80, method=6)
    meta[name] = {"w": w, "h": h, "t": t}; print(name, w, h, os.path.getsize(os.path.join(OUT, name + ".webp")) // 1024, "KB")
print(json.dumps(meta))
