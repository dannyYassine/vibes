import { DrumLaneId, DrumParams } from '../../types';
import { createSaturationCurve } from '../fx';

const HAT_RATIOS = [1, 1.342, 1.2312, 1.6532, 1.9523, 2.1523];

export class DrumVoice {
  private readonly ctx: AudioContext;
  private readonly noiseBuffer: AudioBuffer;
  private readonly output: GainNode;
  private readonly shaper: WaveShaperNode;
  private readonly reverbSend: GainNode;
  private lastDrive = -1;

  constructor(
    ctx: AudioContext,
    noiseBuffer: AudioBuffer,
    destination: AudioNode,
    reverbTarget: AudioNode
  ) {
    this.ctx = ctx;
    this.noiseBuffer = noiseBuffer;
    this.shaper = ctx.createWaveShaper();
    this.shaper.oversample = '2x';
    this.output = ctx.createGain();
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.14;

    this.shaper.connect(this.output);
    this.output.connect(destination);
    this.output.connect(this.reverbSend);
    this.reverbSend.connect(reverbTarget);
  }

  private ensureDrive(drive: number) {
    if (Math.abs(drive - this.lastDrive) > 0.02) {
      this.shaper.curve = createSaturationCurve(drive * 0.85);
      this.lastDrive = drive;
    }
  }

  trigger(lane: DrumLaneId, time: number, accent: boolean, params: DrumParams) {
    this.ensureDrive(params.drive);
    this.output.gain.setTargetAtTime(params.level * 0.95, time, 0.005);

    const tuneMult = Math.pow(2, params.tune / 12);
    const vel = accent ? 1.0 : 0.72;
    const decayScale = params.decay;
    const tone = params.tone;
    const punch = params.punch;

    switch (lane) {
      case 'kick':
        this.triggerKick(time, vel, tuneMult, decayScale, punch, tone);
        break;
      case 'snare':
        this.triggerSnare(time, vel, tuneMult, decayScale, punch, tone);
        break;
      case 'clap':
        this.triggerClap(time, vel, decayScale, tone);
        break;
      case 'ch':
        this.triggerHat(time, vel * 0.78, false, tuneMult, decayScale, tone);
        break;
      case 'oh':
        this.triggerHat(time, vel * 0.82, true, tuneMult, decayScale, tone);
        break;
      case 'perc':
        this.triggerPerc(time, vel, tuneMult, decayScale, tone);
        break;
    }
  }

  private triggerKick(
    time: number,
    vel: number,
    tuneMult: number,
    decayScale: number,
    punch: number,
    tone: number
  ) {
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';

    const baseFreq = 49 * tuneMult;
    const startFreq = baseFreq * (2.6 + punch * 3.1);
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.35, time + 0.032);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, time + 0.11);

    const dur = Math.max(0.16, 0.36 * decayScale);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel * (0.95 + punch * 0.25), time + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(env);
    env.connect(this.shaper);
    osc.start(time);
    osc.stop(time + dur + 0.02);

    // Subtle analog click transient
    const click = this.ctx.createBufferSource();
    click.buffer = this.noiseBuffer;
    const clickFilter = this.ctx.createBiquadFilter();
    clickFilter.type = 'bandpass';
    clickFilter.frequency.setValueAtTime(900 + tone * 2800, time);
    clickFilter.Q.value = 1.1;
    const clickEnv = this.ctx.createGain();
    clickEnv.gain.setValueAtTime(vel * (0.08 + punch * 0.24), time);
    clickEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.018);

    click.connect(clickFilter);
    clickFilter.connect(clickEnv);
    clickEnv.connect(this.shaper);
    click.start(time);
    click.stop(time + 0.025);
  }

  private triggerSnare(
    time: number,
    vel: number,
    tuneMult: number,
    decayScale: number,
    punch: number,
    tone: number
  ) {
    // Dual body modes
    for (const [ratio, gainVal] of [
      [1, 0.42],
      [1.76, 0.18],
    ]) {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      const f = 185 * tuneMult * ratio;
      osc.frequency.setValueAtTime(f * 1.65, time);
      osc.frequency.exponentialRampToValueAtTime(f, time + 0.028);
      const dur = Math.max(0.07, 0.14 * decayScale);
      env.gain.setValueAtTime(vel * gainVal * (0.8 + punch * 0.3), time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(env);
      env.connect(this.shaper);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    // Filtered snare wire burst
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(950 + tone * 1400, time);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'peaking';
    bp.frequency.setValueAtTime(2200 + tone * 1800, time);
    bp.gain.value = 4.5;

    const env = this.ctx.createGain();
    const dur = Math.max(0.09, 0.21 * decayScale);
    env.gain.setValueAtTime(vel * 0.56, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    noise.connect(hp);
    hp.connect(bp);
    bp.connect(env);
    env.connect(this.shaper);
    noise.start(time);
    noise.stop(time + dur + 0.03);
  }

  private triggerClap(time: number, vel: number, decayScale: number, tone: number) {
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = -0.06;
    pan.connect(this.shaper);

    const offsets = [0, 0.011, 0.023, 0.035];
    offsets.forEach((offset, idx) => {
      const start = time + offset;
      const isTail = idx === offsets.length - 1;
      const dur = isTail ? Math.max(0.11, 0.22 * decayScale) : 0.022;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150 + tone * 1250, start);
      bp.Q.value = isTail ? 0.9 : 1.8;

      const env = this.ctx.createGain();
      const peak = isTail ? vel * 0.44 : vel * 0.34;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(peak, start + 0.002);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      src.connect(bp);
      bp.connect(env);
      env.connect(pan);
      src.start(start);
      src.stop(start + dur + 0.02);
    });
  }

  private triggerHat(
    time: number,
    vel: number,
    open: boolean,
    tuneMult: number,
    decayScale: number,
    tone: number
  ) {
    const dur = open
      ? Math.max(0.16, 0.38 * decayScale)
      : Math.max(0.028, 0.058 * decayScale);

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = open ? 0.26 : 0.16;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(5800 + tone * 3200, time);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(9200 + tone * 2600, time);
    bp.Q.value = 0.7;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel * (open ? 0.24 : 0.2), time + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    // Classic 6-oscillator metallic cluster
    const base = 305 * Math.min(1.6, Math.max(0.65, tuneMult));
    const mix = this.ctx.createGain();
    mix.gain.value = 0.2;
    for (const ratio of HAT_RATIOS) {
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(base * ratio, time);
      osc.connect(mix);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const nGain = this.ctx.createGain();
    nGain.gain.value = 0.45;
    noise.connect(nGain);
    nGain.connect(hp);
    noise.start(time);
    noise.stop(time + dur + 0.02);

    mix.connect(hp);
    hp.connect(bp);
    bp.connect(env);
    env.connect(pan);
    pan.connect(this.shaper);
  }

  private triggerPerc(
    time: number,
    vel: number,
    tuneMult: number,
    decayScale: number,
    tone: number
  ) {
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = -0.28;

    const carrier = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const env = this.ctx.createGain();

    const base = 320 * tuneMult * (0.75 + tone * 0.9);
    carrier.type = 'triangle';
    carrier.frequency.setValueAtTime(base * 1.45, time);
    carrier.frequency.exponentialRampToValueAtTime(base, time + 0.04);

    mod.type = 'sine';
    mod.frequency.setValueAtTime(base * (1.5 + tone * 1.6), time);
    modGain.gain.setValueAtTime(140 + tone * 380, time);
    modGain.gain.exponentialRampToValueAtTime(0.01, time + 0.06);

    const dur = Math.max(0.06, 0.16 * decayScale);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel * 0.36, time + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(env);
    env.connect(pan);
    pan.connect(this.shaper);

    mod.start(time);
    carrier.start(time);
    mod.stop(time + dur + 0.02);
    carrier.stop(time + dur + 0.02);
  }
}
