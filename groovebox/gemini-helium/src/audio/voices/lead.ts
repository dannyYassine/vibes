import { LeadParams } from '../../types';

export class LeadVoice {
  private readonly oscA: OscillatorNode;
  private readonly oscB: OscillatorNode;
  private readonly fmGain: GainNode;
  private readonly mixB: GainNode;
  private readonly vibLfo: OscillatorNode;
  private readonly vibGain: GainNode;
  private readonly filter: BiquadFilterNode;
  private readonly ampEnv: GainNode;
  private readonly output: GainNode;
  private readonly delaySend: GainNode;
  private readonly reverbSend: GainNode;
  private started = false;
  private lastFreq = 440;

  constructor(
    ctx: AudioContext,
    destination: AudioNode,
    delayTarget: AudioNode,
    reverbTarget: AudioNode
  ) {
    this.oscA = ctx.createOscillator();
    this.oscB = ctx.createOscillator();
    this.oscA.type = 'sawtooth';
    this.oscB.type = 'triangle';

    this.fmGain = ctx.createGain();
    this.fmGain.gain.value = 0;

    this.mixB = ctx.createGain();
    this.mixB.gain.value = 0.4;

    this.vibLfo = ctx.createOscillator();
    this.vibLfo.type = 'sine';
    this.vibLfo.frequency.value = 5.4;
    this.vibGain = ctx.createGain();
    this.vibGain.gain.value = 6;
    this.vibLfo.connect(this.vibGain);
    this.vibGain.connect(this.oscA.detune);

    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.Q.value = 2.8;

    this.ampEnv = ctx.createGain();
    this.ampEnv.gain.value = 0.0001;

    this.output = ctx.createGain();
    this.output.gain.value = 0.55;

    this.delaySend = ctx.createGain();
    this.delaySend.gain.value = 0.5;
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.36;

    this.oscA.connect(this.filter);
    this.oscB.connect(this.mixB);
    this.mixB.connect(this.filter);
    this.oscB.connect(this.fmGain);
    this.fmGain.connect(this.oscA.frequency);

    this.filter.connect(this.ampEnv);
    this.ampEnv.connect(this.output);
    this.output.connect(destination);
    this.output.connect(this.delaySend);
    this.delaySend.connect(delayTarget);
    this.output.connect(this.reverbSend);
    this.reverbSend.connect(reverbTarget);
  }

  private ensureStarted(time: number) {
    if (this.started) return;
    this.started = true;
    this.oscA.start(time);
    this.oscB.start(time);
    this.vibLfo.start(time);
  }

  trigger(
    freq: number,
    time: number,
    duration: number,
    accent: boolean,
    params: LeadParams
  ) {
    this.ensureStarted(time);

    if (params.wave === 'saw') {
      this.oscA.type = 'sawtooth';
      this.oscB.type = 'sawtooth';
      this.mixB.gain.setTargetAtTime(0.45, time, 0.01);
      this.fmGain.gain.setTargetAtTime(0, time, 0.01);
      this.oscB.detune.setTargetAtTime(7 + params.grit * 14, time, 0.01);
    } else if (params.wave === 'pulse') {
      this.oscA.type = 'square';
      this.oscB.type = 'triangle';
      this.mixB.gain.setTargetAtTime(0.55, time, 0.01);
      this.fmGain.gain.setTargetAtTime(0, time, 0.01);
      this.oscB.detune.setTargetAtTime(-6 - params.grit * 8, time, 0.01);
    } else {
      this.oscA.type = 'sine';
      this.oscB.type = 'sine';
      this.mixB.gain.setTargetAtTime(0.16, time, 0.01);
      this.fmGain.gain.cancelScheduledValues(time);
      this.fmGain.gain.setValueAtTime(freq * (0.4 + params.grit * 2.8), time);
      this.fmGain.gain.exponentialRampToValueAtTime(
        Math.max(1, freq * 0.12),
        time + Math.max(0.05, params.decay)
      );
    }

    const glide = Math.max(0, params.glide);
    const freqB = params.wave === 'fm' ? freq * 2.0 : params.wave === 'pulse' ? freq * 0.5 : freq;
    this.oscA.frequency.cancelScheduledValues(time);
    this.oscB.frequency.cancelScheduledValues(time);
    if (glide > 0.004) {
      this.oscA.frequency.setValueAtTime(this.lastFreq, time);
      this.oscA.frequency.exponentialRampToValueAtTime(freq, time + glide);
      this.oscB.frequency.setValueAtTime(
        params.wave === 'fm' ? this.lastFreq * 2 : params.wave === 'pulse' ? this.lastFreq * 0.5 : this.lastFreq,
        time
      );
      this.oscB.frequency.exponentialRampToValueAtTime(freqB, time + glide);
    } else {
      this.oscA.frequency.setValueAtTime(freq, time);
      this.oscB.frequency.setValueAtTime(freqB, time);
    }
    this.lastFreq = freq;

    const cutBase = Math.max(280, params.cutoff);
    const cutPeak = Math.min(11000, cutBase * (accent ? 2.15 : 1.55));
    this.filter.Q.setTargetAtTime(1.5 + params.grit * 5.2, time, 0.01);
    this.filter.frequency.cancelScheduledValues(time);
    this.filter.frequency.setValueAtTime(cutPeak, time);
    this.filter.frequency.exponentialRampToValueAtTime(
      Math.max(240, cutBase * 0.72),
      time + Math.max(0.06, params.decay)
    );

    this.output.gain.setTargetAtTime(params.level, time, 0.01);
    this.delaySend.gain.setTargetAtTime(params.delay * 0.92, time, 0.02);
    this.reverbSend.gain.setTargetAtTime(0.28 + params.delay * 0.25, time, 0.02);

    const peak = accent ? 0.34 : 0.24;
    const tail = Math.max(0.08, Math.min(duration * 1.9, params.decay * 1.35));
    this.ampEnv.gain.cancelScheduledValues(time);
    this.ampEnv.gain.setValueAtTime(0.0001, time);
    this.ampEnv.gain.linearRampToValueAtTime(peak, time + 0.005);
    this.ampEnv.gain.exponentialRampToValueAtTime(0.0001, time + tail);
  }

  silence(time: number) {
    this.ampEnv.gain.cancelScheduledValues(time);
    this.ampEnv.gain.setTargetAtTime(0.0001, time, 0.015);
  }

  dispose() {
    if (!this.started) return;
    try {
      this.oscA.stop();
      this.oscB.stop();
      this.vibLfo.stop();
    } catch {
      // Ignore already stopped oscillators
    }
  }
}
