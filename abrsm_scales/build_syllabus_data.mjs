#!/usr/bin/env node
/**
 * Build structured ABRSM Horn (from 2023) Grades 1-8 technical requirements
 * with exact written-in-F note sequences, modern bass/treble clef assignments,
 * German sounding (concert) pitch/key labels (Pattern A: F-Dur, d-Moll, etc.),
 * and preferred double-horn (B/F) fingerings reused from data/music.js.
 *
 * Outputs JSON to stdout for abrsm_scales/generate_scales.py.
 */

import * as m from '../data/music.js';

// Extended fingerings matching fingering_charts/generate_charts.py
const LOW_EXT_FINGERINGS = {
  29: { B: ['13'], F: ['0'] },
  30: { B: ['23'], F: [] },
  31: { B: ['12'], F: [] },
  32: { B: ['1'],  F: [] },
  33: { B: ['2'],  F: [] },
};

const HIGH_EXT_FINGERINGS = {
  78: { B: ['12', '23'], F: ['12', '2'] },
  79: { B: ['1', '12'],  F: ['1', '0'] },
  80: { B: ['2', '1'],   F: ['2'] },
  81: { B: ['0', '2'],   F: ['0'] },
};

function getFingerings(concertMidi) {
  if (LOW_EXT_FINGERINGS[concertMidi]) return LOW_EXT_FINGERINGS[concertMidi];
  if (HIGH_EXT_FINGERINGS[concertMidi]) return HIGH_EXT_FINGERINGS[concertMidi];
  return m.getFingeringsForMidi(concertMidi);
}

// Bb-dominant school preferred side(s) matching fingering_charts/generate_charts.py
function getPreferredSides(concertMidi) {
  if (concertMidi <= 29) return ['F'];
  if (concertMidi <= 34) return ['B'];
  if (concertMidi <= 41) return ['F'];
  if (concertMidi <= 44) return ['B'];
  if (concertMidi <= 46) return ['B', 'F'];
  if (concertMidi <= 48) return ['F'];
  if (concertMidi <= 58) return ['B'];
  if (concertMidi <= 60) return ['F'];
  return ['B'];
}

function getPrimaryFingering(writtenMidi) {
  const concertMidi = writtenMidi - 7; // Horn in F sounds a P5 lower
  const fings = getFingerings(concertMidi);
  const pref = getPreferredSides(concertMidi);
  for (const side of pref) {
    if (fings[side] && fings[side].length > 0) {
      return { side, valve: fings[side][0], label: `${side}${fings[side][0]}` };
    }
  }
  for (const side of ['B', 'F']) {
    if (fings[side] && fings[side].length > 0) {
      return { side, valve: fings[side][0], label: `${side}${fings[side][0]}` };
    }
  }
  return { side: '', valve: '', label: '' };
}

// ---------- Pitch & Spelling Helpers ----------

const LETTER_ORDER = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACC_OFFSET = { bb: -2, b: -1, '': 0, '#': 1, '##': 2 };
const OFFSET_TO_ACC = { '-2': 'bb', '-1': 'b', '0': '', '1': '#', '2': '##' };

function parsePitchName(str) {
  const match = /^([A-G])(bb|b|##|#)?$/.exec(str);
  if (!match) throw new Error(`Invalid pitch name: ${str}`);
  return { letter: match[1], acc: match[2] || '' };
}

function pitchToMidi(letter, acc, octave) {
  return (octave + 1) * 12 + LETTER_SEMI[letter] + ACC_OFFSET[acc];
}

function spellAtLetter(letter, targetMidi) {
  const baseSemi = LETTER_SEMI[letter];
  let best = null;
  for (let oct = 0; oct <= 8; oct++) {
    const natMidi = (oct + 1) * 12 + baseSemi;
    const diff = targetMidi - natMidi;
    if (diff >= -2 && diff <= 2) {
      if (!best || Math.abs(diff) < Math.abs(best.diff)) {
        best = { letter, acc: OFFSET_TO_ACC[String(diff)], octave: oct, midi: targetMidi, diff };
      }
    }
  }
  if (!best) throw new Error(`Cannot spell midi ${targetMidi} as letter ${letter}`);
  return { letter: best.letter, acc: best.acc, octave: best.octave, midi: best.midi };
}

function makeNote(letter, acc, octave) {
  return {
    letter,
    acc,
    octave,
    midi: pitchToMidi(letter, acc, octave),
  };
}

// Key signature accidental map (letter -> '#' | 'b')
const KEY_SIG_MAP = {
  C: {},
  G: { F: '#' },
  D: { F: '#', C: '#' },
  A: { F: '#', C: '#', G: '#' },
  E: { F: '#', C: '#', G: '#', D: '#' },
  B: { F: '#', C: '#', G: '#', D: '#', A: '#' },
  'F#': { F: '#', C: '#', G: '#', D: '#', A: '#', E: '#' },
  'C#': { F: '#', C: '#', G: '#', D: '#', A: '#', E: '#', B: '#' },
  F: { B: 'b' },
  Bb: { B: 'b', E: 'b' },
  Eb: { B: 'b', E: 'b', A: 'b' },
  Ab: { B: 'b', E: 'b', A: 'b', D: 'b' },
  Db: { B: 'b', E: 'b', A: 'b', D: 'b', G: 'b' },
  Gb: { B: 'b', E: 'b', A: 'b', D: 'b', G: 'b', C: 'b' },
  Am: {},
  Em: { F: '#' },
  Bm: { F: '#', C: '#' },
  'F#m': { F: '#', C: '#', G: '#' },
  'C#m': { F: '#', C: '#', G: '#', D: '#' },
  'G#m': { F: '#', C: '#', G: '#', D: '#', A: '#' },
  'D#m': { F: '#', C: '#', G: '#', D: '#', A: '#', E: '#' },
  Dm: { B: 'b' },
  Gm: { B: 'b', E: 'b' },
  Cm: { B: 'b', E: 'b', A: 'b' },
  Fm: { B: 'b', E: 'b', A: 'b', D: 'b' },
  Bbm: { B: 'b', E: 'b', A: 'b', D: 'b', G: 'b' },
  Ebm: { B: 'b', E: 'b', A: 'b', D: 'b', G: 'b', C: 'b' },
};

// Map written key (Horn in F) -> German sounding (concert) key (P5 lower)
const WRITTEN_TO_SOUNDING_MAJOR = {
  C: 'F-Dur',
  G: 'C-Dur',
  D: 'G-Dur',
  A: 'D-Dur',
  E: 'A-Dur',
  B: 'E-Dur',
  'F#': 'H-Dur',
  Db: 'Ges-Dur',
  Ab: 'Des-Dur',
  Eb: 'As-Dur',
  Bb: 'Es-Dur',
  F: 'B-Dur',
};

const WRITTEN_TO_SOUNDING_MINOR = {
  A: 'd-Moll',
  E: 'a-Moll',
  B: 'e-Moll',
  'F#': 'h-Moll',
  'C#': 'fis-Moll',
  'G#': 'cis-Moll',
  Eb: 'as-Moll',
  Bb: 'es-Moll',
  F: 'b-Moll',
  C: 'f-Moll',
  G: 'c-Moll',
  D: 'g-Moll',
};

// Written pitch name -> German sounding pitch name (P5 lower)
const WRITTEN_TO_SOUNDING_PITCH = {
  C: 'F',
  'C#': 'Fis',
  Db: 'Ges',
  D: 'G',
  'D#': 'Gis',
  Eb: 'As',
  E: 'A',
  F: 'B',
  'F#': 'H',
  Gb: 'Ces',
  G: 'C',
  'G#': 'Cis',
  Ab: 'Des',
  A: 'D',
  Bb: 'Es',
  B: 'E',
};

function prettyWrittenPitch(p) {
  return p.replace(/#/g, '♯').replace(/b/g, '♭');
}

// ---------- Scale & Pattern Generators ----------

function buildDiatonicScaleDegree(tonicName, startOctave, intervals, degreeIndex) {
  const { letter: tonicLetter, acc: tonicAcc } = parsePitchName(tonicName);
  const tonicMidi = pitchToMidi(tonicLetter, tonicAcc, startOctave);
  const tonicLetterIdx = LETTER_ORDER.indexOf(tonicLetter);
  const octShift = Math.floor(degreeIndex / 7);
  const degInOct = ((degreeIndex % 7) + 7) % 7;
  const targetMidi = tonicMidi + octShift * 12 + intervals[degInOct];
  const letter = LETTER_ORDER[(tonicLetterIdx + degInOct) % 7];
  return spellAtLetter(letter, targetMidi);
}

const MAJOR_INTERVALS = [0, 2, 4, 5, 7, 9, 11];
const HARM_MINOR_INTERVALS = [0, 2, 3, 5, 7, 8, 11];
const MEL_MINOR_ASC = [0, 2, 3, 5, 7, 9, 11];
const MEL_MINOR_DESC = [0, 2, 3, 5, 7, 8, 10];

function buildScaleNotes(tonic, mode, rangeType, startOctave) {
  const ascIntervals =
    mode === 'major'
      ? MAJOR_INTERVALS
      : mode === 'harmonic_minor'
      ? HARM_MINOR_INTERVALS
      : MEL_MINOR_ASC;
  const descIntervals =
    mode === 'major'
      ? MAJOR_INTERVALS
      : mode === 'harmonic_minor'
      ? HARM_MINOR_INTERVALS
      : MEL_MINOR_DESC;

  let topDegree;
  if (rangeType === '1oct') topDegree = 7;
  else if (rangeType === '12th') topDegree = 11;
  else if (rangeType === '2oct') topDegree = 14;
  else if (rangeType === '3oct') topDegree = 21;
  else if (rangeType === '1oct_dom') topDegree = 7;
  else throw new Error(`Unknown rangeType: ${rangeType}`);

  const notes = [];
  // Ascend 0 .. topDegree
  for (let d = 0; d <= topDegree; d++) {
    notes.push(buildDiatonicScaleDegree(tonic, startOctave, ascIntervals, d));
  }
  // Descend topDegree-1 .. 0
  for (let d = topDegree - 1; d >= 0; d--) {
    notes.push(buildDiatonicScaleDegree(tonic, startOctave, descIntervals, d));
  }
  // If 1 oct and down to dominant: descend -1 .. -3 (dominant), then ascend -2 .. 0
  if (rangeType === '1oct_dom') {
    for (let d = -1; d >= -3; d--) {
      notes.push(buildDiatonicScaleDegree(tonic, startOctave, descIntervals, d));
    }
    for (let d = -2; d <= 0; d++) {
      notes.push(buildDiatonicScaleDegree(tonic, startOctave, ascIntervals, d));
    }
  }
  return notes;
}

function buildArpeggioNotes(tonic, mode, rangeType, startOctave) {
  const intervals = mode === 'major' ? MAJOR_INTERVALS : HARM_MINOR_INTERVALS;
  const chordDegs = [0, 2, 4]; // 1, 3, 5

  let ascDegs = [];
  if (rangeType === '1oct' || rangeType === '1oct_dom') {
    ascDegs = [0, 2, 4, 7];
  } else if (rangeType === '12th') {
    ascDegs = [0, 2, 4, 7, 9, 11];
  } else if (rangeType === '2oct') {
    ascDegs = [0, 2, 4, 7, 9, 11, 14];
  } else if (rangeType === '3oct') {
    ascDegs = [0, 2, 4, 7, 9, 11, 14, 16, 18, 21];
  } else {
    throw new Error(`Unknown arpeggio rangeType: ${rangeType}`);
  }

  const seqDegs = [...ascDegs, ...ascDegs.slice(0, -1).reverse()];
  if (rangeType === '1oct_dom') {
    seqDegs.push(-3, 0);
  }
  return seqDegs.map((d) => buildDiatonicScaleDegree(tonic, startOctave, intervals, d));
}

function buildScaleInThirdsNotes(tonic, octaves, startOctave) {
  const topDeg = octaves * 7;
  const degs = [];
  // Ascending: (0,2), (1,3), ..., (topDeg-1, topDeg+1), topDeg
  // Matches ABRSM p.19 example: F-A-G-Bb ... D-F-E-G-F-D-E-C ... Bb-G-A-F-G-E-F
  for (let d = 0; d < topDeg; d++) {
    degs.push(d, d + 2);
  }
  // Descending from topDeg: (topDeg, topDeg-2), (topDeg-1, topDeg-3), ..., (2, 0), (1, -1), 0
  for (let d = topDeg; d >= 1; d--) {
    degs.push(d, d - 2);
  }
  degs.push(0);
  return degs.map((d) => buildDiatonicScaleDegree(tonic, startOctave, MAJOR_INTERVALS, d));
}

function buildChromaticNotes(startPitch, octaves, startOctave) {
  const { letter, acc } = parsePitchName(startPitch);
  const startMidi = pitchToMidi(letter, acc, startOctave);
  const totalSemis = octaves * 12;

  // Standard chromatic spelling: sharps ascending, flats descending (with start/end matching startPitch)
  const ASC_SPELL = [
    ['C', ''], ['C', '#'], ['D', ''], ['D', '#'], ['E', ''], ['F', ''],
    ['F', '#'], ['G', ''], ['G', '#'], ['A', ''], ['A', '#'], ['B', ''],
  ];
  const DESC_SPELL = [
    ['C', ''], ['D', 'b'], ['D', ''], ['E', 'b'], ['E', ''], ['F', ''],
    ['G', 'b'], ['G', ''], ['A', 'b'], ['A', ''], ['B', 'b'], ['B', ''],
  ];

  const notes = [];
  for (let s = 0; s <= totalSemis; s++) {
    const midi = startMidi + s;
    if (s % 12 === 0) {
      notes.push(makeNote(letter, acc, startOctave + Math.floor(s / 12)));
    } else {
      const pc = ((midi % 12) + 12) % 12;
      const [l, a] = ASC_SPELL[pc];
      notes.push(spellAtLetter(l, midi));
    }
  }
  for (let s = totalSemis - 1; s >= 0; s--) {
    const midi = startMidi + s;
    if (s % 12 === 0) {
      notes.push(makeNote(letter, acc, startOctave + Math.floor(s / 12)));
    } else {
      const pc = ((midi % 12) + 12) % 12;
      const [l, a] = DESC_SPELL[pc];
      notes.push(spellAtLetter(l, midi));
    }
  }
  return notes;
}

function buildWholeToneNotes(startPitch, octaves, startOctave) {
  // Clean 6-note spellings per octave (avoiding double sharps/flats)
  const WT_SPELL = {
    F:  [['F',''], ['G',''], ['A',''], ['B',''], ['C','#'], ['D','#']],
    D:  [['D',''], ['E',''], ['F','#'], ['G','#'], ['A','#'], ['C','']],
    Eb: [['E','b'], ['F',''], ['G',''], ['A',''], ['B',''], ['C','#']],
    E:  [['E',''], ['F','#'], ['G','#'], ['A','#'], ['C',''], ['D','']],
    Ab: [['A','b'], ['B','b'], ['C',''], ['D',''], ['E',''], ['F','#']],
    C:  [['C',''], ['D',''], ['E',''], ['F','#'], ['G','#'], ['A','#']],
    Bb: [['B','b'], ['C',''], ['D',''], ['E',''], ['F','#'], ['G','#']],
  };
  const pattern = WT_SPELL[startPitch];
  if (!pattern) throw new Error(`No whole-tone spelling for ${startPitch}`);
  const { letter: startL, acc: startA } = parsePitchName(startPitch);
  const startMidi = pitchToMidi(startL, startA, startOctave);

  const asc = [];
  const totalSteps = octaves * 6;
  for (let i = 0; i <= totalSteps; i++) {
    const midi = startMidi + i * 2;
    const [l] = pattern[i % 6];
    asc.push(spellAtLetter(l, midi));
  }
  return [...asc, ...asc.slice(0, -1).reverse()];
}

function buildDominant7thNotes(tonicKey, octaves, startOctave) {
  // Dominant 7th in the key of tonicKey, starting on dominant (degree 4 of major scale)
  // Pattern from ABRSM p.19: 5 - 7 - 2 - 4 - 5 (- 7 - 2 - 4 - 5) - 4 - 2 - 7 (- 5 - 4 - 2 - 7) - 1 (resolving on tonic)
  // Note: startOctave is the octave of the STARTING DOMINANT note!
  const { letter: tonicL, acc: tonicA } = parsePitchName(tonicKey);
  // Find tonic octave such that dominant (degree 4) lands in startOctave
  let tonicOct = startOctave;
  const domIfSameOct = buildDiatonicScaleDegree(tonicKey, tonicOct, MAJOR_INTERVALS, 4);
  if (domIfSameOct.octave > startOctave) tonicOct -= 1;
  else if (domIfSameOct.octave < startOctave) tonicOct += 1;

  const domDegs = [];
  for (let o = 0; o < octaves; o++) {
    const base = o * 7;
    domDegs.push(base + 4, base + 6, base + 8, base + 10);
  }
  domDegs.push(octaves * 7 + 4);

  // Descend back to leading tone (degree 6), then resolve to tonic (degree 7)!
  const descDegs = domDegs.slice(1, -1).reverse(); // stops at degree 6 (leading tone)
  const seqDegs = [...domDegs, ...descDegs, 7];
  return seqDegs.map((d) => buildDiatonicScaleDegree(tonicKey, tonicOct, MAJOR_INTERVALS, d));
}

function buildDiminished7thNotes(startPitch, octaves, startOctave) {
  // Clean dim7 spellings (minor 3rds)
  const DIM7_SPELL = {
    G:  [['G',''], ['B','b'], ['D','b'], ['E','']],
    'F#': [['F','#'], ['A',''], ['C',''], ['E','b']],
    B:  [['B',''], ['D',''], ['F',''], ['A','b']],
    Eb: [['E','b'], ['G','b'], ['A',''], ['C','']],
    F:  [['F',''], ['A','b'], ['B',''], ['D','']],
    A:  [['A',''], ['C',''], ['E','b'], ['G','b']],
    Bb: [['B','b'], ['D','b'], ['E',''], ['G','']],
  };
  const pattern = DIM7_SPELL[startPitch];
  if (!pattern) throw new Error(`No dim7 spelling for ${startPitch}`);
  const { letter: startL, acc: startA } = parsePitchName(startPitch);
  const startMidi = pitchToMidi(startL, startA, startOctave);

  const asc = [];
  const totalSteps = octaves * 4;
  for (let i = 0; i <= totalSteps; i++) {
    const midi = startMidi + i * 3;
    const [l] = pattern[i % 4];
    asc.push(spellAtLetter(l, midi));
  }
  return [...asc, ...asc.slice(0, -1).reverse()];
}

function buildExtendedRangeScale(key, mode) {
  // Exact patterns from ABRSM Horn Syllabus p. 20 (PDF p. 21)
  if (key === 'G' && mode === 'major') {
    // G3 up to B4 (deg 0..9), down to B2 (deg 8..-5), up to G3 (deg -4..0)
    const degs = [];
    for (let d = 0; d <= 9; d++) degs.push(d);
    for (let d = 8; d >= -5; d--) degs.push(d);
    for (let d = -4; d <= 0; d++) degs.push(d);
    return degs.map((d) => buildDiatonicScaleDegree('G', 3, MAJOR_INTERVALS, d));
  }
  if (key === 'E' && mode === 'major') {
    // E3 up to G#5 (deg 0..16), down to B2 (deg 15..-3), up to E3 (deg -2..0)
    const degs = [];
    for (let d = 0; d <= 16; d++) degs.push(d);
    for (let d = 15; d >= -3; d--) degs.push(d);
    for (let d = -2; d <= 0; d++) degs.push(d);
    return degs.map((d) => buildDiatonicScaleDegree('E', 3, MAJOR_INTERVALS, d));
  }
  if (key === 'D' && mode === 'harmonic_minor') {
    // D3 up to D5 (deg 0..14), down to A2 (deg 13..-3), up to D3 (deg -2..0)
    const degs = [];
    for (let d = 0; d <= 14; d++) degs.push(d);
    for (let d = 13; d >= -3; d--) degs.push(d);
    for (let d = -2; d <= 0; d++) degs.push(d);
    return degs.map((d) => buildDiatonicScaleDegree('D', 3, HARM_MINOR_INTERVALS, d));
  }
  throw new Error(`Unknown extended-range scale: ${key} ${mode}`);
}

function buildExtendedRangeArpeggio(key, mode) {
  // Exact patterns from ABRSM Horn Syllabus p. 20 (PDF p. 21)
  if (key === 'G' && mode === 'major') {
    // 13 notes: G3 B3 D4 G4 | B4 G4 D4 B3 | (bass) G3 D3 B2 D3 | G3
    const degs = [0, 2, 4, 7, 9, 7, 4, 2, 0, -3, -5, -3, 0];
    return degs.map((d) => buildDiatonicScaleDegree('G', 3, MAJOR_INTERVALS, d));
  }
  if (key === 'E' && mode === 'major') {
    // 17 notes: E3 G#3 B3 E4 | G#4 B4 E5 G#5 | E5 B4 G#4 E4 | B3 G#3 E3 B2 | E3
    const degs = [0, 2, 4, 7, 9, 11, 14, 16, 14, 11, 9, 7, 4, 2, 0, -3, 0];
    return degs.map((d) => buildDiatonicScaleDegree('E', 3, MAJOR_INTERVALS, d));
  }
  if (key === 'D' && mode === 'minor') {
    // 15 notes: (bass) D3 F3 A3 D4 | (treble) F4 A4 D5 A4 | F4 D4 A3 F3 | (bass) D3 A2 D3
    const degs = [0, 2, 4, 7, 9, 11, 14, 11, 9, 7, 4, 2, 0, -3, 0];
    return degs.map((d) => buildDiatonicScaleDegree('D', 3, HARM_MINOR_INTERVALS, d));
  }
  throw new Error(`Unknown extended-range arpeggio: ${key} ${mode}`);
}

// ---------- Clef Assignment & Accidental Annotation ----------

function assignClefs(notes, forceTreble = false) {
  const minMidi = Math.min(...notes.map((n) => n.midi));
  // ABRSM Horn convention (syllabus p. 20): E3 (midi 52) and above stay in treble clef;
  // notes reaching D#3/Eb3 (midi 51) or below use modern bass clef with clean transitions.
  if (forceTreble || minMidi >= 52) {
    return notes.map((n) => ({ ...n, clef: 'treble' }));
  }

  let currentClef = notes[0].midi <= 51 ? 'bass' : 'treble'; // E3 (52)+ starts in treble (ABRSM p. 20)
  return notes.map((n, idx) => {
    if (currentClef === 'bass') {
      // Switch to treble when ascending past D4 (midi 62) -> at E4/F4 (midi >= 64)
      if (n.midi >= 64) {
        currentClef = 'treble';
      }
    } else {
      // Switch to bass when descending toward notes below E3 (midi <= 51)
      if (n.midi <= 55) {
        const futureMin = Math.min(...notes.slice(idx, idx + 8).map((x) => x.midi));
        if (futureMin <= 51) {
          currentClef = 'bass';
        }
      }
    }
    return { ...n, clef: currentClef };
  });
}

function annotateNotesForRendering(rawNotes, keySigName, rhythmType, forceTreble = false) {
  const withClefs = assignClefs(rawNotes, forceTreble);
  const keySigAccs = KEY_SIG_MAP[keySigName] || {};

  // Track active accidentals per (letter, octave) across the score
  // Resetting at each visual line break happens in the renderer, so we pass both
  // the raw note accidental AND keySigName to the renderer, or compute per-note display accs.
  // Actually, computing display accidentals per line in the renderer ensures courtesy/re-stated
  // accidentals on wrapped lines are 100% accurate! We still include all pitch + fingering data here.
  return withClefs.map((n, idx) => {
    const isLast = idx === withClefs.length - 1;
    let duration = '8';
    if (isLast) {
      duration = rhythmType === 'triplet' ? 'qd' : 'q';
    }
    const fing = getPrimaryFingering(n.midi);
    return {
      letter: n.letter,
      acc: n.acc,
      octave: n.octave,
      midi: n.midi,
      vexKey: `${n.letter.toLowerCase()}${n.acc}/${n.octave}`,
      clef: n.clef,
      duration,
      fingering: fing.label,
      side: fing.side,
    };
  });
}

// ---------- ABRSM Guide Tempos ("All other brass", syllabus p. 17) ----------

const TEMPOS = {
  scales: {
    1: '♩ = 50', 2: '♩ = 56', 3: '♩ = 63', 4: '♩ = 72',
    5: '♩ = 80', 6: '♩ = 104', 7: '♩ = 112', 8: '♩ = 126',
  },
  arpeggios: {
    1: '♪ = 66', 2: '♪ = 72', 3: '♪ = 84', 4: '♪ = 92',
    5: '♪ = 108', 6: '♩. = 40', 7: '♩. = 44', 8: '♩. = 48',
  },
  sevenths_ext_arp: {
    4: '♩ = 46', 5: '♩ = 54', 6: '♩ = 60', 7: '♩ = 66', 8: '♩ = 72',
  },
  thirds: {
    6: '♩ = 88', 7: '♩ = 100', 8: '♩ = 120',
  },
};

function articulationForGrades(grades) {
  const maxG = Math.max(...grades);
  const minG = Math.min(...grades);
  if (minG >= 7) return 'legato-tongued / staccato / slurred';
  if (maxG <= 6) return 'tongued / slurred';
  return 'tongued / slurred (G7-8: legato-tongued / staccato / slurred)';
}

function gradeBadgeText(grades) {
  if (grades.length === 1) return `Grade ${grades[0]}`;
  return `First: Grade ${grades[0]} (also G${grades.slice(1).join(', G')})`;
}

// ---------- Deduplication Helper ----------

function deduplicateEntries(entries) {
  const seen = new Map();
  const result = [];
  for (const e of entries) {
    if (seen.has(e.dedupId)) {
      const existing = seen.get(e.dedupId);
      if (!existing.grades.includes(e.grade)) {
        existing.grades.push(e.grade);
      }
      if (e.minorNote && !existing.minorNotes.includes(e.minorNote)) {
        existing.minorNotes.push(e.minorNote);
      }
    } else {
      const item = {
        ...e,
        grades: [e.grade],
        minorNotes: e.minorNote ? [e.minorNote] : [],
      };
      seen.set(e.dedupId, item);
      result.push(item);
    }
  }
  return result;
}

// ---------- 1. SCALES (Major & Minor, Grades 1-8) ----------

const RAW_SCALES = [
  // Grade 1
  { grade: 1, key: 'C',  mode: 'major', range: '1oct', startOct: 4, rangeLabel: '1 oct. (starting an octave above lowest tonic)' },
  { grade: 1, key: 'A',  mode: 'minor', range: '1oct', startOct: 3, rangeLabel: '1 oct. (starting an octave above lowest tonic)' },
  // Grade 2
  { grade: 2, key: 'Bb', mode: 'major', range: '1oct', startOct: 3, rangeLabel: '1 oct. (starting an octave above lowest tonic)' },
  { grade: 2, key: 'D',  mode: 'major', range: '1oct', startOct: 4, rangeLabel: '1 oct. (starting an octave above lowest tonic)' },
  { grade: 2, key: 'A',  mode: 'minor', range: '1oct', startOct: 3, rangeLabel: '1 oct. (starting an octave above lowest tonic)' },
  { grade: 2, key: 'D',  mode: 'minor', range: '1oct', startOct: 4, rangeLabel: '1 oct. (starting an octave above lowest tonic)' },
  // Grade 3
  { grade: 3, key: 'Eb', mode: 'major', range: '1oct', startOct: 4, rangeLabel: '1 oct. (starting an octave above lowest tonic)' },
  { grade: 3, key: 'G',  mode: 'major', range: '12th', startOct: 3, rangeLabel: 'a 12th (starting below the stave)' },
  { grade: 3, key: 'C',  mode: 'minor', range: '1oct', startOct: 4, rangeLabel: '1 oct. (starting an octave above lowest tonic)' },
  { grade: 3, key: 'G',  mode: 'minor', range: '12th', startOct: 3, rangeLabel: 'a 12th (starting below the stave)' },
  // Grade 4
  { grade: 4, key: 'Bb', mode: 'major', range: '12th', startOct: 3, rangeLabel: 'a 12th' },
  { grade: 4, key: 'Eb', mode: 'major', range: '1oct_dom', startOct: 4, rangeLabel: '1 oct. & down to dominant' },
  { grade: 4, key: 'E',  mode: 'major', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 4, key: 'F',  mode: 'major', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 4, key: 'A',  mode: 'minor', range: '12th', startOct: 3, rangeLabel: 'a 12th' },
  { grade: 4, key: 'B',  mode: 'minor', range: '12th', startOct: 3, rangeLabel: 'a 12th' },
  { grade: 4, key: 'F',  mode: 'minor', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  // Grade 5
  { grade: 5, key: 'A',  mode: 'major', range: '12th', startOct: 3, rangeLabel: 'a 12th' },
  { grade: 5, key: 'B',  mode: 'major', range: '12th', startOct: 3, rangeLabel: 'a 12th' },
  { grade: 5, key: 'D',  mode: 'major', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 5, key: 'G',  mode: 'major', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 5, key: 'C',  mode: 'minor', range: '12th', startOct: 4, rangeLabel: 'a 12th' },
  { grade: 5, key: 'A',  mode: 'minor', range: '1oct_dom', startOct: 3, rangeLabel: '1 oct. & down to dominant' },
  { grade: 5, key: 'D',  mode: 'minor', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 5, key: 'F#', mode: 'minor', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  // Grade 6
  { grade: 6, key: 'Db', mode: 'major', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, key: 'C#', mode: 'minor', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, key: 'E',  mode: 'major', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, key: 'E',  mode: 'minor', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, key: 'F#', mode: 'major', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, key: 'F#', mode: 'minor', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, key: 'Ab', mode: 'major', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, key: 'G#', mode: 'minor', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  // Grade 7
  { grade: 7, key: 'B',  mode: 'major', range: '2oct', startOct: 2, rangeLabel: '2 oct.' },
  { grade: 7, key: 'B',  mode: 'minor', range: '2oct', startOct: 2, rangeLabel: '2 oct.' },
  { grade: 7, key: 'D',  mode: 'major', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 7, key: 'D',  mode: 'minor', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 7, key: 'Eb', mode: 'major', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 7, key: 'Eb', mode: 'minor', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 7, key: 'Bb', mode: 'major', range: '2oct', startOct: 2, rangeLabel: '2 oct. (lower octave)' },
  { grade: 7, key: 'Bb', mode: 'major', range: '2oct', startOct: 3, rangeLabel: '2 oct. (upper octave)' },
  { grade: 7, key: 'Bb', mode: 'minor', range: '2oct', startOct: 2, rangeLabel: '2 oct. (lower octave)' },
  { grade: 7, key: 'Bb', mode: 'minor', range: '2oct', startOct: 3, rangeLabel: '2 oct. (upper octave)' },
  // Grade 8
  { grade: 8, key: 'C',  mode: 'major', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 8, key: 'C',  mode: 'minor', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 8, key: 'F',  mode: 'major', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 8, key: 'F',  mode: 'minor', range: '2oct', startOct: 3, rangeLabel: '2 oct.' },
  { grade: 8, key: 'A',  mode: 'major', range: '3oct', startOct: 2, rangeLabel: '3 oct.' },
  { grade: 8, key: 'A',  mode: 'minor', range: '3oct', startOct: 2, rangeLabel: '3 oct.' },
  { grade: 8, key: 'Bb', mode: 'major', range: '3oct', startOct: 2, rangeLabel: '3 oct.' },
  { grade: 8, key: 'Bb', mode: 'minor', range: '3oct', startOct: 2, rangeLabel: '3 oct.' },
].map((e) => ({
  ...e,
  dedupId: `${e.key}_${e.mode}_${e.range}_${e.startOct}`,
}));

const DEDUP_SCALES = deduplicateEntries(RAW_SCALES).flatMap((item) => {
  const keySigName = item.mode === 'major' ? item.key : `${item.key}m`;
  const tempo = TEMPOS.scales[item.grades[0]];
  const articulation = articulationForGrades(item.grades);

  if (item.mode === 'major') {
    const sounding = WRITTEN_TO_SOUNDING_MAJOR[item.key];
    const rawNotes = buildScaleNotes(item.key, 'major', item.range, item.startOct);
    return [{
      id: `scale_${item.dedupId}`,
      soundingLabel: sounding,
      writtenLabel: `written: ${prettyWrittenPitch(item.key)} major`,
      gradeText: gradeBadgeText(item.grades),
      firstGrade: item.grades[0],
      rangeLabel: item.rangeLabel,
      articulation,
      tempo,
      keySig: keySigName,
      rhythmType: 'duple',
      notes: annotateNotesForRendering(rawNotes, keySigName, 'duple'),
    }];
  }

  // Minor: render both harmonic and melodic
  const sounding = WRITTEN_TO_SOUNDING_MINOR[item.key];
  const harmNotes = buildScaleNotes(item.key, 'harmonic_minor', item.range, item.startOct);
  const melNotes = buildScaleNotes(item.key, 'melodic_minor', item.range, item.startOct);

  return [
    {
      id: `scale_${item.dedupId}_harm`,
      soundingLabel: `${sounding} (harmonisch)`,
      writtenLabel: `written: ${prettyWrittenPitch(item.key)} harmonic minor`,
      gradeText: gradeBadgeText(item.grades),
      firstGrade: item.grades[0],
      rangeLabel: item.rangeLabel,
      articulation,
      tempo,
      keySig: keySigName,
      rhythmType: 'duple',
      notes: annotateNotesForRendering(harmNotes, keySigName, 'duple'),
    },
    {
      id: `scale_${item.dedupId}_mel`,
      soundingLabel: `${sounding} (melodisch)`,
      writtenLabel: `written: ${prettyWrittenPitch(item.key)} melodic minor`,
      gradeText: gradeBadgeText(item.grades),
      firstGrade: item.grades[0],
      rangeLabel: item.rangeLabel,
      articulation,
      tempo,
      keySig: keySigName,
      rhythmType: 'duple',
      notes: annotateNotesForRendering(melNotes, keySigName, 'duple'),
    },
  ];
});

// ---------- 2. ARPEGGIOS (Major & Minor, Grades 1-8) ----------

const DEDUP_ARPEGGIOS = deduplicateEntries(RAW_SCALES).map((item) => {
  const keySigName = item.mode === 'major' ? item.key : `${item.key}m`;
  const sounding =
    item.mode === 'major'
      ? WRITTEN_TO_SOUNDING_MAJOR[item.key]
      : WRITTEN_TO_SOUNDING_MINOR[item.key];
  const rawNotes = buildArpeggioNotes(item.key, item.mode, item.range, item.startOct);
  return {
    id: `arp_${item.dedupId}`,
    soundingLabel: sounding,
    writtenLabel: `written: ${prettyWrittenPitch(item.key)} ${item.mode}`,
    gradeText: gradeBadgeText(item.grades),
    firstGrade: item.grades[0],
    rangeLabel: item.rangeLabel,
    articulation: articulationForGrades(item.grades),
    tempo: TEMPOS.arpeggios[item.grades[0]],
    keySig: keySigName,
    rhythmType: 'triplet',
    notes: annotateNotesForRendering(rawNotes, keySigName, 'triplet'),
  };
});

// ---------- 3. CHROMATIC SCALES (Grades 3-8) ----------

const RAW_CHROMATIC = [
  { grade: 3, start: 'C',  oct: 1, startOct: 4, rangeLabel: '1 oct. (starting an octave above lowest tonic)' },
  { grade: 4, start: 'G',  oct: 1, startOct: 3, rangeLabel: '1 oct.' },
  { grade: 5, start: 'F',  oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, start: 'Db', oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, start: 'E',  oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, start: 'Ab', oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 7, start: 'B',  oct: 2, startOct: 2, rangeLabel: '2 oct.' },
  { grade: 7, start: 'Eb', oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 7, start: 'A',  oct: 2, startOct: 2, rangeLabel: '2 oct.' },
  { grade: 8, start: 'C',  oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 8, start: 'A',  oct: 3, startOct: 2, rangeLabel: '3 oct.' },
  { grade: 8, start: 'Bb', oct: 3, startOct: 2, rangeLabel: '3 oct.' },
].map((e) => ({ ...e, dedupId: `chrom_${e.start}_${e.oct}_${e.startOct}` }));

const DEDUP_CHROMATIC = deduplicateEntries(RAW_CHROMATIC).map((item) => {
  const rawNotes = buildChromaticNotes(item.start, item.oct, item.startOct);
  return {
    id: item.dedupId,
    soundingLabel: `Chromatisch ab ${WRITTEN_TO_SOUNDING_PITCH[item.start]}`,
    writtenLabel: `written: starting on ${prettyWrittenPitch(item.start)}`,
    gradeText: gradeBadgeText(item.grades),
    firstGrade: item.grades[0],
    rangeLabel: item.rangeLabel,
    articulation: articulationForGrades(item.grades),
    tempo: TEMPOS.scales[item.grades[0]],
    keySig: 'C',
    rhythmType: 'duple',
    notes: annotateNotesForRendering(rawNotes, 'C', 'duple'),
  };
});

// ---------- 4. WHOLE-TONE SCALES (Grades 5-8) ----------

const RAW_WHOLE_TONE = [
  { grade: 5, start: 'F',  oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, start: 'D',  oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, start: 'Eb', oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 7, start: 'E',  oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 7, start: 'Ab', oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 8, start: 'C',  oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 8, start: 'Bb', oct: 3, startOct: 2, rangeLabel: '3 oct.' },
].map((e) => ({ ...e, dedupId: `wt_${e.start}_${e.oct}_${e.startOct}` }));

const DEDUP_WHOLE_TONE = deduplicateEntries(RAW_WHOLE_TONE).map((item) => {
  const rawNotes = buildWholeToneNotes(item.start, item.oct, item.startOct);
  return {
    id: item.dedupId,
    soundingLabel: `Ganztonleiter ab ${WRITTEN_TO_SOUNDING_PITCH[item.start]}`,
    writtenLabel: `written: starting on ${prettyWrittenPitch(item.start)}`,
    gradeText: gradeBadgeText(item.grades),
    firstGrade: item.grades[0],
    rangeLabel: item.rangeLabel,
    articulation: articulationForGrades(item.grades),
    tempo: TEMPOS.scales[item.grades[0]],
    keySig: 'C',
    rhythmType: 'duple',
    notes: annotateNotesForRendering(rawNotes, 'C', 'duple'),
  };
});

// ---------- 5. SCALES IN THIRDS (Grades 6-8) ----------

const RAW_THIRDS = [
  { grade: 6, key: 'C',  oct: 1, startOct: 4, rangeLabel: '1 oct.' },
  { grade: 7, key: 'F',  oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 8, key: 'Eb', oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 8, key: 'A',  oct: 2, startOct: 2, rangeLabel: '2 oct.' },
].map((e) => ({ ...e, dedupId: `thirds_${e.key}_${e.oct}_${e.startOct}` }));

const DEDUP_THIRDS = deduplicateEntries(RAW_THIRDS).map((item) => {
  const rawNotes = buildScaleInThirdsNotes(item.key, item.oct, item.startOct);
  return {
    id: item.dedupId,
    soundingLabel: `${WRITTEN_TO_SOUNDING_MAJOR[item.key]} (Terzen)`,
    writtenLabel: `written: ${prettyWrittenPitch(item.key)} major in thirds`,
    gradeText: gradeBadgeText(item.grades),
    firstGrade: item.grades[0],
    rangeLabel: item.rangeLabel,
    articulation: articulationForGrades(item.grades),
    tempo: TEMPOS.thirds[item.grades[0]],
    keySig: item.key,
    rhythmType: 'duple',
    notes: annotateNotesForRendering(rawNotes, item.key, 'duple'),
  };
});

// ---------- 6. DOMINANT SEVENTHS (Grades 4-8) ----------

const RAW_DOM7 = [
  { grade: 4, key: 'F',  oct: 1, startOct: 4, rangeLabel: '1 oct.' },
  { grade: 5, key: 'A',  oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 5, key: 'C',  oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, key: 'F#', oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, key: 'B',  oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, key: 'Db', oct: 2, startOct: 2, rangeLabel: '2 oct.' },
  { grade: 7, key: 'E',  oct: 2, startOct: 2, rangeLabel: '2 oct.' },
  { grade: 7, key: 'G',  oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 7, key: 'Ab', oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 7, key: 'Eb', oct: 2, startOct: 3, rangeLabel: '2 oct. (upper two octaves only)' },
  { grade: 8, key: 'F',  oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 8, key: 'Bb', oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 8, key: 'D',  oct: 2, startOct: 2, rangeLabel: '2 oct.' },
  { grade: 8, key: 'Eb', oct: 2, startOct: 2, rangeLabel: '2 oct.' },
].map((e) => ({ ...e, dedupId: `dom7_${e.key}_${e.oct}_${e.startOct}` }));

const DEDUP_DOM7 = deduplicateEntries(RAW_DOM7).map((item) => {
  const rawNotes = buildDominant7thNotes(item.key, item.oct, item.startOct);
  const startWritten = `${rawNotes[0].letter}${rawNotes[0].acc}`;
  return {
    id: item.dedupId,
    soundingLabel: `Dominantseptakkord in ${WRITTEN_TO_SOUNDING_MAJOR[item.key]}`,
    writtenLabel: `written: in the key of ${prettyWrittenPitch(item.key)} (starting on ${prettyWrittenPitch(startWritten)})`,
    gradeText: gradeBadgeText(item.grades),
    firstGrade: item.grades[0],
    rangeLabel: item.rangeLabel,
    articulation: articulationForGrades(item.grades),
    tempo: TEMPOS.sevenths_ext_arp[item.grades[0]],
    keySig: item.key,
    rhythmType: 'duple',
    notes: annotateNotesForRendering(rawNotes, item.key, 'duple'),
  };
});

// ---------- 7. DIMINISHED SEVENTHS (Grades 5-8) ----------

const RAW_DIM7 = [
  { grade: 5, start: 'G',  oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 6, start: 'F#', oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 7, start: 'B',  oct: 2, startOct: 2, rangeLabel: '2 oct.' },
  { grade: 7, start: 'Eb', oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 8, start: 'F',  oct: 2, startOct: 3, rangeLabel: '2 oct.' },
  { grade: 8, start: 'A',  oct: 3, startOct: 2, rangeLabel: '3 oct.' },
  { grade: 8, start: 'Bb', oct: 3, startOct: 2, rangeLabel: '3 oct.' },
].map((e) => ({ ...e, dedupId: `dim7_${e.start}_${e.oct}_${e.startOct}` }));

const DEDUP_DIM7 = deduplicateEntries(RAW_DIM7).map((item) => {
  const rawNotes = buildDiminished7thNotes(item.start, item.oct, item.startOct);
  return {
    id: item.dedupId,
    soundingLabel: `Verminderter Septakkord ab ${WRITTEN_TO_SOUNDING_PITCH[item.start]}`,
    writtenLabel: `written: starting on ${prettyWrittenPitch(item.start)}`,
    gradeText: gradeBadgeText(item.grades),
    firstGrade: item.grades[0],
    rangeLabel: item.rangeLabel,
    articulation: articulationForGrades(item.grades),
    tempo: TEMPOS.sevenths_ext_arp[item.grades[0]],
    keySig: 'C',
    rhythmType: 'duple',
    notes: annotateNotesForRendering(rawNotes, 'C', 'duple'),
  };
});

// ---------- 8. EXTENDED-RANGE SCALES & ARPEGGIOS (Grades 7-8) ----------

const EXTENDED_ITEMS = [
  {
    id: 'ext_scale_G_major',
    soundingLabel: 'C-Dur (Tonleiter, erweiterter Umfang)',
    writtenLabel: 'written: G major extended-range scale',
    gradeText: 'Grade 7',
    firstGrade: 7,
    rangeLabel: 'G3 up to B4, down to B2, up to G3 (p. 20)',
    articulation: 'legato-tongued / staccato / slurred',
    tempo: TEMPOS.scales[7],
    keySig: 'G',
    rhythmType: 'duple',
    notes: annotateNotesForRendering(buildExtendedRangeScale('G', 'major'), 'G', 'duple'),
  },
  {
    id: 'ext_arp_G_major',
    soundingLabel: 'C-Dur (Dreiklang, erweiterter Umfang)',
    writtenLabel: 'written: G major extended-range arpeggio',
    gradeText: 'Grade 7',
    firstGrade: 7,
    rangeLabel: 'G3 up to B4, down to B2, up to G3 (p. 20)',
    articulation: 'legato-tongued / staccato / slurred',
    tempo: TEMPOS.sevenths_ext_arp[7],
    keySig: 'G',
    rhythmType: 'duple',
    notes: annotateNotesForRendering(buildExtendedRangeArpeggio('G', 'major'), 'G', 'duple'),
  },
  {
    id: 'ext_scale_E_major',
    soundingLabel: 'A-Dur (Tonleiter, erweiterter Umfang)',
    writtenLabel: 'written: E major extended-range scale',
    gradeText: 'Grade 8',
    firstGrade: 8,
    rangeLabel: 'E3 up to G♯5, down to B2, up to E3 (p. 20)',
    articulation: 'legato-tongued / staccato / slurred',
    tempo: TEMPOS.scales[8],
    keySig: 'E',
    rhythmType: 'duple',
    notes: annotateNotesForRendering(buildExtendedRangeScale('E', 'major'), 'E', 'duple', true),
  },
  {
    id: 'ext_arp_E_major',
    soundingLabel: 'A-Dur (Dreiklang, erweiterter Umfang)',
    writtenLabel: 'written: E major extended-range arpeggio',
    gradeText: 'Grade 8',
    firstGrade: 8,
    rangeLabel: 'E3 up to G♯5, down to B2, up to E3 (p. 20)',
    articulation: 'legato-tongued / staccato / slurred',
    tempo: TEMPOS.sevenths_ext_arp[8],
    keySig: 'E',
    rhythmType: 'duple',
    notes: annotateNotesForRendering(buildExtendedRangeArpeggio('E', 'major'), 'E', 'duple', true),
  },
  {
    id: 'ext_scale_D_minor',
    soundingLabel: 'g-Moll harmonisch (Tonleiter, erweiterter Umfang)',
    writtenLabel: 'written: D harmonic minor extended-range scale',
    gradeText: 'Grade 8',
    firstGrade: 8,
    rangeLabel: 'D3 up to D5, down to A2, up to D3 (p. 20)',
    articulation: 'legato-tongued / staccato / slurred',
    tempo: TEMPOS.scales[8],
    keySig: 'Dm',
    rhythmType: 'duple',
    notes: annotateNotesForRendering(buildExtendedRangeScale('D', 'harmonic_minor'), 'Dm', 'duple'),
  },
  {
    id: 'ext_arp_D_minor',
    soundingLabel: 'g-Moll (Dreiklang, erweiterter Umfang)',
    writtenLabel: 'written: D minor extended-range arpeggio',
    gradeText: 'Grade 8',
    firstGrade: 8,
    rangeLabel: 'D3 up to D5, down to A2, up to D3 (p. 20)',
    articulation: 'legato-tongued / staccato / slurred',
    tempo: TEMPOS.sevenths_ext_arp[8],
    keySig: 'Dm',
    rhythmType: 'duple',
    notes: annotateNotesForRendering(buildExtendedRangeArpeggio('D', 'minor'), 'Dm', 'duple'),
  },
];

// ---------- Export All 8 Section Definitions ----------

const SECTIONS = [
  {
    slug: 'scales',
    filename: 'scales.html',
    shortTitle: 'Scales',
    title: 'ABRSM Horn Scales (Grades 1-8)',
    subtitle: 'Major & minor scales (both harmonic and melodic rendered), ordered by first grade appearance without duplicates.',
    tempoGuide: 'Guide tempo (quaver pairs): G1 ♩=50 · G2 ♩=56 · G3 ♩=63 · G4 ♩=72 · G5 ♩=80 · G6 ♩=104 · G7 ♩=112 · G8 ♩=126',
    items: DEDUP_SCALES,
  },
  {
    slug: 'arpeggios',
    filename: 'arpeggios.html',
    shortTitle: 'Arpeggios',
    title: 'ABRSM Horn Arpeggios (Grades 1-8)',
    subtitle: 'Major & minor arpeggios in root position, ordered by first grade appearance without duplicates.',
    tempoGuide: 'Guide tempo (triplets): G1 ♪=66 · G2 ♪=72 · G3 ♪=84 · G4 ♪=92 · G5 ♪=108 · G6 ♩.=40 · G7 ♩.=44 · G8 ♩.=48',
    items: DEDUP_ARPEGGIOS,
  },
  {
    slug: 'chromatic-scales',
    filename: 'chromatic-scales.html',
    shortTitle: 'Chromatic',
    title: 'ABRSM Horn Chromatic Scales (Grades 3-8)',
    subtitle: 'Chromatic scales ordered by first grade appearance.',
    tempoGuide: 'Guide tempo (quaver pairs): G3 ♩=63 · G4 ♩=72 · G5 ♩=80 · G6 ♩=104 · G7 ♩=112 · G8 ♩=126',
    items: DEDUP_CHROMATIC,
  },
  {
    slug: 'whole-tone-scales',
    filename: 'whole-tone-scales.html',
    shortTitle: 'Whole-Tone',
    title: 'ABRSM Horn Whole-Tone Scales (Grades 5-8)',
    subtitle: 'Whole-tone scales ordered by first grade appearance.',
    tempoGuide: 'Guide tempo (quaver pairs): G5 ♩=80 · G6 ♩=104 · G7 ♩=112 · G8 ♩=126',
    items: DEDUP_WHOLE_TONE,
  },
  {
    slug: 'scales-in-thirds',
    filename: 'scales-in-thirds.html',
    shortTitle: 'In Thirds',
    title: 'ABRSM Horn Scales in Thirds (Grades 6-8)',
    subtitle: 'Broken-third major scales following the ABRSM pattern (syllabus p. 19).',
    tempoGuide: 'Guide tempo (quaver pairs): G6 ♩=88 · G7 ♩=100 · G8 ♩=120',
    items: DEDUP_THIRDS,
  },
  {
    slug: 'dominant-sevenths',
    filename: 'dominant-sevenths.html',
    shortTitle: 'Dom. 7ths',
    title: 'ABRSM Horn Dominant Sevenths (Grades 4-8)',
    subtitle: 'Root-position dominant sevenths resolving onto the tonic (syllabus p. 19).',
    tempoGuide: 'Guide tempo (quaver pairs): G4 ♩=46 · G5 ♩=54 · G6 ♩=60 · G7 ♩=66 · G8 ♩=72',
    items: DEDUP_DOM7,
  },
  {
    slug: 'diminished-sevenths',
    filename: 'diminished-sevenths.html',
    shortTitle: 'Dim. 7ths',
    title: 'ABRSM Horn Diminished Sevenths (Grades 5-8)',
    subtitle: 'Diminished sevenths ordered by first grade appearance.',
    tempoGuide: 'Guide tempo (quaver pairs): G5 ♩=54 · G6 ♩=60 · G7 ♩=66 · G8 ♩=72',
    items: DEDUP_DIM7,
  },
  {
    slug: 'extended-range',
    filename: 'extended-range.html',
    shortTitle: 'Extended-Range',
    title: 'ABRSM Horn Extended-Range Scales & Arpeggios (Grades 7-8)',
    subtitle: 'Horn-specific extended-range patterns with modern bass clef transitions (syllabus p. 20).',
    tempoGuide: 'Scales: G7 ♩=112, G8 ♩=126 | Arpeggios: G7 ♩=66, G8 ♩=72',
    items: EXTENDED_ITEMS,
  },
];

process.stdout.write(JSON.stringify({ sections: SECTIONS, keySigMap: KEY_SIG_MAP }));
