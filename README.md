# French Horn Guides

Standalone, printable, and smartphone-friendly reference sheets for double French horn, rendered with VexFlow inline SVGs and hosted on GitHub Pages (no PWA wrapper).

## Live Guides

- **Hub:** https://kvnknzk.github.io/horn_guides/
- **Fingering Charts (A4 printable):** Self-contained single-page reference sheets for double French horn (`B` / `F` sides), aligned by concert pitch (`F1` to `A5`) from bass clef to treble clef.
  - [Horn in F Fingering Chart](https://kvnknzk.github.io/horn_guides/fingering_charts/fingering-chart-f.html)
  - [Horn in E♭ (Es) Fingering Chart](https://kvnknzk.github.io/horn_guides/fingering_charts/fingering-chart-eb.html)
- **Slide Setup & Tuning Guides (Mobile + A4 printable):** Written in Horn in F with German concert pitch labels (`B` / `F` sides), rendered on treble-clef staves using VexFlow (inline SVG + embedded Bravura font).
  - [Yamaha YHR-567GDB](https://kvnknzk.github.io/horn_guides/tuning_guides/yamaha-567gdb.html) ([日本語](https://kvnknzk.github.io/horn_guides/tuning_guides/yamaha-567gdb-ja.html), [Markdown](./tuning_guides/yamaha-567gdb.md)) - Geyer wrap (8 slides)
  - [Alexander 103 (Detachable Yellow Brass)](https://kvnknzk.github.io/horn_guides/tuning_guides/alexander-103.html) ([日本語](https://kvnknzk.github.io/horn_guides/tuning_guides/alexander-103-ja.html), [Markdown](./tuning_guides/alexander-103.md)) - Alexander wrap with independent B and F tuning slides (9 slides)
- **ABRSM Horn Technical Requirements (Grades 1-8, A4 printable):** Written in Horn in F (modern bass clef for low notes) with German concert key labels (`F-Dur`, `d-Moll`, etc.), double-horn fingerings (`B` / `F` sides), and deduplicated progression by first grade appearance:
  - [Scales](https://kvnknzk.github.io/horn_guides/abrsm_scales/scales.html) | [Arpeggios](https://kvnknzk.github.io/horn_guides/abrsm_scales/arpeggios.html) | [Chromatic Scales](https://kvnknzk.github.io/horn_guides/abrsm_scales/chromatic-scales.html) | [Whole-Tone Scales](https://kvnknzk.github.io/horn_guides/abrsm_scales/whole-tone-scales.html) | [Scales in Thirds](https://kvnknzk.github.io/horn_guides/abrsm_scales/scales-in-thirds.html) | [Dominant Sevenths](https://kvnknzk.github.io/horn_guides/abrsm_scales/dominant-sevenths.html) | [Diminished Sevenths](https://kvnknzk.github.io/horn_guides/abrsm_scales/diminished-sevenths.html) | [Extended-Range](https://kvnknzk.github.io/horn_guides/abrsm_scales/extended-range.html)

## Repository Layout

```text
horn_guides/
├── index.html                           # Mobile-friendly landing page
├── abrsm_scales/
│   ├── build_syllabus_data.mjs          # ABRSM Horn (from 2023) G1-G8 data & fingering mapper
│   ├── generate_scales.py               # Generator using vendor/vexflow.js + Playwright
│   ├── scales.html                      # Major & minor scales (harmonic & melodic)
│   ├── arpeggios.html                   # Major & minor arpeggios
│   ├── chromatic-scales.html            # Chromatic scales (Grades 3-8)
│   ├── whole-tone-scales.html           # Whole-tone scales (Grades 5-8)
│   ├── scales-in-thirds.html            # Scales in thirds (Grades 6-8)
│   ├── dominant-sevenths.html           # Dominant sevenths resolving to tonic (Grades 4-8)
│   ├── diminished-sevenths.html         # Diminished sevenths (Grades 5-8)
│   └── extended-range.html              # Extended-range scales & arpeggios (Grades 7-8)
├── fingering_charts/
│   ├── fingering-chart-f.html           # Written in Horn in F score
│   ├── fingering-chart-eb.html          # Written in Horn in Eb (Es) score
│   └── generate_charts.py               # Generator using data/music.js + vendor/vexflow.js
├── tuning_guides/
│   ├── yamaha-567gdb.md / .html / -ja.html   # Yamaha YHR-567GDB tuning guide (EN / JA)
│   ├── alexander-103.md / .html / -ja.html   # Alexander 103 tuning guide (EN / JA)
│   └── generate_tuning_guides.py             # Generator using vendor/vexflow.js
├── data/music.js                        # Pitch and double-horn fingering definitions
├── vendor/vexflow.js                    # VexFlow 5.0.0 (build-time SVG generation)
├── .nojekyll                            # Serve static HTML directly on GitHub Pages
├── LICENSE                              # MIT License
└── THIRD_PARTY_LICENSES.md              # Third-party library and font license notices
```

## Regenerating HTML Sheets

Requires Python with Playwright (`playwright` + Chromium), plus Node.js for `fingering_charts`:

```bash
python3 fingering_charts/generate_charts.py
python3 tuning_guides/generate_tuning_guides.py
python3 abrsm_scales/generate_scales.py
```

## License

This project is licensed under the [MIT License](./LICENSE). For bundled third-party libraries and fonts, see [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md).
