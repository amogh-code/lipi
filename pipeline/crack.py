"""The inscriptions used in the decipherment game, set in Ashokan letterforms and turned into strokes.

Sanchi donor records: G. Buehler, Epigraphia Indica II (1894), Tope I, by his numbers.
Pillar: E. Hultzsch, Inscriptions of Asoka (1925), p. 164, the Rummindei (Lumbini) pillar.
Spelling follows the editions; damaged or doubtful signs were avoided when choosing the donor records.
"""
import json, os, re
import numpy as np
from scripts_map import SCRIPTS
from fontglyphs import raster, font
from centreline import strokes
from compile import rdp, OUT, Q

CONS = {"kh": "kha", "gh": "gha", "ch": "cha", "jh": "jha", "ṭh": "ttha", "ḍh": "ddha", "th": "tha", "dh": "dha", "ph": "pha", "bh": "bha",
        "k": "ka", "g": "ga", "ṅ": "nga", "c": "ca", "j": "ja", "ñ": "nya", "ṭ": "tta", "ḍ": "dda", "ṇ": "nna", "t": "ta", "d": "da", "n": "na",
        "p": "pa", "b": "ba", "m": "ma", "y": "ya", "r": "ra", "l": "la", "v": "va", "s": "sa", "h": "ha"}
VOW = {"ā": "aa", "a": "a", "ī": "ii", "i": "i", "ū": "uu", "u": "u", "e": "e", "o": "o"}
SIGN = {"aa": "\U00011038", "i": "\U0001103A", "ii": "\U0001103B", "u": "\U0001103C", "uu": "\U0001103D", "e": "\U00011042", "o": "\U00011044"}
VIRAMA, ANU = "\U00011046", "\U00011001"
B = SCRIPTS["brahmi"][1]

def split(word):
    """'dānaṃ' -> [('dā', ['da'], 'aa', False), ('naṃ', ['na'], 'a', True)]"""
    out, i = [], 0; w = word.lower()
    while i < len(w):
        j, cs = i, []
        while j < len(w) and w[j] not in VOW:
            c = w[j:j + 2] if w[j:j + 2] in CONS else w[j]; cs.append(CONS[c]); j += len(c)
        v = VOW[w[j]]; j += 1; n = j < len(w) and w[j] == "ṃ"; j += n
        out.append((w[i:j], cs, v, n)); i = j
    return out

def text(cs, v, n):
    s = VIRAMA.join(B[c] for c in cs) + SIGN.get(v, "") if cs else B[v]
    return s + (ANU if n else "")

def cluster(t):
    m, s, (ox, oy) = raster("NotoSansBrahmi", t, px=420); L, D, pen, _ = strokes(m)
    f = lambda p: np.round(np.c_[ox + (np.atleast_2d(p)[:, 0] - 4) / s, -(oy - (np.atleast_2d(p)[:, 1] - 4) / s)] / 1000 * Q).astype(int)
    P = [f(rdp(p, 1.0)).ravel().tolist() for p in L] + [f(d)[0].tolist() for d in D]
    xs = [x for p in P for x in p[::2]]; return P, min(xs), max(xs)

DONORS = [
 ("sona", 150, "Ujeniyā Sonasa dānaṃ", "Sona, from Ujjain, gave this."),
 ("giri", 2, "Dhamagirikasa mātu dānaṃ", "Dhamagirika's mother gave this."),
 ("rakhita", 9, "Dhamarakhitasa bhichuno dānaṃ", "Dhamarakhita, a monk, gave this."),
 ("naga", 165, "Kuragharā Nagamitayā dānaṃ", "Nagamita, from Kuraghara, gave this."),
 ("gama", 17, "Vejajasa gāmasa dānaṃ", "The village of Vejaja gave this."),
 ("guta", 32, "Arahagutāya dānaṃ", "Arahaguta gave this."),
 ("balaka", 154, "Ujeniya Balakaya dānaṃ", "Balaka, from Ujjain, gave this."),
]
PILLAR = [
 ("Devānapiyena Piyadasina lājina vīsativasābhisitena", "King Piyadasi, dear to the gods, twenty years crowned,"),
 ("atana āgāca mahīyite hida Budhe jāte Sakyamunī ti", "came himself and prayed: here the Buddha, sage of the Sakyas, was born."),
 ("silā vigaḍabhī cā kālāpita silāthabhe ca usapāpite", "He had stone worked, and a stone pillar raised."),
 ("hida Bhagavaṃ jāte ti Luṃminigāme ubalike kaṭe", "Because the Blessed One was born here, Lumbini village was freed from tax,"),
 ("aṭhabhāgiye ca", "and pays only an eighth share."),
]
def main():
    glyphs = {}
    def line(s):
        words = []
        for w in s.replace("ch", "cʰ").split():
            w = w.replace("cʰ", "ch"); row = []
            for r, cs, v, n in split(w):
                t = text(cs, v, n); glyphs.setdefault(t, None); row.append([r, cs or [v], v if cs else "", int(n), t])
            words.append(row)
        return words
    d = dict(donors=[dict(id=i, no=n, words=line(s), says=e) for i, n, s, e in DONORS], pillar=[dict(words=line(s), says=e) for s, e in PILLAR])
    for t in glyphs: P, a, b = cluster(t); glyphs[t] = [a, b, P]
    d["glyphs"] = glyphs
    open(f"{OUT}/crack.json", "w").write(json.dumps(d, ensure_ascii=False, separators=(",", ":")))
    need = []; [need.append(c) for L in (d["donors"], d["pillar"]) for x in L for w in x["words"] for k in w for c in k[1] if c not in need]
    print(len(glyphs), "signs; letters in order:", " ".join(need))
if __name__ == "__main__": main()
