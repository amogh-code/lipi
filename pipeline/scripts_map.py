"""script id -> (font file, {letter: character}). Only letters that continue a Brahmi letter are listed.

Left out on purpose:
  * Tibetan-type retroflexes and voiced aspirates: they are mirror images or stacks made for writing Sanskrit, not inherited shapes.
  * Letters that a modern script made by adding a dot to another letter (Gurmukhi ਸ਼, Urdu-sound letters and so on).
"""
import unicodedata as U
from letters import iscii, named, LETTERS, ISCII

def L(prefix, table, word="LETTER"):
    return {k: U.lookup(f"{prefix} {word + ' ' if word else ''}{v}") for k, v in table.items()}

def pairs(s):
    """'ka:ก kha:ข' -> dict"""
    return dict(p.split(":") for p in s.split())

TIB = "a ka kha ga nga ca cha ja nya ta tha da na pa pha ba ma ya ra la sha sa ha".split()
def only(d, keys): return {k: v for k, v in d.items() if k in keys}

BASIC17 = {"a": "A", "i": "I", "u": "U", "ka": "KA", "ga": "GA", "nga": "NGA", "ta": "TA", "da": "DA", "na": "NA", "pa": "PA", "ba": "BA",
           "ma": "MA", "ya": "YA", "la": "LA", "va": "WA", "sa": "SA"}

SCRIPTS = {
 # --- attested historical scripts that have their own encoding
 "brahmi": ("NotoSansBrahmi", named("BRAHMI")),
 "siddham": ("NotoSansSiddham", named("SIDDHAM")),
 "sharada": ("NotoSansSharada", named("SHARADA")),
 "bhaiksuki": ("NotoSansBhaiksuki", named("BHAIKSUKI")),
 "grantha": ("NotoSerifGrantha", named("GRANTHA", e=U.lookup("GRANTHA LETTER EE"), o=U.lookup("GRANTHA LETTER OO"))),
 "kawi": ("NotoSansKawi", named("KAWI", va=U.lookup("KAWI LETTER WA"))),
 "divesakuru": ("NotoSerifDivesAkuru", named("DIVES AKURU")),
 "tirhuta": ("NotoSansTirhuta", named("TIRHUTA")),
 "kaithi": ("NotoSansKaithi", named("KAITHI")),
 "modi": ("NotoSansModi", named("MODI")),
 "nandinagari": ("NotoSansNandinagari", named("NANDINAGARI")),
 "takri": ("NotoSansTakri", named("TAKRI")),
 "dogra": ("NotoSerifDogra", named("DOGRA")),
 "khojki": ("NotoSansKhojki", named("KHOJKI")),
 "khudawadi": ("NotoSansKhudawadi", named("KHUDAWADI")),
 "multani": ("NotoSansMultani", named("MULTANI")),
 "mahajani": ("NotoSansMahajani", named("MAHAJANI")),
 "ahom": ("NotoSerifAhom", named("AHOM")),
 "marchen": ("NotoSansMarchen", only(named("MARCHEN"), TIB)),
 "phagspa": ("NotoSansPhagsPa", only(named("PHAGS-PA"), TIB)),
 "zanabazar": ("NotoSansZanabazarSquare", only(named("ZANABAZAR SQUARE"), TIB)),
 "soyombo": ("NotoSansSoyombo", named("SOYOMBO")),
 "makasar": ("NotoSerifMakasar", named("MAKASAR")),
 # --- scripts in use today
 "devanagari": ("NotoSansDevanagari", iscii(0x0900)),
 "bengali": ("NotoSansBengali", iscii(0x0980, va="ব")),
 "gurmukhi": ("NotoSansGurmukhi", iscii(0x0A00, skip=("lla", "sha"))),
 "gujarati": ("NotoSansGujarati", iscii(0x0A80)),
 "odia": ("NotoSansOriya", iscii(0x0B00)),
 "tamil": ("NotoSansTamil", iscii(0x0B80, e="எ", o="ஒ")),
 "telugu": ("NotoSansTelugu", iscii(0x0C00, e="ఎ", o="ఒ")),
 "kannada": ("NotoSansKannada", iscii(0x0C80, e="ಎ", o="ಒ")),
 "malayalam": ("NotoSansMalayalam", iscii(0x0D00, e="എ", o="ഒ")),
 "sinhala": ("NotoSansSinhala", pairs("a:අ aa:ආ i:ඉ ii:ඊ u:උ uu:ඌ e:එ ai:ඓ o:ඔ au:ඖ ka:ක kha:ඛ ga:ග gha:ඝ nga:ඞ ca:ච cha:ඡ ja:ජ jha:ඣ nya:ඤ tta:ට ttha:ඨ dda:ඩ ddha:ඪ nna:ණ ta:ත tha:ථ da:ද dha:ධ na:න pa:ප pha:ඵ ba:බ bha:භ ma:ම ya:ය ra:ර la:ල va:ව sha:ශ ssa:ෂ sa:ස ha:හ lla:ළ")),
 "newa": ("NotoSansNewa", named("NEWA", va=U.lookup("NEWA LETTER WA"))),
 "tibetan": ("NotoSerifTibetan", only(named("TIBETAN"), TIB)),
 "lepcha": ("NotoSansLepcha", only(named("LEPCHA"), TIB)),
 "limbu": ("NotoSansLimbu", only(named("LIMBU"), TIB)),
 "meetei": ("NotoSansMeeteiMayek", L("MEETEI MAYEK", dict(a="ATIYA", i="I", u="UN", ka="KOK", kha="KHOU", ga="GOK", gha="GHOU", nga="NGOU", ca="CHIL", ja="JIL", jha="JHAM",
      ta="TIL", tha="THOU", da="DIL", dha="DHOU", na="NA", pa="PA", pha="PHAM", ba="BA", bha="BHAM", ma="MIT", ya="YANG", ra="RAI", la="LAI", va="WAI", sa="SAM", ha="HUK"))),
 "sylheti": ("NotoSansSylotiNagri", L("SYLOTI NAGRI", dict(a="A", i="I", u="U", e="E", o="O", ka="KO", kha="KHO", ga="GO", gha="GHO", ca="CO", cha="CHO", ja="JO", jha="JHO", tta="TTO", ttha="TTHO", dda="DDO", ddha="DDHO",
      ta="TO", tha="THO", da="DO", dha="DHO", na="NO", pa="PO", pha="PHO", ba="BO", bha="BHO", ma="MO", ra="RO", la="LO", sa="SO", ha="HO"))),
 "chakma": ("NotoSansChakma", L("CHAKMA", dict(a="AA", i="I", u="U", e="E", ka="KAA", kha="KHAA", ga="GAA", gha="GHAA", nga="NGAA", ca="CAA", cha="CHAA", ja="JAA", jha="JHAA", nya="NYAA", tta="TTAA", ttha="TTHAA", dda="DDAA", ddha="DDHAA", nna="NNAA",
      ta="TAA", tha="THAA", da="DAA", dha="DHAA", na="NAA", pa="PAA", pha="PHAA", ba="BAA", bha="BHAA", ma="MAA", ya="YAA", ra="RAA", la="LAA", va="WAA", sa="SAA", ha="HAA"))),
 "burmese": ("NotoSansMyanmar", pairs("a:အ i:ဣ ii:ဤ u:ဥ uu:ဦ e:ဧ o:ဩ ka:က kha:ခ ga:ဂ gha:ဃ nga:င ca:စ cha:ဆ ja:ဇ jha:ဈ nya:ဉ tta:ဋ ttha:ဌ dda:ဍ ddha:ဎ nna:ဏ ta:တ tha:ထ da:ဒ dha:ဓ na:န pa:ပ pha:ဖ ba:ဗ bha:ဘ ma:မ ya:ယ ra:ရ la:လ va:ဝ sha:ၐ ssa:ၑ sa:သ ha:ဟ lla:ဠ")),
 "taitham": ("NotoSansTaiTham", L("TAI THAM", dict(a="A", i="I", ii="II", u="U", uu="UU", e="EE", o="OO", ka="HIGH KA", kha="HIGH KHA", ga="LOW KA", gha="LOW KHA", nga="NGA", ca="HIGH CA", cha="HIGH CHA", ja="LOW CA", jha="LOW CHA", nya="NYA",
      tta="RATA", ttha="HIGH RATHA", dda="DA", ddha="LOW RATHA", nna="RANA", ta="HIGH TA", tha="HIGH THA", da="LOW TA", dha="LOW THA", na="NA", pa="HIGH PA", pha="HIGH PHA", ba="LOW PA", bha="LOW PHA", ma="MA", ya="LOW YA", ra="RA", la="LA", va="WA",
      sha="HIGH SHA", ssa="HIGH SSA", sa="HIGH SA", ha="HIGH HA", lla="LLA"))),
 "newtailue": ("NotoSansNewTaiLue", L("NEW TAI LUE", dict(a="HIGH QA", ka="HIGH KA", kha="HIGH XA", ga="LOW KA", nga="LOW NGA", ca="HIGH TSA", ja="LOW TSA", ta="HIGH TA", tha="HIGH THA", da="LOW TA", dha="LOW THA", na="LOW NA", pa="HIGH PA", pha="HIGH PHA", ba="LOW PA", bha="LOW PHA", ma="LOW MA", ya="LOW YA", la="LOW LA", va="LOW VA", sa="HIGH SA", ha="HIGH HA"))),
 "taile": ("NotoSansTaiLe", L("TAI LE", dict(a="QA", ka="KA", kha="XA", nga="NGA", ca="TSA", ta="TA", tha="THA", na="NA", pa="PA", pha="PHA", ma="MA", ya="YA", la="LA", va="VA", sa="SA", ha="HA"))),
 "khmer": ("NotoSansKhmer", pairs("a:អ i:ឥ ii:ឦ u:ឧ uu:ឩ e:ឯ ai:ឰ o:ឱ au:ឳ ka:ក kha:ខ ga:គ gha:ឃ nga:ង ca:ច cha:ឆ ja:ជ jha:ឈ nya:ញ tta:ដ ttha:ឋ dda:ឌ ddha:ឍ nna:ណ ta:ត tha:ថ da:ទ dha:ធ na:ន pa:ប pha:ផ ba:ព bha:ភ ma:ម ya:យ ra:រ la:ល va:វ sha:ឝ ssa:ឞ sa:ស ha:ហ lla:ឡ")),
 "thai": ("NotoSansThaiLooped", pairs("a:อ ka:ก kha:ข ga:ค gha:ฆ nga:ง ca:จ cha:ฉ ja:ช jha:ฌ nya:ญ tta:ฏ ttha:ฐ dda:ฑ ddha:ฒ nna:ณ ta:ต tha:ถ da:ท dha:ธ na:น pa:ป pha:ผ ba:พ bha:ภ ma:ม ya:ย ra:ร la:ล va:ว sha:ศ ssa:ษ sa:ส ha:ห lla:ฬ")),
 "lao": ("NotoSansLaoLooped", pairs("a:ອ ka:ກ kha:ຂ ga:ຄ nga:ງ ca:ຈ ja:ຊ ta:ຕ tha:ຖ da:ທ na:ນ pa:ປ pha:ຜ ba:ພ ma:ມ ya:ຍ ra:ຣ la:ລ va:ວ sa:ສ ha:ຫ")),
 "cham": ("NotoSansCham", L("CHAM", dict(a="A", i="I", u="U", e="E", ai="AI", o="O", ka="KA", kha="KHA", ga="GA", gha="GHA", nga="NGA", ca="CHA", cha="CHHA", ja="JA", jha="JHA", nya="NHA", ta="TA", tha="THA", da="DA", dha="DHA", na="NA",
      pa="PA", pha="PHA", ba="BA", bha="BHA", ma="MA", ya="YA", ra="RA", la="LA", va="VA", ssa="SSA", sa="SA", ha="HA"))),
 "javanese": ("NotoSansJavanese", L("JAVANESE", dict(a="A", i="I", ii="II", u="U", e="E", ai="AI", o="O", ka="KA", kha="KA MURDA", ga="GA", gha="GA MURDA", nga="NGA", ca="CA", cha="CA MURDA", ja="JA", jha="JA MAHAPRANA", nya="NYA", tta="TTA", ttha="TTA MAHAPRANA",
      dda="DDA", ddha="DDA MAHAPRANA", nna="NA MURDA", ta="TA", tha="TA MURDA", da="DA", dha="DA MAHAPRANA", na="NA", pa="PA", pha="PA MURDA", ba="BA", bha="BA MURDA", ma="MA", ya="YA", ra="RA", la="LA", va="WA", sha="SA MURDA", ssa="SA MAHAPRANA", sa="SA", ha="HA"))),
 "balinese": ("NotoSansBalinese", L("BALINESE", dict(a="AKARA", aa="AKARA TEDUNG", i="IKARA", ii="IKARA TEDUNG", u="UKARA", uu="UKARA TEDUNG", e="EKARA", ai="AIKARA", o="OKARA", au="OKARA TEDUNG", ka="KA", kha="KA MAHAPRANA", ga="GA", gha="GA GORA", nga="NGA",
      ca="CA", cha="CA LACA", ja="JA", jha="JA JERA", nya="NYA", tta="TA LATIK", ttha="TA MURDA MAHAPRANA", dda="DA MURDA ALPAPRANA", ddha="DA MURDA MAHAPRANA", nna="NA RAMBAT", ta="TA", tha="TA TAWA", da="DA", dha="DA MADU", na="NA",
      pa="PA", pha="PA KAPAL", ba="BA", bha="BA KEMBANG", ma="MA", ya="YA", ra="RA", la="LA", va="WA", sha="SA SAGA", ssa="SA SAPA", sa="SA", ha="HA"))),
 "sundanese": ("NotoSansSundanese", L("SUNDANESE", dict(a="A", i="I", u="U", e="AE", o="O", ka="KA", ga="GA", nga="NGA", ca="CA", ja="JA", nya="NYA", ta="TA", da="DA", na="NA", pa="PA", ba="BA", ma="MA", ya="YA", ra="RA", la="LA", va="WA", sa="SA", ha="HA"))),
 "lontara": ("NotoSansBuginese", named("BUGINESE")),
 "batak": ("NotoSansBatak", L("BATAK", dict(a="A", i="I", u="U", ka="HA", ga="GA", nga="NGA", ja="JA", nya="NYA", ta="SOUTHERN TA", da="DA", na="NA", pa="PA", ba="BA", ma="MA", ya="YA", ra="RA", la="LA", va="WA", sa="SA"))),
 "rejang": ("NotoSansRejang", L("REJANG", dict(a="A", ka="KA", ga="GA", nga="NGA", ca="CA", ja="JA", nya="NYA", ta="TA", da="DA", na="NA", pa="PA", ba="BA", ma="MA", ya="YA", ra="RA", la="LA", va="WA", sa="SA", ha="HA"))),
 "baybayin": ("NotoSansTagalog", L("TAGALOG", BASIC17 | {"ha": "HA"})),
 "hanunoo": ("NotoSansHanunoo", L("HANUNOO", BASIC17 | {"ra": "RA", "ha": "HA"})),
 "buhid": ("NotoSansBuhid", L("BUHID", BASIC17 | {"ra": "RA", "ha": "HA"})),
 "tagbanwa": ("NotoSansTagbanwa", L("TAGBANWA", BASIC17)),
}
if __name__ == "__main__":
    for k, (f, d) in SCRIPTS.items(): print(f"{k:12} {f:26} {len(d):3}  {''.join(d.values())}")
