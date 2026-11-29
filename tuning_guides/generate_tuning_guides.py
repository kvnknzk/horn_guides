#!/usr/bin/env python3
"""
Generate self-contained, smartphone-friendly, single-page A4 printable
double French horn tuning guides with inline VexFlow SVG staff notation
(English and Japanese):
  - tuning_guides/yamaha-567gdb.html
  - tuning_guides/yamaha-567gdb-ja.html
  - tuning_guides/alexander-103.html
  - tuning_guides/alexander-103-ja.html

Usage:
  python3 tuning_guides/generate_tuning_guides.py
"""

import html as html_lib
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


# Shared musical notation for each step (written in Horn in F, German concert pitches)
SHARED_STEP_NOTES = [
    # Step 1 (Yamaha) / Step 1 & 2 (Alexander): Open B
    [
        {"vexKey": "f/4", "acc": None, "fingering": "B0", "concert": "B3"},
        {"vexKey": "c/5", "acc": None, "fingering": "B0", "concert": "F4"},
    ],
    # Step 2 (Yamaha) / Step 3 (Alexander): Open F
    [
        {"vexKey": "c/4", "acc": None, "fingering": "F0", "concert": "F3"},
        {"vexKey": "g/4", "acc": None, "fingering": "F0", "concert": "C4"},
        {"vexKey": "c/5", "acc": None, "fingering": "F0 / B0", "concert": "F4"},
    ],
    # Step 3 (Yamaha) / Step 4 (Alexander): B valve slides
    [
        {"vexKey": "e/4", "acc": None, "fingering": "B2", "concert": "A3"},
        {"vexKey": "b/4", "acc": None, "fingering": "B2", "concert": "E4"},
        {"vexKey": "eb/4", "acc": "b", "fingering": "B1", "concert": "As3"},
        {"vexKey": "bb/4", "acc": "b", "fingering": "B1", "concert": "Es4"},
        {"vexKey": "d/4", "acc": None, "fingering": "B3", "concert": "G3"},
        {"vexKey": "a/4", "acc": None, "fingering": "B3", "concert": "D4"},
        {"vexKey": "ab/4", "acc": "b", "fingering": "B23", "concert": "Des4"},
    ],
    # Step 4 (Yamaha) / Step 5 (Alexander): F valve slides
    [
        {"vexKey": "b/3", "acc": None, "fingering": "F2", "concert": "E3"},
        {"vexKey": "f#/4", "acc": "#", "fingering": "F2", "concert": "H3"},
        {"vexKey": "bb/3", "acc": "b", "fingering": "F1", "concert": "Es3"},
        {"vexKey": "f/4", "acc": "n", "fingering": "F1 / B0", "concert": "B3"},
        {"vexKey": "ab/3", "acc": "b", "fingering": "F23", "concert": "Des3"},
        {"vexKey": "g/3", "acc": None, "fingering": "F13 / F0", "concert": "C3"},
    ],
]


UI_STRINGS = {
    "en": {
        "back_label": "All Horn Guides",
        "alt_lang_label": "日本語",
        "slides_heading": "Initial Slide Positions (Before Warm-Up, ~20 °C)",
        "th_slide": "Slide",
        "th_pull": "Start Pull",
        "th_note": "Notes",
        "steps_heading": "Tuning Routine (Follow in Order)",
        "legend_html": "Top label = fingering (B / F side). Bottom label = concert pitch in German notation (B = B&#9837;, H = B&#9838;).",
    },
    "ja": {
        "back_label": "ガイド一覧へ戻る",
        "alt_lang_label": "English",
        "slides_heading": "初期の抜差管目安（ウォームアップ前・室温約20 °C）",
        "th_slide": "抜差管",
        "th_pull": "初期目安",
        "th_note": "ポイント",
        "steps_heading": "チューニング手順（順番通りに実施）",
        "legend_html": "上段＝運指（B管 / F管）、下段＝実音（ドイツ音名：B = B&#9837;、H = B&#9838;）。",
    },
}


GUIDES = [
    {
        "lang": "en",
        "filename": "yamaha-567gdb.html",
        "alt_filename": "yamaha-567gdb-ja.html",
        "title": "Yamaha YHR-567GDB Tuning Guide",
        "heading": "Yamaha YHR-567GDB",
        "subtitle": "Geyer wrap (8 slides) - Slide setup & 4-step tuning routine (written in Horn in F)",
        "setup_note": (
            "Warm up 5-10 min first. Keep your right hand steady in the bell. "
            "Confirm whether your thumb trigger is F-standing (thumb = B) or B-standing (thumb = F). "
            "Press the matching valve when moving a valve slide. Play relaxed while looking away "
            "from the tuner, then check the pitch."
        ),
        "slides": [
            ("Main Tuning Slide", "12-15 mm", "Moves both B and F (~15 mm at A=442 Hz; more for A=440)"),
            ("F Tuning Slide", "8-12 mm", "Moves open F side only"),
            ("B 2nd Valve", "2-4 mm", "Very short - move in 1-2 mm steps"),
            ("B 1st Valve", "5-8 mm", "Sets B1 and affects B12"),
            ("B 3rd Valve", "8-12 mm", "Pull slightly longer for B3 (concert D4) and B23"),
            ("F 2nd Valve", "3-5 mm", "Small moves shift pitch clearly"),
            ("F 1st Valve", "8-12 mm", "Cross-check F1 against B0 on written F4"),
            ("F 3rd Valve", "12-16 mm", "Slightly longer to keep F23 and F13 from running sharp"),
        ],
        "steps": [
            {
                "num": "Step 1",
                "title": "Main Tuning Slide (Open B)",
                "instruction": "Tune open B (B0) on both notes. Avoid written A4 (flat 5th harmonic). Do not move the Main slide again in Steps 2-4.",
            },
            {
                "num": "Step 2",
                "title": "F Tuning Slide (Open F)",
                "instruction": "Tune open F (F0) to match B. Alternate F0 and B0 on written C5 until they match cleanly.",
            },
            {
                "num": "Step 3",
                "title": "B Valve Slides (2nd, 1st, 3rd)",
                "instruction": "Tune B 2nd and 1st first. Then set B 3rd so B3 plays written D4 and A4 cleanly in tune while keeping B23 usable.",
            },
            {
                "num": "Step 4",
                "title": "F Valve Slides (2nd, 1st, 3rd)",
                "instruction": "Tune F 2nd, then F 1st (cross-check F1 vs. B0 on written F4). Pull F 3rd slightly extra using F23 on written Ab3 and cross-checking F13 against open F0 on written G3.",
            },
        ],
        "daily_note": "Daily habit: record your final millimeter gaps once balanced, leave the 6 valve slides alone, and adjust only the Main slide (and F slide if needed) for room temperature.",
    },
    {
        "lang": "ja",
        "filename": "yamaha-567gdb-ja.html",
        "alt_filename": "yamaha-567gdb.html",
        "title": "Yamaha YHR-567GDB チューニングガイド",
        "heading": "Yamaha YHR-567GDB",
        "subtitle": "ガイヤー巻き（抜差管8本）- 初期セッティング & 4ステップ調整手順（F管記譜）",
        "setup_note": (
            "最初に5〜10分ほどウォームアップし、ベル内の右手位置を一定に保ちます。"
            "親指レバーがF管ベース（親指＝B管）かB管ベース（親指＝F管）かを確認してください。"
            "抜差管を動かすときは対応するレバーを押してから操作し、チューナーを見ずに吹いてから音程を確認します。"
        ),
        "slides": [
            ("主管", "12-15 mm", "B管・F管の両方が動く（A=442 Hzで約15 mm、440 Hzはさらに長め）"),
            ("F管チューニング管", "8-12 mm", "F管の開放音程のみを調整"),
            ("B管 2番抜差管", "2-4 mm", "非常に短いため1〜2 mm単位で微調整"),
            ("B管 1番抜差管", "5-8 mm", "B1の音程を決め、B12にも影響"),
            ("B管 3番抜差管", "8-12 mm", "B3（実音D4）とB23のためにやや長めに抜く"),
            ("F管 2番抜差管", "3-5 mm", "わずかな動きで音程が大きく変化"),
            ("F管 1番抜差管", "8-12 mm", "記譜F4でF1とB0を吹き比べて確認"),
            ("F管 3番抜差管", "12-16 mm", "F23・F13が高くなりすぎないよう少し長めに抜く"),
        ],
        "steps": [
            {
                "num": "Step 1",
                "title": "主管（B管開放）",
                "instruction": "B管開放（B0）で2音を合わせます。記譜A4（低めの第5倍音）は避けてください。Step 2〜4では主管を動かさないようにします。",
            },
            {
                "num": "Step 2",
                "title": "F管チューニング管（F管開放）",
                "instruction": "F管開放（F0）をB管に合わせます。記譜C5でF0とB0を交互に吹き、音程がきれいに揃う位置に調整します。",
            },
            {
                "num": "Step 3",
                "title": "B管抜差管（2番・1番・3番）",
                "instruction": "B管の2番、1番の順に合わせます。次にB管3番を、B3の記譜D4・A4がきれいに合い、B23も使える位置に設定します。",
            },
            {
                "num": "Step 4",
                "title": "F管抜差管（2番・1番・3番）",
                "instruction": "F管2番、次にF管1番（記譜F4でF1とB0を吹き比べ）を合わせます。F管3番は記譜Ab3（F23）と、記譜G3でのF13とF0の吹き比べでやや長めに調整します。",
            },
        ],
        "daily_note": "日々の習慣：全体のバランスが決まったら抜き幅（mm）を記録しておき、6本の枝管は固定したまま、室温変化には主管（必要に応じてF管チューニング管）だけで対応します。",
    },
    {
        "lang": "en",
        "filename": "alexander-103.html",
        "alt_filename": "alexander-103-ja.html",
        "title": "Alexander 103 Tuning Guide",
        "heading": "Alexander 103 (Detachable Yellow Brass)",
        "subtitle": "Alexander wrap (9 slides, independent B & F tuning slides) - 5-step routine (written in Horn in F)",
        "setup_note": (
            "Warm up 5-10 min first. Modern 103s are built around A=442-443 Hz (pull Main slide farther for A=440 Hz). "
            "Confirm whether your thumb trigger is F-standing (thumb = B) or B-standing (thumb = F). "
            "Press the matching valve when moving any valve slide."
        ),
        "slides": [
            ("Main Tuning Slide", "10-15 mm (442) / 15-20 mm (440)", "Rough overall pitch for both sides"),
            ("B Tuning Slide", "3-6 mm", "Fine-tunes open B independently of F"),
            ("F Tuning Slide", "8-12 mm", "Fine-tunes open F independently of B"),
            ("B 2nd Valve", "2-4 mm", "Very short - move in 1-2 mm steps"),
            ("B 1st Valve", "5-8 mm", "Sets B1 and affects B12"),
            ("B 3rd Valve", "8-12 mm", "Pull slightly longer for B3 (concert D4) and B23"),
            ("F 2nd Valve", "3-5 mm", "Small moves shift pitch clearly"),
            ("F 1st Valve", "8-12 mm", "Cross-check F1 against open B0 on written F4"),
            ("F 3rd Valve", "12-16 mm", "Slightly longer to keep F23 and F13 from running sharp"),
        ],
        "steps": [
            {
                "num": "Step 1 & 2",
                "title": "Main Slide, then Independent B Slide",
                "instruction": "Set the Main slide to bring open B (B0) close to center (leaving 3-6 mm on the B slide), then dial in exact open B pitch with the B Tuning Slide.",
            },
            {
                "num": "Step 3",
                "title": "Independent F Tuning Slide (Open F)",
                "instruction": "Match open F (F0) to open B (B0) using the F Tuning Slide only. Alternate F0 and B0 on written C5 to confirm alignment.",
            },
            {
                "num": "Step 4",
                "title": "B Valve Slides (2nd, 1st, 3rd)",
                "instruction": "Tune B 2nd and 1st first. Then set B 3rd so B3 plays written D4 and A4 cleanly in tune while keeping B23 usable.",
            },
            {
                "num": "Step 5",
                "title": "F Valve Slides (2nd, 1st, 3rd)",
                "instruction": "Tune F 2nd, then F 1st (cross-check F1 vs. B0 on written F4). Pull F 3rd slightly extra using F23 on written Ab3 and cross-checking F13 against open F0 on written G3.",
            },
        ],
        "daily_note": "Daily habit: once the B slide, F slide, and 6 valve slides are balanced, leave them fixed and use only the Main Tuning Slide for temperature changes.",
    },
    {
        "lang": "ja",
        "filename": "alexander-103-ja.html",
        "alt_filename": "alexander-103.html",
        "title": "Alexander 103 チューニングガイド",
        "heading": "Alexander 103（ベルカット・イエローブラス）",
        "subtitle": "アレキサンダー巻き（抜差管9本・B管/F管独立チューニング管）- 5ステップ調整手順（F管記譜）",
        "setup_note": (
            "最初に5〜10分ほどウォームアップします。現行の103はA=442〜443 Hz基準の設計のため、A=440 Hzでは主管をやや長めに抜きます。"
            "親指レバーがF管ベース（親指＝B管）かB管ベース（親指＝F管）かを確認し、抜差管を動かすときは対応するレバーを押してから操作してください。"
        ),
        "slides": [
            ("主管", "10-15 mm (442) / 15-20 mm (440)", "B管・F管全体の基準音程を大まかに合わせる"),
            ("B管チューニング管", "3-6 mm", "F管に影響せずB管開放を微調整"),
            ("F管チューニング管", "8-12 mm", "B管に影響せずF管開放を微調整"),
            ("B管 2番抜差管", "2-4 mm", "非常に短いため1〜2 mm単位で微調整"),
            ("B管 1番抜差管", "5-8 mm", "B1の音程を決め、B12にも影響"),
            ("B管 3番抜差管", "8-12 mm", "B3（実音D4）とB23のためにやや長めに抜く"),
            ("F管 2番抜差管", "3-5 mm", "わずかな動きで音程が大きく変化"),
            ("F管 1番抜差管", "8-12 mm", "記譜F4でF1とB0を吹き比べて確認"),
            ("F管 3番抜差管", "12-16 mm", "F23・F13が高くなりすぎないよう少し長めに抜く"),
        ],
        "steps": [
            {
                "num": "Step 1 & 2",
                "title": "主管、続いてB管独立チューニング管",
                "instruction": "まず主管でB管開放（B0）を中央付近に合わせ（B管チューニング管に3〜6 mmの余裕を残す）、次にB管チューニング管で正確な音程に追い込みます。",
            },
            {
                "num": "Step 3",
                "title": "F管独立チューニング管（F管開放）",
                "instruction": "F管チューニング管のみを使い、F管開放（F0）をB管開放（B0）に合わせます。記譜C5でF0とB0を交互に吹いて一致を確認します。",
            },
            {
                "num": "Step 4",
                "title": "B管抜差管（2番・1番・3番）",
                "instruction": "B管の2番、1番の順に合わせます。次にB管3番を、B3の記譜D4・A4がきれいに合い、B23も使える位置に設定します。",
            },
            {
                "num": "Step 5",
                "title": "F管抜差管（2番・1番・3番）",
                "instruction": "F管2番、次にF管1番（記譜F4でF1とB0を吹き比べ）を合わせます。F管3番は記譜Ab3（F23）と、記譜G3でのF13とF0の吹き比べでやや長めに調整します。",
            },
        ],
        "daily_note": "日々の習慣：B管・F管の各チューニング管と6本の枝管のバランスが決まったら固定しておき、日々の室温変化には主管のみで調整します。",
    },
]


VEXFLOW_STEP_RENDER_JS = r"""
({ stepNotesList }) => {
  const VF = window.VexFlow;
  const { Renderer, Stave, StaveNote, Accidental, TickContext } = VF;
  const results = [];

  for (const notes of stepNotesList) {
    const count = notes.length;
    const clefWidth = 52;
    const rightPad = 14;
    const colWidth = count <= 3 ? 76 : 64;
    const width = clefWidth + count * colWidth + rightPad;
    const height = 154;

    const container = document.createElement('div');
    document.body.appendChild(container);

    const renderer = new Renderer(container, Renderer.Backends.SVG);
    renderer.resize(width, height);
    const context = renderer.getContext();

    const stave = new Stave(0, 4, width - 2);
    stave.addClef('treble');
    stave.setContext(context).draw();

    const svg = container.querySelector('svg');
    const noteStartX = stave.getNoteStartX();
    const ns = 'http://www.w3.org/2000/svg';

    for (let i = 0; i < count; i++) {
      const item = notes[i];
      const colCenter = clefWidth + (i + 0.5) * colWidth;

      const note = new StaveNote({
        keys: [item.vexKey],
        clef: 'treble',
        duration: 'w',
      });
      if (item.acc) {
        note.addModifier(new Accidental(item.acc), 0);
      }
      note.setStave(stave);
      const tc = new TickContext();
      tc.addTickable(note).preFormat();
      tc.setX(colCenter - noteStartX - 8);
      note.setContext(context).draw();

      const noteEl = note.getSVGElement();
      if (noteEl) {
        const headEl = noteEl.querySelector('.vf-notehead') || noteEl;
        const bb = headEl.getBBox();
        const dx = colCenter - (bb.x + bb.width / 2);
        noteEl.setAttribute('transform', `translate(${dx.toFixed(2)}, 0)`);
      }

      // Fingering label (bold)
      const fText = document.createElementNS(ns, 'text');
      fText.setAttribute('x', colCenter.toFixed(2));
      fText.setAttribute('y', '130');
      fText.setAttribute('text-anchor', 'middle');
      fText.setAttribute('font-family', '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif');
      fText.setAttribute('font-size', '11.5');
      fText.setAttribute('font-weight', '700');
      fText.setAttribute('fill', '#181a1f');
      fText.textContent = item.fingering;
      svg.appendChild(fText);

      // Concert pitch label (tuner target)
      const cText = document.createElementNS(ns, 'text');
      cText.setAttribute('x', colCenter.toFixed(2));
      cText.setAttribute('y', '145');
      cText.setAttribute('text-anchor', 'middle');
      cText.setAttribute('font-family', '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif');
      cText.setAttribute('font-size', '10');
      cText.setAttribute('font-weight', '500');
      cText.setAttribute('fill', '#555c68');
      cText.textContent = item.concert;
      svg.appendChild(cText);
    }

    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('preserveAspectRatio', 'xMinYMid meet');
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    svg.setAttribute('style', `width: 100%; max-width: ${width}px; height: auto; display: block;`);

    results.push(svg.outerHTML);
    container.remove();
  }
  return results;
}
"""


def build_html(guide, svgs, bravura_uri):
    ui = UI_STRINGS[guide["lang"]]

    slide_rows = "\n".join(
        f"<tr><td class=\"col-slide\">{html_lib.escape(name)}</td>"
        f"<td class=\"col-pull\">{html_lib.escape(pull)}</td>"
        f"<td class=\"col-note\">{html_lib.escape(note)}</td></tr>"
        for name, pull, note in guide["slides"]
    )

    step_cards = []
    for step, svg in zip(guide["steps"], svgs):
        step_cards.append(
            f"""
            <article class="step-card">
              <div class="step-head">
                <span class="step-num">{html_lib.escape(step['num'])}</span>
                <h3>{html_lib.escape(step['title'])}</h3>
              </div>
              <p class="step-desc">{html_lib.escape(step['instruction'])}</p>
              <div class="staff-wrap">{svg}</div>
            </article>
            """
        )

    return f"""<!DOCTYPE html>
<html lang="{html_lib.escape(guide['lang'])}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{html_lib.escape(guide['title'])}</title>
  <style>
    @font-face {{
      font-family: "Bravura";
      src: url("{bravura_uri}") format("woff2");
      font-weight: normal;
      font-style: normal;
    }}

    :root {{
      --bg: #f6f7f9;
      --surface: #ffffff;
      --ink: #181a1f;
      --ink-muted: #555c68;
      --border: #e2e5ea;
      --accent: #1f4b7a;
      --shadow: 0 1px 3px rgba(16, 24, 40, 0.06);
      --radius: 10px;
    }}

    @page {{
      size: A4 portrait;
      margin: 10mm;
    }}

    * {{
      box-sizing: border-box;
    }}

    body {{
      margin: 0;
      padding: 16px 12px 32px;
      background: var(--bg);
      color: var(--ink);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", Meiryo, Helvetica, Arial, sans-serif;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }}

    .sheet {{
      max-width: 760px;
      margin: 0 auto;
    }}

    .top-nav {{
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
    }}

    .top-nav a {{
      font-size: 0.875rem;
      color: var(--accent);
      text-decoration: none;
    }}

    .top-nav a:hover {{
      text-decoration: underline;
    }}

    .page-header {{
      margin-bottom: 14px;
    }}

    h1 {{
      margin: 0 0 4px;
      font-size: 1.4rem;
      font-weight: 700;
      letter-spacing: -0.02em;
    }}

    .subtitle {{
      margin: 0;
      font-size: 0.875rem;
      color: var(--ink-muted);
    }}

    .setup-box {{
      margin: 0 0 16px;
      padding: 10px 12px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      font-size: 0.85rem;
      color: var(--ink);
    }}

    h2 {{
      margin: 0 0 8px;
      font-size: 0.8rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--ink-muted);
    }}

    .table-card {{
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      overflow: hidden;
      margin-bottom: 18px;
    }}

    table {{
      width: 100%;
      border-collapse: collapse;
      font-size: 0.85rem;
    }}

    th, td {{
      padding: 7px 10px;
      text-align: left;
      border-bottom: 1px solid var(--border);
      vertical-align: top;
    }}

    tr:last-child td {{
      border-bottom: none;
    }}

    th {{
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--ink-muted);
      background: #fafbfc;
    }}

    .col-slide {{
      font-weight: 600;
      white-space: nowrap;
    }}

    .col-pull {{
      font-weight: 600;
      color: var(--accent);
      white-space: nowrap;
    }}

    .col-note {{
      color: var(--ink-muted);
    }}

    .legend-line {{
      margin: 0 0 10px;
      font-size: 0.8rem;
      color: var(--ink-muted);
    }}

    .steps {{
      display: flex;
      flex-direction: column;
      gap: 12px;
    }}

    .step-card {{
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      padding: 12px 14px 10px;
    }}

    .step-head {{
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 4px;
    }}

    .step-num {{
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--accent);
      white-space: nowrap;
    }}

    h3 {{
      margin: 0;
      font-size: 0.98rem;
      font-weight: 600;
    }}

    .step-desc {{
      margin: 0 0 8px;
      font-size: 0.84rem;
      color: var(--ink-muted);
    }}

    .staff-wrap {{
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      padding-bottom: 2px;
    }}

    .daily-box {{
      margin-top: 14px;
      font-size: 0.82rem;
      color: var(--ink-muted);
    }}

    @media (max-width: 520px) {{
      .col-slide, .col-pull {{
        white-space: normal;
      }}
      th, td {{
        padding: 6px 8px;
        font-size: 0.8rem;
      }}
    }}

    @media print {{
      body {{
        background: #ffffff;
        padding: 0;
        font-size: 9pt;
        line-height: 1.3;
      }}

      .top-nav {{
        display: none;
      }}

      .sheet {{
        max-width: none;
      }}

      .page-header {{
        margin-bottom: 6px;
      }}

      h1 {{
        font-size: 13pt;
      }}

      .subtitle {{
        font-size: 8.5pt;
      }}

      .setup-box {{
        padding: 5px 8px;
        margin-bottom: 8px;
        font-size: 8pt;
        box-shadow: none;
      }}

      h2 {{
        font-size: 7.5pt;
        margin-bottom: 4px;
      }}

      .table-card {{
        box-shadow: none;
        margin-bottom: 10px;
        border-radius: 4px;
      }}

      th, td {{
        padding: 3px 6px;
        font-size: 8pt;
      }}

      .legend-line {{
        font-size: 7.5pt;
        margin-bottom: 5px;
      }}

      .steps {{
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }}

      .step-card {{
        box-shadow: none;
        border-radius: 4px;
        padding: 6px 8px 4px;
        break-inside: avoid;
      }}

      .step-card:nth-child(3),
      .step-card:nth-child(4) {{
        grid-column: 1 / -1;
      }}

      h3 {{
        font-size: 9pt;
      }}

      .step-desc {{
        font-size: 7.5pt;
        margin-bottom: 4px;
      }}

      .daily-box {{
        margin-top: 8px;
        font-size: 7.5pt;
      }}
    }}
  </style>
</head>
<body>
  <main class="sheet">
    <nav class="top-nav">
      <a href="../index.html">&larr; {html_lib.escape(ui['back_label'])}</a>
      <a href="./{html_lib.escape(guide['alt_filename'])}">{html_lib.escape(ui['alt_lang_label'])}</a>
    </nav>

    <header class="page-header">
      <h1>{html_lib.escape(guide['heading'])}</h1>
      <p class="subtitle">{html_lib.escape(guide['subtitle'])}</p>
    </header>

    <p class="setup-box">{html_lib.escape(guide['setup_note'])}</p>

    <section aria-labelledby="slides-heading">
      <h2 id="slides-heading">{html_lib.escape(ui['slides_heading'])}</h2>
      <div class="table-card">
        <table>
          <thead>
            <tr>
              <th>{html_lib.escape(ui['th_slide'])}</th>
              <th>{html_lib.escape(ui['th_pull'])}</th>
              <th>{html_lib.escape(ui['th_note'])}</th>
            </tr>
          </thead>
          <tbody>
            {slide_rows}
          </tbody>
        </table>
      </div>
    </section>

    <section aria-labelledby="steps-heading">
      <h2 id="steps-heading">{html_lib.escape(ui['steps_heading'])}</h2>
      <p class="legend-line">{ui['legend_html']}</p>
      <div class="steps">
        {''.join(step_cards)}
      </div>
    </section>

    <p class="daily-box">{html_lib.escape(guide['daily_note'])}</p>
  </main>
</body>
</html>
"""


def main():
    bravura_uri = extract_bravura_data_uri()
    vexflow_path = REPO_DIR / "vendor" / "vexflow.js"

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.set_content("<!DOCTYPE html><html><body></body></html>")
        page.add_script_tag(path=str(vexflow_path))
        page.evaluate("() => document.fonts.ready")

        svgs = page.evaluate(VEXFLOW_STEP_RENDER_JS, {"stepNotesList": SHARED_STEP_NOTES})

        for guide in GUIDES:
            out_path = OUT_DIR / guide["filename"]
            html = build_html(guide, svgs, bravura_uri)
            out_path.write_text(html, encoding="utf-8")
            print(f"Wrote {out_path} ({len(html):,} bytes)")

        browser.close()


if __name__ == "__main__":
    main()
