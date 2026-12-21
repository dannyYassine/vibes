import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/share-tech-mono/400.css';
import './styles.css';

import { AudioEngine } from '@/audio/engine';
import {
  DEFAULT_PATCHES,
  UNIT_ORDER,
  midiToFreq,
  midiToNote,
  type DrumVoice,
  type Patch,
  type UnitId,
} from '@/data/patches';

interface KnobConfig {
  key: string;
  label: string;
  format: (value: number) => string;
}

interface UnitMeta {
  id: UnitId;
  index: string;
  name: string;
  model: string;
  tagline: string;
  accent: string;
  rgb: string;
  shortcut: string;
  knobs: KnobConfig[];
}

const ARC_PATH = 'M 21.72 78.28 A 40 40 0 1 1 78.28 78.28';

const pct = (value: number): string => `${Math.round(value * 100)}%`;
const hz = (value: number, base: number, octaves: number): string => {
  const freq = base * 2 ** (value * octaves);
  return freq >= 1000 ? `${(freq / 1000).toFixed(1)}k` : `${Math.round(freq)}Hz`;
};
const sec = (value: number, base: number, span: number): string =>
  `${(base + value * span).toFixed(2)}s`;

const UNIT_META: Record<UnitId, UnitMeta> = {
  drums: {
    id: 'drums',
    index: '01',
    name: 'DRUMS',
    model: '4-VOICE RHYTHM COMPUTER',
    tagline: 'K KICK S SNARE H HAT O OPEN P PERC',
    accent: '#ff7a45',
    rgb: '255, 122, 69',
    shortcut: 'Q',
    knobs: [
      {
        key: 'tune',
        label: 'TUNE',
        format: (v) => {
          const semitones = Math.round((v - 0.5) * 24);
          return `${semitones > 0 ? '+' : ''}${semitones === 0 ? '0' : semitones} st`;
        },
      },
      { key: 'decay', label: 'DECAY', format: (v) => sec(v, 0.1, 0.55) },
      { key: 'snare', label: 'SNARE', format: pct },
      { key: 'grit', label: 'GRIT', format: pct },
    ],
  },
  bass: {
    id: 'bass',
    index: '02',
    name: 'BASS',
    model: 'MONO SUB SYNTH',
    tagline: 'SAW + SQUARE + SUB',
    accent: '#4cd7e8',
    rgb: '76, 215, 232',
    shortcut: 'W',
    knobs: [
      { key: 'cutoff', label: 'CUTOFF', format: (v) => hz(v, 90, 5.7) },
      { key: 'resonance', label: 'RESO', format: (v) => (0.6 + v * 14).toFixed(1) },
      { key: 'decay', label: 'DECAY', format: (v) => sec(v, 0.04, 0.9) },
      { key: 'drive', label: 'DRIVE', format: pct },
    ],
  },
  pads: {
    id: 'pads',
    index: '03',
    name: 'PADS',
    model: 'POLY CHORD ENGINE',
    tagline: 'DETUNED SAWS · STEREO',
    accent: '#d58bff',
    rgb: '213, 139, 255',
    shortcut: 'E',
    knobs: [
      { key: 'cutoff', label: 'CUTOFF', format: (v) => hz(v, 120, 5.8) },
      { key: 'attack', label: 'ATTACK', format: (v) => sec(v, 0.01, 0.9) },
      { key: 'release', label: 'RELEASE', format: (v) => sec(v, 0.06, 1.25) },
      { key: 'space', label: 'SPACE', format: pct },
    ],
  },
  lead: {
    id: 'lead',
    index: '04',
    name: 'LEAD',
    model: 'DELAY MONO SYNTH',
    tagline: 'PLUCK · TEMPO DELAY',
    accent: '#c9f26b',
    rgb: '201, 242, 107',
    shortcut: 'R',
    knobs: [
      { key: 'cutoff', label: 'CUTOFF', format: (v) => hz(v, 150, 5.4) },
      { key: 'resonance', label: 'RESO', format: (v) => (0.6 + v * 12).toFixed(1) },
      { key: 'decay', label: 'DECAY', format: (v) => sec(v, 0.03, 0.8) },
      { key: 'delay', label: 'DELAY', format: pct },
    ],
  },
};

const DRUM_ABBR: Record<DrumVoice, string> = {
  kick: 'K',
  snare: 'S',
  hat: 'H',
  openhat: 'O',
  perc: 'P',
};

const DRUM_FULL: Record<DrumVoice, string> = {
  kick: 'KICK',
  snare: 'SNARE',
  hat: 'HAT',
  openhat: 'OPEN HAT',
  perc: 'PERC',
};

const patches: Patch[] = structuredClone(DEFAULT_PATCHES);
const factoryPatches: Patch[] = structuredClone(DEFAULT_PATCHES);
const muted: Record<UnitId, boolean> = { drums: false, bass: false, pads: false, lead: false };
let activeIndex = 0;
let playing = false;
let lastStep = -1;
let masterVolume = 0.8;

const engine = new AudioEngine(patches[0], muted);
engine.onStep = (step) => {
  lastStep = step;
  updateStepVisuals(step);
};

function currentPatch(): Patch {
  return patches[activeIndex];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function activeCount(patch: Patch, unitId: UnitId): number {
  return patch.units[unitId].steps.filter(Boolean).length;
}

function stepLabel(unitId: UnitId, step: number): string {
  const unit = currentPatch().units[unitId];
  if (unitId === 'drums') {
    const voices = (unit as Patch['units']['drums']).voices[step];
    const primary = (['kick', 'snare', 'openhat', 'hat', 'perc'] as DrumVoice[]).find((voice) =>
      voices.includes(voice),
    );
    return primary ? DRUM_ABBR[primary] : '·';
  }
  if (unitId === 'pads') return midiToNote((unit as Patch['units']['pads']).chords[step][0]);
  return midiToNote((unit as Patch['units']['bass'] | Patch['units']['lead']).notes[step]);
}

function stepTitle(unitId: UnitId, step: number): string {
  const unit = currentPatch().units[unitId];
  if (unitId === 'drums') {
    const voices = (unit as Patch['units']['drums']).voices[step];
    return voices.length > 0
      ? voices.map((voice) => DRUM_FULL[voice]).join(' + ')
      : 'No drum voice on this step';
  }
  if (unitId === 'pads') {
    return (unit as Patch['units']['pads']).chords[step].map(midiToNote).join(' ');
  }
  const note = (unit as Patch['units']['bass'] | Patch['units']['lead']).notes[step];
  return `${midiToNote(note)} · ${midiToFreq(note).toFixed(1)} Hz`;
}

function screenContent(
  unitId: UnitId,
  step: number,
): { top: string; bottom: string; hit: boolean } {
  const meta = UNIT_META[unitId];
  if (muted[unitId]) {
    return {
      top: step >= 0 ? `MUTED · STEP ${pad2(step + 1)}/16` : 'MUTED',
      bottom: 'OUTPUT SILENCED',
      hit: false,
    };
  }
  if (step < 0) {
    return {
      top: 'STANDBY',
      bottom:
        unitId === 'drums'
          ? meta.tagline
          : `${meta.tagline} · ${activeCount(currentPatch(), unitId)} ON`,
      hit: false,
    };
  }
  const unit = currentPatch().units[unitId];
  const active = unit.steps[step];
  if (!active) {
    return { top: `STEP ${pad2(step + 1)}/16`, bottom: 'REST', hit: false };
  }
  if (unitId === 'drums') {
    const voices = (unit as Patch['units']['drums']).voices[step];
    return {
      top: `STEP ${pad2(step + 1)}/16`,
      bottom: voices.map((voice) => DRUM_FULL[voice]).join(' + ') || '—',
      hit: true,
    };
  }
  if (unitId === 'pads') {
    const chord = (unit as Patch['units']['pads']).chords[step];
    return {
      top: `STEP ${pad2(step + 1)}/16`,
      bottom: chord.map(midiToNote).join(' '),
      hit: true,
    };
  }
  const note = (unit as Patch['units']['bass'] | Patch['units']['lead']).notes[step];
  return {
    top: `STEP ${pad2(step + 1)}/16`,
    bottom: `${midiToNote(note)} · ${midiToFreq(note).toFixed(1)} Hz`,
    hit: true,
  };
}

function knobMarkup(meta: UnitMeta, config: KnobConfig, value: number): string {
  const valueText = config.format(value);
  return `
    <div class="knob" data-knob="${config.key}" role="slider" tabindex="0"
      aria-label="${meta.name} ${config.label}" aria-valuemin="0" aria-valuemax="100"
      aria-valuenow="${Math.round(value * 100)}" aria-valuetext="${valueText}">
      <div class="knob-wrap">
        <svg class="knob-arc" viewBox="0 0 100 100" aria-hidden="true">
          <path class="arc-track" d="${ARC_PATH}" />
          <path class="arc-fill" d="${ARC_PATH}" pathLength="100" stroke-dasharray="${(value * 100).toFixed(1)} 100" />
        </svg>
        <div class="knob-rotor" style="transform: rotate(${(-135 + value * 270).toFixed(1)}deg)">
          <div class="knob-cap"><span class="knob-notch"></span></div>
        </div>
      </div>
      <span class="knob-label">${config.label}</span>
      <span class="knob-value" data-knob-value>${valueText}</span>
    </div>`;
}

function stepMarkup(unitId: UnitId, step: number): string {
  const active = currentPatch().units[unitId].steps[step];
  return `
    <button class="step ${active ? 'is-on' : ''}" type="button" data-step="${step}"
      aria-label="Step ${step + 1} ${active ? 'on' : 'off'}" aria-pressed="${active}"
      title="${stepTitle(unitId, step)}">
      <span class="step-led"></span>
      <span class="step-note">${stepLabel(unitId, step)}</span>
      <span class="step-num">${step + 1}</span>
    </button>`;
}

function unitMarkup(unitId: UnitId): string {
  const meta = UNIT_META[unitId];
  const unit = currentPatch().units[unitId];
  const params = unit.params as unknown as Record<string, number>;
  const knobs = meta.knobs
    .map((config) => knobMarkup(meta, config, params[config.key]))
    .join('');
  const stepGroups = [0, 1, 2, 3]
    .map((group) => {
      const steps = [0, 1, 2, 3]
        .map((offset) => stepMarkup(unitId, group * 4 + offset))
        .join('');
      return `<div class="step-group">${steps}</div>`;
    })
    .join('');

  return `
    <section class="unit unit-${unitId} ${muted[unitId] ? 'is-muted' : ''}" data-unit="${unitId}"
      style="--accent: ${meta.accent}; --accent-rgb: ${meta.rgb}">
      <span class="screw screw-tl" aria-hidden="true"></span>
      <span class="screw screw-tr" aria-hidden="true"></span>
      <span class="screw screw-bl" aria-hidden="true"></span>
      <span class="screw screw-br" aria-hidden="true"></span>
      <header class="unit-head">
        <div class="unit-title">
          <span class="unit-index">${meta.index}</span>
          <div class="unit-name-wrap">
            <h2 class="unit-name">${meta.name}</h2>
            <span class="unit-model">${meta.model}</span>
          </div>
        </div>
        <div class="unit-screen" data-screen>
          <span class="screen-step" data-screen-step>STANDBY</span>
          <span class="screen-notes" data-screen-notes>${meta.tagline}</span>
        </div>
        <div class="unit-actions">
          <button class="audition-btn" data-audition type="button" title="Audition ${meta.name} voice">
            <span class="audition-icon">▶</span> AUDITION
          </button>
          <button class="mute-btn ${muted[unitId] ? 'is-muted' : ''}" data-mute type="button"
            aria-pressed="${muted[unitId]}" title="Mute ${meta.name} (${meta.shortcut})">
            <span class="mute-led"></span>MUTE
          </button>
        </div>
      </header>
      <div class="unit-main">
        <div class="unit-controls">
          <div class="knobs">${knobs}</div>
          <div class="level-fader">
            <div class="fader-head"><span>LEVEL</span><span class="fader-value" data-level-value>${Math.round(unit.level * 100)}</span></div>
            <div class="fader-wrap">
              <input class="v-slider" type="range" min="0" max="100" step="1"
                value="${Math.round(unit.level * 100)}" style="--p: ${Math.round(unit.level * 100)}%"
                data-level aria-label="${meta.name} level" />
            </div>
            <div class="fader-foot"><span>MIN</span><span>MAX</span></div>
          </div>
        </div>
        <div class="steps" data-steps>${stepGroups}</div>
      </div>
    </section>`;
}

function renderPatchButtons(): void {
  const list = document.getElementById('patch-list');
  if (!list) return;
  list.innerHTML = patches
    .map(
      (patch, index) => `
        <button class="patch-btn ${index === activeIndex ? 'is-active' : ''}" data-patch="${index}"
          type="button" aria-pressed="${index === activeIndex}" title="${patch.description}">
          <span class="patch-led"></span>
          <span class="patch-copy">
            <span class="patch-top">
              <span class="patch-index">${pad2(index + 1)}</span>
              <span class="patch-name">${patch.name}</span>
            </span>
            <span class="patch-meta">${patch.genre} · ${patch.tempo} BPM · ${patch.key}</span>
          </span>
        </button>`,
    )
    .join('');
  list.querySelectorAll<HTMLButtonElement>('.patch-btn').forEach((button) => {
    button.addEventListener('click', () => selectPatch(Number(button.dataset.patch)));
  });
}

function updatePatchButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('.patch-btn').forEach((button) => {
    const index = Number(button.dataset.patch);
    const active = index === activeIndex;
    const patch = patches[index];
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
    const meta = button.querySelector<HTMLElement>('.patch-meta');
    if (meta) meta.textContent = `${patch.genre} · ${patch.tempo} BPM · ${patch.key}`;
  });
}

function renderUnits(): void {
  const container = document.getElementById('units');
  if (!container) return;
  container.innerHTML = UNIT_ORDER.map((unitId) => unitMarkup(unitId)).join('');
  for (const unitId of UNIT_ORDER) bindUnit(unitId);
  updateStepVisuals(lastStep);
}

function bindUnit(unitId: UnitId): void {
  const unitEl = document.querySelector<HTMLElement>(`.unit[data-unit="${unitId}"]`);
  if (!unitEl) return;

  unitEl.querySelectorAll<HTMLElement>('.knob').forEach((knobEl) => {
    bindKnob(unitEl, knobEl, unitId, knobEl.dataset.knob ?? '');
  });

  const level = unitEl.querySelector<HTMLInputElement>('[data-level]');
  const levelValue = unitEl.querySelector<HTMLElement>('[data-level-value]');
  level?.addEventListener('input', () => {
    currentPatch().units[unitId].level = Number(level.value) / 100;
    if (levelValue) levelValue.textContent = level.value;
    level.style.setProperty('--p', `${level.value}%`);
    engine.sync(currentPatch());
  });

  unitEl.querySelectorAll<HTMLButtonElement>('.step').forEach((button) => {
    button.addEventListener('click', () => toggleStep(unitId, Number(button.dataset.step), button));
  });

  unitEl.querySelector<HTMLButtonElement>('[data-audition]')?.addEventListener('click', () => {
    engine.audition(unitId, currentPatch());
    unitEl.classList.remove('is-auditioning');
    void unitEl.offsetWidth;
    unitEl.classList.add('is-auditioning');
    window.setTimeout(() => unitEl.classList.remove('is-auditioning'), 420);
  });

  unitEl.querySelector<HTMLButtonElement>('[data-mute]')?.addEventListener('click', () => {
    toggleMute(unitId);
  });
}

function bindKnob(unitEl: HTMLElement, knobEl: HTMLElement, unitId: UnitId, key: string): void {
  void unitEl;
  const meta = UNIT_META[unitId];
  const config = meta.knobs.find((item) => item.key === key);
  if (!config) return;
  const params = currentPatch().units[unitId].params as unknown as Record<string, number>;

  let dragging = false;
  let startY = 0;
  let startValue = 0;

  const render = (value: number): void => {
    const fill = knobEl.querySelector<SVGPathElement>('.arc-fill');
    if (fill) fill.setAttribute('stroke-dasharray', `${(value * 100).toFixed(1)} 100`);
    const rotor = knobEl.querySelector<HTMLElement>('.knob-rotor');
    if (rotor) rotor.style.transform = `rotate(${(-135 + value * 270).toFixed(1)}deg)`;
    const text = config.format(value);
    const valueEl = knobEl.querySelector<HTMLElement>('[data-knob-value]');
    if (valueEl) valueEl.textContent = text;
    knobEl.setAttribute('aria-valuenow', String(Math.round(value * 100)));
    knobEl.setAttribute('aria-valuetext', text);
  };

  const setValue = (value: number): void => {
    const clamped = clamp(value, 0, 1);
    params[key] = clamped;
    render(clamped);
    engine.sync(currentPatch());
  };

  knobEl.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    dragging = true;
    startY = event.clientY;
    startValue = params[key];
    knobEl.setPointerCapture(event.pointerId);
    knobEl.classList.add('is-dragging');
  });

  knobEl.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const sensitivity = event.shiftKey ? 520 : 170;
    setValue(startValue + (startY - event.clientY) / sensitivity);
  });

  const endDrag = (event: PointerEvent): void => {
    if (!dragging) return;
    dragging = false;
    knobEl.classList.remove('is-dragging');
    if (knobEl.hasPointerCapture(event.pointerId)) knobEl.releasePointerCapture(event.pointerId);
  };

  knobEl.addEventListener('pointerup', endDrag);
  knobEl.addEventListener('pointercancel', endDrag);

  knobEl.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      const direction = event.deltaY < 0 ? 1 : -1;
      setValue(params[key] + direction * (event.shiftKey ? 0.005 : 0.025));
    },
    { passive: false },
  );

  knobEl.addEventListener('dblclick', () => {
    const factoryParams = factoryPatches[activeIndex].units[unitId].params as unknown as Record<
      string,
      number
    >;
    setValue(factoryParams[key]);
  });

  knobEl.addEventListener('keydown', (event) => {
    let next: number | null = null;
    if (event.key === 'ArrowUp' || event.key === 'ArrowRight') next = params[key] + 0.02;
    else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') next = params[key] - 0.02;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = 1;
    if (next !== null) {
      event.preventDefault();
      event.stopPropagation();
      setValue(next);
    }
  });
}

function toggleStep(unitId: UnitId, index: number, button: HTMLButtonElement): void {
  const unit = currentPatch().units[unitId];
  const active = !unit.steps[index];
  unit.steps[index] = active;
  button.classList.toggle('is-on', active);
  button.setAttribute('aria-pressed', String(active));
  button.setAttribute('aria-label', `Step ${index + 1} ${active ? 'on' : 'off'}`);
  updateUnitScreen(unitId, lastStep);
}

function toggleMute(unitId: UnitId): void {
  muted[unitId] = !muted[unitId];
  engine.setMuted(unitId, muted[unitId]);
  const unitEl = document.querySelector<HTMLElement>(`.unit[data-unit="${unitId}"]`);
  if (!unitEl) return;
  unitEl.classList.toggle('is-muted', muted[unitId]);
  const button = unitEl.querySelector<HTMLButtonElement>('[data-mute]');
  button?.classList.toggle('is-muted', muted[unitId]);
  button?.setAttribute('aria-pressed', String(muted[unitId]));
  updateUnitScreen(unitId, lastStep);
}

function updateUnitScreen(unitId: UnitId, step: number): void {
  const unitEl = document.querySelector<HTMLElement>(`.unit[data-unit="${unitId}"]`);
  if (!unitEl) return;
  const content = screenContent(unitId, step);
  const screen = unitEl.querySelector<HTMLElement>('[data-screen]');
  const top = unitEl.querySelector<HTMLElement>('[data-screen-step]');
  const bottom = unitEl.querySelector<HTMLElement>('[data-screen-notes]');
  if (top) top.textContent = content.top;
  if (bottom) bottom.textContent = content.bottom;
  screen?.classList.toggle('is-hit', content.hit);
  unitEl.classList.toggle('is-hit', content.hit);
}

function updateStepVisuals(step: number): void {
  for (const unitId of UNIT_ORDER) {
    const unitEl = document.querySelector<HTMLElement>(`.unit[data-unit="${unitId}"]`);
    if (!unitEl) continue;
    unitEl.querySelectorAll<HTMLElement>('.step').forEach((button) => {
      button.classList.toggle('is-playing', Number(button.dataset.step) === step);
    });
    updateUnitScreen(unitId, step);
  }
}

function updateTempoUI(): void {
  const tempo = currentPatch().tempo;
  const value = document.getElementById('tempo-value');
  const slider = document.getElementById('tempo-slider') as HTMLInputElement | null;
  if (value) value.textContent = String(tempo);
  if (slider) slider.value = String(tempo);
  updatePatchButtons();
}

function setTempo(value: number): void {
  const patch = currentPatch();
  patch.tempo = clamp(Math.round(value), 70, 160);
  updateTempoUI();
  engine.sync(patch);
}

function updatePlayUI(): void {
  const button = document.getElementById('play-btn');
  if (!button) return;
  button.classList.toggle('is-playing', playing);
  button.setAttribute('aria-label', playing ? 'Stop transport' : 'Start transport');
  const label = button.querySelector<HTMLElement>('.play-text');
  if (label) label.textContent = playing ? 'STOP' : 'PLAY';
  document.body.classList.toggle('is-playing', playing);
  const status = document.getElementById('audio-status');
  if (status) {
    status.textContent = playing ? '● TRANSPORT LIVE' : '○ STANDBY — PRESS PLAY';
    status.classList.toggle('is-live', playing);
  }
}

function togglePlay(): void {
  if (playing) {
    engine.stop();
    playing = false;
    lastStep = -1;
    updatePlayUI();
    updateStepVisuals(-1);
    return;
  }
  engine.play(currentPatch());
  playing = true;
  updatePlayUI();
}

function selectPatch(index: number): void {
  if (index < 0 || index >= patches.length || index === activeIndex) return;
  activeIndex = index;
  engine.setPatch(currentPatch());
  updateTempoUI();
  renderUnits();
}

function bindTransport(): void {
  document.getElementById('play-btn')?.addEventListener('click', togglePlay);
  const tempoSlider = document.getElementById('tempo-slider') as HTMLInputElement | null;
  tempoSlider?.addEventListener('input', () => setTempo(Number(tempoSlider.value)));
  document.getElementById('tempo-down')?.addEventListener('click', () => setTempo(currentPatch().tempo - 1));
  document.getElementById('tempo-up')?.addEventListener('click', () => setTempo(currentPatch().tempo + 1));

  const masterSlider = document.getElementById('master-slider') as HTMLInputElement | null;
  const masterValue = document.getElementById('master-value');
  if (masterSlider) {
    masterSlider.value = String(Math.round(masterVolume * 100));
    masterSlider.addEventListener('input', () => {
      masterVolume = Number(masterSlider.value) / 100;
      engine.setMasterVolume(masterVolume);
      if (masterValue) masterValue.textContent = `${masterSlider.value}%`;
    });
  }
  engine.setMasterVolume(masterVolume);
}

function bindKeyboard(): void {
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.code === 'Space') {
      event.preventDefault();
      togglePlay();
      return;
    }
    const key = event.key.toLowerCase();
    if (key === '1' || key === '2' || key === '3') {
      event.preventDefault();
      selectPatch(Number(key) - 1);
      return;
    }
    if (key === 'q') toggleMute('drums');
    else if (key === 'w') toggleMute('bass');
    else if (key === 'e') toggleMute('pads');
    else if (key === 'r') toggleMute('lead');
  });
}

function buildApp(root: HTMLElement): void {
  root.innerHTML = `
    <div class="desk">
      <div class="desk-light" aria-hidden="true"></div>
      <header class="topbar">
        <div class="brand">
          <div class="brand-mark" aria-hidden="true">
            <span class="bar bar-1"></span>
            <span class="bar bar-2"></span>
            <span class="bar bar-3"></span>
            <span class="bar bar-4"></span>
          </div>
          <div class="brand-text">
            <div class="brand-name">AURELIA <em>GX-4</em></div>
            <div class="brand-sub">QUAD VOICE GROOVE STATION</div>
          </div>
        </div>
        <div class="patch-bank">
          <div class="bank-label">PATCH BANK</div>
          <div class="patch-list" id="patch-list"></div>
        </div>
        <div class="transport">
          <button class="play-btn" id="play-btn" type="button" aria-label="Start transport">
            <span class="play-icon" aria-hidden="true"></span>
            <span class="play-text">PLAY</span>
          </button>
          <div class="tempo-box">
            <div class="lcd transport-lcd">
              <div class="lcd-top"><span>TEMPO</span><span class="lcd-led"></span></div>
              <div class="lcd-main"><span id="tempo-value">120</span><span class="lcd-unit">BPM</span></div>
            </div>
            <div class="tempo-controls">
              <button class="mini-btn" id="tempo-down" type="button" aria-label="Decrease tempo">−</button>
              <input type="range" id="tempo-slider" min="70" max="160" step="1" value="120" aria-label="Tempo" />
              <button class="mini-btn" id="tempo-up" type="button" aria-label="Increase tempo">+</button>
            </div>
          </div>
          <div class="master-box">
            <div class="master-head"><span>MASTER</span><span id="master-value">80%</span></div>
            <input type="range" id="master-slider" min="0" max="100" step="1" value="80" aria-label="Master volume" />
          </div>
        </div>
      </header>
      <main class="workspace" id="units" aria-label="Groovebox units"></main>
      <footer class="statusbar">
        <div class="hints">
          <span><kbd>SPACE</kbd> play / stop</span>
          <span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> patches</span>
          <span><kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd><kbd>R</kbd> mute units</span>
          <span>drag knobs · scroll for fine · double-click to reset</span>
        </div>
        <div class="audio-status" id="audio-status">○ STANDBY — PRESS PLAY</div>
      </footer>
    </div>`;

  renderPatchButtons();
  bindTransport();
  updateTempoUI();
  updatePlayUI();
  renderUnits();
  bindKeyboard();
}

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('AURELIA GX-4: #app root is missing');
buildApp(root);
