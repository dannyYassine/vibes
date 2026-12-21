import { DrumStep, PadStep, Patch, STEPS, SynthStep } from './types';

function drumRow(spec: string): DrumStep[] {
  const tokens = spec.trim().split(/\s+/);
  return Array.from({ length: STEPS }, (_, i) => {
    const t = tokens[i] ?? '.';
    return { on: t === 'x' || t === 'X', accent: t === 'X' };
  });
}

function synthRow(
  fallbackNote: string,
  entries: Record<number, string | { note: string; accent?: boolean; slide?: boolean }>
): SynthStep[] {
  return Array.from({ length: STEPS }, (_, i) => {
    const entry = entries[i];
    if (!entry) return { on: false, note: fallbackNote };
    if (typeof entry === 'string') return { on: true, note: entry };
    return { on: true, note: entry.note, accent: entry.accent, slide: entry.slide };
  });
}

function padRow(
  fallbackChord: string,
  entries: Record<number, { chord: string; tie?: boolean } | string>
): PadStep[] {
  return Array.from({ length: STEPS }, (_, i) => {
    const entry = entries[i];
    if (!entry) return { on: false, chord: fallbackChord };
    if (typeof entry === 'string') return { on: true, chord: entry };
    return { on: true, chord: entry.chord, tie: entry.tie };
  });
}

export const DEFAULT_PATCHES: Patch[] = [
  {
    id: 'neon-velvet',
    slot: '01',
    name: 'NEON VELVET',
    subtitle: 'FUTURE FUNK',
    key: 'Fm9',
    bpm: 118,
    swing: 0.14,
    masterDrive: 0.24,
    masterVolume: 0.82,
    drums: {
      params: {
        tune: 0,
        punch: 0.72,
        decay: 0.96,
        tone: 0.66,
        drive: 0.22,
        level: 0.88,
      },
      pattern: {
        kick: drumRow('X . . . X . . . X . . . X . x .'),
        snare: drumRow('. . . . x . . . . . . . x . . .'),
        clap: drumRow('. . . . X . . . . . . . X . . x'),
        ch: drumRow('. . x . . x x . . . x . . x . x'),
        oh: drumRow('. . X . . . x . . . X . . . x .'),
        perc: drumRow('. . . x . . . . . x . . . . x .'),
      },
    },
    bass: {
      params: {
        wave: 'saw',
        cutoff: 520,
        reso: 4.8,
        envMod: 0.74,
        decay: 0.24,
        drive: 0.34,
        level: 0.84,
      },
      pattern: synthRow('F1', {
        0: { note: 'F1', accent: true },
        2: 'F2',
        3: { note: 'Ab1', slide: true },
        4: { note: 'Db2', accent: true },
        6: 'Ab1',
        7: 'C2',
        8: { note: 'Bb1', accent: true },
        10: { note: 'Db2', slide: true },
        11: 'F2',
        12: { note: 'Eb2', accent: true },
        14: 'Bb1',
        15: { note: 'C2', slide: true },
      }),
    },
    pads: {
      params: {
        wave: 'warm',
        cutoff: 1650,
        attack: 0.04,
        release: 0.85,
        detune: 16,
        reverb: 0.68,
        level: 0.56,
      },
      pattern: padRow('Fm9', {
        0: { chord: 'Fm9', tie: true },
        4: { chord: 'DbM9', tie: true },
        8: { chord: 'Bbm9', tie: true },
        12: { chord: 'Eb6/9', tie: true },
      }),
    },
    lead: {
      params: {
        wave: 'saw',
        cutoff: 3200,
        grit: 0.32,
        decay: 0.24,
        glide: 0.035,
        delay: 0.56,
        level: 0.52,
      },
      pattern: synthRow('C5', {
        0: { note: 'C5', accent: true },
        3: 'Eb5',
        5: { note: 'F5', accent: true },
        7: 'Ab5',
        8: 'F5',
        10: { note: 'Eb5', accent: true },
        13: 'Bb4',
        15: 'C5',
      }),
    },
  },
  {
    id: 'iron-metro',
    slot: '02',
    name: 'IRON METRO',
    subtitle: 'BERLIN ACID',
    key: 'Dm',
    bpm: 134,
    swing: 0.0,
    masterDrive: 0.52,
    masterVolume: 0.82,
    drums: {
      params: {
        tune: -3,
        punch: 0.94,
        decay: 1.18,
        tone: 0.82,
        drive: 0.58,
        level: 0.92,
      },
      pattern: {
        kick: drumRow('X . . . X . . . X . . . X . . x'),
        snare: drumRow('. . . . . . . . . . . . . . x .'),
        clap: drumRow('. . . . X . . . . . . . X . . .'),
        ch: drumRow('x x . x x x . x x x . x x x . x'),
        oh: drumRow('. . X . . . X . . . X . . . X .'),
        perc: drumRow('. . . x . . . x . . . x . . x .'),
      },
    },
    bass: {
      params: {
        wave: 'sqr',
        cutoff: 380,
        reso: 12.2,
        envMod: 0.92,
        decay: 0.19,
        drive: 0.68,
        level: 0.86,
      },
      pattern: synthRow('D1', {
        0: { note: 'D1', accent: true },
        1: 'D2',
        2: { note: 'D1', slide: true },
        3: { note: 'F2', accent: true },
        5: 'D1',
        6: { note: 'Eb2', accent: true, slide: true },
        7: 'D2',
        8: { note: 'D1', accent: true },
        10: 'A1',
        11: { note: 'D2', accent: true },
        12: { note: 'Bb1', slide: true },
        14: { note: 'Eb2', accent: true },
        15: 'A1',
      }),
    },
    pads: {
      params: {
        wave: 'tape',
        cutoff: 920,
        attack: 0.08,
        release: 1.35,
        detune: 28,
        reverb: 0.78,
        level: 0.48,
      },
      pattern: padRow('Dm', {
        0: { chord: 'Dm', tie: true },
        10: { chord: 'BbM7', tie: true },
      }),
    },
    lead: {
      params: {
        wave: 'fm',
        cutoff: 2450,
        grit: 0.76,
        decay: 0.14,
        glide: 0.015,
        delay: 0.64,
        level: 0.56,
      },
      pattern: synthRow('A4', {
        2: { note: 'A4', accent: true },
        4: 'D5',
        6: { note: 'F5', accent: true },
        9: 'E5',
        11: { note: 'D5', accent: true },
        13: 'A4',
        14: 'Bb4',
      }),
    },
  },
  {
    id: 'amber-drift',
    slot: '03',
    name: 'AMBER DRIFT',
    subtitle: 'LO-FI NEO-SOUL',
    key: 'Gm9',
    bpm: 92,
    swing: 0.24,
    masterDrive: 0.34,
    masterVolume: 0.84,
    drums: {
      params: {
        tune: -1,
        punch: 0.58,
        decay: 0.78,
        tone: 0.42,
        drive: 0.28,
        level: 0.82,
      },
      pattern: {
        kick: drumRow('X . . . . . . x . . X . . . . x'),
        snare: drumRow('. . . . X . . . . x . . X . x .'),
        clap: drumRow('. . . . . . . . . . . . x . . .'),
        ch: drumRow('x . x . x . x . x . x . x . x .'),
        oh: drumRow('. . . . . . . . . . . . . . X .'),
        perc: drumRow('. . . x . . x . . . . . . x . .'),
      },
    },
    bass: {
      params: {
        wave: 'fm',
        cutoff: 310,
        reso: 2.2,
        envMod: 0.44,
        decay: 0.42,
        drive: 0.22,
        level: 0.88,
      },
      pattern: synthRow('G1', {
        0: { note: 'G1', accent: true },
        3: 'Bb1',
        5: { note: 'D2', slide: true },
        6: { note: 'Eb1', accent: true },
        8: 'G1',
        10: { note: 'C2', accent: true },
        12: 'Bb1',
        14: { note: 'D2', slide: true },
      }),
    },
    pads: {
      params: {
        wave: 'glass',
        cutoff: 1380,
        attack: 0.09,
        release: 1.55,
        detune: 12,
        reverb: 0.74,
        level: 0.64,
      },
      pattern: padRow('Gm9', {
        0: { chord: 'Gm9', tie: true },
        6: { chord: 'EbM9', tie: true },
        10: { chord: 'Cm9', tie: true },
        14: { chord: 'Dm9', tie: true },
      }),
    },
    lead: {
      params: {
        wave: 'pulse',
        cutoff: 1950,
        grit: 0.18,
        decay: 0.46,
        glide: 0.06,
        delay: 0.58,
        level: 0.46,
      },
      pattern: synthRow('D5', {
        1: 'D5',
        3: { note: 'F5', accent: true },
        6: 'G5',
        8: { note: 'Bb5', accent: true },
        11: 'F5',
        13: 'D5',
        15: 'C5',
      }),
    },
  },
];
