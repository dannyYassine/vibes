import { PadParams } from '../../types';

interface ActivePadVoice {
  stop: (time: number, release: number) => void;
}

export class PadVoice {
  private readonly ctx: AudioContext;
  private readonly output: GainNode;
  private readonly filter: BiquadFilterNode;
  private readonly reverbSend: GainNode;
  private readonly lfo: OscillatorNode;
  private readonly lfoGain: GainNode;
  private activeVoice: ActivePadVoice | null = null;
  private lastCutoff = 1500;

  constructor(ctx: AudioContext, destination: AudioNode, reverbTarget: AudioNode) {
    this.ctx = ctx;

    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 1500;
    this.filter.Q.value = 1.4;

    // Gentle analog filter breathing LFO
    this.lfo = ctx.createOscillator();
    this.lfo.type = 'sine';
    this.lfo.frequency.value = 0.28;
    this.lfoGain = ctx.createGain();
    this.lfoGain.gain.value = 180;
    this.lfo.connect(this.lfoGain);
    this.lfoGain.connect(this.filter.frequency);
    this.lfo.start();

    this.output = ctx.createGain();
    this.output.gain.value = 0.55;

    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.65;

    this.filter.connect(this.output);
    this.output.connect(destination);
    this.output.connect(this.reverbSend);
    this.reverbSend.connect(reverbTarget);
  }

  updateLive(params: PadParams, time: number) {
    this.lastCutoff = params.cutoff;
    this.filter.frequency.setTargetAtTime(Math.max(180, params.cutoff), time, 0.04);
    this.output.gain.setTargetAtTime(params.level, time, 0.02);
    this.reverbSend.gain.setTargetAtTime(params.reverb * 0.9, time, 0.03);
    this.lfoGain.gain.setTargetAtTime(params.cutoff * 0.14, time, 0.05);
  }

  trigger(freqs: number[], time: number, sustainSec: number, params: PadParams) {
    this.updateLive(params, time);

    // Smooth crossfade out of previous chord to keep harmony clean
    if (this.activeVoice) {
      this.activeVoice.stop(time, Math.min(0.28, params.release * 0.5));
      this.activeVoice = null;
    }

    const chordGain = this.ctx.createGain();
    const atk = Math.max(0.012, params.attack);
    const rel = Math.max(0.15, params.release);
    const peak = 0.22 / Math.sqrt(Math.max(1, freqs.length));

    chordGain.gain.setValueAtTime(0.0001, time);
    chordGain.gain.linearRampToValueAtTime(peak, time + atk);
    chordGain.gain.setTargetAtTime(peak * 0.72, time + atk, 0.22);
    chordGain.connect(this.filter);

    const oscs: OscillatorNode[] = [];
    const typeMain: OscillatorType =
      params.wave === 'warm' ? 'sawtooth' : params.wave === 'tape' ? 'triangle' : 'sine';
    const typeLayer: OscillatorType =
      params.wave === 'warm' ? 'triangle' : params.wave === 'tape' ? 'sawtooth' : 'triangle';

    const spread = params.detune;
    freqs.forEach((freq, idx) => {
      const pan = this.ctx.createStereoPanner();
      const spreadNorm = freqs.length > 1 ? (idx / (freqs.length - 1)) * 2 - 1 : 0;
      pan.pan.value = spreadNorm * 0.62;
      pan.connect(chordGain);

      const detuneOffsets = params.wave === 'glass' ? [-spread * 0.6, 0, spread * 0.6] : [-spread, spread];
      detuneOffsets.forEach((det, dIdx) => {
        const osc = this.ctx.createOscillator();
        osc.type = dIdx === 0 ? typeMain : typeLayer;
        osc.frequency.setValueAtTime(
          params.wave === 'glass' && dIdx === 2 ? freq * 2 : freq,
          time
        );
        osc.detune.setValueAtTime(det, time);

        const g = this.ctx.createGain();
        g.gain.value = params.wave === 'glass' && dIdx === 2 ? 0.24 : 0.45;
        osc.connect(g);
        g.connect(pan);
        osc.start(time);
        oscs.push(osc);
      });
    });

    // Subtle filter bloom per chord hit
    this.filter.frequency.cancelScheduledValues(time);
    const startCut = Math.max(200, this.lastCutoff * 0.7);
    this.filter.frequency.setValueAtTime(startCut, time);
    this.filter.frequency.exponentialRampToValueAtTime(
      Math.min(8200, this.lastCutoff * 1.38),
      time + atk + 0.08
    );
    this.filter.frequency.setTargetAtTime(this.lastCutoff, time + atk + 0.14, 0.35);

    let stopped = false;
    const stopAt = (t: number, releaseTime: number) => {
      if (stopped) return;
      stopped = true;
      chordGain.gain.cancelScheduledValues(t);
      chordGain.gain.setTargetAtTime(0.0001, t, Math.max(0.025, releaseTime / 3.5));
      const end = t + releaseTime + 0.18;
      for (const osc of oscs) {
        try {
          osc.stop(end);
        } catch {
          // Ignore already stopped oscillators
        }
      }
    };

    const autoStopTime = time + Math.max(0.18, sustainSec);
    stopAt(autoStopTime, rel);
    this.activeVoice = { stop: stopAt };
  }

  silence(time: number) {
    if (this.activeVoice) {
      this.activeVoice.stop(time, 0.12);
      this.activeVoice = null;
    }
  }

  dispose() {
    this.silence(this.ctx.currentTime);
    try {
      this.lfo.stop();
    } catch {
      // Ignore already stopped
    }
  }
}
