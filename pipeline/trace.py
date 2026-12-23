"""Trace the in-between alphabets from G. H. Ojha's plates (1918) into traced.json.

Ojha redrew each letter from photographs or rubbings of dated inscriptions, one line thick, with its sound printed above it.
Every letter here is picked by hand: plate, row, place in the row. Page images: archive.org, in.ernet.dli.2015.350200 (public domain);
page = plate + 218. Put them in $LIPI_PLATES as <page>.jpg.
"""
import json, os, sys
import cv2, numpy as np
from scipy import ndimage as ndi
from centreline import strokes, fit
HERE = os.path.dirname(os.path.abspath(__file__)); PLATES = os.environ.get("LIPI_PLATES", "plates"); W = 1900

def ink(page):
    g = cv2.imread(f"{PLATES}/{page}.jpg", 0); s = W / g.shape[1]
    g = cv2.resize(g, None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC); b = (g < 140).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(b); keep = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 14]); g[~keep & (g < 200)] = 255
    return g, keep.astype(np.uint8)

def rows(b):
    out, s = [], None
    for y, v in enumerate(b[:, 60:-60].sum(1) > 0):
        if v and s is None: s = y
        if not v and s is not None:
            if out and s - out[-1][1] < 5: out[-1][1] = y
            else: out.append([s, y])
            s = None
    return [r for r in out if r[1] - r[0] >= 8]

def places(b, r, gap=12):
    out = []
    for x in np.flatnonzero(b[r[0]:r[1]].sum(0) > 0):
        if out and x - out[-1][1] <= gap: out[-1][1] = x
        else: out.append([x, x])
    return out

# row: (cut, "letter:place ...")   cut = share of the row's height taken by the printed label, when the two touch.
# place "14<" / "14>" = left or right half of a box that holds two letters.
PICK = {
 "kushana": (224, {7: (0, "a:0 aa:3 i:4 u:7 e:10 o:12 ka:13 kha:15 ga:17"), 9: (0, "gha:1 ca:3 cha:7 ja:8 jha:10 tta:11 ttha:12 dda:13 ddha:14 nna:17"),
   11: (0, "ta:3 tha:4 da:5 dha:7 na:10 pa:11 ba:12 bha:13 ma:16"), 13: (0, "ya:0 ra:4 la:6 va:8 sha:9 ssa:12 sa:14"), 15: (0, "ha:1 lla:4")}),
 "gupta": (234, {5: (0, "a:0 u:2 e:3 ka:4 kha:6 ga:7 gha:8 ca:9 ja:10 tta:13 dda:14 ddha:15 nna:16"), 7: (0, "ta:2 tha:3 da:5 dha:7 na:8 pa:9 pha:11 ba:12 bha:14 ma:16"),
   9: (0, "ya:0 ra:1 la:2 va:4 sha:6 ssa:8 sa:9 ha:10 lla:13")}),
 "siddhamatrika": (237, {8: (0, "a:0 aa:1 i:2 u:4 uu:5 e:10 ai:11 o:12 au:13 ka:16"), 10: (0, "kha:0 ga:1 gha:2 nga:3 ca:4 cha:5 ja:6 jha:7 nya:8 tta:9 ttha:10 dda:11 ddha:12 nna:13 ta:14 tha:15 da:16"),
   12: (0, "dha:0 na:1 pa:2 pha:3 ba:4 bha:5 ma:6 ya:7 ra:8 la:9 va:10 sha:11 ssa:12 sa:13 ha:14")}),
 "oldnagari": (243, {17: (.34, "a:0 aa:1 i:2 ii:3 u:4 uu:5 e:10 ai:11 o:12 au:13"), 19: (0, "ka:1 kha:2 ga:3 gha:4 nga:5 ca:6 cha:7 ja:8 jha:9 nya:10 tta:11 ttha:12 dda:13 ddha:14 nna:15 ta:16"),
   21: (0, "tha:0 da:1 dha:2 na:3 pa:4 pha:5 ba:6 bha:7 ma:8 ya:9 ra:10 la:11 va:12 sha:13 ssa:14 sa:15 ha:16")}),
 "oldsharada": (246, {6: (0, "a:0 aa:1 uu:4 e:5 ka:6 kha:7 ga:8 ca:9 ja:10 tta:11 ttha:12 nna:13 ta:16"), 8: (.32, "va:9"), 80: (0, "tha:0 da:1 dha:3 na:4 pa:6 pha:7 ba:8 bha:10 ma:11 ya:12 ra:14 la:15 sha:17 ssa:18"), 9: (.45, "sa:0 ha:1")}),
 "gaudi": (250, {11: (0, "a:0 aa:1 i:2 u:3 e:4 ka:6 kha:7 ga:8 gha:9 ca:10 ja:11 tta:12 dda:13 ddha:14 nna:15"), 13: (0, "ta:1 tha:2 da:3 dha:4 na:5 pa:6 pha:7 bha:8 ma:10 ya:11 ra:12 la:15 sha:17"), 130: (.36, "ba:16 va:16"), 15: (0, "ssa:0 sa:1 ha:2")}),
 "southern": (230, {10: (0, "a:0 aa:1 i:5 e:6 ka:7 kha:8 ga:10 gha:12 ca:13 cha:14< nya:14> ttha:15 dda:16 ddha:17 nna:18"), 12: (0, "ta:1 tha:4 da:5 dha:6 na:7 pa:8 ba:9 bha:10 ma:11 ya:12 ra:13 la:14 va:16 sa:17"), 13: (.35, "ha:0"), 6: (.4, "ii:3")}),
 "pallava": (270, {9: (.42, "a:0"), 14: (0, "u:4 e:5 ka:6 kha:7 ga:8 gha:9 ca:10 ja:11 tta:12 dda:13 nna:14 ta:15 tha:16 da:17 dha:18 aa:1"), 16: (0, "na:1 pa:3 pha:4 ba:5 bha:6 ma:7 ya:8 ra:9 la:10 va:11 sha:12 ssa:13 sa:14 ha:15 lla:17")}),
 "cholagrantha": (273, {15: (0, "a:0 aa:1 i:2 ka:3 kha:4 ga:5 gha:6 ca:7 ja:8 tta:9 ttha:10 dda:11 nna:12 ta:13 tha:14 da:15 dha:16"), 17: (0, "na:0 pa:1 ba:2 bha:3 ma:4 ya:5 ra:7 la:8 va:10 sha:11 ssa:12 sa:14 ha:15")}),
 "kadamba": (262, {7: (0, "a:0 aa:1 i:2 u:3 e:4 ka:5 kha:7 ga:8 gha:9 ca:10 ja:11 tta:12 dda:13 nna:14 ta:15 tha:16 da:18 dha:19"), 9: (0, "na:2 pa:3 pha:4 ba:5 bha:9 ma:10 ya:11 ra:12 la:13 va:14 sha:16 ssa:17 sa:18 ha:19")}),
 "oldkannada": (267, {7: (0, "a:0 aa:2 i:4 ii:5 u:6 e:7 ka:8 kha:9 ga:10 gha:11 ca:12 cha:14 ja:15 tta:16"), 8: (.40, "ttha:0 dda:1 ddha:2 nna:3 ta:4 tha:5 da:6 dha:7 na:8 pa:9 pha:10 ba:11 bha:12 ma:13 ya:15 ra:16 la:17"), 9: (.34, "va:1 sha:2 ssa:3 sa:4 ha:5")}),
 "oldtamil": (279, {7: (0, "a:0 aa:1 i:2 u:3 ka:4 nga:5 ca:6 tta:7 nna:8 ta:9 na:10 pa:11 ma:12 ya:14 ra:15 la:16"), 9: (0, "va:0 lla:1"), 16: (0, "e:3 nya:7")}),
 "vatteluttu": (281, {11: (.44, "a:0 aa:1 i:2 ii:3 u:4 e:5 o:6 ka:7 nga:8 ca:9 nya:10 tta:11 nna:12 ta:13 na:14 pa:15 ma:16 ya:17 ra:18"), 12: (.35, "la:0 va:1 lla:2")}),
}
SMALL = {("siddhamatrika", "i"), ("oldnagari", "i"), ("oldnagari", "ii"), ("kushana", "i"), ("kadamba", "i"), ("southern", "i"), ("vatteluttu", "ii")}                # letters that really have dots
BROKEN = {('oldsharada', 'pa'), ('oldsharada', 'da'), ('kadamba', 'tta'), ('pallava', 'aa'), ('pallava', 'ka'), ('pallava', 'ra'), ('pallava', 'na')}      # hairline gaps in the printing, closed before tracing

def cut_out(g, b, R, row, cut, place, dots):
    r = R[row if row < 40 else row // 10]; half = place[-1] if place[-1] in "<>" else ""; x0, x1 = places(b, r)[int(place.strip("<>"))]; m = (x0 + x1) // 2
    if half == "<": x1 = m - 3
    if half == ">": x0 = m - 3
    y0 = int(r[0] + cut * (r[1] - r[0])); y1 = r[1]; q = g[max(0, y0 - 4):y1 + 4, x0 - 4:x1 + 5].copy()
    if cut: q[:4] = 255
    n, lab, st, _ = cv2.connectedComponentsWithStats((q < 140).astype(np.uint8)); big = st[1:, 4].max()
    for i in range(1, n):
        if st[i, 4] < (.02 if dots else .16) * big or (half and st[i, 4] < .5 * big): q[ndi.binary_dilation(lab == i, iterations=2) & (lab != np.argmax(st[1:, 4]) + 1)] = 255
    k = 420 / max(q.shape); q = cv2.GaussianBlur(cv2.resize(q, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC), (0, 0), k * .75); return q < 132

def main():
    out, sheet = {}, {}
    for sid, (page, R_) in PICK.items():
        g, b = ink(page); R = rows(b); out[sid] = {}
        for row, (cut, s) in R_.items():
            for t in s.split():
                k, pl = t.split(":"); m = np.pad(cut_out(g, b, R, row, cut, pl, (sid, k) in SMALL), 6)
                
                if (sid, k) in BROKEN: m = ndi.binary_closing(np.pad(m, 30), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (45, 45)).astype(bool))[30:-30, 30:-30] if (sid, k) not in {('pallava', 'aa'), ('pallava', 'ka'), ('pallava', 'ra')} else ndi.binary_closing(np.pad(m, 30), np.ones((19, 5), bool))[30:-30, 30:-30]
                L, D, pen, _ = strokes(m); q = fit(m, L, D, pen); D = D if (sid, k) in SMALL else []; out[sid][k] = dict(l=[np.round(p, 1).tolist() for p in L], d=[np.round(d, 1).tolist() for d in D], pen=round(float(pen), 2), fit=round(float(q if np.isscalar(q) else q[0]), 3)); sheet[sid, k] = m
        print(sid, len(out[sid]), "weak:", {k: v["fit"] for k, v in out[sid].items() if v["fit"] < .93})
    json.dump(out, open(f"{HERE}/traced.json", "w"), separators=(",", ":"))
    if len(sys.argv) > 1:                                                        # contact sheet: scan in grey, traced centre line in red
        S = 120
        for n, ids in enumerate([list(PICK)[:7], list(PICK)[7:]]):
            H = []
            for sid in ids:
                ks = list(out[sid]); A = np.full((((len(ks) - 1) // 22 + 1) * S, 22 * S, 3), 255, np.uint8)
                for i, k in enumerate(ks):
                    m = sheet[sid, k]; z = (S - 26) / max(m.shape); im = np.full((*m.shape, 3), 255, np.uint8); im[m] = (205, 200, 190)
                    for p in out[sid][k]["l"]: cv2.polylines(im, [np.int32(p)], False, (30, 30, 220), 9, cv2.LINE_AA)
                    for d in out[sid][k]["d"]: cv2.circle(im, tuple(np.int32(np.ravel(d)[:2])), 9, (220, 60, 30), -1)
                    im = cv2.resize(im, None, fx=z, fy=z, interpolation=cv2.INTER_AREA); y, x = i // 22 * S, i % 22 * S; A[y + 20:y + 20 + im.shape[0], x + 4:x + 4 + im.shape[1]] = im; cv2.putText(A, k, (x + 4, y + 16), 0, .5, (0, 110, 0), 1)
                cv2.putText(A, sid, (22 * S - 170, A.shape[0] - 8), 0, .6, (160, 60, 0), 2); A[-1] = 180; H.append(A)
            cv2.imwrite(f"{sys.argv[1]}{n}.png", np.vstack(H))
if __name__ == "__main__": main()
