# French Horn Guides

Standalone, printable, and smartphone-friendly reference sheets for double French horn, rendered with VexFlow inline SVGs and hosted on GitHub Pages (no PWA wrapper).

## Live Guides

- **Hub:** https://kvnknzk.github.io/horn_guides/
- **Fingering Charts (A4 printable):**
  - [Horn in F Fingering Chart](https://kvnknzk.github.io/horn_guides/fingering_charts/fingering-chart-f.html)
  - [Horn in E♭ (Es) Fingering Chart](https://kvnknzk.github.io/horn_guides/fingering_charts/fingering-chart-eb.html)
- **Slide Setup & Tuning Guides (Mobile + A4 printable):**
  - [Yamaha YHR-567GDB](https://kvnknzk.github.io/horn_guides/tuning_guides/yamaha-567gdb.html) ([Markdown](./tuning_guides/yamaha-567gdb.md))
  - [Alexander 103 (Detachable Yellow Brass)](https://kvnknzk.github.io/horn_guides/tuning_guides/alexander-103.html) ([Markdown](./tuning_guides/alexander-103.md))

## Repository Layout

```text
horn_guides/
├── index.html                      # Mobile-friendly landing page
├── fingering_charts/               # A4 fingering charts + generator
├── tuning_guides/                  # Tuning Markdown docs + VexFlow HTML generator
├── data/music.js                   # Pitch and double-horn fingering definitions
├── vendor/vexflow.js               # VexFlow 5.0.0 (build-time SVG generation)
└── THIRD_PARTY_LICENSES.md         # MIT (VexFlow) and OFL-1.1 (Bravura) notices
```

## Regenerating HTML Sheets

Requires Node.js (for `fingering_charts`) and Python with Playwright (`playwright` + Chromium):

```bash
python3 fingering_charts/generate_charts.py
python3 tuning_guides/generate_tuning_guides.py
```
