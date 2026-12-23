"""Match one letter's strokes to another's so that one can flow into the other.

Each letter becomes a single closed walk that runs along both sides of every stroke (loops are opened at one point, separate parts
are joined by a pen-up hop). Two walks are then aligned by cyclic dynamic time warping on position and direction.
The openings that give the cheapest alignment win. The result is a list of point pairs: glyph A -> glyph B.
"""
import numpy as np
from numba import njit

EPS = 1e-6

class Net:
    def __init__(self, lines, dots, scale=1.0):
        self.P, self.E = [], []                         # points; edges [a, b, polyline, pen]
        for p in lines:
            p = np.asarray(p, float)
            self.E.append([self._node(p[0]), self._node(p[-1]), p, 1.0])
        for d in dots:
            d = np.asarray(d, float); a = self._node(d); e = d + (0.004 * scale, 0); b = self._node(e, force=True)
            self.E.append([a, b, np.array([d, e]), 1.0])
        self._bridge()
    def _node(self, p, force=False):
        if not force:
            for i, q in enumerate(self.P):
                if abs(q[0] - p[0]) + abs(q[1] - p[1]) < 1e-3: return i
        self.P.append(np.array(p, float)); return len(self.P) - 1
    def comps(self):
        lab = list(range(len(self.P)))
        def f(i):
            while lab[i] != i: i = lab[i]
            return i
        for a, b, *_ in self.E: lab[f(a)] = f(b)
        return [f(i) for i in range(len(self.P))]
    def _bridge(self):
        while True:
            lab = self.comps(); roots = sorted({lab[e[0]] for e in self.E})
            if len(roots) < 2: return
            base = roots[0]; best = None
            A = [(k, i) for k, e in enumerate(self.E) if lab[e[0]] == base for i in range(len(e[2]))]
            B = [(k, i) for k, e in enumerate(self.E) if lab[e[0]] != base for i in range(len(e[2]))]
            pa = np.array([self.E[k][2][i] for k, i in A]); pb = np.array([self.E[k][2][i] for k, i in B])
            d = ((pa[:, None] - pb[None]) ** 2).sum(-1); u, v = np.unravel_index(d.argmin(), d.shape)
            a = self._split(*A[u]); kb, ib = B[v]
            b = self._split(kb, ib) if True else None
            self.E.append([a, b, np.array([self.P[a], self.P[b]]), 0.0])
    def _split(self, k, i):
        a, b, p, pen = self.E[k]
        if i == 0: return a
        if i == len(p) - 1: return b
        n = self._node(p[i], force=True)
        self.E[k] = [a, n, p[:i + 1], pen]; self.E.append([n, b, p[i:], pen]); return n
    def cycles(self):
        """Edges that lie on some loop."""
        out = []
        for k, (a, b, *_ ) in enumerate(self.E):
            if a == b: out.append(k); continue
            seen, st = {a}, [a]
            while st:
                n = st.pop()
                for j, e in enumerate(self.E):
                    if j == k: continue
                    for s, t in ((e[0], e[1]), (e[1], e[0])):
                        if s == n and t not in seen: seen.add(t); st.append(t)
            if b in seen: out.append(k)
        return out
    def rank(self):
        return len(self.E) - len(self.P) + len({*self.comps()})
    def walk(self, cuts, n):
        """cuts: {edge: where} with where in 0..1; the edge is opened there. Returns n points, n pens (closed walk)."""
        E, fresh = [], len(self.P)
        for k, (a, b, p, pen) in enumerate(self.E):
            if k in cuts:
                i = int(round(cuts[k] * (len(p) - 1)))
                if i > 0: E.append((a, fresh, p[:i + 1], pen)); fresh += 1
                if i < len(p) - 1: E.append((fresh, b, p[i:], pen)); fresh += 1
            else: E.append((a, b, p, pen))
        out = {}
        for k, (a, b, p, pen) in enumerate(E):
            for s, side in ((a, 0), (b, 1)):
                q = p if side == 0 else p[::-1]; j = min(len(q) - 1, 3); v = q[j] - q[0]
                out.setdefault(s, []).append((float(np.arctan2(v[1], v[0])), k, side))
        for s in out: out[s].sort()
        nxt = {}
        for s, L in out.items():
            for i, (_, k, side) in enumerate(L): nxt[(k, side)] = L[(i + 1) % len(L)][1:]
        cur = start = (0, 0); pts, pens = [], []
        for _ in range(4 * len(E) + 4):
            k, side = cur; p = E[k][2] if side == 0 else E[k][2][::-1]
            pts.append(p); pens.append(np.full(len(p), E[k][3]))
            cur = nxt[(k, 1 - side)]
            if cur == start: break
        full = sum(len(p) for p in pts) >= 2 * sum(len(e[2]) for e in E) - 1
        xy, pn = np.vstack(pts), np.concatenate(pens)
        w = np.hypot(*np.diff(xy, axis=0).T); s = np.r_[0, np.cumsum(w)]
        t = np.linspace(0, s[-1], n, endpoint=False)
        i = np.clip(np.searchsorted(s, t, side="right") - 1, 0, len(w) - 1); f = ((t - s[i]) / np.maximum(w[i], 1e-9))[:, None]
        f = np.clip(f, 0, 1)
        return xy[i] * (1 - f) + xy[i + 1] * f, np.minimum(pn[i], pn[np.minimum(i + 1, len(pn) - 1)]), full

@njit(cache=True)
def _dtw(C, j0, skew, want):
    n, m = C.shape; INF = 1e18
    D = np.full((n + 1, m + 1), INF); B = np.zeros((n + 1, m + 1), np.int8); D[0, 0] = 0
    for i in range(n + 1):
        for j in range(m + 1):
            if i == 0 and j == 0: continue
            c = C[i % n, (j + j0) % m]; b = INF; w = 0
            if i and j and D[i - 1, j - 1] < b: b = D[i - 1, j - 1]; w = 0
            if i and D[i - 1, j] + skew < b: b = D[i - 1, j] + skew; w = 1
            if j and D[i, j - 1] + skew < b: b = D[i, j - 1] + skew; w = 2
            D[i, j] = b + c; B[i, j] = w
    if not want: return D[n, m], np.zeros((1, 2), np.int64)
    path = np.zeros((n + m + 1, 2), np.int64); k = 0; i, j = n, m
    while True:
        path[k, 0] = i; path[k, 1] = j; k += 1
        if i == 0 and j == 0: break
        w = B[i, j]
        if w == 0: i -= 1; j -= 1
        elif w == 1: i -= 1
        else: j -= 1
    return D[n, m], path[:k][::-1].copy()

def _dirs(p):
    v = np.roll(p, -1, 0) - np.roll(p, 1, 0); return v / (np.hypot(*v.T)[:, None] + 1e-9)

def _cost(a, b, pa, pb, turn=0.055):
    d = ((a[:, None] - b[None]) ** 2).sum(-1); c = _dirs(a) @ _dirs(b).T
    return d + turn * (1 - c) + 0.02 * np.abs(pa[:, None] - pb[None])

def _best_shift(C, skew, step):
    n, m = C.shape
    js = range(0, m, step); r = [( _dtw(C, j, skew, False)[0], j) for j in js]; best = min(r)
    if step > 1:
        r = [(_dtw(C, (best[1] + k) % m, skew, False)[0], (best[1] + k) % m) for k in range(-step + 1, step)]; best = min(r)
    return best

SPOTS = (0.0, 0.25, 0.5, 0.75, 1.0)
def _default_cuts(net):
    cuts = {}
    while True:
        sub = Net.__new__(Net); sub.P = net.P
        E = [e for k, e in enumerate(net.E)]
        keep = [k for k in range(len(E)) if k not in cuts]; sub.E = [E[k] for k in keep]
        cyc = [keep[k] for k in sub.cycles()]
        if not cyc: return cuts
        k = max(cyc, key=lambda k: len(net.E[k][2])); cuts[k] = 1.0

def _valid(net, cuts):
    sub = Net.__new__(Net); sub.P = net.P; sub.E = [e for k, e in enumerate(net.E) if k not in cuts]
    return not sub.cycles()

def align(A, B, n=56, final=144, skew=0.012):
    """A, B: Net in a shared unit box. -> (pairs K x 6: ax ay bx by penA penB, cost)"""
    cuts = [_default_cuts(A), _default_cuts(B)]; nets = [A, B]
    def score(cs, N=n, step=4):
        a, pa, _ = A.walk(cs[0], N); b, pb, _ = B.walk(cs[1], N)
        return _best_shift(_cost(a, b, pa, pb), skew, step)[0]
    best = score(cuts)
    for _ in range(2):
        moved = False
        for side in (0, 1):
            net = nets[side]; cyc = net.cycles()
            for k in list(cuts[side]):
                for j in cyc:
                    if j in cuts[side] and j != k: continue
                    for w in SPOTS:
                        c = {**cuts[side]}; del c[k]; c[j] = w
                        if c == cuts[side] or not _valid(net, c): continue
                        cs = [c, cuts[1]] if side == 0 else [cuts[0], c]
                        s = score(cs)
                        if s < best * 0.995: best, cuts, moved, k = s, cs, True, j
        if not moved: break
    a, pa, fa = A.walk(cuts[0], final); b, pb, fb = B.walk(cuts[1], final); C = _cost(a, b, pa, pb)
    c, j0 = _best_shift(C, skew, 6); _, path = _dtw(C, j0, skew, True)
    i, j = path[:-1, 0] % final, (path[:-1, 1] + j0) % final
    return np.c_[a[i], b[j], pa[i], pb[j]], c / final, fa and fb

def thin(R, k):
    """Keep k evenly spread pairs of the aligned walk (measured along both letters at once)."""
    d = np.hypot(*(np.roll(R[:, :2], -1, 0) - R[:, :2]).T) + np.hypot(*(np.roll(R[:, 2:4], -1, 0) - R[:, 2:4]).T) + 1e-6
    s = np.r_[0, np.cumsum(d)]; t = np.linspace(0, s[-1], k, endpoint=False); X = np.vstack([R, R[:1]])
    i = np.clip(np.searchsorted(s, t, side="right") - 1, 0, len(R) - 1); f = ((t - s[i]) / d[i])[:, None]
    Y = X[i] * (1 - f) + X[i + 1] * f; Y[:, 4:] = np.minimum(X[i][:, 4:], X[i + 1][:, 4:]); return Y
