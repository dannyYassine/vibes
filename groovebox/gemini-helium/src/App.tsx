import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GrooveboxEngine } from './audio/engine';
import { DrumUnit } from './components/DrumUnit';
import { MasterBar } from './components/MasterBar';
import { SynthUnit } from './components/SynthUnit';
import { BASS_NOTES, CHORD_NAMES, LEAD_NOTES, clonePatch } from './music';
import { DEFAULT_PATCHES } from './patches';
import {
  BassParams,
  DrumLaneId,
  DrumMuteState,
  DrumParams,
  KnobSpec,
  LeadParams,
  MuteState,
  PadParams,
  PadStep,
  Patch,
  SynthStep,
  UnitId,
} from './types';

const BASS_KNOBS: KnobSpec<Exclude<keyof BassParams, 'wave' | 'level'>>[] = [
  { key: 'cutoff', label: 'CUTOFF', min: 60, max: 4500, step: 1, log: true, format: (v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${Math.round(v)}`) },
  { key: 'reso', label: 'RESO', min: 0.5, max: 18, step: 0.1, format: (v) => v.toFixed(1) },
  { key: 'envMod', label: 'ENV', min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}` },
  { key: 'decay', label: 'DECAY', min: 0.06, max: 0.75, step: 0.01, format: (v) => `${Math.round(v * 1000)}m` },
  { key: 'drive', label: 'DRIVE', min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}` },
];

const PAD_KNOBS: KnobSpec<Exclude<keyof PadParams, 'wave' | 'level'>>[] = [
  { key: 'cutoff', label: 'CUTOFF', min: 200, max: 6500, step: 1, log: true, format: (v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${Math.round(v)}`) },
  { key: 'attack', label: 'ATTACK', min: 0.01, max: 0.9, step: 0.01, format: (v) => `${Math.round(v * 1000)}m` },
  { key: 'release', label: 'RELEASE', min: 0.15, max: 2.8, step: 0.02, format: (v) => `${v.toFixed(1)}s` },
  { key: 'detune', label: 'DETUNE', min: 0, max: 40, step: 1, format: (v) => `${Math.round(v)}c` },
  { key: 'reverb', label: 'REVERB', min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}` },
];

const LEAD_KNOBS: KnobSpec<Exclude<keyof LeadParams, 'wave' | 'level'>>[] = [
  { key: 'cutoff', label: 'CUTOFF', min: 300, max: 9000, step: 1, log: true, format: (v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${Math.round(v)}`) },
  { key: 'grit', label: 'GRIT', min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}` },
  { key: 'decay', label: 'DECAY', min: 0.06, max: 1.0, step: 0.01, format: (v) => `${Math.round(v * 1000)}m` },
  { key: 'glide', label: 'GLIDE', min: 0, max: 0.25, step: 0.005, format: (v) => `${Math.round(v * 1000)}m` },
  { key: 'delay', label: 'DELAY', min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}` },
];

const INITIAL_MUTES: MuteState = { drums: false, bass: false, pads: false, lead: false };
const INITIAL_DRUM_MUTES: DrumMuteState = {
  kick: false,
  snare: false,
  clap: false,
  ch: false,
  oh: false,
  perc: false,
};

export const App: React.FC = () => {
  const [activePatchIndex, setActivePatchIndex] = useState(0);
  const [patch, setPatch] = useState<Patch>(() => clonePatch(DEFAULT_PATCHES[0]));
  const [mutes, setMutes] = useState<MuteState>(INITIAL_MUTES);
  const [drumMutes, setDrumMutes] = useState<DrumMuteState>(INITIAL_DRUM_MUTES);
  const [playing, setPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [engine, setEngine] = useState<GrooveboxEngine | null>(null);

  const initialStateRef = useRef({ patch, mutes, drumMutes });

  useEffect(() => {
    const eng = new GrooveboxEngine(initialStateRef.current);
    setEngine(eng);
    return () => {
      eng.dispose();
    };
  }, []);

  useEffect(() => {
    engine?.syncState({ patch, mutes, drumMutes });
  }, [engine, patch, mutes, drumMutes]);

  useEffect(() => {
    if (!engine || !playing) return;
    let rafId = 0;
    const tick = () => {
      const step = engine.pollVisualStep();
      if (step !== null) {
        setCurrentStep(step);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [engine, playing]);

  const handleTogglePlay = useCallback(async () => {
    if (!engine) return;
    if (playing) {
      engine.stop();
      setPlaying(false);
    } else {
      await engine.start();
      setCurrentStep(0);
      setPlaying(true);
    }
  }, [engine, playing]);

  const handleSelectPatch = useCallback((index: number) => {
    const target = DEFAULT_PATCHES[index];
    if (!target) return;
    setActivePatchIndex(index);
    setPatch(clonePatch(target));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        void handleTogglePlay();
      } else if (e.key === '1' || e.key === '2' || e.key === '3') {
        handleSelectPatch(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, handleSelectPatch]);

  const toggleMute = (unit: UnitId) => {
    setMutes((prev) => ({ ...prev, [unit]: !prev[unit] }));
  };

  const toggleDrumLaneMute = (lane: DrumLaneId) => {
    setDrumMutes((prev) => ({ ...prev, [lane]: !prev[lane] }));
  };

  const toggleDrumStep = (lane: DrumLaneId, step: number, accentToggle = false) => {
    setPatch((prev) => {
      const row = prev.drums.pattern[lane].slice();
      const cell = row[step];
      if (accentToggle) {
        row[step] = cell.on ? { on: true, accent: !cell.accent } : { on: true, accent: true };
      } else {
        row[step] = { on: !cell.on, accent: !cell.on ? false : cell.accent };
      }
      return {
        ...prev,
        drums: {
          ...prev.drums,
          pattern: { ...prev.drums.pattern, [lane]: row },
        },
      };
    });
  };

  const changeDrumParam = <K extends keyof DrumParams>(key: K, value: DrumParams[K]) => {
    setPatch((prev) => ({
      ...prev,
      drums: { ...prev.drums, params: { ...prev.drums.params, [key]: value } },
    }));
  };

  const updateSynthPattern = (
    unit: 'bass' | 'lead',
    step: number,
    updater: (cell: SynthStep) => SynthStep
  ) => {
    setPatch((prev) => {
      const next = prev[unit].pattern.slice();
      next[step] = updater(next[step]);
      return { ...prev, [unit]: { ...prev[unit], pattern: next } };
    });
  };

  const updatePadPattern = (step: number, updater: (cell: PadStep) => PadStep) => {
    setPatch((prev) => {
      const next = prev.pads.pattern.slice();
      next[step] = updater(next[step]);
      return { ...prev, pads: { ...prev.pads, pattern: next } };
    });
  };

  const factoryPatch = DEFAULT_PATCHES[activePatchIndex];

  return (
    <main className="studio-desk">
      <div className="rack-frame">
        <MasterBar
          engine={engine}
          patches={DEFAULT_PATCHES}
          activePatchIndex={activePatchIndex}
          patch={patch}
          playing={playing}
          currentStep={currentStep}
          onTogglePlay={() => void handleTogglePlay()}
          onSelectPatch={handleSelectPatch}
          onChangeBpm={(bpm) => setPatch((p) => ({ ...p, bpm }))}
          onChangeSwing={(swing) => setPatch((p) => ({ ...p, swing }))}
          onChangeDrive={(masterDrive) => setPatch((p) => ({ ...p, masterDrive }))}
          onChangeVolume={(masterVolume) => setPatch((p) => ({ ...p, masterVolume }))}
        />

        <div className="units-grid">
          <DrumUnit
            engine={engine}
            params={patch.drums.params}
            defaults={factoryPatch.drums.params}
            pattern={patch.drums.pattern}
            muted={mutes.drums}
            drumMutes={drumMutes}
            playing={playing}
            currentStep={currentStep}
            onToggleMute={() => toggleMute('drums')}
            onToggleLaneMute={toggleDrumLaneMute}
            onToggleStep={toggleDrumStep}
            onChangeParam={changeDrumParam}
          />

          <SynthUnit<BassParams>
            id="bass"
            title="BASS-04"
            subtitle="MONO LADDER SUB SYNTH"
            accent="#3ce69c"
            engine={engine}
            params={patch.bass.params}
            defaults={factoryPatch.bass.params}
            waveOptions={[
              { value: 'saw', label: 'SAW' },
              { value: 'sqr', label: 'SQR' },
              { value: 'fm', label: 'FM' },
            ]}
            knobs={BASS_KNOBS}
            pattern={patch.bass.pattern}
            pitchOptions={BASS_NOTES}
            mode="synth"
            supportsSlide
            muted={mutes.bass}
            playing={playing}
            currentStep={currentStep}
            oledShapeValue={Math.min(1, Math.log(patch.bass.params.cutoff / 60) / Math.log(4500 / 60))}
            oledDecayValue={Math.min(1, patch.bass.params.decay / 0.75)}
            oledRightText={`RES ${patch.bass.params.reso.toFixed(1)}`}
            onToggleMute={() => toggleMute('bass')}
            onChangeWave={(wave) =>
              setPatch((p) => ({ ...p, bass: { ...p.bass, params: { ...p.bass.params, wave } } }))
            }
            onChangeParam={(key, value) =>
              setPatch((p) => ({ ...p, bass: { ...p.bass, params: { ...p.bass.params, [key]: value } } }))
            }
            onToggleStep={(s) => updateSynthPattern('bass', s, (c) => ({ ...c, on: !c.on }))}
            onUpdateStep={(s, upd) =>
              updateSynthPattern('bass', s, (c) => ({
                ...c,
                ...(upd.on !== undefined ? { on: upd.on } : {}),
                ...(upd.note !== undefined ? { note: upd.note } : {}),
                ...(upd.accent !== undefined ? { accent: upd.accent } : {}),
                ...(upd.slide !== undefined ? { slide: upd.slide } : {}),
              }))
            }
          />

          <SynthUnit<PadParams>
            id="pads"
            title="PADS-04"
            subtitle="POLY STEREO CHORD SYNTH"
            accent="#59a7ff"
            engine={engine}
            params={patch.pads.params}
            defaults={factoryPatch.pads.params}
            waveOptions={[
              { value: 'warm', label: 'WARM' },
              { value: 'tape', label: 'TAPE' },
              { value: 'glass', label: 'GLASS' },
            ]}
            knobs={PAD_KNOBS}
            pattern={patch.pads.pattern}
            pitchOptions={CHORD_NAMES}
            mode="pad"
            muted={mutes.pads}
            playing={playing}
            currentStep={currentStep}
            oledShapeValue={Math.min(1, Math.log(patch.pads.params.cutoff / 200) / Math.log(6500 / 200))}
            oledDecayValue={Math.min(1, patch.pads.params.release / 2.8)}
            oledRightText={`REV ${Math.round(patch.pads.params.reverb * 100)}%`}
            onToggleMute={() => toggleMute('pads')}
            onChangeWave={(wave) =>
              setPatch((p) => ({ ...p, pads: { ...p.pads, params: { ...p.pads.params, wave } } }))
            }
            onChangeParam={(key, value) =>
              setPatch((p) => ({ ...p, pads: { ...p.pads, params: { ...p.pads.params, [key]: value } } }))
            }
            onToggleStep={(s) => updatePadPattern(s, (c) => ({ ...c, on: !c.on }))}
            onUpdateStep={(s, upd) =>
              updatePadPattern(s, (c) => ({
                ...c,
                ...(upd.on !== undefined ? { on: upd.on } : {}),
                ...(upd.chord !== undefined ? { chord: upd.chord } : {}),
                ...(upd.tie !== undefined ? { tie: upd.tie } : {}),
              }))
            }
          />

          <SynthUnit<LeadParams>
            id="lead"
            title="LEAD-04"
            subtitle="DUAL / FM ECHO LEAD SYNTH"
            accent="#ff4fa3"
            engine={engine}
            params={patch.lead.params}
            defaults={factoryPatch.lead.params}
            waveOptions={[
              { value: 'saw', label: 'SAW' },
              { value: 'pulse', label: 'PLS' },
              { value: 'fm', label: 'FM' },
            ]}
            knobs={LEAD_KNOBS}
            pattern={patch.lead.pattern}
            pitchOptions={LEAD_NOTES}
            mode="synth"
            muted={mutes.lead}
            playing={playing}
            currentStep={currentStep}
            oledShapeValue={patch.lead.params.grit}
            oledDecayValue={Math.min(1, patch.lead.params.decay / 1.0)}
            oledRightText={`DLY ${Math.round(patch.lead.params.delay * 100)}%`}
            onToggleMute={() => toggleMute('lead')}
            onChangeWave={(wave) =>
              setPatch((p) => ({ ...p, lead: { ...p.lead, params: { ...p.lead.params, wave } } }))
            }
            onChangeParam={(key, value) =>
              setPatch((p) => ({ ...p, lead: { ...p.lead, params: { ...p.lead.params, [key]: value } } }))
            }
            onToggleStep={(s) => updateSynthPattern('lead', s, (c) => ({ ...c, on: !c.on }))}
            onUpdateStep={(s, upd) =>
              updateSynthPattern('lead', s, (c) => ({
                ...c,
                ...(upd.on !== undefined ? { on: upd.on } : {}),
                ...(upd.note !== undefined ? { note: upd.note } : {}),
                ...(upd.accent !== undefined ? { accent: upd.accent } : {}),
              }))
            }
          />
        </div>

        <footer className="desk-footer">
          <span>SPACE: PLAY/STOP</span>
          <span>1 / 2 / 3: SWITCH PATCH</span>
          <span>DRAG KNOBS · DOUBLE-CLICK RESET</span>
          <span>WHEEL ON PAD: PITCH / CHORD</span>
        </footer>
      </div>
    </main>
  );
};
