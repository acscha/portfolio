#!/usr/bin/env python3
"""Trace your scribble scan into ONE continuous pen stroke for the hero.

    npm run trace          (or: python3 scripts/trace-tangle.py)

Reads  assets/art/tangle.png (or .jpg / .jpeg): a dark scribble on light paper.
Writes assets/art/tangle.svg: a single path, absolute coordinates, viewBox hugging the drawing.
Needs Python 3 with Pillow and numpy:  python3 -m pip install pillow numpy

How it works: threshold the ink, thin it to a one-pixel skeleton, keep the biggest
connected piece, trim tiny spurs, then walk the whole skeleton in one go (branches are
walked out and back, so the pen never lifts), simplify, and smooth.
"""
import os, sys
sys.setrecursionlimit(100000)
from collections import deque

try:
    import numpy as np
    from PIL import Image, ImageOps, ImageFilter
except ImportError:
    sys.exit("Needs Pillow and numpy:  python3 -m pip install pillow numpy")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, "assets", "art")
src = next((os.path.join(ART, f"tangle.{e}") for e in ("png", "jpg", "jpeg") if os.path.exists(os.path.join(ART, f"tangle.{e}"))), None)
if len(sys.argv) > 1: src = sys.argv[1]
if not src: sys.exit("No scan found. Save it as assets/art/tangle.png (or .jpg) first.")
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ART, "tangle.svg")

# 1. load, flatten uneven lighting, threshold (Otsu)
im = ImageOps.exif_transpose(Image.open(src)).convert("L")
k = 700 / max(im.size)
if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
bg = im.filter(ImageFilter.GaussianBlur(25))
a = np.asarray(im, float) / np.maximum(np.asarray(bg, float), 1) * 200
a = np.clip(a, 0, 255)
hist = np.bincount(a.astype(int).ravel(), minlength=256).astype(float)
w0 = np.cumsum(hist); m0 = np.cumsum(hist * np.arange(256)); tot = w0[-1]
between = (m0[-1] * w0 / tot - m0) ** 2 / np.maximum(w0 * (tot - w0), 1)
ink = a < np.argmax(between)
if ink.mean() > 0.5: ink = ~ink  # light thread on dark paper
ink = np.pad(ink, 2)

# 2. Zhang-Suen thinning
def thin(img):
    img = img.copy().astype(np.uint8)
    while True:
        changed = False
        for step in (0, 1):
            P = np.pad(img, 1)
            n = [P[:-2, 1:-1], P[:-2, 2:], P[1:-1, 2:], P[2:, 2:], P[2:, 1:-1], P[2:, :-2], P[1:-1, :-2], P[:-2, :-2]]
            B = sum(n)
            A = sum(((n[i] == 0) & (n[(i + 1) % 8] == 1)).astype(int) for i in range(8))
            c1 = n[0] * n[2] * (n[4] if step == 0 else n[6])
            c2 = n[2] * n[4] * n[6] if step == 0 else n[0] * n[4] * n[6]
            rm = (img == 1) & (B >= 2) & (B <= 6) & (A == 1) & (c1 == 0) & (c2 == 0)
            if rm.any(): img[rm] = 0; changed = True
        if not changed: return img.astype(bool)
sk = thin(ink)

# 3. graph of skeleton pixels, keep the largest connected piece
D = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
px = set(zip(*np.nonzero(sk)))
nb = lambda p: [(p[0] + dy, p[1] + dx) for dy, dx in D if (p[0] + dy, p[1] + dx) in px]
seen, best = set(), set()
for p in px:
    if p in seen: continue
    comp, q = {p}, deque([p]); seen.add(p)
    while q:
        for n in nb(q.popleft()):
            if n not in seen: seen.add(n); comp.add(n); q.append(n)
    if len(comp) > len(best): best = comp
px = best
if len(px) < 20: sys.exit("Could not find a drawing in the scan. Try a darker pen or a plainer background.")

# 4. trim spurs shorter than 10 px
for _ in range(3):
    ends = [p for p in px if len(nb(p)) == 1]
    for e in ends:
        chain, cur = [e], e
        while len(chain) < 10:
            nx = [n for n in nb(cur) if n not in chain]
            if len(nx) != 1 or len(nb(nx[0])) > 2: break
            cur = nx[0]; chain.append(cur)
        if len(chain) < 10 and len(px) - len(chain) > 20: px -= set(chain)

# 5. one continuous walk: depth-first, shortest branches first, so the long run comes last
ends = [p for p in px if len(nb(p)) == 1] or list(px)
start = min(ends, key=lambda p: (p[0], p[1]))  # the top-most loose end
parent, order, depth = {start: None}, [start], {}
stack = [start]
while stack:
    cur = stack.pop()
    for n in nb(cur):
        if n not in parent: parent[n] = cur; order.append(n); stack.append(n)
kids = {p: [] for p in parent}
for p, par in parent.items():
    if par is not None: kids[par].append(p)
for p in reversed(order): depth[p] = 1 + max((depth[c] for c in kids[p]), default=0)
walk, drawn = [], set()
edge = lambda a, b: (a, b) if a < b else (b, a)
def visit(root):
    st = [(root, iter(sorted(kids[root], key=lambda c: depth[c])))]
    walk.append(root)
    while st:
        node, it = st[-1]
        c = next(it, None)
        if c is None:
            # close loops: step across any crossing not drawn yet, and back
            for n in nb(node):
                e = edge(node, n)
                if e not in drawn and parent.get(n) != node and parent.get(node) != n:
                    drawn.add(e); walk.extend((n, node))
            st.pop()
            if st: walk.append(st[-1][0])  # walk back along the branch: the pen never lifts
        else:
            drawn.add(edge(node, c))
            walk.append(c); st.append((c, iter(sorted(kids[c], key=lambda k: depth[k]))))
visit(start)
first = set()
last = 0
for i, p in enumerate(walk):  # drop the final walk-back after the last new pixel
    if p not in first: first.add(p); last = i
pts = [(x, y) for y, x in walk[: last + 1]]

# 6. simplify (Ramer-Douglas-Peucker) and smooth (Chaikin)
def rdp(P, eps):
    if len(P) < 3: return P
    (x1, y1), (x2, y2) = P[0], P[-1]
    dx, dy = x2 - x1, y2 - y1; L = (dx * dx + dy * dy) ** 0.5 or 1
    d = [abs(dy * x - dx * y + x2 * y1 - y2 * x1) / L for x, y in P[1:-1]]
    i = max(range(len(d)), key=d.__getitem__)
    return rdp(P[: i + 2], eps)[:-1] + rdp(P[i + 1:], eps) if d[i] > eps else [P[0], P[-1]]
# split where the pen turns back on itself, so smoothing never trims a branch tip
cuts = [0] + [i for i in range(1, len(pts) - 1) if pts[i - 1] == pts[i + 1]] + [len(pts) - 1]
def smooth(P):
    P = rdp(P, 1.0)
    for _ in range(2):
        sm = [P[0]]
        for (ax, ay), (bx, by) in zip(P, P[1:]):
            sm += [(0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by), (0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by)]
        P = sm + [P[-1]]
    return rdp(P, 0.35)
out_pts = []
for a_, b_ in zip(cuts, cuts[1:]):
    piece = smooth(pts[a_: b_ + 1])
    out_pts += piece if not out_pts else piece[1:]
pts = out_pts
xs, ys = [p[0] for p in pts], [p[1] for p in pts]
x0, y0 = min(xs) - 2, min(ys) - 2
w, h = max(xs) - x0 + 2, max(ys) - y0 + 2
d = "M" + " L".join(f"{x - x0:.1f} {y - y0:.1f}" for x, y in pts)
with open(out, "w") as f:
    f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} {h:.0f}">\n'
            f'<!-- traced from {os.path.basename(src)} by scripts/trace-tangle.py: one continuous stroke -->\n'
            f'<path d="{d}" fill="none" stroke="#7D1D1A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>\n</svg>\n')
print(f"Wrote {os.path.relpath(out, ROOT)}: one path, {len(pts)} points, {w:.0f} x {h:.0f}. Now run: npm run build")
