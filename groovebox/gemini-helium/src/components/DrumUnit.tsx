import React from 'react';
import { GrooveboxEngine } from '../audio/engine';
import {
  DRUM_LANES,
  DrumLaneId,
  DrumMuteState,
  DrumParams,
  DrumStep,
  STEPS,
} from '../types';
import { Fader } from './Fader';
import { Knob } from './Knob';
import { OledScope } from './OledScope';

const ACCENT = '#ff7a3d';

interface DrumUnitProps {
  engine: GrooveboxEngine | null;
  params: DrumParams;
  defaults: DrumParams;
  pattern: Record<DrumLaneId, DrumStep[]>;
  muted: boolean;
  drumMutes: DrumMuteState;
  playing: boolean;
  currentStep: number;
  onToggleMute: () => void;
  onToggleLaneMute: (lane: DrumLaneId) => void;
  onToggleStep: (lane: DrumLaneId, step: number, accentToggle?: boolean) => void;
  onChangeParam: <K extends keyof DrumParams>(key: K, value: DrumParams[K]) => void;
}

export const DrumUnit: React.FC<DrumUnitProps> = ({
  engine,
  params,
  defaults,
  pattern,
  muted,
  drumMutes,
  playing,
  currentStep,
  onToggleMute,
  onToggleLaneMute,
  onToggleStep,
  onChangeParam,
}) => {
  return (
    <section className={`unit-chassis unit-drums ${muted ? 'is-muted' : ''}`}>
      <div className="screw screw-tl" />
      <div className="screw screw-tr" />
      <div className="screw screw-bl" />
      <div className="screw screw-br" />

      <div className="unit-header">
        <div className="unit-title-group">
          <span
            className={`unit-led ${playing && !muted ? 'is-live' : ''}`}
            style={{ '--accent': ACCENT } as React.CSSProperties}
          />
          <div>
            <h2 className="unit-title">DRUM-04</h2>
            <p className="unit-subtitle">6-LANE ANALOG RHYTHM ENGINE</p>
          </div>
        </div>
        <div className="unit-controls-right">
          <span className="unit-hint">SHIFT-CLICK: ACCENT</span>
          <button
            type="button"
            className={`mute-btn ${muted ? 'is-active' : ''}`}
            onClick={onToggleMute}
          >
            {muted ? 'MUTED' : 'MUTE'}
          </button>
        </div>
      </div>

      <div className="unit-top-strip">
        <div className="drum-oled">
          <OledScope
            engine={engine}
            color={ACCENT}
            playing={playing}
            unit="drums"
            shapeValue={params.tone}
            energyDecay={Math.min(1, params.decay / 2)}
            muted={muted}
            labelLeft={`TUNE ${params.tune > 0 ? `+${params.tune}` : params.tune}ST`}
            labelRight={muted ? 'OFF' : 'KIT ACTIVE'}
            height={54}
          />
        </div>

        <div className="knob-bank">
          <Knob
            label="TUNE"
            value={params.tune}
            min={-12}
            max={12}
            step={1}
            defaultValue={defaults.tune}
            size={42}
            color={ACCENT}
            format={(v) => `${v > 0 ? `+${v}` : v}st`}
            onChange={(v) => onChangeParam('tune', v)}
          />
          <Knob
            label="PUNCH"
            value={params.punch}
            min={0}
            max={1}
            step={0.01}
            defaultValue={defaults.punch}
            size={42}
            color={ACCENT}
            format={(v) => `${Math.round(v * 100)}`}
            onChange={(v) => onChangeParam('punch', v)}
          />
          <Knob
            label="DECAY"
            value={params.decay}
            min={0.25}
            max={2.0}
            step={0.01}
            defaultValue={defaults.decay}
            size={42}
            color={ACCENT}
            format={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => onChangeParam('decay', v)}
          />
          <Knob
            label="TONE"
            value={params.tone}
            min={0}
            max={1}
            step={0.01}
            defaultValue={defaults.tone}
            size={42}
            color={ACCENT}
            format={(v) => `${Math.round(v * 100)}`}
            onChange={(v) => onChangeParam('tone', v)}
          />
          <Knob
            label="DRIVE"
            value={params.drive}
            min={0}
            max={1}
            step={0.01}
            defaultValue={defaults.drive}
            size={42}
            color={ACCENT}
            format={(v) => `${Math.round(v * 100)}`}
            onChange={(v) => onChangeParam('drive', v)}
          />
        </div>

        <Fader
          label="LVL"
          value={params.level}
          defaultValue={defaults.level}
          color={ACCENT}
          compact
          onChange={(v) => onChangeParam('level', v)}
        />
      </div>

      <div className="drum-matrix">
        {/* Step chase LED ruler */}
        <div className="drum-ruler">
          <div className="drum-lane-spacer" />
          <div className="step-leds-row">
            {Array.from({ length: STEPS }, (_, s) => {
              const isCurrent = playing && currentStep === s;
              const isQuarter = s % 4 === 0;
              return (
                <div
                  key={s}
                  className={`step-led-col ${isCurrent ? 'is-current' : ''} ${isQuarter ? 'is-beat' : ''}`}
                >
                  <span className="step-led" style={{ '--accent': ACCENT } as React.CSSProperties} />
                  <span className="step-num">{s + 1}</span>
                </div>
              );
            })}
          </div>
        </div>

        {DRUM_LANES.map((lane) => {
          const laneMuted = drumMutes[lane.id];
          return (
            <div key={lane.id} className={`drum-row ${laneMuted ? 'lane-muted' : ''}`}>
              <button
                type="button"
                className={`lane-label-btn ${laneMuted ? 'is-muted' : ''}`}
                onClick={() => onToggleLaneMute(lane.id)}
                title={`Mute/unmute ${lane.name}`}
              >
                <span className="lane-dot" />
                <span>{lane.label}</span>
              </button>
              <div className="drum-steps-row">
                {pattern[lane.id].map((cell, s) => {
                  const isCurrent = playing && currentStep === s;
                  const beatGroup = Math.floor(s / 4) % 2 === 1;
                  return (
                    <button
                      key={s}
                      type="button"
                      className={[
                        'drum-pad',
                        cell.on ? 'is-on' : '',
                        cell.accent && cell.on ? 'is-accent' : '',
                        isCurrent ? 'is-playhead' : '',
                        beatGroup ? 'is-alt-bar' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={(e) => onToggleStep(lane.id, s, e.shiftKey)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        onToggleStep(lane.id, s, true);
                      }}
                      aria-label={`${lane.name} step ${s + 1}`}
                      aria-pressed={cell.on}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
