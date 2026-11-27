import type { MelodicStep, Patch, Step } from './Patch';
import { SCALES } from './Music';

/**
 * Compact drum-row notation.
 * x = hit (0.8 velocity), X = accent (1.0), o = ghost (0.5), . = rest.
 */
function drumRow(pattern: string): Step[] {
  const chars = pattern.replace(/\s/g, '');
  if (chars.length !== 16) {
    throw new Error(`Drum row must be 16 steps, received ${chars.length}: "${pattern}"`);
  }
  return chars.split('').map((char) => {
    if (char === 'X') return { on: true, velocity: 1 };
    if (char === 'x') return { on: true, velocity: 0.8 };
    if (char === 'o') return { on: true, velocity: 0.45 };
    return { on: false, velocity: 0 };
  });
}

/** 16 entries of either a MIDI note or null (rest). */
function melody(
  notes: Array<number | null>,
  accents: number[] = [],
  ghosts: number[] = [],
  fallback = 60,
): MelodicStep[] {
  if (notes.length !== 16) {
    throw new Error(`Melody must be 16 steps, received ${notes.length}`);
  }
  return notes.map((note, index) => ({
    on: note !== null,
    note: note ?? fallback,
    velocity: accents.includes(index) ? 1 : ghosts.includes(index) ? 0.55 : 0.8,
  }));
}

const A_MAJOR = SCALES.major;
const D_MINOR = SCALES.naturalMinor;
const E_PHRYGIAN = SCALES.phrygian;

export const DEFAULT_PATCHES: Patch[] = [
  {
    id: 'neon-district',
    name: 'NEON DISTRICT',
    tagline: 'SUNRISE ANTHEM · A MAJOR',
    bpm: 128,
    swing: 0.03,
    masterVolume: 0.8,
    sidechain: 0.68,
    drums: {
      params: { tune: 0, decay: 0.38, tone: 0.72, drive: 0.16, volume: 0.92, reverb: 0.12 },
      pattern: {
        kick: drumRow('X...X...X...X...'),
        snare: drumRow('....X.......X...'),
        hat: drumRow('..x...x...x...x.'),
        perc: drumRow('......o.......o.'),
      },
    },
    bass: {
      params: { cutoff: 820, resonance: 0.28, decay: 0.22, drive: 0.18, volume: 0.8, reverb: 0.02 },
      steps: melody(
        [null, null, 33, 33, null, null, 40, 40, null, null, 42, 42, null, null, 38, 38],
        [2, 6, 10, 14],
        [3, 7, 11, 15],
        33,
      ),
      scale: A_MAJOR,
      root: 33,
    },
    pads: {
      params: { cutoff: 4200, attack: 0.16, release: 1.25, space: 0.42, volume: 0.58 },
      steps: melody(
        [57, null, null, null, 52, null, null, null, 54, null, null, null, 50, null, null, null],
        [0, 8],
        [4, 12],
        57,
      ),
      scale: A_MAJOR,
      root: 57,
      chord: 'sus2',
    },
    lead: {
      params: { cutoff: 6200, resonance: 0.18, decay: 0.2, delay: 0.42, volume: 0.44, reverb: 0.3 },
      steps: melody(
        [69, null, 73, null, 76, null, 78, null, 76, 76, 73, null, 71, null, 69, 71],
        [0, 8],
        [2, 6, 10, 14],
        57,
      ),
      scale: A_MAJOR,
      root: 57,
    },
  },
  {
    id: 'glass-river',
    name: 'GLASS RIVER',
    tagline: 'MELODIC TRANCE · D MINOR',
    bpm: 126,
    swing: 0.03,
    masterVolume: 0.76,
    sidechain: 0.55,
    drums: {
      params: { tune: -2, decay: 0.55, tone: 0.5, drive: 0.1, volume: 0.82, reverb: 0.22 },
      pattern: {
        kick: drumRow('X...X...X...X...'),
        snare: drumRow('....X.......X...'),
        hat: drumRow('..x...x...x...x.'),
        perc: drumRow('....o.......o...'),
      },
    },
    bass: {
      params: { cutoff: 420, resonance: 0.24, decay: 0.5, drive: 0.08, volume: 0.76, reverb: 0.04 },
      steps: melody(
        [null, null, 38, 38, null, null, 34, 34, null, null, 41, 41, null, null, 36, 36],
        [2, 6, 10, 14],
        [3, 7, 11, 15],
        38,
      ),
      scale: D_MINOR,
      root: 38,
    },
    pads: {
      params: { cutoff: 3200, attack: 0.28, release: 1.7, space: 0.55, volume: 0.56 },
      steps: melody(
        [50, null, null, null, 46, null, null, null, 53, null, null, null, 48, null, null, null],
        [0, 8],
        [4, 12],
        50,
      ),
      scale: D_MINOR,
      root: 50,
      chord: 'min9',
    },
    lead: {
      params: { cutoff: 4400, resonance: 0.2, decay: 0.24, delay: 0.52, volume: 0.42, reverb: 0.4 },
      steps: melody(
        [74, null, 77, null, 81, null, 79, null, 77, null, 76, null, 74, null, 72, 69],
        [0, 4],
        [6, 10, 14, 15],
        50,
      ),
      scale: D_MINOR,
      root: 50,
    },
  },
  {
    id: 'rust-factory',
    name: 'RUST FACTORY',
    tagline: 'DARK TRANCE · E PHRYGIAN',
    bpm: 134,
    swing: 0.02,
    masterVolume: 0.8,
    sidechain: 0.6,
    drums: {
      params: { tune: -4, decay: 0.34, tone: 0.82, drive: 0.66, volume: 0.88, reverb: 0.15 },
      pattern: {
        kick: drumRow('X...X...X...X.x.'),
        snare: drumRow('....X.......X..x'),
        hat: drumRow('X.x.X.x.X.x.X.x.'),
        perc: drumRow('.....o...o......'),
      },
    },
    bass: {
      params: { cutoff: 900, resonance: 0.72, decay: 0.18, drive: 0.55, volume: 0.8, reverb: 0.02 },
      steps: melody(
        [40, null, 40, 43, null, 40, 41, null, 40, null, 48, 40, 52, 43, 47, 40],
        [0, 10],
        [5, 13],
        40,
      ),
      scale: E_PHRYGIAN,
      root: 40,
    },
    pads: {
      params: { cutoff: 2600, attack: 0.05, release: 1.05, space: 0.34, volume: 0.5 },
      steps: melody(
        [52, null, null, null, 48, null, null, null, 53, null, null, null, 57, null, null, null],
        [0, 8],
        [4, 12],
        52,
      ),
      scale: E_PHRYGIAN,
      root: 52,
      chord: 'min7',
    },
    lead: {
      params: { cutoff: 5200, resonance: 0.52, decay: 0.16, delay: 0.3, volume: 0.42, reverb: 0.24 },
      steps: melody(
        [64, null, 65, 67, null, 71, 72, null, 76, null, 74, 72, null, 71, 67, 64],
        [0, 8],
        [3, 6, 11, 15],
        52,
      ),
      scale: E_PHRYGIAN,
      root: 52,
    },
  },
];

export function clonePatch(patch: Patch): Patch {
  return structuredClone(patch);
}
