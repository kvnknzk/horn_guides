#!/usr/bin/env python3
"""
Generate 8 standalone, A4-printable HTML practice sheets for ABRSM French Horn
(in F, double horn) Grades 1-8 technical requirements using VexFlow 5.0.0 inline SVGs:
  - abrsm_scales/scales.html
  - abrsm_scales/arpeggios.html
  - abrsm_scales/chromatic-scales.html
  - abrsm_scales/whole-tone-scales.html
  - abrsm_scales/scales-in-thirds.html
  - abrsm_scales/dominant-sevenths.html
  - abrsm_scales/diminished-sevenths.html
  - abrsm_scales/extended-range.html

Usage:
  python3 abrsm_scales/generate_scales.py
"""

import html as html_lib
import json
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT_DIR = Path(__file__).resolve().parent
REPO_DIR = OUT_DIR.parent


def extract_bravura_data_uri():
    """Extract the embedded Bravura WOFF2 data URI from vendor/vexflow.js."""
    src = (REPO_DIR / "vendor" / "vexflow.js").read_text(encoding="utf-8")
    marker = 'load("Bravura","'
    idx = src.index(marker) + len(marker)
    end = src.index('"', idx)
    return src[idx:end]


def load_syllabus_data():
    """Run build_syllabus_data.mjs in Node to compute all deduplicated ABRSM Horn data."""
    proc = subprocess.run(
        ["node", str(OUT_DIR / "build_syllabus_data.mjs")],
        cwd=str(REPO_DIR),
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(proc.stdout)


VEXFLOW_RENDER_JS = r"""
({ items, keySigMap }) => {
  const VF = window.VexFlow;
  const {
    Renderer,
    Stave,
    StaveNote,
    ClefNote,
    Accidental,
    Beam,
    Dot,
    Voice,
    Formatter,
    BarlineType,
  } = VF;

  const WIDTH = 760;
  const MAX_NOTES_PER_LINE = 21;

  function splitIntoLines(notes, rhythmType) {
    const n = notes.length;
    if (n <= MAX_NOTES_PER_LINE) return [notes];
    const numLines = Math.ceil(n / MAX_NOTES_PER_LINE);
    const groupSize = rhythmType === 'triplet' ? 3 : 4;
    const lines = [];
    let start = 0;
    for (let l = 0; l < numLines; l++) {
      if (l === numLines - 1) {
        lines.push(notes.slice(start));
      } else {
        const remaining = n - start;
        const remainingLines = numLines - l;
        let ideal = Math.round(remaining / remainingLines);
        // Snap split point to nearest rhythmic beam boundary
        const snapped = Math.max(groupSize, Math.round(ideal / groupSize) * groupSize);
        const end = Math.min(n - 1, start + snapped);
        lines.push(notes.slice(start, end));
        start = end;
      }
    }
    return lines;
  }

  function renderItem(item) {
    const lines = splitIntoLines(item.notes, item.rhythmType);
    const keySigAccs = keySigMap[item.keySig] || {};
    const groupSize = item.rhythmType === 'triplet' ? 3 : 4;

    // Estimate initial vertical budget per line (exact spacing is refined dynamically after drawing)
    const lineMetrics = lines.map((lineNotes) => {
      let maxStepsAbove = 0;
      let maxStepsBelow = 0;
      for (const n of lineNotes) {
        const ref = n.clef === 'bass' ? 50 : 71;
        const diff = n.midi - ref;
        if (diff > maxStepsAbove) maxStepsAbove = diff;
        if (diff < maxStepsBelow) maxStepsBelow = diff;
      }
      const extraTop = Math.max(0, Math.ceil((maxStepsAbove - 7) * 3.0));
      const extraBottom = Math.max(0, Math.ceil((-maxStepsBelow - 7) * 3.5));
      const staveOffset = 22 + extraTop;
      const lineHeight = staveOffset + 74 + extraBottom + 28;
      return { staveOffset, lineHeight };
    });

    const initialTotalHeight = lineMetrics.reduce((acc, m) => acc + m.lineHeight, 40);

    const container = document.createElement('div');
    document.body.appendChild(container);

    const renderer = new Renderer(container, Renderer.Backends.SVG);
    renderer.resize(WIDTH, initialTotalHeight);
    const context = renderer.getContext();
    const svg = container.querySelector('svg');
    const ns = 'http://www.w3.org/2000/svg';

    let yCursor = 0;
    for (let li = 0; li < lines.length; li++) {
      const lineNotes = lines[li];
      const metric = lineMetrics[li];
      const staveY = yCursor + metric.staveOffset;
      const startClef = lineNotes[0].clef;

      const stave = new Stave(2, staveY, WIDTH - 4);
      stave.addClef(startClef);
      if (item.keySig && item.keySig !== 'C' && item.keySig !== 'Am') {
        stave.addKeySignature(item.keySig);
      }
      if (li === lines.length - 1) {
        stave.setEndBarType(BarlineType.END);
      } else {
        stave.setEndBarType(BarlineType.NONE);
      }
      stave.setContext(context).draw();

      // Track active accidentals per (letter + octave) for this line
      const activeAcc = {};
      const tickables = [];
      const drawnStaveNotes = [];
      const beamSegments = [];
      let currentBeamBuf = [];
      let prevClef = startClef;

      for (let i = 0; i < lineNotes.length; i++) {
        const nd = lineNotes[i];
        if (nd.clef !== prevClef) {
          if (currentBeamBuf.length >= 2) {
            beamSegments.push(currentBeamBuf);
          }
          currentBeamBuf = [];
          tickables.push(new ClefNote(nd.clef, 'small'));
          prevClef = nd.clef;
        }

        const isDotted = nd.duration === 'qd';
        const vfDur = isDotted ? 'q' : nd.duration;
        const sn = new StaveNote({
          keys: [nd.vexKey],
          clef: nd.clef,
          duration: vfDur,
          autoStem: true,
        });
        if (isDotted) {
          Dot.buildAndAttach([sn]);
        }

        const stateKey = `${nd.letter}${nd.octave}`;
        const expected =
          stateKey in activeAcc ? activeAcc[stateKey] : (keySigAccs[nd.letter] || '');
        if (nd.acc !== expected) {
          sn.addModifier(new Accidental(nd.acc === '' ? 'n' : nd.acc), 0);
          activeAcc[stateKey] = nd.acc;
        }

        tickables.push(sn);
        drawnStaveNotes.push({ sn, nd });

        if (nd.duration === '8') {
          currentBeamBuf.push(sn);
          if (currentBeamBuf.length === groupSize) {
            beamSegments.push(currentBeamBuf);
            currentBeamBuf = [];
          }
        } else {
          if (currentBeamBuf.length >= 2) {
            beamSegments.push(currentBeamBuf);
          }
          currentBeamBuf = [];
        }
      }
      if (currentBeamBuf.length >= 2) {
        beamSegments.push(currentBeamBuf);
      }

      const voice = new Voice({ numBeats: 4, beatValue: 4 });
      voice.setStrict(false);
      voice.addTickables(tickables);

      const beams = beamSegments.map((grp) => new Beam(grp, true));

      const availWidth = stave.getNoteEndX() - stave.getNoteStartX() - 16;
      new Formatter().joinVoices([voice]).format([voice], Math.max(120, availWidth));

      voice.draw(context, stave);
      for (const b of beams) {
        b.setContext(context).draw();
      }

      // Compute the exact visual lowest Y across stave, noteheads/stems, and beams
      // (avoiding Bravura glyph font-box descent inflation from sn.getSVGElement().getBBox())
      let lowestY = stave.getBottomLineY() + 8;
      for (const { sn } of drawnStaveNotes) {
        const ys = sn.getYs ? sn.getYs() : [];
        if (ys.length > 0) {
          const maxNoteY = Math.max(...ys);
          const stemDown = sn.getStemDirection && sn.getStemDirection() === -1;
          const visualBottom = stemDown ? maxNoteY + 34 : maxNoteY + 8;
          if (visualBottom > lowestY) lowestY = visualBottom;
        }
      }
      for (const b of beams) {
        const el = b.getSVGElement ? b.getSVGElement() : null;
        if (el) {
          const bb = el.getBBox();
          if (bb.y + bb.height > lowestY) {
            lowestY = bb.y + bb.height;
          }
        }
      }
      const fingY = lowestY + 13;

      // Draw fingering labels centered under each notehead
      for (const { sn, nd } of drawnStaveNotes) {
        if (!nd.fingering) continue;
        const el = sn.getSVGElement();
        if (!el) continue;
        const head = el.querySelector('.vf-notehead') || el;
        const bb = head.getBBox();
        const cx = bb.x + bb.width / 2;

        const txt = document.createElementNS(ns, 'text');
        txt.setAttribute('x', cx.toFixed(2));
        txt.setAttribute('y', fingY.toFixed(2));
        txt.setAttribute('text-anchor', 'middle');
        txt.setAttribute('font-family', '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif');
        txt.setAttribute('font-size', '10');
        txt.setAttribute('font-weight', '600');
        txt.setAttribute('fill', nd.side === 'F' ? '#a84b0f' : '#16538e');
        txt.textContent = nd.fingering;
        svg.appendChild(txt);
      }

      yCursor = fingY + 12;
    }

    // Use exact analytical vertical bounds (avoiding Bravura font-box inflation from svg.getBBox())
    const finalHeight = Math.ceil(yCursor);
    svg.setAttribute('viewBox', `0 0 ${WIDTH} ${finalHeight}`);

    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    svg.removeAttribute('style');
    svg.setAttribute('style', 'width: 100%; height: auto; display: block;');

    const markup = svg.outerHTML;
    container.remove();
    return { id: item.id, svg: markup, height: finalHeight };
  }

  return items.map(renderItem);
}
"""


def build_section_html(section, all_sections, svg_map, bravura_uri):
    esc = html_lib.escape

    nav_links = ['<a class="nav-link nav-hub" href="../index.html">&larr; All Guides</a>']
    for s in all_sections:
        active_cls = " is-active" if s["slug"] == section["slug"] else ""
        nav_links.append(
            f'<a class="nav-link{active_cls}" href="./{esc(s["filename"])}">{esc(s["shortTitle"])}</a>'
        )
    nav_html = "\n        ".join(nav_links)

    cards_html = []
    for item in section["items"]:
        svg_markup = svg_map[item["id"]]
        cards_html.append(
            f"""      <article class="score-item">
        <div class="score-head">
          <div class="score-title-group">
            <h2 class="score-sounding">{esc(item["soundingLabel"])}</h2>
            <span class="score-written">({esc(item["writtenLabel"])})</span>
          </div>
          <div class="score-meta">
            <span class="meta-grade">{esc(item["gradeText"])}</span>
            <span class="meta-sep">/</span>
            <span>{esc(item["rangeLabel"])}</span>
            <span class="meta-sep">/</span>
            <span>{esc(item["articulation"])}</span>
            <span class="meta-sep">/</span>
            <span class="meta-tempo">{esc(item["tempo"])}</span>
          </div>
        </div>
        <div class="score-svg">
          {svg_markup}
        </div>
      </article>"""
        )

    items_joined = "\n".join(cards_html)

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{esc(section["title"])} - Horn in F</title>
  <style>
    @font-face {{
      font-family: "Bravura";
      src: url("{bravura_uri}") format("woff2");
      font-weight: normal;
      font-style: normal;
      font-display: block;
    }}

    :root {{
      --bg: #f6f7f9;
      --surface: #ffffff;
      --ink: #181a1f;
      --ink-muted: #525965;
      --border: #dfe3ea;
      --accent: #1f4b7a;
      --side-b: #1f4b7a;
      --side-f: #8a4b16;
    }}

    * {{
      box-sizing: border-box;
    }}

    body {{
      margin: 0;
      padding: 18px 16px 36px;
      background: var(--bg);
      color: var(--ink);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.45;
      -webkit-font-smoothing: antialiased;
    }}

    .sheet {{
      max-width: 820px;
      margin: 0 auto;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 20px 24px 28px;
      box-shadow: 0 1px 3px rgba(16, 24, 40, 0.06);
    }}

    .top-nav {{
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--border);
    }}

    .nav-link {{
      font-size: 0.8rem;
      font-weight: 500;
      color: var(--ink-muted);
      text-decoration: none;
      padding: 4px 8px;
      border-radius: 6px;
      border: 1px solid transparent;
    }}

    .nav-link:hover,
    .nav-link:focus-visible {{
      color: var(--accent);
      border-color: var(--border);
      outline: none;
    }}

    .nav-link.is-active {{
      color: var(--accent);
      font-weight: 600;
      background: #eef3f9;
      border-color: #d2dfee;
    }}

    .nav-hub {{
      margin-right: 6px;
      color: var(--ink);
      font-weight: 600;
    }}

    .page-header {{
      margin-bottom: 14px;
      padding-bottom: 12px;
      border-bottom: 1.5px solid #22252b;
    }}

    h1 {{
      margin: 0 0 4px;
      font-size: 1.35rem;
      font-weight: 700;
      letter-spacing: -0.015em;
    }}

    .subtitle {{
      margin: 0 0 8px;
      font-size: 0.86rem;
      color: var(--ink-muted);
    }}

    .legend-bar {{
      display: flex;
      flex-wrap: wrap;
      gap: 6px 18px;
      font-size: 0.78rem;
      color: var(--ink-muted);
    }}

    .legend-b {{
      color: var(--side-b);
      font-weight: 600;
    }}

    .legend-f {{
      color: var(--side-f);
      font-weight: 600;
    }}

    .tempo-strip {{
      margin-top: 6px;
      font-size: 0.78rem;
      color: var(--ink);
      font-variant-numeric: tabular-nums;
    }}

    .scores-list {{
      display: flex;
      flex-direction: column;
      gap: 12px;
    }}

    .score-item {{
      border-bottom: 1px solid var(--border);
      padding-bottom: 8px;
      break-inside: avoid;
      page-break-inside: avoid;
    }}

    .score-item:last-child {{
      border-bottom: none;
      padding-bottom: 0;
    }}

    .score-head {{
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin-bottom: 2px;
    }}

    .score-title-group {{
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 6px;
    }}

    .score-sounding {{
      margin: 0;
      font-size: 1rem;
      font-weight: 700;
      color: var(--ink);
    }}

    .score-written {{
      font-size: 0.84rem;
      color: var(--ink-muted);
    }}

    .score-meta {{
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 5px;
      font-size: 0.78rem;
      color: var(--ink-muted);
    }}

    .meta-grade {{
      font-weight: 600;
      color: var(--ink);
    }}

    .meta-sep {{
      color: #b7bec9;
    }}

    .meta-tempo {{
      font-variant-numeric: tabular-nums;
    }}

    .score-svg {{
      width: 100%;
      overflow-x: auto;
    }}

    @page {{
      size: A4 portrait;
      margin: 10mm 11mm;
    }}

    @media print {{
      body {{
        background: #ffffff;
        padding: 0;
      }}

      .sheet {{
        max-width: none;
        border: none;
        border-radius: 0;
        box-shadow: none;
        padding: 0;
      }}

      .top-nav {{
        display: none;
      }}

      .page-header {{
        margin-bottom: 10px;
        padding-bottom: 8px;
      }}

      .scores-list {{
        gap: 8px;
      }}

      .score-item {{
        padding-bottom: 5px;
      }}
    }}
  </style>
</head>
<body>
  <main class="sheet">
    <nav class="top-nav" aria-label="ABRSM Technical Sections">
      {nav_html}
    </nav>

    <header class="page-header">
      <h1>{esc(section["title"])}</h1>
      <p class="subtitle">{esc(section["subtitle"])}</p>
      <div class="legend-bar">
        <span>Notation: Horn in F (modern bass clef for low notes)</span>
        <span>Sounding labels: German (B = B&#9837;, H = B&#9838;)</span>
        <span>Fingerings: <span class="legend-b">B side</span> / <span class="legend-f">F side</span></span>
      </div>
      <div class="tempo-strip">{esc(section["tempoGuide"].replace(" · ", " | "))}</div>
    </header>

    <section class="scores-list">
{items_joined}
    </section>
  </main>
</body>
</html>
"""


def main():
    print("Loading ABRSM Horn syllabus data...")
    data = load_syllabus_data()
    sections = data["sections"]
    key_sig_map = data["keySigMap"]

    print("Extracting Bravura font from vendor/vexflow.js...")
    bravura_uri = extract_bravura_data_uri()
    vexflow_js = (REPO_DIR / "vendor" / "vexflow.js").read_text(encoding="utf-8")

    total_items = sum(len(s["items"]) for s in sections)
    print(f"Rendering {total_items} scores across {len(sections)} section pages via VexFlow...")

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1000, "height": 800})
        page.set_content("<!DOCTYPE html><html><body></body></html>")
        page.add_script_tag(content=vexflow_js)
        page.wait_for_function("() => window.VexFlow !== undefined")

        for section in sections:
            rendered = page.evaluate(
                VEXFLOW_RENDER_JS,
                {"items": section["items"], "keySigMap": key_sig_map},
            )
            svg_map = {r["id"]: r["svg"] for r in rendered}
            out_html = build_section_html(section, sections, svg_map, bravura_uri)
            out_path = OUT_DIR / section["filename"]
            out_path.write_text(out_html, encoding="utf-8")
            print(f"  Wrote {out_path.relative_to(REPO_DIR)} ({len(section['items'])} scores)")

        browser.close()

    print("Done.")


if __name__ == "__main__":
    main()
