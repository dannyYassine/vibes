import { describe, expect, it } from 'vitest';
import { DEFAULT_PATCHES, UNIT_ORDER, midiToNote, noteToMidi, stepsOn } from './patches';

describe('default patches', () => {
  it('ships three distinct, fully populated patches', () => {
    expect(DEFAULT_PATCHES).toHaveLength(3);
    expect(new Set(DEFAULT_PATCHES.map((patch) => patch.name)).size).toBe(3);
    expect(new Set(DEFAULT_PATCHES.map((patch) => patch.tempo)).size).toBe(3);
    expect(new Set(DEFAULT_PATCHES.map((patch) => patch.key)).size).toBe(3);

    for (const patch of DEFAULT_PATCHES) {
      expect(patch.tempo).toBeGreaterThanOrEqual(70);
      expect(patch.tempo).toBeLessThanOrEqual(160);
      expect(patch.description.length).toBeGreaterThan(12);
    }
  });

  it('stores valid 16-step patterns and editable sound controls for every unit', () => {
    for (const patch of DEFAULT_PATCHES) {
      for (const unitId of UNIT_ORDER) {
        const unit = patch.units[unitId];
        expect(unit.steps).toHaveLength(16);
        expect(unit.steps.some(Boolean)).toBe(true);
        expect(unit.level).toBeGreaterThan(0);
        expect(unit.level).toBeLessThanOrEqual(1);

        for (const value of Object.values(unit.params)) {
          expect(value).toBeGreaterThanOrEqual(0);
          expect(value).toBeLessThanOrEqual(1);
        }
      }

      const drums = patch.units.drums;
      expect(drums.voices).toHaveLength(16);
      drums.voices.forEach((voices, index) => {
        if (drums.steps[index]) expect(voices.length).toBeGreaterThan(0);
      });

      const bass = patch.units.bass;
      const lead = patch.units.lead;
      expect(bass.notes).toHaveLength(16);
      expect(lead.notes).toHaveLength(16);
      for (const note of [...bass.notes, ...lead.notes]) {
        expect(note).toBeGreaterThanOrEqual(24);
        expect(note).toBeLessThanOrEqual(96);
      }

      const pads = patch.units.pads;
      expect(pads.chords).toHaveLength(16);
      for (const chord of pads.chords) {
        expect(chord.length).toBeGreaterThanOrEqual(3);
        for (const note of chord) {
          expect(note).toBeGreaterThanOrEqual(36);
          expect(note).toBeLessThanOrEqual(84);
        }
      }
      expect(pads.gateSteps).toBeGreaterThan(0);
    }
  });

  it('uses genuinely different grooves and sound settings per patch', () => {
    const signatures = DEFAULT_PATCHES.map((patch) =>
      JSON.stringify({
        drums: patch.units.drums.steps,
        bass: patch.units.bass.steps,
        pads: patch.units.pads.steps,
        lead: patch.units.lead.steps,
        params: UNIT_ORDER.map((unitId) => patch.units[unitId].params),
      }),
    );
    expect(new Set(signatures).size).toBe(3);
  });
});

describe('note and step helpers', () => {
  it('round-trips note names and MIDI numbers', () => {
    for (const name of ['C1', 'F2', 'A#3', 'Bb3', 'C4', 'F#5', 'A5']) {
      expect(midiToNote(noteToMidi(name))).toBe(name === 'A#3' ? 'Bb3' : name);
    }
    expect(noteToMidi('A4')).toBe(69);
    expect(noteToMidi('C4')).toBe(60);
  });

  it('creates 16-step masks', () => {
    const mask = stepsOn(0, 4, 12);
    expect(mask).toHaveLength(16);
    expect(mask.filter(Boolean)).toHaveLength(3);
    expect(mask[0]).toBe(true);
    expect(mask[1]).toBe(false);
  });
});
