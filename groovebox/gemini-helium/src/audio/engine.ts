import { chordToFreqs, noteToFreq, stepTimeSeconds } from '../music';
import {
  DRUM_LANES,
  DrumMuteState,
  MuteState,
  Patch,
  STEPS,
  UnitId,
} from '../types';
import {
  PingPongDelay,
  createNoiseBuffer,
  createPingPongDelay,
  createReverbImpulse,
  createSaturationCurve,
} from './fx';
import { BassVoice } from './voices/bass';
import { DrumVoice } from './voices/drums';
import { LeadVoice } from './voices/lead';
import { PadVoice } from './voices/pads';

export interface EngineState {
  patch: Patch;
  mutes: MuteState;
  drumMutes: DrumMuteState;
}

interface ScheduledStep {
  step: number;
  time: number;
}

export class GrooveboxEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;
  private masterShaper: WaveShaperNode | null = null;
  private unitGains: Record<UnitId, GainNode> | null = null;
  private delayRig: PingPongDelay | null = null;

  private drums: DrumVoice | null = null;
  private bass: BassVoice | null = null;
  private pads: PadVoice | null = null;
  private lead: LeadVoice | null = null;

  private state: EngineState;
  private timerId: number | null = null;
  private playing = false;
  private currentStep = 0;
  private nextNoteTime = 0;
  private lastDrive = -1;

  private visualQueue: ScheduledStep[] = [];
  private unitActivity: Record<UnitId, number> = {
    drums: 0,
    bass: 0,
    pads: 0,
    lead: 0,
  };
  private timeData = new Uint8Array(256);

  constructor(initialState: EngineState) {
    this.state = initialState;
  }

  private ensureContext() {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    const noiseBuffer = createNoiseBuffer(ctx, 2.0);
    const reverbBuffer = createReverbImpulse(ctx, 2.4, 2.6);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 26;

    const masterShaper = ctx.createWaveShaper();
    masterShaper.oversample = '2x';
    masterShaper.curve = createSaturationCurve(this.state.patch.masterDrive * 0.55);
    this.lastDrive = this.state.patch.masterDrive;
    this.masterShaper = masterShaper;

    const glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -14;
    glue.knee.value = 12;
    glue.ratio.value = 3.2;
    glue.attack.value = 0.008;
    glue.release.value = 0.18;

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.state.patch.masterVolume * 0.88;
    this.masterGain = masterGain;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -2;
    limiter.knee.value = 0;
    limiter.ratio.value = 18;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.08;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.78;
    this.analyser = analyser;
    this.timeData = new Uint8Array(analyser.frequencyBinCount);

    // Master FX returns
    const reverb = ctx.createConvolver();
    reverb.buffer = reverbBuffer;
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.42;
    reverb.connect(reverbReturn);
    reverbReturn.connect(hp);

    const delayRig = createPingPongDelay(ctx, this.state.patch.bpm);
    const delayReturn = ctx.createGain();
    delayReturn.gain.value = 0.36;
    delayRig.output.connect(delayReturn);
    delayReturn.connect(hp);
    this.delayRig = delayRig;

    // Master routing
    hp.connect(masterShaper);
    masterShaper.connect(glue);
    glue.connect(masterGain);
    masterGain.connect(limiter);
    limiter.connect(analyser);
    analyser.connect(ctx.destination);

    // Per-unit buses with smooth mute ramping
    const makeUnitBus = (id: UnitId) => {
      const g = ctx.createGain();
      g.gain.value = this.state.mutes[id] ? 0 : 1;
      g.connect(hp);
      return g;
    };

    const unitGains: Record<UnitId, GainNode> = {
      drums: makeUnitBus('drums'),
      bass: makeUnitBus('bass'),
      pads: makeUnitBus('pads'),
      lead: makeUnitBus('lead'),
    };
    this.unitGains = unitGains;

    this.drums = new DrumVoice(ctx, noiseBuffer, unitGains.drums, reverb);
    this.bass = new BassVoice(ctx, unitGains.bass);
    this.pads = new PadVoice(ctx, unitGains.pads, reverb);
    this.lead = new LeadVoice(ctx, unitGains.lead, delayRig.input, reverb);

    return ctx;
  }

  syncState(next: EngineState) {
    const prevBpm = this.state.patch.bpm;
    this.state = next;

    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (this.unitGains) {
      (['drums', 'bass', 'pads', 'lead'] as UnitId[]).forEach((id) => {
        this.unitGains![id].gain.setTargetAtTime(next.mutes[id] ? 0 : 1, now, 0.015);
      });
    }

    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(next.patch.masterVolume * 0.88, now, 0.015);
    }

    if (this.masterShaper && Math.abs(next.patch.masterDrive - this.lastDrive) > 0.02) {
      this.masterShaper.curve = createSaturationCurve(next.patch.masterDrive * 0.55);
      this.lastDrive = next.patch.masterDrive;
    }

    if (this.delayRig && Math.abs(next.patch.bpm - prevBpm) > 0.01) {
      this.delayRig.setTime(next.patch.bpm);
    }

    if (this.pads) {
      this.pads.updateLive(next.patch.pads.params, now);
    }
  }

  async start() {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (this.playing) return;

    this.playing = true;
    this.currentStep = 0;
    this.visualQueue = [];
    this.nextNoteTime = ctx.currentTime + 0.04;
    this.timerId = window.setInterval(() => this.scheduler(), 25);
  }

  stop() {
    this.playing = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.visualQueue = [];
    if (this.ctx) {
      const now = this.ctx.currentTime;
      this.bass?.silence(now);
      this.pads?.silence(now);
      this.lead?.silence(now);
    }
  }

  isPlaying(): boolean {
    return this.playing;
  }

  private scheduler() {
    if (!this.ctx || !this.playing) return;
    const lookahead = 0.12;
    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      const step = this.currentStep;
      const stepDur = stepTimeSeconds(
        this.state.patch.bpm,
        step,
        this.state.patch.swing
      );
      this.scheduleStep(step, this.nextNoteTime, stepDur);
      this.visualQueue.push({ step, time: this.nextNoteTime });
      this.nextNoteTime += stepDur;
      this.currentStep = (this.currentStep + 1) % STEPS;
    }
  }

  private scheduleStep(step: number, time: number, stepDur: number) {
    const { patch, mutes, drumMutes } = this.state;

    // Drums
    if (!mutes.drums && this.drums) {
      let hit = false;
      for (const lane of DRUM_LANES) {
        if (drumMutes[lane.id]) continue;
        const cell = patch.drums.pattern[lane.id][step];
        if (cell?.on) {
          this.drums.trigger(lane.id, time, Boolean(cell.accent), patch.drums.params);
          hit = true;
        }
      }
      if (hit) this.unitActivity.drums = 1;
    }

    // Bass
    if (!mutes.bass && this.bass) {
      const cell = patch.bass.pattern[step];
      if (cell?.on) {
        this.bass.trigger(
          noteToFreq(cell.note),
          time,
          stepDur,
          Boolean(cell.accent),
          Boolean(cell.slide),
          patch.bass.params
        );
        this.unitActivity.bass = cell.accent ? 1 : 0.78;
      }
    }

    // Pads (compute sustain span to next active chord step)
    if (!mutes.pads && this.pads) {
      const cell = patch.pads.pattern[step];
      if (cell?.on) {
        let spanSteps = 1;
        if (cell.tie) {
          for (let offset = 1; offset < STEPS; offset++) {
            const nextCell = patch.pads.pattern[(step + offset) % STEPS];
            if (nextCell?.on) break;
            spanSteps++;
          }
        }
        const avgSixteenth = 60 / patch.bpm / 4;
        const sustainSec = spanSteps * avgSixteenth * (cell.tie ? 0.96 : 0.65);
        this.pads.trigger(chordToFreqs(cell.chord), time, sustainSec, patch.pads.params);
        this.unitActivity.pads = 0.92;
      }
    }

    // Lead
    if (!mutes.lead && this.lead) {
      const cell = patch.lead.pattern[step];
      if (cell?.on) {
        this.lead.trigger(
          noteToFreq(cell.note),
          time,
          stepDur,
          Boolean(cell.accent),
          patch.lead.params
        );
        this.unitActivity.lead = cell.accent ? 1 : 0.8;
      }
    }
  }

  /**
   * Returns the latest step whose scheduled AudioContext timestamp has arrived.
   * Called from requestAnimationFrame so LEDs match speaker output tightly.
   */
  pollVisualStep(): number | null {
    if (!this.ctx || !this.playing) return null;
    const now = this.ctx.currentTime;
    let latest: number | null = null;
    while (this.visualQueue.length > 0 && this.visualQueue[0].time <= now) {
      latest = this.visualQueue.shift()!.step;
    }
    return latest;
  }

  consumeUnitActivity(unit: UnitId): number {
    const val = this.unitActivity[unit];
    this.unitActivity[unit] *= 0.88;
    return val;
  }

  getWaveform(): Uint8Array | null {
    if (!this.analyser) return null;
    this.analyser.getByteTimeDomainData(this.timeData as Uint8Array<ArrayBuffer>);
    return this.timeData;
  }

  dispose() {
    this.stop();
    this.bass?.dispose();
    this.pads?.dispose();
    this.lead?.dispose();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
