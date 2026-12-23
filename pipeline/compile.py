"""Build data/*.json: one file per letter with every script's strokes and every parent-to-child morph."""
import sys, os, json, base64, hashlib, pickle
import numpy as np
from multiprocessing import Pool
from letters import LETTERS, IAST
from scripts_map import SCRIPTS
from fontglyphs import raster
from centreline import strokes, fit
from morph import Net, align, thin
import tree, traced

OUT = os.path.join(os.path.dirname(__file__), "..", "data"); CACHE = "/tmp/lipi-cache"
K, Q = 112, 4000

def unit(lines, dots):
    """Centre the letter and give all scripts the same optical size."""
    P = np.vstack([*lines, *[np.atleast_2d(d) for d in dots]]); lo, hi = P.min(0), P.max(0); w, h = np.maximum(hi - lo, 1e-6)
    s = 1 / (0.7 * max(w, h) + 0.3 * np.sqrt(max(w, .25 * h) * max(h, .25 * w))); s = min(s, 1.12 / max(w, h)); c = (lo + hi) / 2
    return [(p - c) * s for p in lines], [(d - c) * s for d in dots], s

def rdp(p, eps):
    keep = np.zeros(len(p), bool); keep[[0, -1]] = True; st = [(0, len(p) - 1)]
    while st:
        a, b = st.pop()
        if b < a + 2: continue
        v = p[b] - p[a]; L = np.hypot(*v); q = p[a + 1:b] - p[a]
        d = np.abs(q[:, 0] * v[1] - q[:, 1] * v[0]) / L if L > 1e-9 else np.hypot(*q.T)
        i = int(d.argmax())
        if d[i] > eps: keep[a + 1 + i] = True; st += [(a, a + 1 + i), (a + 1 + i, b)]
    return p[keep]

def glyph(job):
    sid, k = job
    if (sid, k) in traced.GLYPHS: L, D, pen, q = traced.glyph(sid, k)
    else:
        f, d = SCRIPTS[sid]; m, s, o = raster(f, d[k]); L, D, pen, _ = strokes(m); q = fit(m, L, D, pen)
    L, D, s = unit(L, D)
    return (sid, k), (L, D, q)

def pair(job):
    a, b, A, B = job
    key = hashlib.sha1(pickle.dumps((K, 3, [np.round(x, 4) for x in A[0] + A[1] + B[0] + B[1]]))).hexdigest(); p = f"{CACHE}/{key}.npy"
    if os.path.exists(p): return a, b, np.load(p), 0
    R, c, ok = align(Net(A[0], A[1]), Net(B[0], B[1])); R = thin(R, K)
    np.save(p, R); return a, b, R, c

def main():
    os.makedirs(OUT, exist_ok=True); os.makedirs(CACHE, exist_ok=True)
    nodes = {n["id"]: n for n in tree.N}
    have = {sid: set(SCRIPTS[sid][1]) for sid in nodes if sid in SCRIPTS and sid not in traced.SETS}
    for sid, k in traced.GLYPHS: have.setdefault(sid, set()).add(k)
    pool = Pool(4); jobs = [(s, k) for s in nodes for k in LETTERS if k in have.get(s, ())]
    G = dict(pool.map(glyph, jobs, 16)); print(len(G), "glyphs")
    work = []
    for sid, k in G:
        p = tree.LETTER_PARENT.get((sid, k), nodes[sid]["parent"])
        while p and (p, k) not in G: p = nodes[p]["parent"]
        if p: work.append(((sid, k), (p, k), G[(p, k)], G[(sid, k)]))
    M = pool.map(pair, work, 8); print(len(M), "morphs")
    files = {k: {"g": {}, "m": {}} for k in LETTERS}
    qz = lambda p: np.round(np.asarray(p) * Q).astype(int)
    for (sid, k), (L, D, q) in G.items():
        files[k]["g"][sid] = [qz(rdp(p, 0.0016)).ravel().tolist() for p in L] + [qz(d).tolist() for d in D]
    for (sid, k), (p, _), R, c in M:
        xy = qz(R[:, :4]).astype("<i2").tobytes(); pen = np.packbits((R[:, 4:] > .5).astype(np.uint8).ravel()).tobytes()
        files[k]["m"][sid] = [p, base64.b64encode(xy + pen).decode()]
    size = 0
    for k, d in files.items():
        s = json.dumps(d, separators=(",", ":"), sort_keys=True); size += len(s); open(f"{OUT}/{k}.json", "w").write(s)
    meta = dict(letters=[[k, IAST[k]] for k in LETTERS if files[k]["g"].get("brahmi")], nodes=[{**n, "letters": sum((n["id"], k) in G for k in LETTERS), **traced.META.get(n["id"], {})} for n in tree.N],
                sources={k: list(v) for k, v in tree.SOURCES.items()}, chars={s: SCRIPTS[s][1] for s in nodes if s in SCRIPTS}, k=K, q=Q)
    open(f"{OUT}/tree.json", "w").write(json.dumps(meta, ensure_ascii=False, separators=(",", ":")))
    marks = {k: {"raw": files[k]["g"]["brahmi"]} for k, _ in meta["letters"]}                       # the letter picker needs all of these at once
    open(f"{OUT}/brahmi.js", "w").write("export default " + json.dumps(marks, separators=(",", ":")) + ";\n")
    print(round(size / 1e6, 2), "MB of letters")

if __name__ == "__main__": main()
