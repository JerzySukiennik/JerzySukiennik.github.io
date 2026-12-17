"""Where every sprite touches the ground: python3 -I tools/feet.py assets/map assets/feet.mjs"""
import sys, os
import numpy as np
from PIL import Image
SRC, OUT = sys.argv[1:3]
# sprite -> parts of its width that stay clear of grass: doors and steps
A = {"arcade": (.42, .82), "lab": (.46, .66), "workshop": (.3, .66), "billboard": None, "signpost": None, "lectern": None, "console": None, "tree1": None, "tree2": None, "tree3": None, "pine": None, "bush": None, "bench": None, "lamp": None, "windsock": None, "olm": None, "gantry": None}
out = []
for n, gap in A.items():
    a = np.asarray(Image.open(os.path.join(SRC, n + ".webp")).convert("RGBA"))[..., 3] > 130; h, w = a.shape; pts = []
    for i in range(56):
        x = (i + .5) / 56; c = a[:, int(x * w)]; ys = np.nonzero(c)[0]
        if not len(ys) or (gap and gap[0] < x < gap[1]): continue
        up = (h - 1 - ys.max()) / h
        if up < .17: pts.append(f"{x:.3f},{up:.3f}")
    out.append(f'  {n}: "{" ".join(pts)}",'); print(n, len(pts))
open(OUT, "w").write("/* Gzowo Labs feet: where each sprite touches the ground, as x and height parts of its size. Made by tools/feet.py. */\n\nexport const FEET = {\n" + "\n".join(out) + "\n};\n")
