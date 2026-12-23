// Read Brahmi the way James Prinsep did in 1837: start from the gifts carved on the Sanchi railings, end at Ashoka's pillar.
import { el, app, shuffle, store, ending } from './ui.js';
import { tree, byId, letter, line, roman } from './data.js';
import { drawGlyph, drawMorph, ease } from './draw.js';
import { PIGMENT } from './wheel.js';
import { MATERIALS } from './stone.js';

const READS = ['devanagari', 'kannada', 'tamil', 'telugu', 'bengali', 'malayalam', 'gujarati', 'gurmukhi', 'odia', 'sinhala', 'thai', 'burmese', 'khmer'];
const data = fetch(new URL('../data/crack.json', import.meta.url)).then((r) => r.json());
const pathOf = new Map();
function sign(D, t) {
  if (!pathOf.has(t)) { const p = new Path2D(), dots = []; for (const a of D.glyphs[t][2]) { if (a.length === 2) dots.push([a[0] / tree.q, a[1] / tree.q]); else { p.moveTo(a[0] / tree.q, a[1] / tree.q); for (let i = 2; i < a.length; i += 2) p.lineTo(a[i] / tree.q, a[i + 1] / tree.q); } } pathOf.set(t, { path: p, dots }); }
  return pathOf.get(t);
}
export function scene(S, go) {
  let D, known = new Set(), step = 'pattern', at = -1, want = null, box = [], grow = null, sweep = -1, mine = store.get('reads') || 'devanagari', miss = 0, time = 0;
  const ask = el('p', { class: 'ask', 'aria-live': 'polite' }), opts = el('div', { class: 'opts' }), foot = el('div', { style: 'margin-top:14px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap' }), pips = el('div', { class: 'pips', 'aria-hidden': 'true' });
  const cur = () => (at < D.donors.length ? [D.donors[at]] : D.pillar), done = (k) => k[1].every((c) => known.has(c)), free = (t, f, big) => el('button', { class: big ? 'big' : 'big ghost', onclick: f }, t);
  const say = (t, o = [], f = []) => { ask.textContent = t; opts.replaceChildren(...o); foot.replaceChildren(...f); };

  // --- lay the carved lines out to fit the screen
  function layout() {
    if (!D) return; const { w, h } = S, narrow = w < 760, lines = step === 'pattern' || step === 'gift' || step === 'of' ? D.donors.slice(0, 4) : cur(); const low = h < 560, top = low ? 58 : narrow ? 96 : 118, bot = low ? (panel?.offsetHeight || 90) + 18 : Math.max(panel?.offsetHeight || 0, 170) + 40, H = h - top - bot, W = w * (narrow ? .92 : .84);
    const gapW = .62, gapC = .20, rows = []; const width = (k) => (D.glyphs[k[4]][1] - D.glyphs[k[4]][0]) / tree.q; const fit = (size) => {
      rows.length = 0; for (const L of lines) { let row = [], x = 0; for (const word of L.words) { const ww = word.reduce((s, k) => s + width(k) + gapC, 0); if (row.length && (x + ww) * size > W) { rows.push({ row, x: x - gapW - gapC, L }); row = []; x = 0; } for (const k of word) { row.push([k, x]); x += width(k) + gapC; } x += gapW; } rows.push({ row, x: x - gapW - gapC, L }); }
      return rows.length * size * 1.95 <= H && rows.every((r) => r.x * size <= W + 1); };
    let size = Math.min(150, H / 1.6); while (size > 13 && !fit(size)) size *= .95; box = []; const lh = Math.min(size * 1.95, H / rows.length), y0 = top + (H - lh * rows.length) / 2;
    rows.forEach((r, i) => { const x0 = (w - r.x * size) / 2; for (const [k, x] of r.row) box.push({ k, L: r.L, x: x0 + (x - D.glyphs[k[4]][0] / tree.q) * size, l: x0 + x * size, wpx: width(k) * size, y: y0 + lh * i + size * .92, size }); });
  }
  const draws = (c, l) => {
    if (!D) return; const pulse = .5 + .5 * Math.sin(time * 5);
    for (const b of box) {
      const ok = done(b.k), hot = want && b.k[1].includes(want), last = (step === 'pattern' || step === 'gift') && b.k === b.L.words.at(-1).find((q) => q === b.k); let col = ok ? PIGMENT.north : '#a9b4bf'; if (hot) col = `rgb(${200 + 55 * pulse | 0},${205 + 50 * pulse | 0},${205 + 45 * pulse | 0})`; if (last && step === 'gift') col = PIGMENT.stone;
      drawGlyph(c, sign(D, b.k[4]), b.x, b.y, b.size, Math.max(1.4, b.size * .075), grow ? '#4a5560' : col);
      if (ok && !grow) { l.font = `600 ${Math.max(11, Math.min(22, b.size * .30))}px Anek`; l.textAlign = 'center'; l.lineWidth = 4; l.lineJoin = 'round'; l.strokeStyle = 'rgba(30,22,14,.72)'; l.strokeText(b.k[0], b.l + b.wpx / 2, b.y + b.size * .62); l.fillStyle = '#ffe2a6'; l.fillText(b.k[0], b.l + b.wpx / 2, b.y + b.size * .62); }
      if (hot && !grow) { l.strokeStyle = `rgba(232,168,56,${.35 + .5 * pulse})`; l.lineWidth = 2; l.beginPath(); l.roundRect(b.l - 7, b.y - b.size * .98, b.wpx + 14, b.size * 1.26, 9); l.stroke(); }
    }
    if (grow) {
      const { w, h } = S, s = Math.min(h * .34, w * .5), i = Math.min(grow.stops.length - 1, Math.floor(grow.u + 1e-6)), t = grow.u - i, y = h * .38, id = grow.stops[i]; l.fillStyle = 'rgba(18,24,31,.55)'; l.fillRect(0, 0, w, 0);
      if (t < .01 || !grow.stops[i + 1]) drawGlyph(c, grow.L.glyph[id], w / 2, y, s, s * .082, id === 'brahmi' ? PIGMENT.stone : PIGMENT[byId[id].ink]); else drawMorph(c, grow.L.morph[grow.stops[i + 1]], ease(t), w / 2, y, s, s * .082, '#a9b4bf');
      const n = byId[grow.stops[Math.round(grow.u)]]; l.font = '700 20px Anek'; l.textAlign = 'center'; l.fillStyle = '#f3eee2'; l.fillText(n.name, w / 2, y + s * .76);
    }
  };

  // --- the steps
  function pattern() { step = 'pattern'; layout(); say('Four gifts carved on a stupa. Nobody can read them. What do they share?', [], [el('span', { style: 'color:var(--soft)' }, 'Tap the part that repeats')]); S.dirty(); }
  function gift() { step = 'gift'; say('They all end the same way. What would people carve on a shrine they paid for?', shuffle(['gift', 'king', 'beware']).map((t) => choice(t, t === 'gift', () => { ['da', 'na'].forEach((k) => known.add(k)); of(); })), []); S.dirty(); }
  function of() { step = 'of'; say('dānaṃ, “gift”. That was Prinsep’s way in. Three of the four have one sign just before it. The giver’s name comes first, so it means…', shuffle(['of', 'and', 'the']).map((t) => choice(t, t === 'of', () => { known.add('sa'); nextLine(); })), []); layout(); S.dirty(); }
  function choice(t, ok, then) { const b = el('button', { onclick: () => { if (ok) { b.classList.add('yes'); setTimeout(then, S.calm ? 0 : 420); } else b.classList.add('no'); } }, t); return b; }
  function nextLine() { at++; step = 'read'; if (at === D.donors.length) return gate(); nextLetter(); }
  function gate() { step = 'gate'; want = null; S.stone.mat = MATERIALS.chunar; layout(); say('Now the real thing. Ashoka’s own pillar at Lumbini. You already know most of it.', [], [free('Read it', () => { step = 'read'; nextLetter(); }, true)]); S.dirty(); }
  function nextLetter() {
    grow = null; want = null; for (const L of cur()) for (const w of L.words) for (const k of w) for (const c of k[1]) if (!want && !known.has(c)) want = c; drawPips(); if (!want) return solved(); miss = 0;
    const pool = shuffle(tree.letters.map((l) => l[0]).filter((k) => k !== want && !known.has(k) && D.need.has(k))).slice(0, 3); while (pool.length < 3) pool.push(['pha', 'jha', 'ssa', 'nga', 'nya'].find((k) => !pool.includes(k) && k !== want));
    const sel = el('select', { class: 'big ghost', 'aria-label': 'A script you can read', onchange: () => { mine = sel.value; store.set('reads', mine); hint(); } }, READS.map((r) => el('option', { value: r, selected: r === mine }, r === 'devanagari' ? 'I read Hindi / Devanagari' : `I read ${byId[r].name}`)));
    say(at < 1 && known.size < 5 ? 'What sound is the glowing sign? Watch it grow into a letter you know.' : 'And this one?', shuffle([want, ...pool]).map((k) => { const b = el('button', { onclick: () => guess(k, b) }, roman[k]); b.dataset.k = k; return b; }), [free('Watch it grow', hint, true), sel]); layout(); S.dirty();
  }
  function guess(k, b) { if (k !== want) { b.classList.add('no'); if (++miss > 1) hint(); return; } b.classList.add('yes'); known.add(k); store.set('crack.known', [...known]); grow = null; want = null; S.dirty(); setTimeout(nextLetter, S.calm ? 0 : 380); }
  async function hint() { const L = await letter(want); let id = mine; if (!L.glyph[id]) id = 'devanagari'; const stops = line(L, id); grow = { L, stops, u: S.calm ? stops.length - 1 : 0, hold: 2.2 }; const o = [...opts.children].filter((b) => b.dataset.k !== want && !b.classList.contains('no')); if (o.length > 1) o[0].classList.add('no'); S.dirty(); }
  function solved() {
    if (at < D.donors.length) { const d = D.donors[at]; say(d.says, [], [free(at + 1 < D.donors.length ? 'Next gift' : 'Go to the pillar', nextLine, true)]); layout(); S.dirty(); return; }
    step = 'end'; sweep = 0; store.set('crack.done', true); layout(); let i = 0; const tell = () => { if (S.scene !== me) return; if (i < D.pillar.length) { say(D.pillar[i++].says, [], [free('Skip', () => { i = D.pillar.length; tell(); })]); timer = setTimeout(tell, S.calm ? 0 : 3600); } else say('You just read Ashoka, in his own letters.', [ending()], [free('Carve your name', () => go('name'), true), free('Back to the wheel', () => go('wheel'))]); }; let timer; clearTimeout(timer); tell(); S.dirty();
  }
  const drawPips = () => pips.replaceChildren(...[...D.need].map((k) => el('i', { class: known.has(k) ? 'on' : '' })));
  let panel; const me = {
    async enter() { D = await data; D.need = new Set([...D.donors, ...D.pillar].flatMap((x) => x.words.flat().flatMap((k) => k[1]))); S.stone.mat = MATERIALS.chunar; app.append(panel = el('div', { class: 'panel', style: 'width:min(860px,calc(100% - 28px))' }, pips, ask, opts, foot)); drawPips(); pattern(); },
    back: () => go('play'), layout,
    step(dt) { time += dt; if (grow) { if (grow.u < grow.stops.length - 1) grow.u = Math.min(grow.stops.length - 1, grow.u + dt / 1.1); else if ((grow.hold -= dt) < 0) grow = null; return true; } if (sweep >= 0 && sweep < 6) { sweep += dt; S.setLamp(.1 + .8 * (sweep / 6), .4); return true; } return !!want && !S.calm; },
    draw: draws,
    tap(e) { if (grow) { grow = null; S.dirty(); return; } if (step !== 'pattern') return; const b = box.find((q) => e.clientX > q.l - 14 && e.clientX < q.l + q.wpx + 14 && Math.abs(e.clientY - (q.y - q.size * .4)) < q.size); if (!b) return; if (b.L.words.at(-1).includes(b.k)) gift(); else ask.textContent = 'Look at how each line ends.'; },
    key(e) { if (step === 'pattern' && e.key === 'Enter') gift(); },
    peek: () => ({ step, want, at, known: known.size }),
  }; return me;
}
