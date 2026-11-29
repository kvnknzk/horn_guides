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

## Repository Layout

```text
horn_guides/
├── index.html                           # Mobile-friendly landing page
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
```

## License

This project is licensed under the [MIT License](./LICENSE). For bundled third-party libraries and fonts, see [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md).
