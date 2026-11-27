import type { ControlApiModel, GrooveboxApiModel, StepApiModel, UnitApiModel } from "./GrooveboxGateway";

const CONTROL_PRESETS: Record<string, Omit<ControlApiModel, "value">[]> = {
  drums: [
    { key: "punch", label: "PUNCH", min: 0, max: 1, step: 0.01, unit: "%" },
    { key: "tone", label: "TONE", min: 0, max: 1, step: 0.01, unit: "%" },
    { key: "decay", label: "DECAY", min: 0, max: 1, step: 0.01, unit: "%" },
    { key: "drive", label: "DRIVE", min: 0, max: 1, step: 0.01, unit: "%" },
    { key: "level", label: "LEVEL", min: 0, max: 1, step: 0.01, unit: "%" },
  ],
  bass: [
    { key: "cutoff", label: "CUTOFF", min: 100, max: 3200, step: 10, unit: "Hz" },
    { key: "resonance", label: "RESO", min: 0.5, max: 16, step: 0.1, unit: "Q" },
    { key: "drive", label: "DRIVE", min: 0, max: 1, step: 0.01, unit: "%" },
    { key: "decay", label: "DECAY", min: 0, max: 1, step: 0.01, unit: "%" },
    { key: "level", label: "LEVEL", min: 0, max: 1, step: 0.01, unit: "%" },
  ],
  pads: [
    { key: "harmony", label: "HARMONY", min: 0, max: 1, step: 0.01, unit: "%" },
    { key: "cutoff", label: "CUTOFF", min: 200, max: 8000, step: 20, unit: "Hz" },
    { key: "attack", label: "ATTACK", min: 0.01, max: 1.5, step: 0.01, unit: "s" },
    { key: "space", label: "SPACE", min: 0, max: 1, step: 0.01, unit: "%" },
    { key: "level", label: "LEVEL", min: 0, max: 1, step: 0.01, unit: "%" },
  ],
  lead: [
    { key: "tone", label: "TONE", min: 0, max: 1, step: 0.01, unit: "%" },
    { key: "cutoff", label: "CUTOFF", min: 300, max: 9000, step: 20, unit: "Hz" },
    { key: "echo", label: "ECHO", min: 0, max: 1, step: 0.01, unit: "%" },
    { key: "decay", label: "DECAY", min: 0, max: 1, step: 0.01, unit: "%" },
    { key: "level", label: "LEVEL", min: 0, max: 1, step: 0.01, unit: "%" },
  ],
};

function controls(unitId: string, values: number[]): ControlApiModel[] {
  return CONTROL_PRESETS[unitId].map((control, index) => ({ ...control, value: values[index] }));
}

function lane(pattern: string, note = 60): StepApiModel[] {
  if (pattern.length !== 16) throw new Error(`Invalid 16-step lane: ${pattern}`);
  return [...pattern].map((token) => ({
    active: token !== "-",
    note,
    velocity: token === "X" ? 1 : token === "o" ? 0.58 : 0.8,
    length: 1,
  }));
}

function melody(pattern: string, notes: number[], lengths: number[] = []): StepApiModel[] {
  if (pattern.length !== 16) throw new Error(`Invalid 16-step melody: ${pattern}`);
  let noteIndex = 0;
  return [...pattern].map((token, index) => {
    const active = token !== "-";
    const currentNote = active ? notes[noteIndex % notes.length] : notes[0];
    if (active) noteIndex += 1;
    return {
      active,
      note: currentNote,
      velocity: token === "X" ? 1 : token === "o" ? 0.58 : 0.8,
      length: lengths[index] ?? 1,
    };
  });
}

function unit(
  unitId: "drums" | "bass" | "pads" | "lead",
  values: number[],
  patterns: StepApiModel[][],
  rootNote: number,
): UnitApiModel {
  const names = { drums: "DRUMS", bass: "BASS", pads: "PADS", lead: "LEAD" };
  const voices = {
    drums: "ANALOG PERCUSSION",
    bass: "MONO SYNTH",
    pads: "POLYPHONIC",
    lead: "SOLO SYNTH",
  };
  return {
    unit_id: unitId,
    name: names[unitId],
    voice: voices[unitId],
    muted: false,
    root_note: rootNote,
    controls: controls(unitId, values),
    patterns,
  };
}

function patch(
  id: string,
  name: string,
  subtitle: string,
  tempo: number,
  swing: number,
  units: UnitApiModel[],
): GrooveboxApiModel {
  return { patch_id: id, name, subtitle, tempo, swing, master_volume: 0.78, units };
}

export function createDefaultPatchApiModels(): GrooveboxApiModel[] {
  return [
    patch("neon-district", "SKYLINE", "EUPHORIC HOUSE · A MAJOR", 128, 0.04, [
      unit("drums", [0.86, 0.64, 0.38, 0.16, 0.84], [
        lane("X---X---X---X---"),
        lane("----X-------X---"),
        lane("--x---x---x---x-"),
        lane("----X-------X---"),
      ], 33),
      unit("bass", [1100, 6.5, 0.25, 0.34, 0.8], [
        melody("--X---X---X---X-", [33, 33, 37, 40]),
      ], 33),
      unit("pads", [0.52, 5200, 0.04, 0.48, 0.68], [
        melody("X---X---X---X---", [45, 50, 52, 45], Array(16).fill(4)),
      ], 45),
      unit("lead", [0.72, 6800, 0.3, 0.4, 0.66], [
        melody("X-x-X-x-X-x-X-x-", [69, 73, 76, 73, 71, 73, 78, 76]),
      ], 69),
    ]),
    patch("velvet-tide", "DESERT MIRAGE", "ARABIAN GROOVE · D HIJAZ", 96, 0.12, [
      unit("drums", [0.48, 0.3, 0.55, 0.12, 0.78], [
        lane("X--x----X--x----"),
        lane("----X-----o-X---"),
        lane("x-o-x-x-o-x-x-o-"),
        lane("------X-------X-"),
      ], 38),
      unit("bass", [620, 3.8, 0.12, 0.7, 0.76], [
        melody("X-----x-X-------", [38, 38, 33]),
      ], 38),
      unit("pads", [0.9, 2800, 0.6, 0.82, 0.58], [
        melody("X-------X-------", [50, 45], Array(16).fill(8)),
      ], 50),
      unit("lead", [0.34, 4200, 0.55, 0.64, 0.62], [
        melody("XxX--XxXXx-Xx-Xx", [74, 75, 78, 79, 78, 75, 81, 82, 85, 82, 81, 79]),
      ], 74),
    ]),
    patch("chrome-jungle", "SAHEL PULSE", "WEST AFRICAN GROOVE · E PENTATONIC", 126, 0.18, [
      unit("drums", [0.56, 0.24, 0.5, 0.22, 0.86], [
        lane("X--X--X---X-X---"),
        lane("--X-X---X-X---X-"),
        lane("xXxXxXxXxXxXxXxX"),
        lane("---X--X---X----X"),
      ], 40),
      unit("bass", [680, 4.2, 0.16, 0.58, 0.74], [
        melody("X--x--X-x---X---", [40, 43, 45, 38, 43]),
      ], 40),
      unit("pads", [0.18, 2400, 0.08, 0.4, 0.38], [
        melody("X-----x-X-------", [52, 55, 50], Array(16).fill(2)),
      ], 52),
      unit("lead", [0.42, 4800, 0.28, 0.46, 0.54], [
        melody("X-x-X---x-X-x---", [76, 79, 81, 83, 86, 83]),
      ], 76),
    ]),
  ];
}
