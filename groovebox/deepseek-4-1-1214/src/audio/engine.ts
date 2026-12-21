import { midiToFreq, type DrumVoice, type Patch, type UnitId } from '@/data/patches';

interface VisualEvent {
  step: number;
  time: number;
}

function makeDriveCurve(amount: number): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const k = Math.max(0.0001, amount * 14);
  const norm = Math.tanh(k);
  for (let i = 0; i < samples; i++) {
    const x = (i / (samples - 1)) * 2 - 1;
    curve[i] = amount < 0.001 ? x : Math.tanh(k * x) / norm;
  }
  return curve;
}

function makeImpulse(ctx: AudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 2.8);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let lowpassed = 0;
    for (let i = 0; i < length; i++) {
      const progress = i / length;
      const decay = (1 - progress) ** 2.4;
      const white = Math.random() * 2 - 1;
      lowpassed = lowpassed * 0.62 + white * 0.38;
      data[i] = lowpassed * decay * (i < 180 ? i / 180 : 1);
    }
  }
  return buffer;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private patch: Patch;
  private muted: Record<UnitId, boolean>;
  private masterVolume = 0.8;

  private masterInput!: GainNode;
  private compressor!: DynamicsCompressorNode;
  private masterGain!: GainNode;
  private transportGain!: GainNode;

  private drumsShaper!: WaveShaperNode;
  private drumsLevel!: GainNode;
  private bassShaper!: WaveShaperNode;
  private bassLevel!: GainNode;
  private padLevel!: GainNode;
  private padSpaceSend!: GainNode;
  private leadLevel!: GainNode;
  private leadDelaySend!: GainNode;

  private reverbConvolver!: ConvolverNode;
  private delay!: DelayNode;
  private delayFilter!: BiquadFilterNode;
  private delayFeedback!: GainNode;
  private noiseBuffer!: AudioBuffer;

  private sources = new Set<AudioScheduledSourceNode>();
  private playing = false;
  private nextStep = 0;
  private nextStepTime = 0;
  private timer: number | null = null;
  private raf: number | null = null;
  private visualQueue: VisualEvent[] = [];

  onStep: ((step: number) => void) | null = null;

  constructor(patch: Patch, muted: Record<UnitId, boolean>) {
    this.patch = patch;
    this.muted = muted;
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  setPatch(patch: Patch): void {
    this.patch = patch;
    this.syncBus();
  }

  sync(patch: Patch): void {
    this.patch = patch;
    this.syncBus();
  }

  setMuted(unit: UnitId, muted: boolean): void {
    this.muted[unit] = muted;
    if (this.ctx) this.applyLevels(this.ctx.currentTime);
  }

  setMasterVolume(volume: number): void {
    this.masterVolume = Math.min(1, Math.max(0, volume));
    if (!this.ctx) return;
    this.masterGain.gain.setTargetAtTime(this.masterVolume * 0.9, this.ctx.currentTime, 0.02);
  }

  play(patch: Patch): void {
    this.patch = patch;
    const ctx = this.ensureContext();
    if (ctx.state !== 'running') void ctx.resume();
    this.syncBus();
    this.stopSources();
    this.playing = true;
    this.nextStep = 0;
    this.nextStepTime = ctx.currentTime + 0.06;
    this.visualQueue = [];
    const now = ctx.currentTime;
    this.transportGain.gain.cancelScheduledValues(now);
    this.transportGain.gain.setValueAtTime(1, now);
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = window.setInterval(() => this.tick(), 25);
    this.tick();
    if (this.raf === null) this.loop();
  }

  stop(): void {
    this.playing = false;
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.raf !== null) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
    this.visualQueue = [];
    this.stopSources();
    if (this.ctx) {
      const now = this.ctx.currentTime;
      this.transportGain.gain.cancelScheduledValues(now);
      this.transportGain.gain.setTargetAtTime(0, now, 0.01);
    }
    this.onStep?.(-1);
  }

  audition(unit: UnitId, patch: Patch): void {
    this.patch = patch;
    const ctx = this.ensureContext();
    if (ctx.state !== 'running') void ctx.resume();
    this.syncBus();
    const now = ctx.currentTime + 0.025;
    const p = this.patch;

    if (unit === 'drums') {
      const idx = p.units.drums.steps.findIndex((on, i) => on && p.units.drums.voices[i].length > 0);
      const voices = p.units.drums.voices[idx >= 0 ? idx : 0];
      if (voices.length > 0) {
        for (const voice of voices) this.triggerDrum(voice, now);
      } else {
        this.triggerDrum('kick', now);
      }
      return;
    }

    if (unit === 'bass') {
      const idx = Math.max(0, p.units.bass.steps.findIndex(Boolean));
      this.triggerBass(p.units.bass.notes[idx], now, 0.3);
      return;
    }

    if (unit === 'pads') {
      const idx = Math.max(0, p.units.pads.steps.findIndex(Boolean));
      const gate = Math.min(0.55, this.stepDuration() * Math.max(1.2, p.units.pads.gateSteps));
      this.triggerPads(p.units.pads.chords[idx], now, gate);
      return;
    }

    const idx = Math.max(0, p.units.lead.steps.findIndex(Boolean));
    this.triggerLead(p.units.lead.notes[idx], now, 0.26);
  }

  private ensureContext(): AudioContext {
    if (this.ctx) return this.ctx;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) throw new Error('Web Audio API is not available in this browser.');
    const ctx = new Ctor();
    this.ctx = ctx;

    this.masterInput = ctx.createGain();
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 4;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.18;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.masterVolume * 0.9;
    this.masterInput.connect(this.compressor).connect(this.masterGain).connect(ctx.destination);

    this.transportGain = ctx.createGain();
    this.transportGain.gain.value = 0;
    this.transportGain.connect(this.masterInput);

    this.drumsShaper = ctx.createWaveShaper();
    this.drumsShaper.oversample = '2x';
    this.drumsLevel = ctx.createGain();
    this.drumsShaper.connect(this.drumsLevel).connect(this.transportGain);

    this.bassShaper = ctx.createWaveShaper();
    this.bassShaper.oversample = '2x';
    this.bassLevel = ctx.createGain();
    this.bassShaper.connect(this.bassLevel).connect(this.transportGain);

    this.padLevel = ctx.createGain();
    this.padLevel.connect(this.transportGain);
    this.padSpaceSend = ctx.createGain();
    this.padLevel.connect(this.padSpaceSend);

    this.leadLevel = ctx.createGain();
    this.leadLevel.connect(this.transportGain);
    this.leadDelaySend = ctx.createGain();
    this.leadLevel.connect(this.leadDelaySend);

    this.reverbConvolver = ctx.createConvolver();
    this.reverbConvolver.buffer = makeImpulse(ctx);
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.72;
    this.padSpaceSend.connect(this.reverbConvolver).connect(reverbReturn).connect(this.masterInput);

    this.delay = ctx.createDelay(1.5);
    this.delay.delayTime.value = 0.3;
    this.delayFilter = ctx.createBiquadFilter();
    this.delayFilter.type = 'lowpass';
    this.delayFilter.frequency.value = 2800;
    this.delayFeedback = ctx.createGain();
    this.delayFeedback.gain.value = 0.38;
    const delayReturn = ctx.createGain();
    delayReturn.gain.value = 0.62;
    this.leadDelaySend.connect(this.delay);
    this.delay.connect(delayReturn).connect(this.masterInput);
    this.delay.connect(this.delayFilter).connect(this.delayFeedback).connect(this.delay);

    this.noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const noiseData = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseData.length; i++) noiseData[i] = Math.random() * 2 - 1;

    this.syncBus();
    return ctx;
  }

  private syncBus(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    this.applyLevels(now);
    this.drumsShaper.curve = makeDriveCurve(this.patch.units.drums.params.grit);
    this.bassShaper.curve = makeDriveCurve(this.patch.units.bass.params.drive);
    this.padSpaceSend.gain.setTargetAtTime(this.patch.units.pads.params.space * 0.9, now, 0.02);
    this.leadDelaySend.gain.setTargetAtTime(this.patch.units.lead.params.delay * 0.8, now, 0.02);
    const delayTime = Math.min(1.45, Math.max(0.08, this.stepDuration() * 3));
    this.delay.delayTime.setTargetAtTime(delayTime, now, 0.06);
  }

  private applyLevels(now: number): void {
    const levelFor = (unit: UnitId): number =>
      this.muted[unit] ? 0 : this.patch.units[unit].level;
    this.drumsLevel.gain.setTargetAtTime(levelFor('drums'), now, 0.015);
    this.bassLevel.gain.setTargetAtTime(levelFor('bass'), now, 0.015);
    this.padLevel.gain.setTargetAtTime(levelFor('pads'), now, 0.015);
    this.leadLevel.gain.setTargetAtTime(levelFor('lead'), now, 0.015);
  }

  private stepDuration(): number {
    return 60 / this.patch.tempo / 4;
  }

  private tick(): void {
    const ctx = this.ctx;
    if (!this.playing || !ctx) return;
    if (this.nextStepTime < ctx.currentTime - 0.25) {
      this.nextStepTime = ctx.currentTime + 0.05;
    }
    const horizon = ctx.currentTime + 0.1;
    while (this.nextStepTime < horizon) {
      const step = this.nextStep;
      const time = this.nextStepTime;
      this.scheduleStep(step, time);
      this.visualQueue.push({ step, time });
      this.nextStep = (step + 1) % 16;
      this.nextStepTime += this.stepDuration();
    }
  }

  private loop(): void {
    const ctx = this.ctx;
    if (!this.playing || !ctx) {
      this.raf = null;
      return;
    }
    while (this.visualQueue.length > 0 && this.visualQueue[0].time <= ctx.currentTime + 0.008) {
      const event = this.visualQueue.shift();
      if (event) this.onStep?.(event.step);
    }
    this.raf = requestAnimationFrame(() => this.loop());
  }

  private scheduleStep(step: number, time: number): void {
    const p = this.patch;
    const stepDur = this.stepDuration();

    if (!this.muted.drums && p.units.drums.steps[step]) {
      for (const voice of p.units.drums.voices[step]) this.triggerDrum(voice, time);
    }
    if (!this.muted.bass && p.units.bass.steps[step]) {
      this.triggerBass(p.units.bass.notes[step], time, stepDur * 0.82);
    }
    if (!this.muted.pads && p.units.pads.steps[step]) {
      this.triggerPads(p.units.pads.chords[step], time, stepDur * p.units.pads.gateSteps);
    }
    if (!this.muted.lead && p.units.lead.steps[step]) {
      this.triggerLead(p.units.lead.notes[step], time, stepDur * 0.86);
    }
  }

  private track(source: AudioScheduledSourceNode): void {
    this.sources.add(source);
    source.addEventListener('ended', () => this.sources.delete(source), { once: true });
  }

  private stopSources(): void {
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        // Source may already have ended.
      }
    }
    this.sources.clear();
  }

  private noiseSource(time: number, duration: number): AudioBufferSourceNode {
    const ctx = this.ctx!;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    source.start(time);
    source.stop(time + duration + 0.02);
    this.track(source);
    return source;
  }

  private triggerDrum(voice: DrumVoice, time: number): void {
    const p = this.patch.units.drums.params;
    const tune = 0.65 + p.tune * 0.7;
    const decay = 0.1 + p.decay * 0.55;

    switch (voice) {
      case 'kick':
        this.triggerKick(time, tune, decay);
        break;
      case 'snare':
        this.triggerSnare(time, tune, decay, p.snare);
        break;
      case 'hat':
        this.triggerHat(time, tune, decay, false);
        break;
      case 'openhat':
        this.triggerHat(time, tune, decay, true);
        break;
      case 'perc':
        this.triggerPerc(time, tune, decay);
        break;
    }
  }

  private triggerKick(time: number, tune: number, decay: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const gain = ctx.createGain();
    const f0 = 155 * tune;
    const f1 = 46 * tune;
    osc.frequency.setValueAtTime(f0, time);
    osc.frequency.exponentialRampToValueAtTime(f1, time + 0.085);
    osc.frequency.exponentialRampToValueAtTime(Math.max(28, f1 * 0.82), time + decay);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(1, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    osc.connect(gain).connect(this.drumsShaper);
    osc.start(time);
    osc.stop(time + decay + 0.03);
    this.track(osc);

    const click = this.noiseSource(time, 0.03);
    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = 'highpass';
    clickFilter.frequency.value = 1800;
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.18, time);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.02);
    click.connect(clickFilter).connect(clickGain).connect(this.drumsShaper);
  }

  private triggerSnare(time: number, tune: number, decay: number, level: number): void {
    const ctx = this.ctx!;
    const amp = 0.35 + level * 0.45;

    const noise = this.noiseSource(time, 0.3);
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1900 * tune;
    bandpass.Q.value = 0.7;
    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 500;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, time);
    noiseGain.gain.exponentialRampToValueAtTime(amp, time + 0.002);
    noiseGain.gain.exponentialRampToValueAtTime(amp * 0.28, time + 0.022);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.16 + decay * 0.12);
    noise.connect(bandpass).connect(highpass).connect(noiseGain).connect(this.drumsShaper);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(190 * tune, time);
    body.frequency.exponentialRampToValueAtTime(120 * tune, time + 0.07);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, time);
    bodyGain.gain.exponentialRampToValueAtTime(amp * 0.45, time + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
    body.connect(bodyGain).connect(this.drumsShaper);
    body.start(time);
    body.stop(time + 0.11);
    this.track(body);
  }

  private triggerHat(time: number, tune: number, decay: number, open: boolean): void {
    const ctx = this.ctx!;
    const duration = open ? 0.14 + decay * 0.35 : 0.025 + decay * 0.06;
    const noise = this.noiseSource(time, duration);
    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = (open ? 6200 : 7600) * tune;
    highpass.Q.value = 0.9;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 9500 * tune;
    bandpass.Q.value = 1.2;
    const gain = ctx.createGain();
    const amp = open ? 0.26 : 0.2;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(amp, time + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    noise.connect(highpass).connect(bandpass).connect(gain).connect(this.drumsShaper);
  }

  private triggerPerc(time: number, tune: number, decay: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const frequency = 620 * tune;
    osc.frequency.setValueAtTime(frequency, time);
    osc.frequency.exponentialRampToValueAtTime(frequency * 0.55, time + 0.05);
    const duration = 0.05 + decay * 0.08;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.22, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain).connect(this.drumsShaper);
    osc.start(time);
    osc.stop(time + duration + 0.02);
    this.track(osc);

    const noise = this.noiseSource(time, 0.04);
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 3200 * tune;
    bandpass.Q.value = 4;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.16, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.03);
    noise.connect(bandpass).connect(noiseGain).connect(this.drumsShaper);
  }

  private triggerBass(note: number, time: number, duration: number): void {
    const ctx = this.ctx!;
    const p = this.patch.units.bass.params;
    const freq = midiToFreq(note);
    const cutoff = 90 * 2 ** (p.cutoff * 5.7);
    const q = 0.6 + p.resonance * 14;
    const decay = 0.04 + p.decay * 0.9;

    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.value = freq;
    saw.detune.value = -4;
    const square = ctx.createOscillator();
    square.type = 'square';
    square.frequency.value = freq;
    square.detune.value = 5;
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = freq / 2;

    const sawGain = ctx.createGain();
    sawGain.gain.value = 0.34;
    const squareGain = ctx.createGain();
    squareGain.gain.value = 0.16;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.5;
    const mix = ctx.createGain();

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(60, cutoff * 0.35), time);
    filter.frequency.exponentialRampToValueAtTime(Math.min(14000, cutoff * 1.7), time + 0.014);
    filter.frequency.exponentialRampToValueAtTime(Math.max(55, cutoff * 0.35), time + decay);

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, time);
    amp.gain.exponentialRampToValueAtTime(0.85, time + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.58, time + Math.min(0.16, duration * 0.55));
    amp.gain.setValueAtTime(0.58, time + duration);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.07);

    saw.connect(sawGain).connect(mix);
    square.connect(squareGain).connect(mix);
    sub.connect(subGain).connect(mix);
    mix.connect(filter).connect(amp).connect(this.bassShaper);

    const end = time + duration + 0.09;
    for (const osc of [saw, square, sub]) {
      osc.start(time);
      osc.stop(end);
      this.track(osc);
    }
  }

  private triggerLead(note: number, time: number, duration: number): void {
    const ctx = this.ctx!;
    const p = this.patch.units.lead.params;
    const freq = midiToFreq(note);
    const cutoff = 150 * 2 ** (p.cutoff * 5.4);
    const q = 0.6 + p.resonance * 12;
    const decay = 0.03 + p.decay * 0.8;

    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.value = freq;
    saw.detune.value = -5;
    const square = ctx.createOscillator();
    square.type = 'square';
    square.frequency.value = freq;
    square.detune.value = 6;
    const triangle = ctx.createOscillator();
    triangle.type = 'triangle';
    triangle.frequency.value = freq;

    const sawGain = ctx.createGain();
    sawGain.gain.value = 0.34;
    const squareGain = ctx.createGain();
    squareGain.gain.value = 0.16;
    const triangleGain = ctx.createGain();
    triangleGain.gain.value = 0.22;
    const mix = ctx.createGain();

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(80, cutoff * 0.45), time);
    filter.frequency.exponentialRampToValueAtTime(Math.min(14000, cutoff * 1.9), time + 0.008);
    filter.frequency.exponentialRampToValueAtTime(Math.max(90, cutoff * 0.3), time + decay);

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, time);
    amp.gain.exponentialRampToValueAtTime(0.7, time + 0.005);
    amp.gain.exponentialRampToValueAtTime(0.28, time + Math.min(duration, decay + 0.04));
    amp.gain.setValueAtTime(0.28, time + duration);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.08);

    saw.connect(sawGain).connect(mix);
    square.connect(squareGain).connect(mix);
    triangle.connect(triangleGain).connect(mix);
    mix.connect(filter).connect(amp).connect(this.leadLevel);

    const end = time + duration + 0.1;
    for (const osc of [saw, square, triangle]) {
      osc.start(time);
      osc.stop(end);
      this.track(osc);
    }
  }

  private triggerPads(chord: number[], time: number, duration: number): void {
    const ctx = this.ctx!;
    const p = this.patch.units.pads.params;
    const cutoff = 120 * 2 ** (p.cutoff * 5.8);
    const attack = 0.01 + p.attack * 0.9;
    const release = 0.06 + p.release * 1.25;
    const holdEnd = Math.max(time + attack, time + duration);
    const end = holdEnd + release * 1.5 + 0.05;
    const peak = 0.34 / Math.sqrt(chord.length);

    chord.forEach((note, index) => {
      const freq = midiToFreq(note);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 0.8;
      filter.frequency.setValueAtTime(Math.max(80, cutoff * 0.45), time);
      filter.frequency.linearRampToValueAtTime(cutoff, time + attack);
      filter.frequency.exponentialRampToValueAtTime(Math.max(80, cutoff * 0.6), holdEnd);

      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0.0001, time);
      amp.gain.linearRampToValueAtTime(peak, time + attack);
      amp.gain.setValueAtTime(peak, holdEnd);
      amp.gain.setTargetAtTime(0.0001, holdEnd, Math.max(0.02, release / 3));

      const pan = ctx.createStereoPanner();
      pan.pan.value = chord.length > 1 ? ((index / (chord.length - 1)) * 2 - 1) * 0.28 : 0;

      const mix = ctx.createGain();
      const sawA = ctx.createOscillator();
      sawA.type = 'sawtooth';
      sawA.frequency.value = freq;
      sawA.detune.value = -(5 + index * 1.5);
      const sawB = ctx.createOscillator();
      sawB.type = 'sawtooth';
      sawB.frequency.value = freq;
      sawB.detune.value = 6 + index * 1.5;
      const triangle = ctx.createOscillator();
      triangle.type = 'triangle';
      triangle.frequency.value = freq;

      const gainA = ctx.createGain();
      gainA.gain.value = 0.16;
      const gainB = ctx.createGain();
      gainB.gain.value = 0.16;
      const gainT = ctx.createGain();
      gainT.gain.value = 0.12;

      sawA.connect(gainA).connect(mix);
      sawB.connect(gainB).connect(mix);
      triangle.connect(gainT).connect(mix);
      mix.connect(filter).connect(amp).connect(pan).connect(this.padLevel);

      for (const osc of [sawA, sawB, triangle]) {
        osc.start(time);
        osc.stop(end);
        this.track(osc);
      }
    });
  }
}
