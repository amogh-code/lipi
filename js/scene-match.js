// An ancient letter and four modern ones. Which is its great-grandchild?
import { el, app, glyphSvg, shuffle, store } from './ui.js';
import { tree, byId, letter, line } from './data.js';
import { drawGlyph, drawMorph, ease } from './draw.js';
import { PIGMENT } from './wheel.js';
const ORDER = [['tamil', 'ta na ka la ma'], ['devanagari', 'ka ga ta la dha'], ['kannada', 'ka ga ra la ya'], ['bengali', 'la ka ga na sha'], ['thai', 'ka ga ya na tha'], ['burmese', 'ga ta ba la ma'], ['tibetan', 'ka ga na la ta'], ['balinese', 'ka ga na ta ya'], ['malayalam', 'ga ta ra na va'], ['gurmukhi', 'ga ta la ma ra']];
export function scene(S, go) {
  let round = 0, right = 0, L, stops = [], u = -1, target, script, locked = false, results = [];
  const ask = el('p', { class: 'ask' }), opts = el('div', { class: 'opts' }), pips = el('div', { class: 'pips', 'aria-hidden': 'true' }), next = el('button', { class: 'big', style: 'margin-top:16px', onclick: () => deal() }, 'Next');
  const drawPips = () => pips.replaceChildren(...ORDER.map((_, i) => el('i', { class: results[i] == null ? '' : results[i] ? 'on' : 'miss' })));
  async function deal() {
    if (round >= ORDER.length) return end(); const [sc, ks] = ORDER[round++]; script = sc; const pool = ks.split(' ').filter((k) => tree.chars[sc][k]); target = pool[Math.floor(Math.random() * pool.length)];
    const others = shuffle(tree.letters.map((l) => l[0]).filter((k) => k !== target && tree.chars[sc][k] && !/^(aa|i|ii|uu?|e|ai|o|au)$/.test(k))).slice(0, 3); const all = await Promise.all(shuffle([target, ...others]).map(letter));
    L = await letter(target); stops = line(L, sc); u = -1; locked = false; next.hidden = true; drawPips(); ask.textContent = `Which ${byId[sc].name} letter grew out of this?`;
    opts.replaceChildren(...all.map((l) => { const b = el('button', { 'aria-label': `${byId[sc].name} ${l.key}`, onclick: () => choose(l.key, b) }, glyphSvg(l.glyph[sc])); b.dataset.k = l.key; return b; })); S.dirty();
  }
  function choose(k, b) {
    if (locked) return; locked = true; const ok = k === target; results[round - 1] = ok; right += ok; if (!ok) b.classList.add('no'); [...opts.children].find((x) => x.dataset.k === target).classList.add('yes');
    ask.textContent = ok ? 'Yes. Watch how it got there.' : 'Not that one. Watch the real road.'; drawPips(); u = S.calm ? stops.length - 1 : 0; next.hidden = false; next.textContent = round < ORDER.length ? 'Next' : 'Finish'; next.focus({ preventScroll: true }); S.dirty();
  }
  function end() { const best = Math.max(right, store.get('match') || 0); store.set('match', best); stops = []; ask.textContent = `${right} of ${ORDER.length}. ${right > 7 ? 'You have an eye for this.' : right > 4 ? 'Good eye.' : 'The letters hide it well.'}`; opts.replaceChildren(el('button', { onclick: () => go('match') }, 'Again'), el('button', { onclick: () => go('play') }, 'Other games')); next.hidden = true; S.dirty(); }
  return {
    async enter() { app.append(el('div', { class: 'panel' }, pips, ask, opts, next)); await deal(); }, back: () => go('play'),
    step(dt) { if (u < 0 || u >= stops.length - 1) return false; u = Math.min(stops.length - 1, u + dt / 1.15); return true; },
    draw(c, l) {
      if (!stops.length) return; const { w, h } = S, s = Math.min(h * .34, w * .55), x = w / 2, y = h * .36, pen = s * .082; const v = Math.max(0, u), i = Math.min(stops.length - 1, Math.floor(v + 1e-6)), t = v - i, a = byId[stops[i]];
      const col = (n) => (n.id === 'brahmi' ? PIGMENT.stone : PIGMENT[n.ink]);
      if (t < .01 || !stops[i + 1]) drawGlyph(c, L.glyph[stops[i]], x, y, s, pen, col(a)); else drawMorph(c, L.morph[stops[i + 1]], ease(t), x, y, s, pen, '#a9b4bf');
      if (u >= 0) { const n = byId[stops[Math.min(stops.length - 1, Math.round(v))]]; l.font = '600 18px Anek'; l.textAlign = 'center'; l.fillStyle = '#eef1f4'; l.fillText(n.name, x, y + s * .74); }
    },
  };
}
