"""Read letter outlines out of the fonts and rasterise them for centre-line extraction."""
import os
import numpy as np, cv2
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
import uharfbuzz as hb

FONTS = os.environ.get("LIPI_FONTS", "noto")
_cache = {}
def font(name):
    if name not in _cache:
        p = f"{FONTS}/{name}.ttf"; tt = TTFont(p)
        blob = hb.Blob.from_file_path(p); _cache[name] = (tt, tt.getGlyphSet(), hb.Font(hb.Face(blob)))
    return _cache[name]

def _flat(name, text):
    """Shape text and return a list of closed contours (font units, y up)."""
    tt, gs, hf = font(name)
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); hb.shape(hf, buf)
    order = tt.getGlyphOrder(); x = y = 0; out = []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        pen = DecomposingRecordingPen(gs); gs[order[info.codepoint]].draw(pen)
        ox, oy = x + pos.x_offset, y + pos.y_offset; cur = None; c = []
        for op, a in pen.value:
            if op == "moveTo": c = [a[0]]; cur = a[0]
            elif op == "lineTo": c.append(a[0]); cur = a[0]
            elif op == "qCurveTo":
                pts = list(a); start = cur
                if pts[-1] is None:
                    pts = pts[:-1]; s = ((pts[-1][0] + pts[0][0]) / 2, (pts[-1][1] + pts[0][1]) / 2); c = [s]; cur = s; pts.append(s)
                offs, end = pts[:-1], pts[-1]
                for i, q in enumerate(offs):
                    e = end if i == len(offs) - 1 else ((q[0] + offs[i + 1][0]) / 2, (q[1] + offs[i + 1][1]) / 2)
                    for t in np.linspace(0, 1, 9)[1:]:
                        c.append(((1 - t) ** 2 * cur[0] + 2 * t * (1 - t) * q[0] + t * t * e[0], (1 - t) ** 2 * cur[1] + 2 * t * (1 - t) * q[1] + t * t * e[1]))
                    cur = e
            elif op == "curveTo":
                p0, p1, p2, p3 = cur, *a
                for t in np.linspace(0, 1, 13)[1:]:
                    m = 1 - t; c.append(tuple(m**3 * p0[k] + 3*m*m*t * p1[k] + 3*m*t*t * p2[k] + t**3 * p3[k] for k in (0, 1)))
                cur = p3
            elif op in ("closePath", "endPath"):
                if len(c) > 2: out.append(np.array(c, float) + (ox, oy))
                c = []
        x += pos.x_advance; y += pos.y_advance
    return out

def raster(name, text, px=420):
    """-> (mask, scale, origin): mask rows go downwards; font point = origin + (col, -row) / scale"""
    cs = _flat(name, text)
    if not cs: return None
    allp = np.vstack(cs); lo, hi = allp.min(0), allp.max(0)
    s = px / max(hi - lo); W, H = np.ceil((hi - lo) * s).astype(int) + 9
    acc = np.zeros((H, W), np.int32)
    for c in cs:                                                  # non-zero winding, so overlaps stay filled
        q = np.c_[(c[:, 0] - lo[0]) * s + 4, (hi[1] - c[:, 1]) * s + 4]
        area = 0.5 * np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1])
        m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round(q * 16).astype(np.int32)], 1, shift=4)
        acc += m.astype(np.int32) * (1 if area > 0 else -1)
    return acc != 0, s, (lo[0], hi[1])
