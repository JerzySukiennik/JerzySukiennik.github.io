"""Hangs the drawings lifted by collage.mjs on the low wall, in order, the tall ones made smaller: python3 hang.py <lifted dir> <out dir>"""
import sys, json, os, glob
import numpy as np
from PIL import Image
D, OUT = sys.argv[1] + "/", sys.argv[2]; R = 3; os.makedirs(OUT, exist_ok=True)
lab = np.load(D + "lab.npy"); boxes = json.load(open(D + "boxes.json")); src = {int(os.path.basename(f)[:-4]): f for f in glob.glob(D + "[0-9]*.png")}
X = lambda row, x: row * 7200 + x * 4
Y = lambda row, y: (y - row * 305) * 4 - 877
def rect(row, x0, y0, x1, y1): return [X(row, x0), Y(row, y0), X(row, x1), Y(row, y1)]
# each entry: label ids, optional rectangle that cuts one drawing out of a blob of several
ART = [([59], rect(0, 0, 219, 70, 285)), ([64, 61], None), ([57], rect(0, 260, 200, 449, 301)), ([79], None), ([15], None), ([57], rect(0, 449, 200, 522, 250)), ([65], rect(0, 545, 215, 697, 301)), ([18], None), ([24], None), ([38], None), ([46], None), ([65], rect(0, 694, 215, 912, 301)),
       ([27], None), ([67], None), ([2], None), ([58], None), ([71], None), ([23], None), ([54], None), ([66], None), ([62], None), ([63], None), ([20], None), ([78], None), ([39], None), ([74], None), ([69], None), ([70], None), ([76], None), ([3], None), ([4], None), ([77], None),
       ([49], None), ([14], None), ([11], None), ([16], None), ([6], None), ([12], None), ([31], None), ([32], None), ([33], None), ([7, 8, 9, 19, 21, 22, 28, 35, 36, 41, 42, 45, 50, 53], rect(3, 1563, 915, 1800, 1112)), ([7], rect(3, 1563, 1110, 1744, 1216)),
       ([7], [X(3, 1744), Y(4, 1405), X(4, 137), 323]), ([7], rect(4, 0, 1220, 600, 1521)), ([73], None), ([13, 25, 26, 34], None)]
def cut(ids, box):
    bs = [boxes[i] for i in ids]; b = box or [min(q[0] for q in bs), min(q[1] for q in bs), max(q[2] for q in bs), max(q[3] for q in bs)]; b = [int(b[0]) - 14, max(-877, int(b[1]) - 14), int(b[2]) + 14, min(323, int(b[3]) + 14)]; b[0] = max(0, b[0])
    w, h = b[2] - b[0], b[3] - b[1]; im = Image.new("RGBA", (w * R, h * R))
    for p in range(b[0] // 1000, (b[2] - 1) // 1000 + 1):
        if p in src: im.paste(Image.open(src[p]).crop((max(0, b[0] - p * 1000) * R, (b[1] + 877) * R, min(1000, b[2] - p * 1000) * R, (b[3] + 877) * R)), (max(0, p * 1000 - b[0]) * R, 0))
    yy = (np.arange(h * R) / R + b[1] + 877) // 4; xx = (np.arange(w * R) / R + b[0]) // 4; L = lab[yy.astype(int).clip(0, lab.shape[0] - 1)][:, xx.astype(int).clip(0, lab.shape[1] - 1)]
    a = np.asarray(im).copy(); a[..., 3] = np.where(np.isin(L, [i + 1 for i in ids]), a[..., 3], 0)
    if ids == [7] and box and box[0] == X(4, 0): q = int(137 * 4 * R); t = int((Y(4, 1405) - b[1]) * R); a[t:, :q, 3] = 0
    im = Image.fromarray(a, "RGBA"); bb = im.getchannel("A").point(lambda v: 255 * (v > 40)).getbbox(); return im.crop(bb)
pieces = [cut(*e) for e in ART]; items = []
for im in pieces:
    w, h = im.width / R, im.height / R; k = min(1, 262 / h, 560 / w); items.append((im, w * k, h * k, k))
# small ones share a column, the rest hang alone, centred on the wall
cols = []; hold = None
for it in items:
    if it[2] <= 118:
        if hold: cols.append([hold, it]); hold = None
        else: hold = it
    else: cols.append([it])
if hold: cols.append([hold])
place = []; x = 62
for c in cols:
    cw = max(i[1] for i in c); th = sum(i[2] for i in c) + (len(c) - 1) * 40; y = 166 - th / 2
    for im, w, h, k in c: place.append((im, x + (cw - w) / 2, y, w, h, k)); y += h + 40
    x += cw + 54
N = int(x // 1000) + 1; wall = [Image.new("RGBA", (1000 * R, 323 * R)) for _ in range(N)]
for im, px, py, w, h, k in place:
    s = im.convert("RGBa").resize((max(1, round(w * R)), max(1, round(h * R))), Image.LANCZOS).convert("RGBA") if k < 1 else im
    for p in range(int(px // 1000), int((px + w) // 1000) + 1):
        if p < N: wall[p].alpha_composite(s.crop((max(0, round((p * 1000 - px) * R)), 0, s.width, s.height)), (max(0, round((px - p * 1000) * R)), max(0, round(py * R))))
tot = 0
for p, im in enumerate(wall): f = f"{OUT}/{p}.webp"; im.save(f, "WEBP", quality=72, method=6); tot += os.path.getsize(f)
open(OUT + "/cut.txt", "w").write(open(D + "cut.txt").read()); print(len(pieces), "drawings on", N, "sections,", round(x), "units,", tot // 1024, "KB")
