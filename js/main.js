import { app, el, calm } from './ui.js';
import { tree, letter } from './data.js';
import { Stone, MATERIALS } from './stone.js';

const cv = document.getElementById('stone'), lab = document.getElementById('labels');
export const S = { stone: new Stone(cv), lab: lab.getContext('2d'), w: 0, h: 0, scene: null, k: 'ka', mine: null, q: new URLSearchParams(location.search) };
const lamp = { x: .34, y: .26, tx: .34, ty: .26 };
let scale = 1, raf = 0, last = 0, slow = 0, redraw = true;

function fit() {
  S.w = innerWidth; S.h = innerHeight; const cap = Math.sqrt(3.4e6 / (S.w * S.h)), d = Math.min(devicePixelRatio || 1, 2, cap) * scale;
  S.stone.resize(S.w, S.h, Math.max(d, .6)); const l = Math.min(devicePixelRatio || 1, 2); lab.width = S.w * l; lab.height = S.h * l; S.lab.setTransform(l, 0, 0, l, 0, 0);
  S.scene?.layout?.(); S.dirty();
}
S.dirty = () => { redraw = true; if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
S.setLamp = (x, y) => { lamp.tx = x; lamp.ty = y; S.dirty(); };
function tick(now) {
  raf = 0; const dt = last ? Math.min((now - last) / 1000, .1) : 1 / 60; last = now;
  const busy = S.scene?.step?.(dt, now / 1000) || false;
  const e = 1 - Math.exp(-dt * 7), lx = lamp.tx - lamp.x, ly = lamp.ty - lamp.y, moved = Math.abs(lx) + Math.abs(ly) > .0008; lamp.x += lx * e; lamp.y += ly * e;
  S.stone.lamp.x = lamp.x; S.stone.lamp.y = lamp.y;
  if (redraw || busy) { const c = S.stone.begin(); S.lab.clearRect(0, 0, S.w, S.h); S.scene?.draw?.(c, S.lab); redraw = false; }
  S.stone.show();
  if (busy && dt > .036) { if (++slow > 24 && scale > .6) { scale *= .8; slow = 0; fit(); } } else slow = Math.max(0, slow - .5);
  if (busy || moved || redraw) { if (!raf) raf = requestAnimationFrame(tick); } else last = 0;
}
S.stone.onrestore = S.dirty;
addEventListener('resize', fit);
let down = null;
addEventListener('pointermove', (e) => { S.setLamp(e.clientX / S.w, e.clientY / S.h); if (down) S.scene?.drag?.(e, down); else if (e.target === cv) S.scene?.hover?.(e); });
cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, far: false }; cv.setPointerCapture(e.pointerId); S.setLamp(e.clientX / S.w, e.clientY / S.h); S.scene?.press?.(e); });
const up = (e) => { if (!down) return; const tap = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8; down = null; S.scene?.release?.(e); if (tap && e.type === 'pointerup') S.scene?.tap?.(e); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.scene?.back) S.scene.back(); else if (!/INPUT|SELECT/.test(e.target.tagName)) S.scene?.key?.(e); });

const rooms = { wheel: () => import('./scene-wheel.js'), line: () => import('./scene-line.js'), play: () => import('./scene-play.js'), crack: () => import('./scene-crack.js'), match: () => import('./scene-match.js'), whisper: () => import('./scene-whisper.js'), name: () => import('./scene-name.js'), about: () => import('./scene-about.js') };
let turnNo = 0;
export async function go(room, arg, push = true) {
  if (!rooms[room]) room = 'wheel'; const my = ++turnNo; const mod = await rooms[room](); if (my !== turnNo) return;
  S.scene?.leave?.(); app.replaceChildren(); S.stone.mat = MATERIALS.granite; document.body.dataset.room = room; app.append(top(room));
  const hash = '#' + [room, arg].filter(Boolean).join('/'); if (push && location.hash !== hash) history.pushState(null, '', hash);
  const sc = mod.scene(S, go, arg); S.scene = sc; try { await sc.enter?.(); } catch (e) { console.error(e); app.append(el('p', { class: 'panel ask' }, 'This letter did not load. Check your connection and reload the page.')); }
  sc.layout?.(); S.dirty();
}
function top(room) {
  const at = { line: 'wheel', crack: 'play', match: 'play', whisper: 'play' }[room] || room;
  const b = (id, t) => el('button', { onclick: () => go(id), 'aria-current': at === id ? 'page' : null }, t);
  return el('header', { class: 'top' },
    el('div', { class: 'brand' }, el('h1', {}, el('button', { onclick: () => go('wheel'), 'aria-label': 'Lipi, home' }, 'Lipi'))),
    el('nav', { class: 'rooms' }, b('wheel', 'Wheel'), b('play', 'Play'), b('name', 'Your name'), b('about', 'Sources')));
}
const fromHash = () => { const [r, a] = location.hash.slice(1).split('/'); return go(r || 'wheel', a && decodeURIComponent(a), false); };
addEventListener('popstate', fromHash);
S.calm = calm.matches; calm.addEventListener('change', () => { S.calm = calm.matches; });
fit(); document.fonts.load('500 14px Anek').then(S.dirty);
await fromHash(); window.lipi = { S, go, tree, letter };
