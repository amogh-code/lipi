# Lipi

**Tap one letter from Ashoka's rock and watch it become the scripts of India, Tibet and Southeast Asia.**

Play it: https://amogh-code.github.io/lipi/

![The wheel](shots/wheel.jpg)

Built by Amogh Sai Krishnan. [All my cool projects](https://amogh-code.github.io/)

## What is in it

- **The wheel.** 44 letters, 71 scripts and stages, 2,388 letterforms. Time runs outward from 250 BCE.
- **One letter's road.** Every stop, on the kind of surface it was written on, with its source.
- **Crack the code.** Read real donor records from Sanchi, then Ashoka's Lumbini pillar.
- **Find the heir, Pass it on, Your name.**

`?demo` starts the wheel by itself.

## What is real

Coloured letters are attested forms. Grey ones are drawn in between two attested forms.
Thirteen ancient alphabets are traced from the plates of G. H. Ojha, *Bharatiya Prachin Lipimala* (1918). Ashokan Brahmi and the later scripts come from the Noto fonts.
Every branch of the tree names its source and how sure scholars are: see `pipeline/tree.py` or the Sources page.

## Run it

Static files, no build: `python3 -m http.server` in this folder.

```
node test/data.mjs                 # letters, tree, inscriptions, spelling
node test/browser.mjs [url]        # plays the whole site (needs playwright; CHROME=path if needed)
```

## Rebuild the letters

Needs Python with numpy, scipy, scikit-image, opencv, fonttools, uharfbuzz, networkx, numba.
Put the Noto fonts in `$LIPI_FONTS` and the plate pages in `$LIPI_PLATES`, then, inside `pipeline/`:

```
python3 trace.py     # plates -> traced.json
python3 compile.py   # letters and morphs -> data/
python3 crack.py     # inscriptions
python3 names.py     # small fonts for names
```

## Licences

Fonts in `fonts/` are cut-down Noto and Anek fonts under the SIL Open Font License (`fonts/OFL.txt`). Ojha's 1918 plates are in the public domain.

## The start page

`index.html` is the start page: what this is, how to use it, then Start. The project itself is `play.html` beside it. The start page is written by [`start/make.mjs`](https://github.com/amogh-code/amogh-code.github.io/tree/main/start) in the home page repo, so change it there. Links with a `?` or `#` skip straight to `play.html`.
