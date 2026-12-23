// One letter's own road, stop by stop, on the surfaces people really wrote on.
import { el, app, glyphSvg } from './ui.js';
import { tree, byId, letter, line, roman, yearText } from './data.js';
import { drawGlyph, drawMorph, ease } from './draw.js';
import { MATERIALS } from './stone.js';
import { PIGMENT } from './wheel.js';

const ON = { sharada: 'birch', baybayin: 'bamboo', tagbanwa: 'bamboo', buhid: 'bamboo', hanunoo: 'bamboo', batak: 'bamboo', rejang: 'bamboo', kawi: 'copper' };
for (const s of 'odia grantha malayalam sinhala burmese taitham khmer thai lao cham balinese javanese sundanese lontara tamil telugu kannada nandinagari tirhuta chakma'.split(' ')) ON[s] = 'palmleaf';
MATERIALS.bamboo = { name: 'Bamboo', c: ['#a8a05c', '#beb571', '#79743c'], tex: [1, .05, .05, .5], gloss: .35, depth: .9, amb: .46, lit: .58 };
export const surface = (id) => byId[id].surface || ON[id] || (id === 'brahmi' ? 'granite' : 'paper');
const DARK = new Set(['granite', 'mathura', 'copper', 'chunar']);
const mixHex = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const memo = {};
function blend(a, b, t) {
  t = Math.round(t * 6) / 6; if (t === 0 || a === b) return MATERIALS[a]; if (t === 1) return MATERIALS[b];
  return memo[a + b + t] ??= ((A, B) => ({ lit: (A.lit ?? 1) * (1 - t) + (B.lit ?? 1) * t, c: A.c.map((c, i) => mixHex(c, B.c[i], t)), tex: A.tex.map((v, i) => v * (1 - t) + B.tex[i] * t), ...Object.fromEntries(['gloss', 'depth', 'amb'].map((k) => [k, A[k] * (1 - t) + B[k] * t])) }))(MATERIALS[a], MATERIALS[b]);
}

export function scene(S, go, arg) {
  const id = byId[arg] ? arg : 'devanagari'; let L, stops = [], u = 0, playing = false, hold = .9, who, tiles, bar;
  const inkOf = (s) => (DARK.has(surface(s)) ? (s === 'brahmi' ? PIGMENT.stone : PIGMENT[byId[s].ink]) : '#1f1812');
  function show() {
    const i = Math.min(stops.length - 1, Math.round(u)), n = byId[stops[i]], light = !DARK.has(surface(stops[i])); app.style.setProperty('color', light ? '#1b1712' : ''); app.style.setProperty('--soft', light ? '#3b342a' : '');
    who.replaceChildren(...[el('h2', {}, n.name), el('p', {}, `About ${yearText(n.year)}, ${n.place}`), n.note ? el('p', {}, n.note) : null, el('span', { class: 'tag' }, MATERIALS[surface(n.id)].name), ' ',
      n.sure !== 'firm' ? el('span', { class: 'tag' }, n.sure === 'debated' ? 'Scholars disagree on this branch' : 'Likely, not certain') : null, el('p', { class: 'src' }, n.from ? `Form ${n.from}` : `Form: Noto typeface${n.id === 'brahmi' ? ', Ashokan style' : ''}`)].filter(Boolean));
    [...tiles.children].forEach((t, j) => t.setAttribute('aria-pressed', String(j === i))); bar.value = u;
  }
  function to(x, play = false) { u = x; playing = play; hold = .9; show(); S.dirty(); }
  return {
    async enter() {
      L = await letter(S.k); if (!L.glyph[id]) { S.k = tree.letters.map((l) => l[0]).find((k) => tree.chars[id]?.[k]) || 'ka'; L = await letter(S.k); }
      stops = line(L, id); who = el('div', { class: 'who' }); bar = el('input', { type: 'range', class: 'scrub', min: 0, max: Math.max(1, stops.length - 1), step: .01, 'aria-label': 'Move through time', oninput: () => to(+bar.value) });
      tiles = el('div', { class: 'stops' }, stops.map((s, i) => el('button', { onclick: () => to(i) }, glyphSvg(L.glyph[s]), el('b', {}, byId[s].name), yearText(byId[s].year))));
      const pick = el('select', { 'aria-label': 'Letter', onchange: () => { S.k = pick.value; go('line', id, false); } }, tree.letters.filter(([k]) => tree.chars[id]?.[k]).map(([k, r]) => el('option', { value: k, selected: k === S.k }, r)));
      pick.className = 'big ghost'; app.append(who, el('div', { class: 'panel bare', style: 'width:min(1100px,calc(100% - 24px))' }, bar, tiles, el('p', { style: 'margin:12px 0 0;display:flex;gap:10px;justify-content:center' }, el('button', { class: 'big ghost', onclick: () => go('wheel') }, 'Back to the wheel'), pick)));
      to(S.calm ? stops.length - 1 : 0, !S.calm);
    },
    leave() { app.style.removeProperty('color'); app.style.removeProperty('--soft'); },
    back: () => go('wheel'),
    step(dt) { if (!playing) return false; if (hold > 0) { hold -= dt; return true; } const a = Math.floor(u + 1e-6), n = Math.min(stops.length - 1, u + dt / 1.7); u = n; if (Math.floor(n + 1e-6) > a) { u = a + 1; hold = .75; } show(); if (u >= stops.length - 1) playing = false; return true; },
    draw(c) {
      const { w, h } = S, narrow = w < 760, s = Math.min(h * (narrow ? .30 : .44), w * (narrow ? .62 : .42)), x = narrow ? w / 2 : w * .54, y = h * (narrow ? .46 : .38), pen = s * .082;
      const i = Math.min(stops.length - 1, Math.floor(u + 1e-6)), t = u - i, a = stops[i], b = stops[i + 1];
      if (!b || t < .004) { S.stone.mat = MATERIALS[surface(a)]; drawGlyph(c, L.glyph[a], x, y, s, pen, inkOf(a)); return; }
      S.stone.mat = blend(surface(a), surface(b), ease((t - .25) / .5)); const near = Math.max(0, 1 - Math.min(t, 1 - t) / .16), k = t < .5 ? a : b, light = !DARK.has(surface(k));
      drawMorph(c, L.morph[b], ease(t), x, y, s, pen, mixHex(light ? '#6d6250' : '#97a2ae', inkOf(k), near));
    },
  };
}
