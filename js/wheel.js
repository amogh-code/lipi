// The wheel: time runs outward from Ashoka at the centre to today at the rim.
import { tree, byId, root, yearText } from './data.js';
import { drawGlyph, drawMorph, ease } from './draw.js';

export const PIGMENT = { stone: '#f3eee2', north: '#e8a838', northwest: '#d8496a', east: '#e58aa3', himalaya: '#7fb0f5', seasia: '#5fc79a', islands: '#57c8d2', south: '#f1e7d0', deccan: '#c3cf52' };
const BARE = '#a9b4bf', TAU = Math.PI * 2;
export const NOW = 2026, START = -250;
const STOPS = [[-250, 0], [130, .235], [360, .33], [620, .43], [1050, .575], [1500, .72], [2026, .93]];

export function radius(y) {
  for (let i = 1; i < STOPS.length; i++) { const [a, r] = STOPS[i - 1], [b, s] = STOPS[i]; if (y <= b) return r + (s - r) * Math.max(0, (y - a) / (b - a)); }
  return STOPS.at(-1)[1];
}

export const leaves = []; (function walk(n) { if (!n.kids.length) leaves.push(n); n.kids.forEach(walk); })(root);
leaves.forEach((n, i) => { n.th = Math.PI + (i + .5) / leaves.length * TAU; });
(function mid(n) { n.kids.forEach(mid); if (n.kids.length) n.th = (n.kids[0].th + n.kids.at(-1).th) / 2; })(root);
for (const n of tree.nodes) { n.r = radius(n.year); n.last = n.kids.length ? n.year : n.end ?? NOW; }
export const step = TAU / leaves.length;

export function pathTo(id) { const s = new Set(); for (let n = byId[id]; n; n = byId[n.parent]) s.add(n.id); return s; }

const turn = (n, r) => { const p = byId[n.parent]; const a = p === root ? n.th : p.th; const span = Math.max((n.r - p.r) * .72, 1e-6); return a + (n.th - a) * ease((r - p.r) / span); };

export class Wheel {
  constructor() { this.view = { cx: 0, cy: 0, R: 100, rot: 0 }; this.year = START; this.focus = null; this.spots = []; this.zoom = 0; }
  place(n, r) { const v = this.view, t = turn(n, r) + v.rot; return [v.cx + Math.cos(t) * r * v.R, v.cy + Math.sin(t) * r * v.R, t]; }
  rim() { return Math.min(this.view.R * .93 * step * .70, this.view.R * .1); }
  sizeAt(r) { const big = this.view.R * .27, small = this.rim(); return small + (big - small) * Math.pow(Math.max(0, 1 - r / .26), 1.6); }

  draw(c, L, lab) {
    const { view: v, year } = this, on = this.focus ? pathTo(this.focus) : null; this.spots = [];
    const dim = (n) => on && !on.has(n.id);
    // rings: one per five centuries
    c.lineCap = 'round';
    for (const y of [1, 500, 1000, 1500, 2000]) { if (y > year + 1) continue; c.strokeStyle = 'rgba(0,0,0,.34)'; c.lineWidth = 1; c.beginPath(); c.arc(v.cx, v.cy, radius(y) * v.R, 0, TAU); c.stroke(); }
    // branches
    for (const n of tree.nodes) {
      if (!n.parent) continue; const p = byId[n.parent]; if (year <= p.year) continue;
      const has = this.alive(L, n), r1 = Math.min(radius(year), radius(n.last)); if (!has) continue;
      const lit = on?.has(n.id); c.beginPath();
      const r0 = p === root ? .135 : p.r; if (r1 <= r0) continue;
      for (let i = 0, m = 30; i <= m; i++) { const [x, y] = this.place(n, r0 + (r1 - r0) * i / m); i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.strokeStyle = lit ? PIGMENT[n.ink] : `rgba(0,0,0,${dim(n) ? .28 : .6})`; c.lineWidth = lit ? 2.2 : 1.3; c.stroke();
    }
    const pen = (s) => Math.max(1.25, s * .085);
    // the letters
    for (const n of tree.nodes) {
      if (!n.parent) continue; const p = byId[n.parent]; if (year <= p.year || !this.alive(L, n)) continue;
      const own = L.glyph[n.id], colour = PIGMENT[n.ink], faint = dim(n);
      const moving = year < n.year, r = Math.min(radius(year), radius(n.last)); if (n.kids.length && !moving) { if (own) this.stamp(c, n, own, n.r, colour, faint, pen, .92); continue; }
      const [x, y] = this.place(n, r), s = this.sizeAt(r);
      if (!moving) { this.stamp(c, n, own, r, colour, faint, pen, 1); continue; }
      const m = L.morph[n.id], t = ease((year - p.year) / (n.year - p.year));
      if (own && m) drawMorph(c, m, t, x, y, s, pen(s), faint ? 'rgba(90,100,110,.35)' : BARE);
      else { let q = p; while (q && !L.glyph[q.id]) q = byId[q.parent]; if (q) drawGlyph(c, L.glyph[q.id], x, y, s, pen(s), BARE); }
    }
    const z = this.zoom, s0 = v.R * .25 + (Math.min(v.w, v.h) * .40 - v.R * .25) * z, cy = v.cy + (v.h * .60 - v.cy) * z, g0 = L.glyph.brahmi; if (g0) { drawGlyph(c, g0, v.cx, cy, s0, s0 * .085, PIGMENT.stone); this.spots.push({ id: 'brahmi', x: v.cx, y: cy, d: s0 * .7 }); }
    if (lab) this.labels(lab, L, on);
  }
  alive(L, n) { if (L.glyph[n.id]) return true; return n.kids.some((k) => this.alive(L, k)); }
  stamp(c, n, g, r, colour, faint, pen, k) {
    const [x, y] = this.place(n, r), s = this.sizeAt(r) * k; const f = this.focus === n.id ? 1.35 : 1;
    c.globalAlpha = faint ? .30 : 1; drawGlyph(c, g, x, y, s * f, pen(s * f), colour); c.globalAlpha = 1;
    this.spots.push({ id: n.id, x, y, d: Math.max(s * .7, 15) });
  }
  labels(c, L, on) {
    const { view: v, year } = this, fs = Math.max(9.5, Math.min(14, v.R * step * .36)); c.textBaseline = 'middle';
    c.font = `500 ${fs}px Anek`;
    for (const n of leaves) {
      const r = radius(n.last), show = ease((year - (n.last - 60)) / 60); if (!show || !this.alive(L, n)) continue;
      const t = n.th + v.rot, off = r * v.R + this.sizeAt(r) * .62 + 5, x = v.cx + Math.cos(t) * off, y = v.cy + Math.sin(t) * off;
      if (x < -120 || y < -120 || x > v.w + 120 || y > v.h + 120) continue;
      const flip = Math.cos(t) < -1e-6, me = this.focus === n.id;
      c.save(); c.translate(x, y); c.rotate(flip ? t + Math.PI : t); c.textAlign = flip ? 'right' : 'left';
      c.globalAlpha = show * (on && !on.has(n.id) ? .28 : n.end ? .62 : .95); c.fillStyle = me ? PIGMENT[n.ink] : '#eef1f4'; if (me) c.font = `700 ${fs * 1.12}px Anek`;
      c.fillText(n.name, 0, .5); c.restore();
    }
    c.textAlign = 'center'; c.font = `500 ${Math.max(9, fs * .86)}px Anek`;
    for (const y of [500, 1000, 1500]) { if (y > year) continue; const r = radius(y) * v.R, a = Math.PI * .5 + v.rot * 0; c.globalAlpha = .55; c.fillStyle = '#dfe5ea'; c.fillText(y === 1 ? '1 CE' : `${y}`, v.cx + Math.cos(a) * r, v.cy + Math.sin(a) * r - 1); }
    c.globalAlpha = 1;
  }
  hit(x, y) { let b = null, best = 1e9; for (const s of this.spots) { const d = Math.hypot(s.x - x, s.y - y); if (d < s.d && d < best) { best = d; b = s.id; } } return b; }
}
export { yearText };
