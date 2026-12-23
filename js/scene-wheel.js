import { el, app, glyphSvg } from './ui.js';
import { tree, byId, letter, roman, yearText } from './data.js';
import { Wheel, START, NOW, radius, step, leaves, pathTo } from './wheel.js';

const PLAY = '<svg viewBox="0 0 24 24"><path d="M6 3l15 9-15 9z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24"><path d="M5 3h5v18H5zM14 3h5v18h-5z"/></svg>';
const TOUR = ['devanagari', 'tamil', 'thai', 'tibetan', 'balinese'];
let seen = false;

export function scene(S, go, arg) {
  const W = new Wheel(); let L, playing = false, speed = 1, tour = -1, wait = 0, spin = 0, strip, intro = false, hello, bits = [];
  const year = el('div', { class: 'year live', 'aria-live': 'off' }), btn = el('button', { class: 'go', 'aria-label': 'Play 2,300 years', html: PLAY, onclick: toggle });
  const stagesByYear = tree.nodes.filter((n) => n.kids.length || n.id === 'devanagari').sort((a, b) => a.year - b.year);
  function caption() { const y = Math.round(W.year), n = W.focus ? byId[W.focus] : stagesByYear.filter((n) => n.year <= W.year).at(-1); year.replaceChildren(W.year >= NOW && !W.focus ? 'Today' : yearText(W.focus ? n.year : y), el('small', {}, W.year >= NOW && !W.focus ? 'Tap a script to follow its letter' : `${n.name}, ${n.place}`)); }
  function open() { if (!intro) return; intro = false; hello.classList.add('gone'); for (const b of bits) b.hidden = false; start(1); }
  function start(sp) { if (S.calm) { W.year = NOW; W.focus = null; done(); S.dirty(); return; } W.year = START; W.focus = null; tour = -1; wait = sp === 1 ? .5 : 0; speed = sp; playing = true; btn.innerHTML = PAUSE; btn.setAttribute('aria-label', 'Pause'); S.dirty(); }
  function toggle() { if (playing) { playing = false; btn.innerHTML = PLAY; } else if (W.year >= NOW || W.year <= START) start(1); else { playing = true; btn.innerHTML = PAUSE; S.dirty(); } }
  function done() { playing = false; btn.innerHTML = PLAY; btn.setAttribute('aria-label', 'Play again'); caption(); }
  async function pick(k) { const l = await letter(k); S.k = k; L = l; for (const b of strip.children) b.setAttribute('aria-pressed', b.dataset.k === k); if (S.calm) { W.year = NOW; done(); S.dirty(); } else start(3.2); }
  return {
    wheel: W,
    async enter() {
      strip = el('div', { class: 'strip', role: 'group', 'aria-label': 'Pick a letter' }); app.append(...(bits = [el('div', { class: 'play' }, btn, year), el('div', { class: 'bottom' }, strip)]));
      const list = el('ul', { class: 'sr' }, leaves.map((n) => el('li', {}, el('button', { onclick: () => go('line', n.id) }, n.name)))); app.append(list);
      L = await letter(S.k); const { default: marks } = await import('../data/brahmi.js');
      for (const [k, r] of tree.letters) strip.append(el('button', { 'data-k': k, 'aria-pressed': String(k === S.k), 'aria-label': `letter ${r}`, onclick: () => pick(k) }, glyphSvg(marks[k], .1), r));
      strip.querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
      if (seen) W.year = NOW; else if (S.q.has('demo')) start(1); else { intro = true; W.zoom = 1; app.append(hello = el('h2', { class: 'hello' }, 'Tap the letter.')); for (const b of bits) b.hidden = true; app.append(el('button', { class: 'sr', onclick: open }, 'Play 2,300 years')); } seen = true; caption();
    },
    layout() {
      const { w, h } = S, narrow = w < 760, v = W.view; v.w = w; v.h = h;
      if (narrow) { v.R = Math.min(w * 1.18, h * .62); v.cx = w / 2; v.cy = 238 + v.R * .93; W.half = true; if (v.rot === 0 && !v.set) { v.rot = -Math.PI / 2 - byId.oldnagari.th; v.set = true; } }
      else { const room = h - 92, lab = Math.max(84, Math.min(118, h * .125)); v.R = Math.max(150, (room / 2 - lab + 16) / .93); v.cx = w / 2; v.cy = room / 2 + 6; v.rot = 0; }
      caption();
    },
    step(dt) {
      let busy = false; const z = intro ? 1 : 0; if (Math.abs(W.zoom - z) > .001) { W.zoom += (z - W.zoom) * (1 - Math.exp(-dt * 6)); busy = true; } else W.zoom = z;
      if (playing) {
        busy = true; if (wait > 0) wait -= dt;
        else if (W.year < NOW) { const pace = (W.year < 100 ? 150 : W.year < 700 ? 135 : 190) * speed; W.year = Math.min(NOW, W.year + dt * pace); if (W.half && speed === 1) W.view.rot += dt * .16; caption(); if (W.year >= NOW) { if (speed === 1) { tour = 0; wait = 1.2; } else done(); } }
        else if (tour >= 0) { if (tour < TOUR.length) { W.focus = TOUR[tour++]; wait = 1.7; if (W.half) W.aim = -Math.PI / 2 - byId[W.focus].th; caption(); } else { W.focus = null; tour = -1; done(); } }
      }
      if (W.aim != null) { let d = (W.aim - W.view.rot) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; W.view.rot += d * (1 - Math.exp(-dt * 5)); if (Math.abs(d) < .002) W.aim = null; busy = true; }
      if (Math.abs(spin) > .02 && !W.held) { W.view.rot += spin * dt; spin *= Math.exp(-dt * 2.6); busy = true; }
      return busy;
    },
    draw(c, l) { if (L) W.draw(c, L, l); },
    hover(e) { if (intro) { S.stone.cv.style.cursor = 'pointer'; return; } if (playing || W.half) return; const id = W.hit(e.clientX, e.clientY), f = id && id !== 'brahmi' ? id : null; S.stone.cv.style.cursor = id ? 'pointer' : ''; if (f !== W.focus) { W.focus = f; caption(); S.dirty(); } },
    drag(e, d) { if (!W.half || intro) return; W.held = true; const v = W.view, a = Math.atan2(e.clientY - v.cy, e.clientX - v.cx), b = Math.atan2(d.py - v.cy, d.px - v.cx); let t = a - b; if (t > 3) t -= 2 * Math.PI; if (t < -3) t += 2 * Math.PI; v.rot += t; spin = t * 60; d.px = e.clientX; d.py = e.clientY; W.aim = null; S.dirty(); },
    release() { W.held = false; S.dirty(); },
    tap(e) { if (intro) return open(); const id = W.hit(e.clientX, e.clientY); if (id === 'brahmi') return toggle(); if (id) go('line', id); },
    key(e) { if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); intro ? open() : toggle(); } },
  };
}
