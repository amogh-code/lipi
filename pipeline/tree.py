"""The family tree. Every branch carries how sure scholars are and where that comes from.

year  = the period the drawn letterforms stand for      end = last ordinary use (None: still written)
sure  = "firm" | "likely" | "debated"                   ink = pigment family used on the wheel
Order matters: children are listed clockwise from the west, so the rim roughly follows the map.
"""
SOURCES = {
 "ojha": ("G. H. Ojha, Bhāratīya Prācīn Lipimālā, 2nd ed., Ajmer 1918", "https://archive.org/details/in.ernet.dli.2015.350200"),
 "uni14": ("The Unicode Standard 15.1, chapter 14", "https://unicode.org/versions/Unicode15.1.0/ch14.pdf"),
 "uni16": ("The Unicode Standard 15.1, chapter 16", "https://www.unicode.org/versions/Unicode15.1.0/ch16.pdf"),
 "uni12": ("The Unicode Standard 16.0, chapter 12", "https://unicode.org/versions/Unicode16.0.0/core-spec/chapter-12"),
 "epg": ("INFLIBNET e-PG Pathshala, Evolution of North Indian Scripts from Brahmi", "https://epgp.inflibnet.ac.in/epgpdata/uploads/epgp_content/S000829IC/P001689/M024912/LM/1510551844P08-M12-EvolutionofNorthIndianScriptsfromBrahmi-LM.pdf"),
 "landa": ("A. Pandey, Landa script, ISO/IEC WG2 N3766, 2010", "https://www.unicode.org/wg2/docs/n3766.pdf"),
 "takri": ("A. Pandey, Takri script, L2/09-424, 2009", "https://www.unicode.org/L2/L2009/09424-takri.pdf"),
 "tirhuta": ("A. Pandey, Tirhuta script, ISO/IEC WG2 N4035, 2011", "https://www.unicode.org/wg2/docs/n4035.pdf"),
 "siddham": ("A. Pandey, Siddham script, L2/12-011, 2012", "https://unicode.org/L2/L2012/12011-siddham.pdf"),
 "kawi": ("A. Bayu Perdana and I. Nurwansah, Kawi script, L2/20-284R, 2020", "https://www.unicode.org/L2/L2020/20284r-kawi.pdf"),
 "akuru": ("A. Pandey, Dives Akuru script, L2/17-417R, 2017", "https://www.unicode.org/L2/L2017/17417r-dives-akuru.pdf"),
 "pallava": ("Pallava script, L2/18-083, 2018", "https://www.unicode.org/L2/L2018/18083-pallava.pdf"),
 "vatt": ("Vatteluttu script, L2/16-068, 2016", "https://unicode.org/L2/L2016/16068-vatteluttu.pdf"),
 "schaik": ("S. van Schaik, A New Look at the Tibetan Invention of Writing, 2011", "https://earlytibet.com/wp-content/uploads/2007/06/vanschaik_2011a.pdf"),
 "ahom": ("Gogoi, Morey and Pittayaporn, The Tai Ahom Sound System, 2020", "https://www.arts.chula.ac.th/chulaseal/wp-content/uploads/2021/08/02GogoiMoreyPittayaporn2020_132_taiahom.pdf"),
 "daniels": ("C. Daniels, Script without Buddhism, 2012", "https://www.cambridge.org/core/journals/international-journal-of-asian-studies/article/abs/script-without-buddhism-burmese-influence-on-the-tay-shan-script-of-mang2-maaw2-as-seen-in-a-chinese-scroll-painting-of-1407/5BC3F8543F87DA8B264A97DF2401AD02"),
 "sinhala": ("B. Gunasekara, The Evolution of the Sinhalese Script, SOAS 1974", "https://soas-repository.worktribe.com/output/404527/the-evolution-of-the-sinhalese-script-from-the-6th-to-the-10th-century-ad"),
 "mahadevan": ("I. Mahadevan, Early Tamil Epigraphy, 2003 (as cited in Wikipedia, Tamil script)", "https://en.wikipedia.org/wiki/Tamil_script"),
 "wpburma": ("Wikipedia, Mon-Burmese script (Aung-Thwin 2005, Ferlus 1999)", "https://en.wikipedia.org/wiki/Mon%E2%80%93Burmese_script"),
 "wpthai": ("Wikipedia, Sukhothai script (Lorrillard 2009, Hartmann 1986, Ferlus 1999)", "https://en.wikipedia.org/wiki/Sukhothai_script"),
 "wptelkan": ("Wikipedia, Telugu-Kannada alphabet (Salomon 1998, Diringer 1948)", "https://en.wikipedia.org/wiki/Telugu-Kannada_alphabet"),
 "wpmeitei": ("Wikipedia, Meitei script (Chelliah 1997 and others)", "https://en.wikipedia.org/wiki/Meitei_script"),
 "wplepcha": ("Wikipedia, Lepcha script (van der Kuijp 1996)", "https://en.wikipedia.org/wiki/Lepcha_script"),
 "wpbrahmic": ("Wikipedia, Brahmic scripts", "https://en.wikipedia.org/wiki/Brahmic_scripts"),
 "wpphil": ("Wikipedia, Philippine scripts", "https://en.wikipedia.org/wiki/Philippine_scripts"),
}
N = []
def node(id, name, parent, year, end, place, ink, sure, src, note=""):
    N.append(dict(id=id, name=name, parent=parent, year=year, end=end, place=place, ink=ink, sure=sure, src=src, note=note))

# ---- trunk
node("brahmi", "Ashokan Brahmi", None, -250, None, "Girnar, Gujarat", "stone", "firm", ["uni14", "ojha"])
node("kushana", "Kushana Brahmi", "brahmi", 130, None, "Mathura", "north", "firm", ["ojha"])
node("gupta", "Gupta", "kushana", 360, None, "Allahabad pillar", "north", "firm", ["ojha", "epg"])
node("siddhamatrika", "Siddhamatrika", "gupta", 590, None, "North India", "north", "firm", ["epg", "ojha"])
# ---- west and north: the Nagari family
node("oldnagari", "Early Nagari", "siddhamatrika", 1080, None, "Ujjain", "north", "firm", ["epg", "ojha"])
node("gujarati", "Gujarati", "oldnagari", 1800, None, "Gujarat", "north", "firm", ["uni12"], "Nagari with the top line dropped")
node("modi", "Modi", "oldnagari", 1700, 1950, "Maharashtra", "north", "firm", ["wpbrahmic"], "Fast Marathi office hand")
node("nandinagari", "Nandinagari", "oldnagari", 1500, 1900, "Karnataka and Andhra", "north", "firm", ["wpbrahmic"], "Nagari of the southern manuscripts")
node("devanagari", "Devanagari", "oldnagari", 1900, None, "North India, Nepal", "north", "firm", ["uni12"])
node("kaithi", "Kaithi", "oldnagari", 1800, 1950, "Bihar, Uttar Pradesh", "north", "firm", ["wpbrahmic"], "The clerks' hand")
node("sylheti", "Sylheti Nagri", "oldnagari", 1870, 1971, "Sylhet", "north", "likely", ["wpbrahmic"])
# ---- north-west: the Sharada family
node("oldsharada", "Early Sharada", "siddhamatrika", 950, None, "Chamba, Himachal", "northwest", "firm", ["epg", "ojha"])
node("landa", "Landa", "oldsharada", 1400, None, "Punjab and Sindh", "northwest", "firm", ["landa"], "Merchants' shorthand")
node("gurmukhi", "Gurmukhi", "landa", 1900, None, "Punjab", "northwest", "firm", ["uni12", "landa"], "Set in order by Guru Angad")
node("mahajani", "Mahajani", "landa", 1850, 1950, "Punjab, Rajasthan", "northwest", "likely", ["landa", "wpbrahmic"], "For account books")
node("multani", "Multani", "landa", 1850, 1950, "Multan", "northwest", "firm", ["landa"])
node("khudawadi", "Khudawadi", "landa", 1870, 1950, "Sindh", "northwest", "firm", ["landa"], "Made official in 1868")
node("khojki", "Khojki", "landa", 1850, None, "Sindh, Kutch", "northwest", "firm", ["landa"], "Ismaili community script")
node("takri", "Takri", "oldsharada", 1800, 1950, "Himachal, Jammu", "northwest", "firm", ["takri"])
node("dogra", "Dogra", "takri", 1865, 1944, "Jammu", "northwest", "firm", ["takri"], "Takri reformed by decree")
node("sharada", "Sharada", "oldsharada", 1700, 1950, "Kashmir", "northwest", "firm", ["epg"])
# ---- the Himalaya and the east
node("siddham", "Siddham", "siddhamatrika", 900, None, "China, Japan", "east", "likely", ["siddham"], "Carried to Japan in 806, still drawn there")
node("bhaiksuki", "Bhaiksuki", "siddhamatrika", 1050, 1300, "Bihar, Bengal", "east", "likely", ["uni14"], "The arrow-headed script")
node("gaudi", "Gaudi", "siddhamatrika", 1090, None, "Bengal", "east", "firm", ["epg", "tirhuta", "ojha"], "Also called Proto-Bengali")
node("newa", "Newa", "gaudi", 1500, None, "Kathmandu valley", "east", "likely", ["tirhuta"])
node("soyombo", "Soyombo", "newa", 1686, 1900, "Mongolia", "himalaya", "debated", ["uni14"], "Designed by the monk Zanabazar")
node("tirhuta", "Tirhuta", "gaudi", 1500, 1950, "Mithila", "east", "firm", ["tirhuta"])
node("bengali", "Bengali-Assamese", "gaudi", 1900, None, "Bengal, Assam", "east", "firm", ["tirhuta"])
node("odia", "Odia", "gaudi", 1900, None, "Odisha", "east", "firm", ["tirhuta"])
node("tibetan", "Tibetan", "gupta", 900, None, "Tibet, Bhutan, Ladakh", "himalaya", "firm", ["schaik"], "From late Gupta, about the 640s")
node("marchen", "Marchen", "tibetan", 1200, None, "Tibet", "himalaya", "debated", ["uni14"], "Used by the Bon tradition")
node("phagspa", "Phags-pa", "tibetan", 1269, 1368, "Yuan China", "himalaya", "firm", ["uni14"], "Ordered by Kublai Khan")
node("zanabazar", "Zanabazar Square", "tibetan", 1680, 1850, "Mongolia", "himalaya", "firm", ["uni14"])
node("lepcha", "Lepcha", "tibetan", 1750, None, "Sikkim", "himalaya", "firm", ["wplepcha"])
node("limbu", "Limbu", "lepcha", 1850, None, "Eastern Nepal, Sikkim", "himalaya", "debated", ["wplepcha", "wpbrahmic"])
node("meetei", "Meetei Mayek", "tibetan", 1700, None, "Manipur", "himalaya", "debated", ["wpmeitei"], "Origin still undetermined")
# ---- the south, and across the sea
node("southern", "Southern Brahmi", "brahmi", 250, None, "Krishna valley", "south", "firm", ["ojha", "wptelkan"])
node("pallava", "Pallava", "southern", 670, None, "Kanchipuram", "south", "firm", ["pallava", "ojha"])
node("mon", "Old Mon", "pallava", 800, None, "Lower Burma, Thailand", "seasia", "debated", ["wpburma", "uni16"])
node("chakma", "Chakma", "mon", 1900, None, "Chittagong hills", "seasia", "likely", ["wpburma"])
node("liktai", "Lik Tai", "mon", 1407, None, "Upper Burma", "seasia", "firm", ["daniels", "ahom"])
node("ahom", "Ahom", "liktai", 1500, 1850, "Assam", "seasia", "firm", ["ahom"])
node("taile", "Tai Le", "liktai", 1956, None, "Yunnan", "seasia", "firm", ["wpburma", "uni16"])
node("burmese", "Burmese", "mon", 1900, None, "Myanmar", "seasia", "firm", ["uni16"])
node("taitham", "Tai Tham", "mon", 1500, None, "Lanna, Laos", "seasia", "firm", ["wpburma"])
node("newtailue", "New Tai Lue", "taitham", 1955, None, "Yunnan", "seasia", "firm", ["uni16"], "Simplified in the 1950s")
node("oldkhmer", "Old Khmer", "pallava", 700, None, "Cambodia", "seasia", "firm", ["uni16"])
node("sukhothai", "Sukhothai", "oldkhmer", 1292, None, "Sukhothai", "seasia", "likely", ["wpthai"])
node("lao", "Lao", "sukhothai", 1960, None, "Laos", "seasia", "likely", ["wpthai", "uni16"])
node("thai", "Thai", "sukhothai", 1900, None, "Thailand", "seasia", "firm", ["wpthai"])
node("khmer", "Khmer", "oldkhmer", 1900, None, "Cambodia", "seasia", "firm", ["uni16"])
node("cham", "Cham", "pallava", 1900, None, "Vietnam, Cambodia", "seasia", "firm", ["uni16", "pallava"])
node("kawi", "Kawi", "pallava", 880, None, "Java", "islands", "firm", ["kawi", "pallava"])
node("philippine", "Philippine line", "kawi", 1400, None, "Philippines", "islands", "debated", ["wpphil"])
node("baybayin", "Baybayin", "philippine", 1600, None, "Luzon", "islands", "debated", ["wpphil"])
node("tagbanwa", "Tagbanwa", "philippine", 1900, None, "Palawan", "islands", "debated", ["wpphil"])
node("buhid", "Buhid", "philippine", 1900, None, "Mindoro", "islands", "debated", ["wpphil"])
node("hanunoo", "Hanunoo", "philippine", 1900, None, "Mindoro", "islands", "debated", ["wpphil"])
node("lontara", "Lontara", "kawi", 1800, None, "Sulawesi", "islands", "likely", ["kawi"])
node("makasar", "Makasar", "kawi", 1750, 1900, "Sulawesi", "islands", "likely", ["wpbrahmic"], "The jumping-bird script")
node("balinese", "Balinese", "kawi", 1900, None, "Bali", "islands", "firm", ["kawi"])
node("javanese", "Javanese", "kawi", 1900, None, "Java", "islands", "firm", ["kawi"])
node("sundanese", "Sundanese", "kawi", 1996, None, "West Java", "islands", "firm", ["kawi"], "Revived in 1996 from old manuscripts")
node("rejang", "Rejang", "kawi", 1900, None, "Sumatra", "islands", "likely", ["wpbrahmic"])
node("batak", "Batak", "kawi", 1900, None, "Sumatra", "islands", "likely", ["kawi"])
node("cholagrantha", "Middle Grantha", "pallava", 1130, None, "Udayendiram, Tamil Nadu", "south", "firm", ["ojha"])
node("divesakuru", "Dives Akuru", "cholagrantha", 1200, 1900, "Maldives", "south", "likely", ["akuru"])
node("malayalam", "Malayalam", "cholagrantha", 1900, None, "Kerala", "south", "firm", ["wpbrahmic"])
node("grantha", "Grantha", "cholagrantha", 1800, None, "Tamil Nadu", "south", "firm", ["pallava"])
node("oldtamil", "Early Tamil", "pallava", 850, None, "Tiruvellarai", "south", "likely", ["mahadevan", "ojha"])
node("tamil", "Tamil", "oldtamil", 1900, None, "Tamil Nadu, Sri Lanka", "south", "firm", ["uni12", "mahadevan"])
node("sinhala", "Sinhala", "southern", 1900, None, "Sri Lanka", "south", "likely", ["sinhala"], "Island Brahmi, reshaped by Pallava Grantha")
node("kadamba", "Kadamba", "southern", 500, None, "Devagiri, Karnataka", "deccan", "firm", ["wptelkan", "ojha"])
node("oldkannada", "Telugu-Kannada", "kadamba", 1040, None, "Korumelli, Andhra", "deccan", "firm", ["wptelkan", "ojha"])
node("telugu", "Telugu", "oldkannada", 1900, None, "Andhra, Telangana", "deccan", "firm", ["wptelkan"])
node("kannada", "Kannada", "oldkannada", 1900, None, "Karnataka", "deccan", "firm", ["wptelkan"])
node("vatteluttu", "Vatteluttu", "brahmi", 780, 1850, "Kerala, Pandya country", "south", "firm", ["mahadevan", "vatt", "ojha"], "The round hand, from Tamil-Brahmi")

# Tamil took these letters from Grantha for Sanskrit sounds.
LETTER_PARENT = {("tamil", k): "cholagrantha" for k in ("ja", "sha", "ssa", "sa", "ha")}
