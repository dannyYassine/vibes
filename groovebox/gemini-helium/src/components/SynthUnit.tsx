import React, { useState } from 'react';
import { GrooveboxEngine } from '../audio/engine';
import { formatShortChord, stepList } from '../music';
import { KnobSpec, PadStep, STEPS, SynthStep, UnitId } from '../types';
import { Fader } from './Fader';
import { Knob } from './Knob';
import { OledScope } from './OledScope';

interface SynthUnitProps<P extends { wave: string; level: number }> {
  id: Exclude<UnitId, 'drums'>;
  title: string;
  subtitle: string;
  accent: string;
  engine: GrooveboxEngine | null;
  params: P;
  defaults: P;
  waveOptions: { value: P['wave']; label: string }[];
  knobs: KnobSpec<Exclude<keyof P, 'wave' | 'level'> & string>[];
  pattern: (SynthStep | PadStep)[];
  pitchOptions: string[];
  mode: 'synth' | 'pad';
  supportsSlide?: boolean;
  muted: boolean;
  playing: boolean;
  currentStep: number;
  oledShapeValue: number;
  oledDecayValue: number;
  oledRightText: string;
  onToggleMute: () => void;
  onChangeWave: (wave: P['wave']) => void;
  onChangeParam: (key: keyof P, value: number) => void;
  onToggleStep: (step: number) => void;
  onUpdateStep: (step: number, patch: Partial<SynthStep & PadStep>) => void;
}

export function SynthUnit<P extends { wave: string; level: number }>({
  id,
  title,
  subtitle,
  accent,
  engine,
  params,
  defaults,
  waveOptions,
  knobs,
  pattern,
  pitchOptions,
  mode,
  supportsSlide = false,
  muted,
  playing,
  currentStep,
  oledShapeValue,
  oledDecayValue,
  oledRightText,
  onToggleMute,
  onChangeWave,
  onChangeParam,
  onToggleStep,
  onUpdateStep,
}: SynthUnitProps<P>) {
  const [selectedStep, setSelectedStep] = useState<number>(() => {
    const firstActive = pattern.findIndex((s) => s.on);
    return firstActive >= 0 ? firstActive : 0;
  });

  const activeCell = pattern[selectedStep] as SynthStep & PadStep;
  const activeValue = mode === 'pad' ? activeCell.chord : activeCell.note;
  const activeLabel = mode === 'pad' ? formatShortChord(activeValue) : activeValue;

  const nudgePitch = (stepIdx: number, delta: number) => {
    const cell = pattern[stepIdx] as SynthStep & PadStep;
    const current = mode === 'pad' ? cell.chord : cell.note;
    const next = stepList(pitchOptions, current, delta);
    if (mode === 'pad') {
      onUpdateStep(stepIdx, { chord: next, on: true });
    } else {
      onUpdateStep(stepIdx, { note: next, on: true });
    }
  };

  return (
    <section
      className={`unit-chassis unit-${id} ${muted ? 'is-muted' : ''}`}
      style={{ '--accent': accent } as React.CSSProperties}
    >
      <div className="screw screw-tl" />
      <div className="screw screw-tr" />
      <div className="screw screw-bl" />
      <div className="screw screw-br" />

      <div className="unit-header">
        <div className="unit-title-group">
          <span
            className={`unit-led ${playing && !muted ? 'is-live' : ''}`}
            style={{ '--accent': accent } as React.CSSProperties}
          />
          <div>
            <h2 className="unit-title">{title}</h2>
            <p className="unit-subtitle">{subtitle}</p>
          </div>
        </div>
        <div className="unit-controls-right">
          <div className="wave-switch" role="group" aria-label={`${title} waveform`}>
            {waveOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`wave-btn ${params.wave === opt.value ? 'is-active' : ''}`}
                onClick={() => onChangeWave(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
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
        <div className="synth-oled">
          <OledScope
            engine={engine}
            color={accent}
            playing={playing}
            unit={id}
            shapeValue={oledShapeValue}
            energyDecay={oledDecayValue}
            muted={muted}
            labelLeft={params.wave.toUpperCase()}
            labelRight={muted ? 'MUTED' : oledRightText}
            height={54}
          />
        </div>

        <div className="knob-bank">
          {knobs.map((k) => {
            const numericVal = Number(params[k.key]);
            const numericDefault = Number(defaults[k.key]);
            return (
              <Knob
                key={k.key}
                label={k.label}
                value={numericVal}
                min={k.min}
                max={k.max}
                step={k.step}
                defaultValue={numericDefault}
                log={k.log}
                size={42}
                color={accent}
                format={k.format}
                onChange={(v) => onChangeParam(k.key, v)}
              />
            );
          })}
        </div>

        <Fader
          label="LVL"
          value={params.level}
          defaultValue={defaults.level}
          color={accent}
          compact
          onChange={(v) => onChangeParam('level', v)}
        />
      </div>

      {/* Selected-step pitch & articulation bar */}
      <div className="step-inspector">
        <div className="inspector-step">
          <span className="inspector-tag">STEP</span>
          <span className="inspector-val">{String(selectedStep + 1).padStart(2, '0')}</span>
        </div>

        <div className="inspector-pitch">
          <button
            type="button"
            className="mini-btn"
            onClick={() => nudgePitch(selectedStep, -1)}
            aria-label={mode === 'pad' ? 'Previous chord' : 'Lower pitch'}
          >
            −
          </button>
          <span className="inspector-note" style={{ color: accent }}>
            {activeLabel}
          </span>
          <button
            type="button"
            className="mini-btn"
            onClick={() => nudgePitch(selectedStep, 1)}
            aria-label={mode === 'pad' ? 'Next chord' : 'Raise pitch'}
          >
            +
          </button>
        </div>

        <div className="inspector-flags">
          {mode === 'pad' ? (
            <button
              type="button"
              className={`flag-btn ${activeCell.tie ? 'is-active' : ''}`}
              onClick={() => onUpdateStep(selectedStep, { tie: !activeCell.tie })}
            >
              TIE
            </button>
          ) : (
            <>
              <button
                type="button"
                className={`flag-btn ${activeCell.accent ? 'is-active' : ''}`}
                onClick={() => onUpdateStep(selectedStep, { accent: !activeCell.accent })}
              >
                ACC
              </button>
              {supportsSlide && (
                <button
                  type="button"
                  className={`flag-btn ${activeCell.slide ? 'is-active' : ''}`}
                  onClick={() => onUpdateStep(selectedStep, { slide: !activeCell.slide })}
                >
                  SLIDE
                </button>
              )}
            </>
          )}
        </div>
        <span className="inspector-tip">WHEEL: {mode === 'pad' ? 'CHORD' : 'PITCH'}</span>
      </div>

      {/* 16 tactile melodic step pads */}
      <div className="synth-steps-grid">
        {Array.from({ length: STEPS }, (_, s) => {
          const cell = pattern[s] as SynthStep & PadStep;
          const isCurrent = playing && currentStep === s;
          const isSelected = selectedStep === s;
          const isBeat = s % 4 === 0;
          const label = mode === 'pad' ? formatShortChord(cell.chord) : cell.note;
          return (
            <div
              key={s}
              className={`synth-step-col ${isBeat ? 'is-beat' : ''}`}
            >
              <span
                className={`step-led ${isCurrent ? 'is-current' : ''} ${cell.on ? 'has-note' : ''}`}
              />
              <button
                type="button"
                className={[
                  'synth-pad',
                  cell.on ? 'is-on' : '',
                  isCurrent ? 'is-playhead' : '',
                  isSelected ? 'is-selected' : '',
                  cell.accent && cell.on ? 'is-accent' : '',
                  cell.slide && cell.on ? 'is-slide' : '',
                  cell.tie && cell.on ? 'is-tie' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => {
                  setSelectedStep(s);
                  onToggleStep(s);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setSelectedStep(s);
                }}
                onWheel={(e) => {
                  e.preventDefault();
                  setSelectedStep(s);
                  nudgePitch(s, e.deltaY < 0 ? 1 : -1);
                }}
                aria-label={`${title} step ${s + 1} ${cell.on ? label : 'off'}`}
                aria-pressed={cell.on}
              >
                <span className="pad-step-idx">{s + 1}</span>
                <span className="pad-note">{cell.on ? label : '·'}</span>
                <span className="pad-badges">
                  {cell.on && cell.accent && <span className="badge-dot" title="Accent" />}
                  {cell.on && cell.slide && <span className="badge-slide" title="Slide">~</span>}
                  {cell.on && cell.tie && <span className="badge-slide" title="Tie">→</span>}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
