"""The letters we follow, and which character carries each one in every encoded script.

Letters are followed by descent, not by sound: Thai ค is listed under "ga"
because it continues Brahmi ga, even though it is pronounced kh today.
"""
import unicodedata

VOWELS = ["a", "aa", "i", "ii", "u", "uu", "e", "ai", "o", "au"]
CONSONANTS = ["ka", "kha", "ga", "gha", "nga", "ca", "cha", "ja", "jha", "nya",
              "tta", "ttha", "dda", "ddha", "nna", "ta", "tha", "da", "dha", "na",
              "pa", "pha", "ba", "bha", "ma", "ya", "ra", "la", "va",
              "sha", "ssa", "sa", "ha", "lla"]
LETTERS = VOWELS + CONSONANTS

IAST = dict(a="a", aa="ā", i="i", ii="ī", u="u", uu="ū", e="e", ai="ai", o="o", au="au",
            ka="ka", kha="kha", ga="ga", gha="gha", nga="ṅa", ca="ca", cha="cha", ja="ja", jha="jha", nya="ña",
            tta="ṭa", ttha="ṭha", dda="ḍa", ddha="ḍha", nna="ṇa", ta="ta", tha="tha", da="da", dha="dha", na="na",
            pa="pa", pha="pha", ba="ba", bha="bha", ma="ma", ya="ya", ra="ra", la="la", va="va",
            sha="śa", ssa="ṣa", sa="sa", ha="ha", lla="ḷa")

# The nine scripts whose Unicode blocks share the ISCII layout.
ISCII = {"a": 0x05, "aa": 0x06, "i": 0x07, "ii": 0x08, "u": 0x09, "uu": 0x0A, "e": 0x0F, "ai": 0x10, "o": 0x13, "au": 0x14}
ISCII |= {k: 0x15 + n for n, k in enumerate(["ka", "kha", "ga", "gha", "nga", "ca", "cha", "ja", "jha", "nya",
                                            "tta", "ttha", "dda", "ddha", "nna", "ta", "tha", "da", "dha", "na"])}
ISCII |= {"pa": 0x2A, "pha": 0x2B, "ba": 0x2C, "bha": 0x2D, "ma": 0x2E, "ya": 0x2F, "ra": 0x30, "la": 0x32,
          "lla": 0x33, "va": 0x35, "sha": 0x36, "ssa": 0x37, "sa": 0x38, "ha": 0x39}

def iscii(base, skip=(), **over):
    out = {}
    for k in LETTERS:
        cp = base + ISCII[k]
        if k in skip: continue
        try: unicodedata.name(chr(cp))
        except ValueError: continue
        out[k] = chr(cp)
    out.update(over)
    return {k: v for k, v in out.items() if v}

def named(prefix, extra=None, skip=(), word="LETTER", **over):
    """Look letters up by their Unicode names, e.g. 'SHARADA LETTER KA'."""
    out = {}
    for k in LETTERS:
        if k in skip: continue
        try: out[k] = unicodedata.lookup(f"{prefix} {word} {k.upper()}")
        except KeyError: pass
    out.update(over)
    return {k: v for k, v in out.items() if v}
