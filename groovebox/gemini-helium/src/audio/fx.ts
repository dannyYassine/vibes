export function createNoiseBuffer(ctx: AudioContext, duration = 2.0): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function createSaturationCurve(amount = 0.35, samples = 1024): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const k = 1 + amount * 14;
  const norm = Math.tanh(k);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.tanh(k * x) / norm;
  }
  return curve;
}

/**
 * Generates a smooth stereo algorithmic reverb impulse response with
 * short pre-delay, velvet density build-up, and high-frequency damping.
 */
export function createReverbImpulse(
  ctx: AudioContext,
  duration = 2.4,
  decay = 2.6
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(2, length, sampleRate);
  const preDelay = Math.floor(sampleRate * 0.014);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = preDelay; i < length; i++) {
      const t = (i - preDelay) / (length - preDelay);
      const fadeIn = Math.min(1, (i - preDelay) / (sampleRate * 0.025));
      const env = fadeIn * Math.pow(1 - t, decay);
      const white = Math.random() * 2 - 1;
      // Progressive low-pass damping keeps tails warm and silk-like
      const damp = 0.22 + 0.55 * (1 - t);
      lp += damp * (white - lp);
      data[i] = lp * env;
    }
  }
  return buffer;
}

export interface PingPongDelay {
  input: GainNode;
  output: GainNode;
  setTime: (bpm: number) => void;
  setFeedback: (amount: number) => void;
}

export function createPingPongDelay(ctx: AudioContext, bpm: number): PingPongDelay {
  const input = ctx.createGain();
  const output = ctx.createGain();
  const delayL = ctx.createDelay(2.0);
  const delayR = ctx.createDelay(2.0);
  const fbL = ctx.createGain();
  const fbR = ctx.createGain();
  const filterL = ctx.createBiquadFilter();
  const filterR = ctx.createBiquadFilter();
  const panL = ctx.createStereoPanner();
  const panR = ctx.createStereoPanner();

  filterL.type = 'lowpass';
  filterL.frequency.value = 3400;
  filterR.type = 'lowpass';
  filterR.frequency.value = 2800;

  fbL.gain.value = 0.44;
  fbR.gain.value = 0.44;
  panL.pan.value = -0.68;
  panR.pan.value = 0.68;

  // Input feeds Left delay first, then bounces L -> R -> L
  input.connect(delayL);
  delayL.connect(filterL);
  filterL.connect(panL);
  panL.connect(output);

  filterL.connect(fbL);
  fbL.connect(delayR);

  delayR.connect(filterR);
  filterR.connect(panR);
  panR.connect(output);

  filterR.connect(fbR);
  fbR.connect(delayL);

  const setTime = (nextBpm: number) => {
    const dottedEighth = Math.min(1.5, Math.max(0.08, (60 / nextBpm) * 0.75));
    const now = ctx.currentTime;
    delayL.delayTime.setTargetAtTime(dottedEighth, now, 0.04);
    delayR.delayTime.setTargetAtTime(dottedEighth, now, 0.04);
  };

  const setFeedback = (amount: number) => {
    const clamped = Math.max(0, Math.min(0.72, amount));
    const now = ctx.currentTime;
    fbL.gain.setTargetAtTime(clamped, now, 0.03);
    fbR.gain.setTargetAtTime(clamped, now, 0.03);
  };

  setTime(bpm);

  return { input, output, setTime, setFeedback };
}
