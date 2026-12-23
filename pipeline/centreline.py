"""Turn a filled letter shape into its centre-line strokes.

mask -> skeleton -> graph of strokes -> short spurs removed -> joins straightened -> smooth curves with corners kept.
Everything is geometry; nothing is learned or guessed.
"""
import numpy as np
from scipy import ndimage as ndi
from scipy.interpolate import splprep, splev
from skimage.morphology import skeletonize

N8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]

def _pixel_graph(sk):
    pts = {tuple(p) for p in np.argwhere(sk)}
    adj = {p: set() for p in pts}
    for (y, x) in pts:
        for dy, dx in N8:
            q = (y + dy, x + dx)
            if q not in pts: continue
            if dy and dx and ((y + dy, x) in pts or (y, x + dx) in pts): continue   # a 4-path already joins them
            adj[(y, x)].add(q)
    return adj

class Graph:
    """nodes: id -> (x, y); edges: id -> (a, b, Nx2 polyline from a to b)"""
    def __init__(self): self.nodes, self.edges, self._n = {}, {}, 0
    def new(self): self._n += 1; return self._n
    def degree(self, n): return sum((e[0] == n) + (e[1] == n) for e in self.edges.values())
    def at(self, n): return [k for k, e in self.edges.items() if n in e[:2]]

def _build(sk):
    adj = _pixel_graph(sk)
    key = {p for p, a in adj.items() if len(a) != 2}
    g, comp = Graph(), {}
    for p in key:                                     # touching junction pixels become one node
        if p in comp: continue
        stack, group = [p], []
        comp[p] = nid = g.new()
        while stack:
            q = stack.pop(); group.append(q)
            if len(adj[q]) == 1: continue
            for r in adj[q]:
                if r in key and r not in comp and len(adj[r]) > 2: comp[r] = nid; stack.append(r)
        g.nodes[nid] = np.mean([(x, y) for y, x in group], axis=0).astype(float)
    seen = set()
    def walk(p, q):
        path = [p, q]
        while q not in key:
            nxt = [r for r in adj[q] if r != path[-2]]
            if not nxt: break
            q = nxt[0]; path.append(q)
            if q == p: break
        return path
    for p in key:
        for q in adj[p]:
            if (p, q) in seen: continue
            path = walk(p, q)
            seen.add((path[0], path[1])); seen.add((path[-1], path[-2]))
            a, b = comp[path[0]], comp.get(path[-1])
            if a == b and len(path) < 6: continue
            xy = np.array([(x, y) for y, x in path], float)
            xy[0], xy[-1] = g.nodes[a], g.nodes[b]
            g.edges[g.new()] = [a, b, xy]
    used = {p for e in seen for p in e}
    left = set(adj) - key                              # plain closed rings have no key pixel
    for e in g.edges.values():
        for x, y in e[2][1:-1]: left.discard((int(y), int(x)))
    while left:
        p = min(left); q = next(iter(adj[p]), None)
        if q is None: left.discard(p); continue
        path = [p, q]
        while path[-1] != p:
            nxt = [r for r in adj[path[-1]] if r != path[-2]]
            if not nxt: break
            path.append(nxt[0])
        for r in path: left.discard(r)
        nid = g.new(); g.nodes[nid] = np.array(p[::-1], float)
        g.edges[g.new()] = [nid, nid, np.array([(x, y) for y, x in path], float)]
    for p in key:                                      # isolated dots
        if not adj[p] and comp[p] in g.nodes and g.degree(comp[p]) == 0: pass
    return g

def _len(xy): return float(np.hypot(*np.diff(xy, axis=0).T).sum()) if len(xy) > 1 else 0.0

def _join2(g):
    """Remove nodes where exactly two edges meet."""
    again = True
    while again:
        again = False
        for n in list(g.nodes):
            ks = g.at(n)
            if len(ks) == 2 and g.degree(n) == 2:
                (a1, b1, p1), (a2, b2, p2) = g.edges[ks[0]], g.edges[ks[1]]
                if b1 != n: a1, b1, p1 = b1, a1, p1[::-1]
                if a2 != n: a2, b2, p2 = b2, a2, p2[::-1]
                g.edges[ks[0]] = [a1, b2, np.vstack([p1, p2[1:]])]
                del g.edges[ks[1]], g.nodes[n]; again = True; break

def _prune(g, dt, k):
    while True:
        worst = None
        for e, (a, b, xy) in g.edges.items():
            da, db = g.degree(a), g.degree(b)
            if a == b or (da > 1) == (db > 1): continue
            j = a if da > 1 else b
            x, y = g.nodes[j]; r = dt[int(round(y)), int(round(x))]
            ratio = _len(xy) / max(r, 1e-6)
            if ratio < k and (worst is None or ratio < worst[0]): worst = (ratio, e, a if da == 1 else b)
        if worst is None: return
        del g.edges[worst[1]], g.nodes[worst[2]]
        _join2(g)

def _unfork(g, dt, k):
    """A flat stroke end makes the skeleton fork into its two corners. Fold the fork back into one end."""
    for n in list(g.nodes):
        if n not in g.nodes or g.degree(n) != 3: continue
        legs = [e for e in g.at(n) if g.degree(g.edges[e][0] if g.edges[e][1] == n else g.edges[e][1]) == 1]
        if len(legs) < 2: continue
        x, y = g.nodes[n]; r = dt[int(round(y)), int(round(x))]
        legs = sorted(legs, key=lambda e: _len(g.edges[e][2]))[:2]
        if _len(g.edges[legs[1]][2]) > k * r: continue
        tips = []
        for e in legs:
            a, b, xy = g.edges[e]; t = b if a == n else a
            tips.append(g.nodes[t].copy()); del g.edges[e], g.nodes[t]
        stem = g.at(n)
        if not stem: continue
        a, b, xy = g.edges[stem[0]]; q = xy if a == n else xy[::-1]
        _, v = _dir(q, r); reach = max(0.0, float(np.mean([(t - g.nodes[n]) @ -v for t in tips])))
        tip = g.nodes[n] - v * min(reach, r) * 0.8
        q = np.vstack([tip, q]); g.nodes[n] = tip
        g.edges[stem[0]][2] = q if a == n else q[::-1]

def _merge_close(g, dt, k):
    """An X drawn with a pen gives two Y joins a hair apart; make them one."""
    again = True
    while again:
        again = False
        for e, (a, b, xy) in list(g.edges.items()):
            if a == b or g.degree(a) < 3 or g.degree(b) < 3: continue
            r = min(dt[int(round(g.nodes[n][1])), int(round(g.nodes[n][0]))] for n in (a, b))
            if _len(xy) < k * r:
                mid = (g.nodes[a] + g.nodes[b]) / 2
                del g.edges[e]; g.nodes[a] = mid; del g.nodes[b]
                for f in g.edges.values():
                    if f[0] == b: f[0] = a
                    if f[1] == b: f[1] = a
                    if f[0] == a: f[2] = np.vstack([mid, f[2][1:]])
                    if f[1] == a: f[2] = np.vstack([f[2][:-1], mid])
                again = True; break

def _cut(xy, d):
    """Drop the first d units of a polyline; returns (point at d, rest)."""
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))]
    if s[-1] <= d * 1.6: d = s[-1] * 0.45
    i = np.searchsorted(s, d)
    t = (d - s[i - 1]) / max(s[i] - s[i - 1], 1e-9) if i else 0
    p = xy[i - 1] + t * (xy[i] - xy[i - 1]) if i else xy[0]
    return p, xy[i:]

def _dir(xy, d):
    """Direction in which a polyline leaves its start, measured past the join."""
    p, rest = _cut(xy, d); q, _ = _cut(rest, d) if len(rest) > 2 else (rest[-1], None)
    v = q - p; return p, v / (np.hypot(*v) + 1e-9)

def _straighten(g, dt, k):
    """At a join the skeleton dips towards the side stroke. Rebuild the through-stroke straight and hang the others on it."""
    for n in list(g.nodes):
        ends = []
        for e in g.at(n):
            a, b, xy = g.edges[e]
            if a == n: ends.append((e, 0))
            if b == n: ends.append((e, 1))
        if len(ends) < 3: continue
        x, y = g.nodes[n]; r = dt[int(round(y)), int(round(x))] * k
        info = []
        for e, side in ends:
            xy = g.edges[e][2]; xy = xy[::-1] if side else xy
            p, v = _dir(xy, r); info.append((p, v))
        best, pair = -0.80, None
        for i in range(len(ends)):
            for j in range(i + 1, len(ends)):
                c = float(info[i][1] @ info[j][1])
                if c < best and ends[i][0] != ends[j][0]: best, pair = c, (i, j)
        if pair:
            (p, v), (q, w) = info[pair[0]], info[pair[1]]
            d = np.hypot(*(q - p)) / 3
            centre = (p + q) / 2 * 0.25 + 0.75 * ((p - v * d) + (q - w * d)) / 2
        else:                                          # best common point of all the strokes meeting here
            A, B = np.zeros((2, 2)), np.zeros(2)
            for p, v in info:
                P = np.eye(2) - np.outer(v, v); A += P; B += P @ p
            centre = np.linalg.lstsq(A + 0.02 * np.eye(2), B + 0.02 * g.nodes[n], rcond=None)[0]
            if np.hypot(*(centre - g.nodes[n])) > 1.2 * r: centre = g.nodes[n].copy()
        g.nodes[n] = centre
        for e, side in ends:
            xy = g.edges[e][2]; xy = xy[::-1] if side else xy
            p, rest = _cut(xy, r)
            xy = np.vstack([centre, p, rest]) if len(rest) else np.vstack([centre, p])
            g.edges[e][2] = xy[::-1] if side else xy

def _resample(xy, step):
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))]
    keep = np.r_[True, np.diff(s) > 1e-9]; xy, s = xy[keep], s[keep]
    if len(xy) < 2: return np.repeat(xy, 2, axis=0)
    n = max(2, int(round(s[-1] / step)) + 1); t = np.linspace(0, s[-1], n)
    return np.c_[np.interp(t, s, xy[:, 0]), np.interp(t, s, xy[:, 1])]

def _corners(xy, w, deg):
    """Indices where the direction turns by more than deg within about one pen width."""
    n = len(xy); out = []
    if n < 2 * w + 1: return out
    a = xy[w:-w] - xy[:-2 * w]; b = xy[2 * w:] - xy[w:-w]
    ang = np.abs(np.degrees(np.arctan2(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0], (a * b).sum(1))))
    i = 0
    while i < len(ang):
        if ang[i] > deg:
            j = i
            while j + 1 < len(ang) and ang[j + 1] > deg: j += 1
            out.append(w + i + int(np.argmax(ang[i:j + 1]))); i = j + 1
        else: i += 1
    return out

def _smooth(xy, pen, tol, corner_deg, closed=False):
    step = pen / 4; p = _resample(xy, step)
    if len(p) < 6: return p
    w = 5
    if closed:
        q = np.vstack([p[:-1], p[:-1], p[:-1]]); m = len(p) - 1
        cs = [c - m for c in _corners(q, w, corner_deg) if m <= c < 2 * m]
        if cs: p = np.vstack([p[cs[0]:-1], p[:cs[0] + 1]]); cs = [c - cs[0] for c in cs][1:]
        else:
            tck, _ = splprep(p.T, s=len(p) * tol ** 2, per=True, k=3)
            return np.array(splev(np.linspace(0, 1, len(p)), tck)).T
    else: cs = _corners(p, w, corner_deg)
    cuts, parts = [0] + cs + [len(p) - 1], []
    for a, b in zip(cuts, cuts[1:]):
        q = p[a:b + 1]
        if len(q) > 5:
            wts = np.ones(len(q)); wts[[0, -1]] = 30
            u = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; u /= u[-1]
            tck, _ = splprep(q.T, u=u, w=wts, s=len(q) * tol ** 2, k=3)
            r = np.array(splev(u, tck)).T; r[0], r[-1] = q[0], q[-1]; q = r
        parts.append(q if not parts else q[1:])
    return np.vstack(parts)

def strokes(mask, spur=1.35, tol=0.11, corner=58, merge=1.3, straighten=1.05):
    """Return ([Nx2 polylines in pixels], [dots], pen width in pixels, graph)."""
    mask = np.pad(mask, 4)
    dt = ndi.distance_transform_edt(mask)
    sk = skeletonize(mask)
    pen = 2 * float(np.median(dt[sk]))
    g = _build(sk)
    _join2(g); _prune(g, dt, 0.9); _unfork(g, dt, 2.1); _prune(g, dt, spur); _merge_close(g, dt, merge); _join2(g)
    _straighten(g, dt, straighten)
    lines, dots = [], []
    lab, n = ndi.label(mask, np.ones((3, 3)))
    covered = set()
    for a, b, xy in g.edges.values():
        L = _len(xy); m = xy[len(xy) // 2]
        covered.add(int(lab[int(round(m[1])), int(round(m[0]))]))
        if L < 0.7 * pen and g.degree(a) == 1 and g.degree(b) == 1:
            dots.append(xy.mean(0) - 4); continue
        lines.append(_smooth(xy, pen, tol * pen, corner, closed=a == b and g.degree(a) == 2) - 4)
    for i in range(1, n + 1):
        if i not in covered: cy, cx = ndi.center_of_mass(lab == i); dots.append(np.array([cx, cy]) - 4)
    return lines, dots, pen, g


def redraw(lines, dots, pen, shape):
    """Draw the strokes back with a round pen of constant width."""
    import cv2
    m = np.zeros(shape, np.uint8); w = max(1, int(round(pen)))
    for p in lines: cv2.polylines(m, [np.round(p * 16).astype(np.int32)], False, 1, w, cv2.LINE_8, 4)
    for d in dots: cv2.circle(m, tuple(np.round(d).astype(int)), max(1, int(round(pen * 0.6))), 1, -1)
    return m > 0

def fit(mask, lines, dots, pen):
    """How well do the strokes explain the shape? -> (share of ink within a pen of a stroke, share of strokes on ink)"""
    r = redraw(lines, dots, 1, mask.shape); d = ndi.distance_transform_edt(~r)
    near = float((d[mask] < 0.85 * pen).mean())
    on = float(mask[r].mean()) if r.any() else 0.0
    return near, on
