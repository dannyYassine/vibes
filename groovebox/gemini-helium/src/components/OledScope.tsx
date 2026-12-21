import React, { useEffect, useRef } from 'react';
import { GrooveboxEngine } from '../audio/engine';
import { UnitId } from '../types';

interface OledScopeProps {
  engine: GrooveboxEngine | null;
  color: string;
  playing: boolean;
  unit?: UnitId;
  shapeValue?: number; // e.g., cutoff or tone normalized 0..1
  energyDecay?: number; // e.g., decay/release normalized 0..1
  muted?: boolean;
  labelLeft?: string;
  labelRight?: string;
  height?: number;
}

export const OledScope: React.FC<OledScopeProps> = ({
  engine,
  color,
  playing,
  unit,
  shapeValue = 0.5,
  energyDecay = 0.5,
  muted = false,
  labelLeft,
  labelRight,
  height = 42,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      phase += playing ? 0.08 : 0.025;

      ctx.clearRect(0, 0, w, h);

      // Subtle CRT grid lines
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      for (let i = 1; i < 4; i++) {
        const x = (w / 4) * i;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      ctx.stroke();

      ctx.strokeStyle = muted ? 'rgba(150,158,172,0.35)' : color;
      ctx.lineWidth = 2;
      ctx.shadowColor = muted ? 'transparent' : color;
      ctx.shadowBlur = muted ? 0 : 7;
      ctx.beginPath();

      if (!unit && engine) {
        const samples = engine.getWaveform();
        if (samples && playing) {
          for (let i = 0; i < samples.length; i++) {
            const x = (i / (samples.length - 1)) * w;
            const y = h / 2 + ((samples[i] - 128) / 128) * (h * 0.44);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        } else {
          // Flat calm phosphor baseline in standby
          ctx.moveTo(0, h / 2);
          ctx.lineTo(w, h / 2);
        }
      } else {
        // Parameter-reactive unit envelope / harmonic display
        const act = engine && unit ? engine.consumeUnitActivity(unit) : 0;
        const amp = (muted ? 0.14 : 0.28 + act * 0.56) * (h * 0.42);
        const freq = 2 + shapeValue * 7;
        for (let x = 0; x <= w; x += 2) {
          const t = x / w;
          const env =
            unit === 'pads'
              ? Math.sin(t * Math.PI)
              : Math.pow(Math.max(0, 1 - t), 1.4 - energyDecay * 0.9);
          const wave =
            unit === 'drums'
              ? Math.sin(t * Math.PI * (4 + shapeValue * 16) + phase * 1.4) * env
              : unit === 'bass'
                ? Math.tanh(Math.sin(t * Math.PI * freq + phase) * (1.2 + shapeValue * 2.8)) * env
                : unit === 'pads'
                  ? (Math.sin(t * Math.PI * freq + phase) * 0.65 +
                      Math.sin(t * Math.PI * (freq * 1.5) - phase * 0.7) * 0.35) *
                    env
                  : Math.sin(t * Math.PI * (freq * 1.35) + Math.sin(t * Math.PI * 3) * (shapeValue * 1.6) + phase) *
                    env;
          const y = h / 2 - wave * amp;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      }

      ctx.stroke();
      ctx.shadowBlur = 0;
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [engine, color, playing, unit, shapeValue, energyDecay, muted]);

  return (
    <div className="oled-screen" style={{ height }}>
      {(labelLeft || labelRight) && (
        <div className="oled-meta">
          <span>{labelLeft}</span>
          <span style={{ color: muted ? '#7b8290' : color }}>{labelRight}</span>
        </div>
      )}
      <canvas ref={canvasRef} width={220} height={Math.max(28, height - 10)} className="oled-canvas" />
    </div>
  );
};
