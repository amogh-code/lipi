// From a typed name to syllables, and from syllables to any script. Plain rules, written for Indian names in English letters.
const CONS = [['kshm', 'ka ssa ma'], ['ksh', 'ka ssa'], ['kṣ', 'ka ssa'], ['chch', 'ca cha'], ['chh', 'cha'], ['cch', 'ca cha'], ['shr', 'sha ra'], ['gny', 'ja nya'], ['jñ', 'ja nya'], ['jn', 'ja nya'],
  ['ṭh', 'ttha'], ['ḍh', 'ddha'], ['kh', 'kha'], ['gh', 'gha'], ['ch', 'ca'], ['jh', 'jha'], ['th', 'tha'], ['dh', 'dha'], ['ph', 'pha'], ['bh', 'bha'], ['sh', 'sha'], ['ck', 'ka ka'], ['zh', 'lla'],
  ['ṅ', 'nga'], ['ñ', 'nya'], ['ṭ', 'tta'], ['ḍ', 'dda'], ['ṇ', 'nna'], ['ś', 'sha'], ['ṣ', 'ssa'], ['ḷ', 'lla'], ['x', 'ka sa'], ['q', 'ka'], ['c', 'ka'], ['k', 'ka'], ['g', 'ga'], ['j', 'ja'], ['z', 'ja'], ['t', 'ta'], ['d', 'da'], ['n', 'na'], ['p', 'pa'], ['f', 'pha'], ['b', 'ba'], ['m', 'ma'], ['y', 'ya'], ['r', 'ra'], ['l', 'la'], ['v', 'va'], ['w', 'va'], ['s', 'sa'], ['h', 'ha']];
const VOW = [['aa', 'aa'], ['ā', 'aa'], ['ee', 'ii'], ['ī', 'ii'], ['oo', 'uu'], ['ū', 'uu'], ['ai', 'ai'], ['ay', 'ai'], ['au', 'au'], ['ou', 'au'], ['ṛ', 'ri'], ['a', 'a'], ['i', 'i'], ['u', 'u'], ['e', 'e'], ['ē', 'e'], ['o', 'o'], ['ō', 'o']];
const VOCALIC = [[/kri(?=sh|t|p)/g, 'kṛ'], [/hri(?=d|th|s)/g, 'hṛ'], [/mri(?=t|g|d)/g, 'mṛ'], [/mru(?=n|g)/g, 'mṛ'], [/pri(?=th)/g, 'pṛ'], [/vri(?=n|sh|dd)/g, 'vṛ'], [/gri(?=h)/g, 'gṛ'], [/^ri(?=shi|sh|t|dd)/g, 'ṛ']];
const LIPS = new Set(['pa', 'pha', 'ba', 'bha', 'ma']), TUNED = new Set(['ka', 'kha', 'ga', 'gha', 'ca', 'cha', 'ja', 'jha', 'tta', 'ttha', 'dda', 'ddha', 'ta', 'tha', 'da', 'dha', ...LIPS]);

function latin(word) {
  let s = word.normalize('NFC').toLowerCase().replace(/ṁ/g, 'ṃ').replace(/[^a-zāīūēōṛṅñṭḍṇśṣḷṃ]/g, ''); for (const [a, b] of VOCALIC) s = s.replace(a, b);
  s = s.replace(/ṛsh/g, 'ṛṣ').replace(/oh(?=n)/g, 'o'); const out = []; let cons = [], i = 0;
  const flush = (v) => { out.push({ c: cons, v, n: false }); cons = []; };
  while (i < s.length) {
    if (s[i] === 'ṃ') { if (cons.length) flush('a'); if (out.length) out.at(-1).n = true; i++; continue; }
    const glide = s.startsWith('ay', i) && /[aāiīuūeēoōṛ]/.test(s[i + 2] || '');                 // the ay of Jaya is a + y, the ay of Vijay is not a new vowel either
    const v = VOW.find(([t]) => s.startsWith(t, i) && !(t === 'ay')); if (v && !glide) { flush(v[1]); i += v[0].length; continue; } if (glide) { flush('a'); i++; continue; }
    const c = CONS.find(([t]) => s.startsWith(t, i)); if (!c) { i++; continue; } cons.push(...c[1].split(' ')); i += c[0].length;
  }
  for (const y of out) for (let j = 0; j < y.c.length; j++) { if (y.c[j] === 'sha' && /^(tt|nn|t|n)/.test(y.c[j + 1] || '')) y.c[j] = 'ssa'; if (y.c[j - 1] === 'ssa' && y.c[j] === 'na') y.c[j] = 'nna'; if (y.c[j - 1] === 'ssa' && y.c[j] === 'ta') y.c[j] = 'tta'; }
  if (cons.length) out.push({ c: cons, v: null, n: false });
  // a nasal before its own family is written as a dot, as Ashoka's masons did
  for (let j = 1; j < out.length; j++) { const y = out[j]; if (y.c.length > 1 && (y.c[0] === 'na' || (y.c[0] === 'ma' && LIPS.has(y.c[1]))) && TUNED.has(y.c[1]) && !out[j - 1].n) { y.c = y.c.slice(1); out[j - 1].n = true; } }
  return out;
}
function indic(word, T) {
  const at = {}; for (const s in T) { for (const [k, ch] of Object.entries(T[s].c)) at[ch] ??= ['c', k]; for (const [k, ch] of Object.entries(T[s].v)) at[ch] ??= ['v', k]; for (const [k, ch] of Object.entries(T[s].m)) at[ch] ??= ['m', k]; if (T[s].x) at[T[s].x] = ['x']; if (T[s].n) at[T[s].n] = ['n']; }
  at['ਂ'] = at['ੰ'] = at['ँ'] = at['ಂ'] = ['n']; for (const [c, k] of [['ெ', 'e'], ['ொ', 'o'], ['ெ', 'e'], ['ೆ', 'e'], ['ೊ', 'o'], ['ె', 'e'], ['ొ', 'o'], ['െ', 'e'], ['ൊ', 'o']]) at[c] = ['m', k]; at['எ'] = at['ಎ'] = at['ఎ'] = at['എ'] = ['v', 'e']; at['ஒ'] = at['ಒ'] = at['ఒ'] = at['ഒ'] = ['v', 'o']; for (const c of 'றఱಱറ') at[c] = ['c', 'ra']; at['ன'] = ['c', 'na']; at['ழ'] = at['ഴ'] = ['c', 'lla'];
  const out = []; let join = false;
  for (const ch of word.normalize('NFC')) { const h = at[ch]; if (!h) continue; const [t, k] = h; if (t === 'c') { if (join) { out.at(-1).c.push(k); out.at(-1).v = 'a'; } else out.push({ c: [k], v: 'a', n: false }); join = false; } else if (t === 'v') out.push({ c: [], v: k, n: false }); else if (!out.length) continue; else if (t === 'm') out.at(-1).v = k; else if (t === 'x') { out.at(-1).v = null; join = true; } else out.at(-1).n = true; }
  return out;
}
export const syllables = (text, T) => text.trim().split(/\s+/).filter(Boolean).slice(0, 3).map((w) => (/[^\u0000-\u024f\u0300-\u036f\u1e00-\u1eff]/.test(w) ? indic(w, T) : latin(w))).filter((w) => w.length);

const NEAR = { kha: 'ka', ga: 'ka', gha: 'ga', nga: 'na', cha: 'ca', jha: 'ja', nya: 'na', ttha: 'tta', dda: 'tta', ddha: 'dda', nna: 'na', tha: 'ta', da: 'ta', dha: 'da', pha: 'pa', ba: 'pa', bha: 'ba', sha: 'sa', ssa: 'sha', lla: 'la', aa: 'a', ii: 'i', uu: 'u', ai: 'e', au: 'o' };
const TAMIL = (w, i) => { const k = w[i + 1]?.c[0]; return /^[kg]/.test(k) ? 'nga' : /^(c|j)/.test(k) ? 'nya' : /^(tt|dd)/.test(k) ? 'nna' : /^[td]/.test(k) ? 'na' : 'ma'; };
export function write(words, S) {
  const pick = (d, k) => { let n = 0; while (k && !d[k] && n++ < 5) k = NEAR[k]; return d[k] || ''; };
  return words.map((w) => w.map((y, i) => {
    let c = y.c, v = y.v; if (v === 'ri' && (c.length ? !S.m.ri : !S.v.ri)) { c = [...c, 'ra']; v = 'i'; }
    const last = v === null, nasal = !y.n ? '' : S.n || pick(S.c, TAMIL(w, i)) + S.x; if (!c.length) return pick(S.v, v) + nasal; const body = c.map((k, j) => (S.t && k === 'na' && (i || j) && !/^[td]/.test(c[j + 1] || '') ? S.t : pick(S.c, k))).join(S.x || '');   // Tamil has two letters for n
    return body + (last ? (S.end && i === w.length - 1 ? S.x : '') : v === 'a' ? '' : pick(S.m, v)) + nasal;
  }).join('')).join(' ');
}
const ROMAN = { tta: 'ṭa', ttha: 'ṭha', dda: 'ḍa', ddha: 'ḍha', nna: 'ṇa', nga: 'ṅa', nya: 'ña', sha: 'śa', ssa: 'ṣa', lla: 'ḷa' }, RV = { aa: 'ā', ii: 'ī', uu: 'ū', ri: 'ṛ' };
export const say = (words) => words.map((w) => w.map((y) => y.c.map((k) => (ROMAN[k] || k).slice(0, -1)).join('') + (RV[y.v] || y.v || 'a') + (y.n ? 'ṃ' : '')).join(' ')).join('   ');
