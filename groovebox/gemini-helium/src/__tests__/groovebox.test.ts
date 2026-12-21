import { describe, expect, it } from 'vitest';
import {
  BASS_NOTES,
  CHORD_VOICINGS,
  LEAD_NOTES,
  chordToFreqs,
  noteToFreq,
  stepTimeSeconds,
} from '../music';
import { DEFAULT_PATCHES } from '../patches';
import { DRUM_LANES, STEPS } from '../types';

describe('music helpers', () => {
  it('converts reference notes accurately', () => {
    expect(noteToFreq('A4')).toBeCloseTo(440, 4);
    expect(noteToFreq('C4')).toBeCloseTo(261.6256, 3);
    expect(noteToFreq('Db2')).toBeCloseTo(noteToFreq('C#2'), 4);
  });

  it('preserves bar duration across swing values', () => {
    const straightPair = stepTimeSeconds(120, 0, 0) + stepTimeSeconds(120, 1, 0);
    const swungPair = stepTimeSeconds(120, 0, 0.24) + stepTimeSeconds(120, 1, 0.24);
    expect(swungPair).toBeCloseTo(straightPair, 8);
    expect(stepTimeSeconds(120, 0, 0.24)).toBeGreaterThan(stepTimeSeconds(120, 1, 0.24));
  });

  it('resolves every chord voicing to valid audible frequencies', () => {
    for (const [name, notes] of Object.entries(CHORD_VOICINGS)) {
      const freqs = chordToFreqs(name);
      expect(freqs.length).toBe(notes.length);
      freqs.forEach((f) => {
        expect(f).toBeGreaterThan(100);
        expect(f).toBeLessThan(1200);
      });
    }
  });
});

describe('default patches integrity', () => {
  it('ships exactly 3 distinct named patches', () => {
    expect(DEFAULT_PATCHES).toHaveLength(3);
    const names = new Set(DEFAULT_PATCHES.map((p) => p.name));
    const bpms = new Set(DEFAULT_PATCHES.map((p) => p.bpm));
    const keys = new Set(DEFAULT_PATCHES.map((p) => p.key));
    expect(names.size).toBe(3);
    expect(bpms.size).toBe(3);
    expect(keys.size).toBe(3);
  });

  it('has 16 valid steps per unit with audible active content', () => {
    for (const patch of DEFAULT_PATCHES) {
      expect(patch.bpm).toBeGreaterThanOrEqual(70);
      expect(patch.bpm).toBeLessThanOrEqual(170);

      for (const lane of DRUM_LANES) {
        expect(patch.drums.pattern[lane.id]).toHaveLength(STEPS);
      }
      expect(patch.drums.pattern.kick.some((s) => s.on)).toBe(true);

      expect(patch.bass.pattern).toHaveLength(STEPS);
      expect(patch.bass.pattern.some((s) => s.on)).toBe(true);
      patch.bass.pattern.forEach((s) => {
        expect(BASS_NOTES).toContain(s.note);
      });

      expect(patch.pads.pattern).toHaveLength(STEPS);
      expect(patch.pads.pattern.some((s) => s.on)).toBe(true);
      patch.pads.pattern.forEach((s) => {
        expect(Object.keys(CHORD_VOICINGS)).toContain(s.chord);
      });

      expect(patch.lead.pattern).toHaveLength(STEPS);
      expect(patch.lead.pattern.some((s) => s.on)).toBe(true);
      patch.lead.pattern.forEach((s) => {
        expect(LEAD_NOTES).toContain(s.note);
      });
    }
  });
});
