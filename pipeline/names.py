"""Small fonts and spelling tables for "carve your name": data/names.json and fonts/<script>.woff2."""
import json, os, subprocess, sys, unicodedata as U
from letters import LETTERS
from scripts_map import SCRIPTS
HERE = os.path.dirname(__file__); FONTS = os.environ.get("LIPI_FONTS", "noto")
SIGN = dict(aa="AA", i="I", ii="II", u="U", uu="UU", ri="VOCALIC R", e="E", ai="AI", o="O", au="AU")
LONG = {"gurmukhi", "tamil", "telugu", "kannada", "malayalam", "grantha"}                      # these write long e and o with their own signs
PREFIX = dict(odia="ORIYA", bengali="BENGALI")
CLOSE = {"tamil", "telugu", "kannada", "malayalam"}                                # a name's last consonant gets a vowel killer here
WHICH = "brahmi siddham sharada grantha devanagari gujarati gurmukhi bengali odia tamil telugu kannada malayalam newa tirhuta modi nandinagari".split()

def look(p, *names):
    for n in names:
        try: return U.lookup(f"{p} {n}")
        except KeyError: pass

def main():
    out = {}
    for s in WHICH:
        font, ch = SCRIPTS[s]; p = PREFIX.get(s, s.upper()); sig = {}
        for k, n in SIGN.items():
            long = [f"VOWEL SIGN {n}{n}"] if s in LONG and n in "EO" else []
            c = look(p, *long, f"VOWEL SIGN {n}")
            if c: sig[k] = c
        vow = {k: v for k, v in ch.items() if k in SIGN or k == "a"}
        if s in LONG:
            for k in "eo":
                c = look(p, f"LETTER {k.upper()*2}")
                if c: vow[k] = c
        r = look(p, "LETTER VOCALIC R")
        if r and s != "tamil": vow["ri"] = r
        if s == "tamil": sig.pop("ri", None)
        d = dict(c={k: v for k, v in ch.items() if k in LETTERS and k not in vow}, v=vow, m=sig, x=look(p, "SIGN VIRAMA", "VIRAMA"), n=look(p, "SIGN ANUSVARA", "SIGN BINDI", "TIPPI"), end=s in CLOSE)
        if s == "gurmukhi": d["c"]["sha"] = "\u0a36"
        if s == "bengali": d["c"]["va"] = "\u09ac"
        if s == "tamil": d["n"] = None; d["t"] = "\u0ba9"
        out[s] = d
        text = "".join([*d["c"].values(), *vow.values(), *sig.values(), d["x"] or "", d["n"] or ""]) + "\u200c\u200d\u25cc"
        if s == "tamil": text += "\u0ba9\u0b99\u0b9e"
        text += U.normalize('NFD', text)                                               # browsers split two-part vowel signs before shaping
        subprocess.run([sys.executable, "-m", "fontTools.subset", f"{FONTS}/{font}.ttf", f"--text={text}", "--layout-features=*", "--flavor=woff2", f"--output-file={HERE}/../fonts/{s}.woff2"], check=True)
        print(s, os.path.getsize(f"{HERE}/../fonts/{s}.woff2"), len(d["c"]), len(vow), len(sig), repr(d["x"]), repr(d["n"]))
    json.dump(out, open(f"{HERE}/../data/names.json", "w"), ensure_ascii=False, separators=(",", ":"))
main()
