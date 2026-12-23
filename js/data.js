// Loads the tree and, letter by letter, the strokes and morphs. Nothing here talks to anything but this site's own files.
const base = new URL('../data/', import.meta.url);
const get = async (f) => { const r = await fetch(new URL(f, base)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); };

export const tree = await get('tree.json');
export const byId = Object.fromEntries(tree.nodes.map((n) => [n.id, n]));
for (const n of tree.nodes) n.kids = [];
for (const n of tree.nodes) if (n.parent) byId[n.parent].kids.push(n);
export const root = tree.nodes[0];
export const roman = Object.fromEntries(tree.letters);
const { k: K, q: Q } = tree;

function unpack([parent, b64]) {
  const s = atob(b64), bytes = Uint8Array.from(s, (c) => c.charCodeAt(0));
  const xy = new Int16Array(bytes.buffer, 0, K * 4), P = new Float32Array(K * 6);
  for (let i = 0; i < K; i++) {
    for (let j = 0; j < 4; j++) P[i * 6 + j] = xy[i * 4 + j] / Q;
    for (let j = 0; j < 2; j++) { const b = i * 2 + j; P[i * 6 + 4 + j] = (bytes[K * 8 + (b >> 3)] >> (7 - (b & 7))) & 1; }
  }
  return { parent, P };
}

function strokes(list) {
  const p = new Path2D(), dots = [];
  for (const a of list) {
    if (a.length === 2) { dots.push([a[0] / Q, a[1] / Q]); continue; }
    p.moveTo(a[0] / Q, a[1] / Q);
    for (let i = 2; i < a.length; i += 2) p.lineTo(a[i] / Q, a[i + 1] / Q);
  }
  return { path: p, dots, raw: list };
}

const cache = new Map();
export function letter(k) {
  if (!cache.has(k)) {
    cache.set(k, get(`${k}.json`).then((d) => ({
      key: k,
      glyph: Object.fromEntries(Object.entries(d.g).map(([s, l]) => [s, strokes(l)])),
      morph: Object.fromEntries(Object.entries(d.m).map(([s, m]) => [s, unpack(m)])),
    })).catch((e) => { cache.delete(k); throw e; }));
  }
  return cache.get(k);
}

// The stops a letter makes on its way from Ashoka to one script: only scripts where we have a real form.
export function line(L, id) {
  const out = [];
  while (id && L.glyph[id]) { out.unshift(id); id = L.morph[id]?.parent; }
  return out;
}

export const yearText = (y) => (y < 0 ? `${-y} BCE` : y >= 1900 ? `${y}` : `${y} CE`);
