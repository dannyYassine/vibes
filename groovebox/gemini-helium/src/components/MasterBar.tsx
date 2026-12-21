import React from 'react';
import { GrooveboxEngine } from '../audio/engine';
import { clamp } from '../music';
import { Patch } from '../types';
import { Knob } from './Knob';
import { OledScope } from './OledScope';

interface MasterBarProps {
  engine: GrooveboxEngine | null;
  patches: Patch[];
  activePatchIndex: number;
  patch: Patch;
  playing: boolean;
  currentStep: number;
  onTogglePlay: () => void;
  onSelectPatch: (index: number) => void;
  onChangeBpm: (bpm: number) => void;
  onChangeSwing: (swing: number) => void;
  onChangeDrive: (drive: number) => void;
  onChangeVolume: (vol: number) => void;
}

export const MasterBar: React.FC<MasterBarProps> = ({
  engine,
  patches,
  activePatchIndex,
  patch,
  playing,
  currentStep,
  onTogglePlay,
  onSelectPatch,
  onChangeBpm,
  onChangeSwing,
  onChangeDrive,
  onChangeVolume,
}) => {
  const isBeat = playing && currentStep % 4 === 0;

  return (
    <header className="master-bar">
      <div className="brand-block">
        <div className="screw screw-sm" />
        <div className="brand-text">
          <div className="brand-title">
            <span className={`power-led ${playing ? 'led-on' : ''}`} />
            <span>HELIUM-04</span>
          </div>
          <div className="brand-sub">QUAD ANALOG WORKSTATION</div>
        </div>
      </div>

      <div className="transport-cluster">
        <button
          type="button"
          className={`play-btn ${playing ? 'is-playing' : ''}`}
          onClick={onTogglePlay}
          aria-label={playing ? 'Stop playback' : 'Start playback'}
          title="Play / Stop (Space)"
        >
          {playing ? (
            <svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true">
              <rect x="3" y="3" width="12" height="12" rx="1.8" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true">
              <path d="M4 2.5L15.5 9L4 15.5V2.5Z" fill="currentColor" />
            </svg>
          )}
          <span>{playing ? 'STOP' : 'PLAY'}</span>
        </button>

        <div
          className="bpm-display"
          onWheel={(e) => {
            e.preventDefault();
            onChangeBpm(clamp(patch.bpm + (e.deltaY < 0 ? 1 : -1), 70, 170));
          }}
          title="Scroll or click +/- to adjust BPM"
        >
          <button
            type="button"
            className="bpm-nudge"
            onClick={() => onChangeBpm(clamp(patch.bpm - 1, 70, 170))}
            aria-label="Decrease BPM"
          >
            −
          </button>
          <div className="bpm-readout">
            <div className="bpm-num">{patch.bpm}</div>
            <div className="bpm-meta">
              <span className={`beat-dot ${isBeat ? 'is-beat' : ''}`} />
              <span>BPM · {patch.key}</span>
            </div>
          </div>
          <button
            type="button"
            className="bpm-nudge"
            onClick={() => onChangeBpm(clamp(patch.bpm + 1, 70, 170))}
            aria-label="Increase BPM"
          >
            +
          </button>
        </div>
      </div>

      <div className="patch-bank" role="group" aria-label="Patch bank">
        {patches.map((p, idx) => {
          const active = idx === activePatchIndex;
          return (
            <button
              key={p.id}
              type="button"
              className={`patch-btn ${active ? 'is-active' : ''}`}
              onClick={() => onSelectPatch(idx)}
              title={`Load patch ${p.slot}: ${p.name} (key ${idx + 1})`}
            >
              <div className="patch-led-bar" />
              <div className="patch-slot-row">
                <span className="patch-slot">{p.slot}</span>
                <span className="patch-bpm">{p.bpm}</span>
              </div>
              <div className="patch-name">{p.name}</div>
              <div className="patch-sub">{p.subtitle}</div>
            </button>
          );
        })}
      </div>

      <div className="master-scope-wrap">
        <OledScope
          engine={engine}
          color="#ffb15c"
          playing={playing}
          labelLeft={`STEP ${String(currentStep + 1).padStart(2, '0')}/16`}
          labelRight={playing ? 'LIVE OUT' : 'STANDBY'}
          height={54}
        />
      </div>

      <div className="master-knobs">
        <Knob
          label="SWING"
          value={patch.swing}
          min={0}
          max={0.35}
          step={0.01}
          defaultValue={patches[activePatchIndex].swing}
          size={42}
          color="#ffb15c"
          format={(v) => `${Math.round((v / 0.35) * 100)}%`}
          onChange={onChangeSwing}
        />
        <Knob
          label="DRIVE"
          value={patch.masterDrive}
          min={0}
          max={1}
          step={0.01}
          defaultValue={patches[activePatchIndex].masterDrive}
          size={42}
          color="#ffb15c"
          format={(v) => `${Math.round(v * 100)}`}
          onChange={onChangeDrive}
        />
        <Knob
          label="MASTER"
          value={patch.masterVolume}
          min={0}
          max={1}
          step={0.01}
          defaultValue={patches[activePatchIndex].masterVolume}
          size={42}
          color="#ffcf88"
          format={(v) => `${Math.round(v * 100)}`}
          onChange={onChangeVolume}
        />
      </div>
    </header>
  );
};
