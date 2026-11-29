# Double Horn Tuning Guides

Mobile-friendly and single-page A4 printable tuning guides for double French horns, with all test notes rendered on treble-clef staves using VexFlow (inline SVG + embedded Bravura font).

## View Online

- [Yamaha YHR-567GDB Tuning Guide](https://kvnknzk.github.io/horn_guides/tuning_guides/yamaha-567gdb.html) ([Markdown](./yamaha-567gdb.md))
- [Alexander 103 Tuning Guide](https://kvnknzk.github.io/horn_guides/tuning_guides/alexander-103.html) ([Markdown](./alexander-103.md))

## Files

- [`yamaha-567gdb.md`](./yamaha-567gdb.md) / [`yamaha-567gdb.html`](./yamaha-567gdb.html) - Geyer wrap (8 slides)
- [`alexander-103.md`](./alexander-103.md) / [`alexander-103.html`](./alexander-103.html) - Alexander wrap with independent Bb and F tuning slides (9 slides)
- [`generate_tuning_guides.py`](./generate_tuning_guides.py) - Generator script using [`../vendor/vexflow.js`](../vendor/vexflow.js)

## Regenerate

Requires Python with Playwright (`playwright` + Chromium):

```bash
python3 tuning_guides/generate_tuning_guides.py
```
