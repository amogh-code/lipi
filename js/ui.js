// Small helpers for building the few bits of page that sit on top of the stone.
export const app = document.getElementById('app');
export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter((x) => x != null)); return e;
}
export function glyphSvg(g, pen = .085) {
  const d = g.raw.map((a) => (a.length === 2 ? `M${a[0]} ${a[1]}h1` : `M${a[0]} ${a[1]}L${a.slice(2).join(' ')}`)).join('');
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '-2480 -2480 4960 4960'); s.setAttribute('class', 'g'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = `<path d="${d}" stroke-width="${pen * 4000}"/>`; return s;
}
export const shuffle = (a, r = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const store = { get(k) { try { return JSON.parse(localStorage.getItem('lipi.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('lipi.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
export const ending = () => el('now-you-know', {}, el('p', {}, 'Hindi, Tamil, Thai and Tibetan letters all grew from one script.'), el('p', {}, 'The Kannada, Thai and Hindi letters for k all began as a plain plus sign.'), el('p', {}, 'One repeated word, “gift”, let the world read Ashoka again.'));
