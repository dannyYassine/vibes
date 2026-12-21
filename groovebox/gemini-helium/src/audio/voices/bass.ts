import { BassParams } from '../../types';
import { createSaturationCurve } from '../fx';

export class BassVoice {
  private readonly oscMain: OscillatorNode;
  private readonly oscSub: OscillatorNode;
  private readonly fmOsc: OscillatorNode;
  private readonly fmGain: GainNode;
  private readonly subGain: GainNode;
  private readonly filter1: BiquadFilterNode;
  private readonly filter2: BiquadFilterNode;
  private readonly shaper: WaveShaperNode;
  private readonly ampEnv: GainNode;
  private readonly output: GainNode;
  private lastDrive = -1;
  private lastFreq = 55;
  private started = false;

  constructor(ctx: AudioContext, destination: AudioNode) {
    this.oscMain = ctx.createOscillator();
    this.oscSub = ctx.createOscillator();
    this.fmOsc = ctx.createOscillator();
    this.fmGain = ctx.createGain();
    this.subGain = ctx.createGain();

    this.oscMain.type = 'sawtooth';
    this.oscSub.type = 'sine';
    this.fmOsc.type = 'sine';
    this.fmGain.gain.value = 0;
    this.subGain.gain.value = 0.55;

    // Cascaded 12dB low-pass pair emulates thick 24dB analog ladder filter
    this.filter1 = ctx.createBiquadFilter();
    this.filter1.type = 'lowpass';
    this.filter2 = ctx.createBiquadFilter();
    this.filter2.type = 'lowpass';
    this.filter2.Q.value = 1.2;

    this.shaper = ctx.createWaveShaper();
    this.shaper.oversample = '2x';

    this.ampEnv = ctx.createGain();
    this.ampEnv.gain.value = 0.0001;

    this.output = ctx.createGain();
    this.output.gain.value = 0.8;

    this.fmOsc.connect(this.fmGain);
    this.fmGain.connect(this.oscMain.frequency);

    this.oscMain.connect(this.filter1);
    this.oscSub.connect(this.subGain);
    this.subGain.connect(this.filter1);

    this.filter1.connect(this.filter2);
    this.filter2.connect(this.shaper);
    this.shaper.connect(this.ampEnv);
    this.ampEnv.connect(this.output);
    this.output.connect(destination);
  }

  private ensureStarted(time: number) {
    if (this.started) return;
    this.started = true;
    this.oscMain.start(time);
    this.oscSub.start(time);
    this.fmOsc.start(time);
  }

  private ensureDrive(drive: number) {
    if (Math.abs(drive - this.lastDrive) > 0.02) {
      this.shaper.curve = createSaturationCurve(drive * 0.9);
      this.lastDrive = drive;
    }
  }

  trigger(
    freq: number,
    time: number,
    duration: number,
    accent: boolean,
    slide: boolean,
    params: BassParams
  ) {
    this.ensureStarted(time);
    this.ensureDrive(params.drive);

    // Waveform mode
    if (params.wave === 'saw') {
      this.oscMain.type = 'sawtooth';
      this.subGain.gain.setTargetAtTime(0.55, time, 0.01);
      this.fmGain.gain.setTargetAtTime(0, time, 0.01);
    } else if (params.wave === 'sqr') {
      this.oscMain.type = 'square';
      this.subGain.gain.setTargetAtTime(0.42, time, 0.01);
      this.fmGain.gain.setTargetAtTime(0, time, 0.01);
    } else {
      this.oscMain.type = 'triangle';
      this.subGain.gain.setTargetAtTime(0.7, time, 0.01);
      this.fmOsc.frequency.setValueAtTime(freq * 2, time);
      this.fmGain.gain.cancelScheduledValues(time);
      this.fmGain.gain.setValueAtTime(freq * (accent ? 2.4 : 1.4), time);
      this.fmGain.gain.exponentialRampToValueAtTime(Math.max(1, freq * 0.15), time + Math.max(0.08, params.decay));
    }

    // Pitch glide when slide is active
    this.oscMain.frequency.cancelScheduledValues(time);
    this.oscSub.frequency.cancelScheduledValues(time);
    if (slide) {
      this.oscMain.frequency.setValueAtTime(this.lastFreq, time);
      this.oscMain.frequency.exponentialRampToValueAtTime(freq, time + Math.min(0.085, duration * 0.7));
      this.oscSub.frequency.setValueAtTime(this.lastFreq * 0.5, time);
      this.oscSub.frequency.exponentialRampToValueAtTime(freq * 0.5, time + Math.min(0.085, duration * 0.7));
    } else {
      this.oscMain.frequency.setValueAtTime(freq, time);
      this.oscSub.frequency.setValueAtTime(freq * 0.5, time);
    }
    this.lastFreq = freq;

    // Resonant filter envelope
    const baseCut = Math.max(60, Math.min(4500, params.cutoff));
    const accentBoost = accent ? 1.55 : 1.0;
    const peakCut = Math.min(11500, baseCut + params.envMod * 4200 * accentBoost);
    const reso = Math.max(0.5, Math.min(18, params.reso * (accent ? 1.18 : 1.0)));

    this.filter1.Q.setTargetAtTime(reso * 0.65, time, 0.008);
    this.filter2.Q.setTargetAtTime(reso * 0.45, time, 0.008);

    this.filter1.frequency.cancelScheduledValues(time);
    this.filter2.frequency.cancelScheduledValues(time);
    this.filter1.frequency.setValueAtTime(baseCut, time);
    this.filter1.frequency.exponentialRampToValueAtTime(peakCut, time + 0.006);
    this.filter1.frequency.exponentialRampToValueAtTime(baseCut, time + Math.max(0.05, params.decay));

    this.filter2.frequency.setValueAtTime(baseCut * 1.15, time);
    this.filter2.frequency.exponentialRampToValueAtTime(Math.min(12500, peakCut * 1.18), time + 0.008);
    this.filter2.frequency.exponentialRampToValueAtTime(baseCut * 1.1, time + Math.max(0.06, params.decay * 1.15));

    // Tight punchy amp envelope
    const gainPeak = (accent ? 0.54 : 0.38) * (1 + params.drive * 0.14);
    const gate = slide ? duration * 1.18 : Math.max(0.07, Math.min(duration * 0.96, params.decay * 1.45));
    this.output.gain.setTargetAtTime(params.level, time, 0.008);

    this.ampEnv.gain.cancelScheduledValues(time);
    this.ampEnv.gain.setValueAtTime(Math.max(0.0001, slide ? 0.18 : 0.0001), time);
    this.ampEnv.gain.linearRampToValueAtTime(gainPeak, time + 0.004);
    this.ampEnv.gain.exponentialRampToValueAtTime(0.0001, time + gate);
  }

  silence(time: number) {
    this.ampEnv.gain.cancelScheduledValues(time);
    this.ampEnv.gain.setTargetAtTime(0.0001, time, 0.015);
  }

  dispose() {
    if (!this.started) return;
    try {
      this.oscMain.stop();
      this.oscSub.stop();
      this.fmOsc.stop();
    } catch {
      // Oscillator already stopped
    }
  }
}
