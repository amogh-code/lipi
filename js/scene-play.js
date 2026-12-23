import { el, app, glyphSvg, store } from './ui.js';
import { letter } from './data.js';
export function scene(S, go) {
  return { async enter() {
    const [da, ka, ma] = await Promise.all(['na', 'ka', 'ma'].map(letter));
    const card = (g, room, t, s) => el('button', { onclick: () => go(room) }, g, el('div', {}, el('b', {}, t), el('span', { style: 'display:block' }, s)));
    app.append(el('div', { class: 'cards' },
      card(glyphSvg(da.glyph.brahmi), 'crack', 'Crack the code', store.get('crack.done') ? 'You read Ashoka. Go again?' : 'Read a script nobody had read for centuries'),
      card(glyphSvg(ka.glyph.kannada), 'match', 'Find the heir', 'Which modern letter came from this one?'),
      card(glyphSvg(ma.glyph.malayalam), 'whisper', 'Pass it on', 'Copy a letter from memory and watch it drift')));
  }, back: () => go('wheel'), draw() {} };
}
