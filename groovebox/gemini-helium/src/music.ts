const NOTE_SEMITONES: Record<string, number> = {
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

export function noteToMidi(note: string): number {
  const match = /^([A-G][#b]?)(-?\d)$/.exec(note.trim());
  if (!match) {
    throw new Error(`Invalid note name: ${note}`);
  }
  const [, pitch, octaveStr] = match;
  return (Number(octaveStr) + 1) * 12 + NOTE_SEMITONES[pitch];
}

export function noteToFreq(note: string): number {
  const midi = noteToMidi(note);
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Curated chromatic + tasteful ranges for step editing
export const BASS_NOTES: string[] = [
  'C1', 'Db1', 'D1', 'Eb1', 'E1', 'F1', 'Gb1', 'G1', 'Ab1', 'A1', 'Bb1', 'B1',
  'C2', 'Db2', 'D2', 'Eb2', 'E2', 'F2', 'Gb2', 'G2', 'Ab2', 'A2', 'Bb2', 'B2',
  'C3', 'D3', 'Eb3', 'F3',
];

export const LEAD_NOTES: string[] = [
  'C4', 'Db4', 'D4', 'Eb4', 'E4', 'F4', 'Gb4', 'G4', 'Ab4', 'A4', 'Bb4', 'B4',
  'C5', 'Db5', 'D5', 'Eb5', 'E5', 'F5', 'Gb5', 'G5', 'Ab5', 'A5', 'Bb5', 'B5',
  'C6', 'D6', 'Eb6', 'F6',
];

// Lush rootless and open 4-note voicings engineered for zero low-mid mud
export const CHORD_VOICINGS: Record<string, string[]> = {
  Fm9: ['Ab3', 'C4', 'Eb4', 'G4'],
  DbM9: ['F3', 'Ab3', 'C4', 'Eb4'],
  Bbm9: ['Ab3', 'C4', 'Db4', 'F4'],
  'Eb6/9': ['G3', 'Bb3', 'C4', 'Eb4'],
  AbM7: ['G3', 'Bb3', 'C4', 'Eb4'],
  Cm7: ['G3', 'Bb3', 'D4', 'Eb4'],
  Dm9: ['F3', 'A3', 'C4', 'E4'],
  Dm: ['D3', 'A3', 'D4', 'F4'],
  BbM7: ['D3', 'F3', 'A3', 'C4'],
  EbM7: ['G3', 'Bb3', 'D4', 'F4'],
  Gm9: ['Bb3', 'D4', 'F4', 'A4'],
  EbM9: ['G3', 'Bb3', 'D4', 'F4'],
  Cm9: ['Eb3', 'G3', 'Bb3', 'D4'],
  F13: ['A3', 'D4', 'Eb4', 'G4'],
  D7s4: ['G3', 'A3', 'C4', 'E4'],
  Am9: ['C4', 'E4', 'G4', 'B4'],
};

export const CHORD_NAMES = Object.keys(CHORD_VOICINGS);

export function chordToFreqs(chord: string): number[] {
  const notes = CHORD_VOICINGS[chord] ?? CHORD_VOICINGS.Fm9;
  return notes.map(noteToFreq);
}

export function stepList(list: string[], current: string, delta: number): string {
  const idx = list.indexOf(current);
  if (idx === -1) return list[0];
  const next = Math.max(0, Math.min(list.length - 1, idx + delta));
  return list[next];
}

export function stepTimeSeconds(bpm: number, stepIndex: number, swing: number): number {
  const sixteenth = 60 / bpm / 4;
  // Delay odd 16th notes relative to even ones; cap keeps groove tight
  const clampedSwing = Math.max(0, Math.min(0.4, swing));
  return stepIndex % 2 === 0
    ? sixteenth * (1 + clampedSwing)
    : sixteenth * (1 - clampedSwing);
}

export function formatShortChord(chord: string): string {
  return chord.replace('s4', 'sus');
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function clonePatch<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
