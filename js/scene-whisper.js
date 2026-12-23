// Copy a letter you saw for a moment. Then copy your copy. Scripts changed one small slip at a time.
import { el, app } from './ui.js';
import { letter, byId, line, tree } from './data.js';
import { drawGlyph, drawMorph, ease } from './draw.js';
import { PIGMENT } from './wheel.js';
const N = 6, PTS = 160, POOL = ['ma', 'ka', 'kha', 'gha', 'cha', 'ja', 'bha', 'ha', 'sa', 'ya'];
export function scene(S, go) {
  const k = POOL[Math.floor(Math.random() * POOL.length)]; let L, gens = [], pen = null, mine = [], mode = 'intro', left = 0, u = 0;
  const ask = el('p', { class: 'ask', 'aria-live': 'polite' }), foot = el('div', { class: 'opts' }), btn = (t, f, g) => el('button', { class: g ? 'big ghost' : 'big', style: 'font-size:18px;min-height:0', onclick: f }, t);
  const box = () => { const { w, h } = S, s = Math.min(h * .48, w * .74); return { x: w / 2, y: h * .43, s }; };
  // one long line through all strokes, with pen-up gaps, so any two copies can be blended
  function flat(strokes) { const P = []; strokes.forEach((st) => st.forEach((p, i) => P.push([p[0], p[1], i ? 1 : 0]))); const d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + (P[i][2] ? Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) : 1e-4)); const out = []; let j = 1; for (let i = 0; i < PTS; i++) { const t = d.at(-1) * i / (PTS - 1); while (j < P.length - 1 && d[j] < t) j++; const a = P[j - 1], b = P[j], f = Math.min(1, Math.max(0, (t - d[j - 1]) / Math.max(d[j] - d[j - 1], 1e-6))); out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[2]]); } return out; }
  const first = () => L.glyph.brahmi.raw.map((a) => { const r = []; for (let i = 0; i < a.length; i += 2) r.push([a[i] / tree.q, a[i + 1] / tree.q]); if (r.length === 1) r.push([r[0][0] + .004, r[0][1]]); return r; });
  const inked = (c, st, x, y, s, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; for (const q of st) { c.beginPath(); q.forEach(([a, b], i) => (i ? c.lineTo(x + a * s, y + b * s) : c.moveTo(x + a * s, y + b * s))); c.stroke(); } };
  function look() { mode = 'look'; left = 1.7; foot.replaceChildren(); ask.textContent = gens.length === 1 ? 'Look closely.' : 'Look at your copy.'; S.dirty(); }
  function copy() { mode = 'copy'; mine = []; ask.textContent = 'Now draw it from memory.'; foot.replaceChildren(btn('Done', keep), btn('Start over', () => { mine = []; S.dirty(); }, true)); S.dirty(); }
  function keep() { if (!mine.some((q) => q.length > 1)) return; gens.push(mine); if (gens.length > N) finish(); else look(); }
  function finish() { mode = 'end'; u = 0; ask.textContent = `${N} copies later. Real scribes did this for about 90 generations.`; foot.replaceChildren(btn('What really happened', real), btn('Again', () => go('whisper'), true)); S.dirty(); }
  let road = null; function real() { const id = ['kannada', 'devanagari', 'malayalam', 'bengali', 'thai'].filter((i) => L.glyph[i])[Math.floor(Math.random() * 3)]; road = { id, stops: line(L, id), u: 0 }; mode = 'real'; ask.textContent = `The same letter on its way to ${byId[id].name}.`; foot.replaceChildren(btn('Another road', real), btn('Play again', () => go('whisper'), true)); S.dirty(); }
  return {
    async enter() { L = await letter(k); gens = [first()]; app.append(el('div', { class: 'panel' }, ask, foot)); ask.textContent = 'You are a scribe. You see a letter for a moment, then copy it. Then you copy your copy.'; foot.replaceChildren(btn('Begin', look)); }, back: () => go('play'),
    step(dt) { if (mode === 'look') { left -= dt; if (left <= 0) copy(); return true; } if (mode === 'end') { u = Math.min(N, u + dt / .7); return u < N; } if (mode === 'real' && road.u < road.stops.length - 1) { road.u = Math.min(road.stops.length - 1, road.u + dt / 1.2); return true; } return false; },
    draw(c) {
      const { x, y, s } = box(), w = s * .07;
      if (mode === 'copy') { c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x - s * .62, y - s * .62, s * 1.24, s * 1.24, 18); c.stroke(); inked(c, mine, x, y, s, PIGMENT.north, w); return; }
      if (mode === 'intro' || mode === 'look') { if (gens.length) inked(c, gens.at(-1), x, y, s, gens.length === 1 ? PIGMENT.stone : PIGMENT.north, w); return; }
      if (mode === 'end') {
        const i = Math.min(N - 1, Math.floor(u)), t = ease(u - i), A = flat(gens[i]), B = flat(gens[i + 1]); c.strokeStyle = PIGMENT.north; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); A.forEach((a, j) => { const b = B[j], X = x + (a[0] + (b[0] - a[0]) * t) * s * .8, Y = y - s * .16 + (a[1] + (b[1] - a[1]) * t) * s * .8; const penDown = t < .5 ? a[2] : b[2]; j && penDown ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke();
        const g = Math.min(S.w * .94 / (N + 1), 110); gens.forEach((q, j) => { if (j <= u + .01) inked(c, q, S.w / 2 + (j - N / 2) * g, y + s * .56, g * .62, j ? PIGMENT.north : PIGMENT.stone, Math.max(2, g * .05)); }); return;
      }
      const i = Math.min(road.stops.length - 1, Math.floor(road.u + 1e-6)), t = road.u - i, id = road.stops[i]; if (t < .01 || !road.stops[i + 1]) drawGlyph(c, L.glyph[id], x, y, s, w, id === 'brahmi' ? PIGMENT.stone : PIGMENT[byId[id].ink]); else drawMorph(c, L.morph[road.stops[i + 1]], ease(t), x, y, s, w, '#a9b4bf');
    },
    press(e) { if (mode !== 'copy') return; const b = box(); pen = [[(e.clientX - b.x) / b.s, (e.clientY - b.y) / b.s]]; mine.push(pen); S.dirty(); },
    drag(e) { if (!pen) return; const b = box(), p = [(e.clientX - b.x) / b.s, (e.clientY - b.y) / b.s], q = pen.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > .008) { pen.push([q[0] * .35 + p[0] * .65, q[1] * .35 + p[1] * .65]); S.dirty(); } },
    release() { if (pen && pen.length < 2) mine = mine.filter((q) => q !== pen); pen = null; },
  };
}
