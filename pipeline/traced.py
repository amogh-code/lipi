"""Letterforms traced from published plates (made by trace.py), with where each set comes from."""
import json, os
import numpy as np
T = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "traced.json")))
GLYPHS, SETS = {(s, k): v for s, d in T.items() for k, v in d.items()}, set()
def glyph(s, k): g = GLYPHS[s, k]; return [np.array(p, float) for p in g["l"]], [np.array(d, float) for d in g["d"]], g["pen"], g["fit"]
def _o(plate, what, surface): return {"from": f"traced from Ojha 1918, plate {plate}. {what}", "surface": surface}
META = {
 "kushana": _o(6, "Mathura inscriptions of the Kushana kings", "mathura"),
 "gupta": _o(16, "Samudragupta’s inscription on the Allahabad pillar", "chunar"),
 "siddhamatrika": _o(19, "Alphabet on a palm leaf kept at Horyuji, Japan. Ojha put it in the 500s", "palmleaf"),
 "oldnagari": _o(25, "Alphabet cut at Ujjain in the time of Udayaditya", "chunar"),
 "oldsharada": _o(28, "Sarahan eulogy, Chamba", "granite"),
 "gaudi": _o(32, "Deopara inscription of Vijayasena", "granite"),
 "southern": _o(12, "Jaggayyapeta and Amaravati inscriptions", "limestone"),
 "pallava": _o(52, "Kuram copper plates; a from the Kanchipuram temple", "copper"),
 "cholagrantha": _o(55, "Udayendiram copper plates. Ojha put them in the 1100s", "copper"),
 "kadamba": _o(44, "Devagiri copper plates of Mrigesavarman", "copper"),
 "oldkannada": _o(49, "Korumelli copper plates of Rajaraja", "copper"),
 "oldtamil": _o(61, "Tiruvellarai inscription; e and ña from Tirukkovalur", "granite"),
 "vatteluttu": _o(63, "Copper plates of the Pandya king Jatilavarman", "copper"),
}
