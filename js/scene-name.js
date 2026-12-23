// Type a name, watch it get cut into the rock in Ashoka's letters, then see it in the scripts that grew from them.
import { el, app, store } from './ui.js';
import { byId } from './data.js';
import { syllables, write, say } from './spell.js';
import { ease } from './draw.js';
import { PIGMENT } from './wheel.js';
const table = () => fetch(new URL('../data/names.json', import.meta.url)).then((r) => r.json()); let T;
const loaded = {}; const font = (s) => (loaded[s] ??= new FontFace('lipi-' + s, `url(${new URL(`../fonts/${s}.woff2`, import.meta.url)})`).load().then((f) => document.fonts.add(f)));
const wide = document.createElement('canvas').getContext('2d');
export function scene(S, go, arg) {
  let script = 'brahmi', words = [], cut = 0, now = null, old = null, chips, input, read, timer, save;
  async function carve(slow) {
    const text = input.value; words = syllables(text, T); store.set('name', text); read.textContent = say(words); save.disabled = !words.length; const s = script; await font(s); if (s !== script) return;
    const str = write(words, T[s]); if (now?.str === str && now.s === s) return; old = slow ? now : null; now = str ? { str, s } : null; cut = S.calm ? 1 : slow ? 0 : Math.min(cut, .55); S.dirty();
  }
  function lines(it) {
    const { w, h } = S, W = w * .84, H = h * (w < 760 || h < 560 ? .36 : .44); let best = null; const parts = it.str.split(' ');
    for (const ls of parts.length > 1 ? [[it.str], parts] : [parts]) { wide.font = `100px "lipi-${it.s}"`; const m = ls.map((l) => wide.measureText(l)), a = Math.max(...m.map((x) => x.actualBoundingBoxAscent)), d = Math.max(...m.map((x) => x.actualBoundingBoxDescent)); const size = Math.min(W / Math.max(...m.map((x) => x.width)), H / ((a + d) * ls.length + 26 * (ls.length - 1)), Math.min(w, h) * .0042); if (!best || size > best.size) best = { ls, m, a, d, size }; }
    return best;
  }
  function put(c, it, alpha, reach) {
    const L = lines(it), { w, h } = S, z = L.size, lh = (L.a + L.d + 26) * z, y0 = h * (w < 760 ? .40 : .41) - (lh * L.ls.length - 26 * z) / 2 + L.a * z; c.save(); c.globalAlpha = alpha; c.font = `${100 * z}px "lipi-${it.s}"`; c.textAlign = 'left'; c.fillStyle = c.strokeStyle = PIGMENT[byId[it.s].ink]; c.lineJoin = 'round'; c.lineWidth = z * 1.6;
    L.ls.forEach((l, i) => { const ww = L.m[i].width * z, x = (w - ww) / 2, y = y0 + lh * i, r = Math.min(1, Math.max(0, reach * L.ls.length - i)); if (!r) return; c.save(); c.beginPath(); c.rect(x - 60, y - lh * 1.2, 60 + (ww + 60) * r, lh * 2.2); c.clip(); c.fillText(l, x, y); c.strokeText(l, x, y); c.restore(); if (r < 1) S.setLamp((x + ww * r) / w, (y - L.a * z * .9) / h); });
    c.restore();
  }
  function picture() {
    S.scene.draw(S.stone.begin(), null); S.stone.lamp.x = .3; S.stone.lamp.y = .2; S.stone.show(); const src = S.stone.cv, k = src.width / S.w, band = Math.min(S.h * .78, S.w * .75), out = document.createElement('canvas'); out.width = src.width; out.height = Math.round(band * k); const c = out.getContext('2d'); c.drawImage(src, 0, -Math.round((S.h * .41 - band / 2) * k));
    const u = out.width / 1440 * (S.w < 760 ? 2 : 1); c.fillStyle = '#f3eee2'; c.textBaseline = 'alphabetic'; c.font = `600 ${22 * u}px Anek`; c.fillText(`${input.value.trim()} in ${byId[script].name}`, 34 * u, out.height - 32 * u); c.textAlign = 'right'; c.font = `500 ${18 * u}px Anek`; c.fillText('Lipi. Built by Amogh Sai Krishnan', out.width - 34 * u, out.height - 32 * u);
    out.toBlob((b) => { const a = el('a', { href: URL.createObjectURL(b), download: `lipi-${script}.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png'); S.dirty();
  }
  return {
    leave() { S.stone.glow = .42; },
    async enter() {
      S.stone.glow = .12;      T ??= await table(); input = el('input', { type: 'text', maxlength: 34, value: arg || store.get('name') || 'Amogh', 'aria-label': 'Your name', autocomplete: 'off', spellcheck: 'false', oninput: () => { clearTimeout(timer); timer = setTimeout(() => carve(false), 140); }, onkeydown: (e) => { if (e.key === 'Enter') { input.blur(); now = null; carve(true); } } });
      chips = el('div', { class: 'chips', role: 'group', 'aria-label': 'Script' }, Object.keys(T).map((s) => el('button', { 'data-s': s, 'aria-pressed': String(s === script), onclick: () => { script = s; for (const b of chips.children) b.setAttribute('aria-pressed', String(b.dataset.s === s)); carve(true); } }, s === 'brahmi' ? 'Brahmi, 250 BCE' : byId[s].name)));
      read = el('p', { class: 'read', 'aria-live': 'polite' }); save = el('button', { class: 'big', onclick: picture }, 'Save picture'); app.append(el('div', { class: 'name' }, read, el('div', { class: 'row' }, input, save), chips)); await carve(true); input.select();
    },
    back: () => go('wheel'),
    step(dt) { if (!now || cut >= 1) return false; cut = Math.min(1, cut + dt / 1.5); if (cut >= 1) old = null; return true; },
    draw(c) { if (old && cut < 1) put(c, old, 1 - ease(cut * 2), 1); if (now) put(c, now, 1, ease(cut)); },
  };
}
