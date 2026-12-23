import { el, app, ending } from './ui.js';
import { tree } from './data.js';
export function scene(S, go) {
  const src = (k) => { const [t, u] = tree.sources[k]; return el('a', { href: u, target: '_blank', rel: 'noopener' }, t); };
  const used = new Set(tree.nodes.flatMap((n) => n.src));
  return { enter() {
    app.append(el('main', { class: 'sheet' }, el('button', { class: 'close', onclick: () => go('wheel') }, 'Close'),
      el('h2', {}, 'What is real, what is drawn in'), el('ul', {},
        el('li', {}, 'Coloured letters are real forms. Grey ones are the computer filling the gap between two real forms; nobody wrote them.'),
        el('li', {}, 'Thirteen ancient stages are traced from Ojha’s 1918 plates, which he redrew by hand from dated inscriptions. Ashoka’s letters and the later scripts come from the Noto typefaces, so they show one standard style, not every hand.'),
        el('li', {}, 'Every letter is reduced to its centre line and drawn with the same pen, so shapes can be compared. Thick and thin strokes are lost.'),
        el('li', {}, 'Dates mark the period a form stands for. Last-use dates are rounded.'),
        el('li', {}, 'Letters are followed by descent, not sound. Thai ค sits on the line of ga, though it is said kh today.'),
        el('li', {}, 'Where Brahmi itself came from is still argued: from Aramaic, or made in India.')),
      el('h2', {}, 'Branches scholars argue about'), el('ul', {}, tree.nodes.filter((n) => n.sure === 'debated').map((n) => el('li', {}, n.name))),
      el('h2', {}, 'Sources'), el('ul', {}, [...used].map((k) => el('li', {}, src(k))),
        el('li', {}, 'Donor inscriptions: G. Bühler, Votive Inscriptions from the Sanchi Stupas, ', el('a', { href: 'https://jainqq.org/explore/032556/108', target: '_blank', rel: 'noopener' }, 'Epigraphia Indica II'), ', 1894'),
        el('li', {}, 'Ashoka’s pillar: E. Hultzsch, ', el('a', { href: 'https://en.wikipedia.org/wiki/Lumbini_pillar_inscription', target: '_blank', rel: 'noopener' }, 'Inscriptions of Asoka'), ', 1925, p. 164'),
        el('li', {}, 'The 1837 decipherment: ', el('a', { href: 'https://www.imsc.res.in/~sitabhra/papers/Sinha_Mitra_JAS_2024.pdf', target: '_blank', rel: 'noopener' }, 'Sinha and Mitra, Journal of the Asiatic Society 66, 2024')),
        el('li', {}, el('a', { href: 'https://fonts.google.com/noto', target: '_blank', rel: 'noopener' }, 'Noto fonts'), ' and ', el('a', { href: 'https://github.com/EkType/Anek', target: '_blank', rel: 'noopener' }, 'Anek'), ', SIL Open Font License')),
      ending()));
  }, back: () => go('wheel'), draw() {} };
}
