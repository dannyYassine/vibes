export type UnitId = 'drums' | 'bass' | 'pads' | 'lead';
export type DrumVoice = 'kick' | 'snare' | 'hat' | 'openhat' | 'perc';

export interface DrumsParams {
  tune: number;
  decay: number;
  snare: number;
  grit: number;
}

export interface BassParams {
  cutoff: number;
  resonance: number;
  decay: number;
  drive: number;
}

export interface PadsParams {
  cutoff: number;
  attack: number;
  release: number;
  space: number;
}

export interface LeadParams {
  cutoff: number;
  resonance: number;
  decay: number;
  delay: number;
}

export interface DrumsUnit {
  params: DrumsParams;
  steps: boolean[];
  voices: DrumVoice[][];
  level: number;
}

export interface BassUnit {
  params: BassParams;
  steps: boolean[];
  notes: number[];
  level: number;
}

export interface PadsUnit {
  params: PadsParams;
  steps: boolean[];
  chords: number[][];
  gateSteps: number;
  level: number;
}

export interface LeadUnit {
  params: LeadParams;
  steps: boolean[];
  notes: number[];
  level: number;
}

export interface Patch {
  id: string;
  name: string;
  genre: string;
  key: string;
  description: string;
  tempo: number;
  units: {
    drums: DrumsUnit;
    bass: BassUnit;
    pads: PadsUnit;
    lead: LeadUnit;
  };
}

export const UNIT_ORDER: UnitId[] = ['drums', 'bass', 'pads', 'lead'];

const NOTE_OFFSETS: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

export function noteToMidi(name: string): number {
  const match = /^([A-G][b#]?)(-?\d)$/.exec(name);
  if (!match) throw new Error(`Invalid note name: ${name}`);
  return (Number(match[2]) + 1) * 12 + NOTE_OFFSETS[match[1]];
}

const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export function midiToNote(midi: number): string {
  return `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}

export function midiToFreq(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Returns a 16-step on/off mask with the given 0-based steps switched on. */
export function stepsOn(...indices: number[]): boolean[] {
  return Array.from({ length: 16 }, (_, i) => indices.includes(i));
}

function chordSteps(chords: number[][]): number[][] {
  return chords.flatMap((chord) => [chord, chord, chord, chord]);
}

function drumVoices(map: Partial<Record<DrumVoice, number[]>>): DrumVoice[][] {
  const order: DrumVoice[] = ['kick', 'snare', 'hat', 'openhat', 'perc'];
  return Array.from({ length: 16 }, (_, i) =>
    order.filter((voice) => map[voice]?.includes(i) ?? false),
  );
}

const n = noteToMidi;

/* --------------------------------------------------------------------------
 * 01 — NIGHT BLOOM · 120 BPM · F minor · warm deep house
 * ------------------------------------------------------------------------ */
const nightBloom: Patch = {
  id: 'night-bloom',
  name: 'NIGHT BLOOM',
  genre: 'DEEP HOUSE',
  key: 'F MINOR',
  description: 'Warm four-on-the-floor, rolling sub and velvet Fm9 chords.',
  tempo: 120,
  units: {
    drums: {
      params: { tune: 0.48, decay: 0.42, snare: 0.62, grit: 0.22 },
      steps: stepsOn(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      voices: drumVoices({
        kick: [0, 4, 8, 12],
        snare: [4, 12],
        hat: [1, 3, 5, 7, 9, 11, 13, 15],
        openhat: [2, 6, 10, 14],
        perc: [7, 15],
      }),
      level: 0.82,
    },
    bass: {
      params: { cutoff: 0.42, resonance: 0.3, decay: 0.45, drive: 0.2 },
      steps: stepsOn(0, 2, 3, 5, 6, 8, 10, 11, 13, 14),
      notes: [
        n('F2'), n('F2'), n('Ab2'), n('F2'),
        n('C2'), n('F2'), n('Eb2'), n('F2'),
        n('F2'), n('F2'), n('Ab2'), n('F2'),
        n('C3'), n('F2'), n('Eb2'), n('C2'),
      ],
      level: 0.78,
    },
    pads: {
      params: { cutoff: 0.52, attack: 0.32, release: 0.62, space: 0.58 },
      steps: stepsOn(0, 4, 8, 12),
      chords: chordSteps([
        [n('F3'), n('C4'), n('Eb4'), n('G4')],
        [n('Db3'), n('Ab3'), n('C4'), n('F4')],
        [n('Eb3'), n('Bb3'), n('F4'), n('G4')],
        [n('C3'), n('G3'), n('Bb3'), n('Eb4')],
      ]),
      gateSteps: 3.8,
      level: 0.72,
    },
    lead: {
      params: { cutoff: 0.55, resonance: 0.3, decay: 0.32, delay: 0.42 },
      steps: stepsOn(0, 2, 3, 5, 6, 8, 10, 11, 12, 14),
      notes: [
        n('C5'), n('C5'), n('Eb5'), n('C5'),
        n('C5'), n('Ab4'), n('Bb4'), n('Bb4'),
        n('C5'), n('C5'), n('Eb5'), n('F5'),
        n('Eb5'), n('Eb5'), n('C5'), n('C5'),
      ],
      level: 0.66,
    },
  },
};

/* --------------------------------------------------------------------------
 * 02 — TIDAL ENGINE · 92 BPM · D minor · dusty downtempo / trip-hop
 * ------------------------------------------------------------------------ */
const tidalEngine: Patch = {
  id: 'tidal-engine',
  name: 'TIDAL ENGINE',
  genre: 'DOWNTEMPO',
  key: 'D MINOR',
  description: 'Half-lit broken beat, deep sub and slow-motion Dm9 chords.',
  tempo: 92,
  units: {
    drums: {
      params: { tune: 0.42, decay: 0.55, snare: 0.5, grit: 0.35 },
      steps: stepsOn(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      voices: drumVoices({
        kick: [0, 6, 10, 13],
        snare: [4, 12],
        hat: [1, 3, 5, 7, 8, 11, 14, 15],
        openhat: [2, 10],
        perc: [2, 9, 14],
      }),
      level: 0.82,
    },
    bass: {
      params: { cutoff: 0.34, resonance: 0.45, decay: 0.7, drive: 0.35 },
      steps: stepsOn(0, 2, 3, 6, 8, 10, 11, 14),
      notes: [
        n('D2'), n('D2'), n('D2'), n('F2'),
        n('D2'), n('D2'), n('C2'), n('C2'),
        n('D2'), n('D2'), n('G2'), n('F2'),
        n('D2'), n('D2'), n('A2'), n('C2'),
      ],
      level: 0.8,
    },
    pads: {
      params: { cutoff: 0.46, attack: 0.45, release: 0.62, space: 0.68 },
      steps: stepsOn(0, 4, 8, 12),
      chords: chordSteps([
        [n('F3'), n('A3'), n('C4'), n('E4')],
        [n('Bb2'), n('F3'), n('A3'), n('D4')],
        [n('G2'), n('D3'), n('Bb3'), n('D4')],
        [n('A2'), n('E3'), n('A3'), n('D4')],
      ]),
      gateSteps: 3.8,
      level: 0.7,
    },
    lead: {
      params: { cutoff: 0.62, resonance: 0.38, decay: 0.5, delay: 0.55 },
      steps: stepsOn(0, 2, 5, 7, 10, 12, 14),
      notes: [
        n('A4'), n('A4'), n('D5'), n('D5'),
        n('D5'), n('F5'), n('F5'), n('E5'),
        n('D5'), n('D5'), n('C5'), n('C5'),
        n('A4'), n('A4'), n('C5'), n('D5'),
      ],
      level: 0.64,
    },
  },
};

/* --------------------------------------------------------------------------
 * 03 — REDLINE · 136 BPM · E minor · acid electro / driving techno
 * ------------------------------------------------------------------------ */
const redline: Patch = {
  id: 'redline',
  name: 'REDLINE',
  genre: 'ACID ELECTRO',
  key: 'E MINOR',
  description: 'Squelching acid bass, staccato chord stabs and a relentless arp.',
  tempo: 136,
  units: {
    drums: {
      params: { tune: 0.58, decay: 0.3, snare: 0.75, grit: 0.55 },
      steps: stepsOn(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      voices: drumVoices({
        kick: [0, 4, 8, 12],
        snare: [4, 12],
        hat: [1, 3, 5, 7, 9, 11, 13, 15],
        openhat: [2, 6, 10, 14],
        perc: [3, 7, 11, 15],
      }),
      level: 0.8,
    },
    bass: {
      params: { cutoff: 0.48, resonance: 0.72, decay: 0.25, drive: 0.6 },
      steps: stepsOn(0, 1, 2, 3, 5, 6, 7, 8, 10, 11, 12, 14, 15),
      notes: [
        n('E2'), n('E2'), n('G2'), n('E2'),
        n('E2'), n('A2'), n('E2'), n('B2'),
        n('E2'), n('E2'), n('D3'), n('B2'),
        n('A2'), n('G2'), n('E2'), n('D2'),
      ],
      level: 0.78,
    },
    pads: {
      params: { cutoff: 0.5, attack: 0.06, release: 0.12, space: 0.32 },
      steps: stepsOn(0, 3, 6, 8, 11, 14),
      chords: chordSteps([
        [n('E3'), n('B3'), n('D4'), n('G4')],
        [n('C3'), n('G3'), n('B3'), n('E4')],
        [n('D3'), n('A3'), n('D4'), n('E4')],
        [n('B2'), n('F#3'), n('A3'), n('D4')],
      ]),
      gateSteps: 0.6,
      level: 0.64,
    },
    lead: {
      params: { cutoff: 0.6, resonance: 0.45, decay: 0.18, delay: 0.28 },
      steps: stepsOn(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      notes: [
        n('E5'), n('B4'), n('E5'), n('G5'),
        n('F#5'), n('E5'), n('D5'), n('B4'),
        n('E5'), n('B4'), n('E5'), n('A5'),
        n('G5'), n('E5'), n('D5'), n('B4'),
      ],
      level: 0.6,
    },
  },
};

export const DEFAULT_PATCHES: Patch[] = [nightBloom, tidalEngine, redline];
