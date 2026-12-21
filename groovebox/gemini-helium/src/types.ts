export const STEPS = 16;

export type UnitId = 'drums' | 'bass' | 'pads' | 'lead';

export type DrumLaneId = 'kick' | 'snare' | 'clap' | 'ch' | 'oh' | 'perc';

export const DRUM_LANES: { id: DrumLaneId; label: string; name: string }[] = [
  { id: 'kick', label: 'BD', name: 'Kick' },
  { id: 'snare', label: 'SD', name: 'Snare' },
  { id: 'clap', label: 'CP', name: 'Clap' },
  { id: 'ch', label: 'CH', name: 'Closed Hat' },
  { id: 'oh', label: 'OH', name: 'Open Hat' },
  { id: 'perc', label: 'PC', name: 'Perc' },
];

export interface DrumStep {
  on: boolean;
  accent?: boolean;
}

export interface SynthStep {
  on: boolean;
  note: string;
  accent?: boolean;
  slide?: boolean;
}

export interface PadStep {
  on: boolean;
  chord: string;
  tie?: boolean;
}

export interface DrumParams {
  tune: number;
  punch: number;
  decay: number;
  tone: number;
  drive: number;
  level: number;
}

export type BassWave = 'saw' | 'sqr' | 'fm';
export interface BassParams {
  wave: BassWave;
  cutoff: number;
  reso: number;
  envMod: number;
  decay: number;
  drive: number;
  level: number;
}

export type PadWave = 'warm' | 'tape' | 'glass';
export interface PadParams {
  wave: PadWave;
  cutoff: number;
  attack: number;
  release: number;
  detune: number;
  reverb: number;
  level: number;
}

export type LeadWave = 'saw' | 'pulse' | 'fm';
export interface LeadParams {
  wave: LeadWave;
  cutoff: number;
  grit: number;
  decay: number;
  glide: number;
  delay: number;
  level: number;
}

export interface Patch {
  id: string;
  slot: string;
  name: string;
  subtitle: string;
  key: string;
  bpm: number;
  swing: number;
  masterDrive: number;
  masterVolume: number;
  drums: {
    params: DrumParams;
    pattern: Record<DrumLaneId, DrumStep[]>;
  };
  bass: {
    params: BassParams;
    pattern: SynthStep[];
  };
  pads: {
    params: PadParams;
    pattern: PadStep[];
  };
  lead: {
    params: LeadParams;
    pattern: SynthStep[];
  };
}

export interface KnobSpec<K extends string = string> {
  key: K;
  label: string;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  log?: boolean;
}

export type MuteState = Record<UnitId, boolean>;
export type DrumMuteState = Record<DrumLaneId, boolean>;
