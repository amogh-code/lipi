// Checks the letters, the tree, the inscriptions and the spelling rules. Run: node test/data.mjs
import { readFileSync, existsSync } from 'node:fs'; import assert from 'node:assert/strict';
import { syllables, write } from '../js/spell.js';
const at = (f) => new URL('../' + f, import.meta.url), json = (f) => JSON.parse(readFileSync(at(f), 'utf8'));
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const tree = json('data/tree.json'), by = Object.fromEntries(tree.nodes.map((x) => [x.id, x])), L = Object.fromEntries(tree.letters.map(([k]) => [k, json(`data/${k}.json`)]));

ok('every script hangs from an older parent', () => { for (const x of tree.nodes) if (x.parent) { assert(by[x.parent], x.id); assert(by[x.parent].year < x.year, `${x.id} is older than ${x.parent}`); if (x.end) assert(x.end > x.year, x.id); } });
ok('only one root, Ashokan Brahmi', () => assert.deepEqual(tree.nodes.filter((x) => !x.parent).map((x) => x.id), ['brahmi']));
ok('every branch names a source with a link', () => { for (const x of tree.nodes) { assert(x.src.length, x.id); for (const s of x.src) assert.match(tree.sources[s][1], /^https:\/\//); assert(['firm', 'likely', 'debated'].includes(x.sure)); } });
ok('every drawn form belongs to a script in the tree', () => { for (const k in L) for (const s in L[k].g) assert(by[s], s); });
ok('every form but the first has a road back to Brahmi', () => { for (const k in L) for (const s in L[k].g) { if (s === 'brahmi') continue; let p = s, i = 0; while (p !== 'brahmi') { p = L[k].m[p][0]; assert(L[k].g[p], `${k} ${s}`); assert(++i < 12); } } });
ok('no letter has empty or wild strokes', () => { for (const k in L) for (const [s, g] of Object.entries(L[k].g)) { assert(g.length, k + s); for (const a of g) for (const v of a) assert(Math.abs(v) <= tree.q * .6, `${k} ${s} ${v}`); } });
ok('moves start and end on the real forms', () => {
  for (const k in L) for (const [s, [p, b]] of Object.entries(L[k].m)) { const raw = Buffer.from(b, 'base64'), xy = new Int16Array(new Uint8Array(raw).buffer.slice(0, tree.k * 8));
    for (const [id, o] of [[p, 0], [s, 2]]) { const near = (x, y) => Math.min(...L[k].g[id].flatMap((a) => { const r = []; for (let i = 0; i < a.length; i += 2) { const [x1, y1] = [a[i], a[i + 1]], [x2, y2] = i + 2 < a.length ? [a[i + 2], a[i + 3]] : [x1, y1], d = (x2 - x1) ** 2 + (y2 - y1) ** 2, t = d ? Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / d)) : 0; r.push(Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1))); } return r; })); let far = 0; const pen = (i) => (raw[tree.k * 8 + ((i * 2 + o / 2) >> 3)] >> (7 - ((i * 2 + o / 2) & 7))) & 1; for (let i = 0; i < tree.k; i++) if (pen(i)) far += near(xy[i * 4 + o], xy[i * 4 + o + 1]) > tree.q * .05; assert(far < tree.k * .12, `${k} ${s} end ${o}: ${far} points off`); } }
});
ok('traced stages say which plate they come from', () => { for (const x of tree.nodes) if (Object.values(L).some((l) => l.g[x.id]) && !tree.chars[x.id]) assert(x.from, x.id); });
const C = json('data/crack.json');
ok('every sign in the inscriptions is drawn', () => { for (const d of [...C.donors, ...C.pillar]) for (const w of d.words) for (const s of w) assert(C.glyphs[s[4]], s[0]); });
ok('the gifts teach most of what the pillar needs', () => { const f = (x) => new Set(x.flatMap((d) => d.words.flat().flatMap((s) => s[1]))), a = f(C.donors), b = f(C.pillar); assert([...b].filter((c) => a.has(c)).length / b.size > .65); });
const T = json('data/names.json'), w = (t, s) => write(syllables(t, T), T[s]);
ok('names are spelled right', () => { for (const [t, s, x] of [['Amogh', 'kannada', 'ಅಮೋಘ್'], ['Amogh', 'devanagari', 'अमोघ'], ['Krishna', 'devanagari', 'कृष्ण'], ['Krishna', 'telugu', 'కృష్ణ'], ['Lakshmi', 'malayalam', 'ലക്ഷ്മി'], ['Rishi', 'devanagari', 'ऋषि'], ['Ashoka', 'devanagari', 'अशोक'], ['கண்ணன்', 'tamil', 'கண்ணன்'], ['ಕೃಷ್ಣ', 'devanagari', 'कृष्ण'], ['Ananda', 'tamil', 'அனந்த'], ['Priya', 'brahmi', '𑀧𑁆𑀭𑀺𑀬'], ['', 'tamil', '']]) assert.equal(w(t, s), x, t + ' ' + s); });
ok('every name font is there', () => { for (const s in T) assert(existsSync(at(`fonts/${s}.woff2`)), s); });
console.log(`${n} checks passed`);
