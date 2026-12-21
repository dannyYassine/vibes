import React, { useRef } from 'react';
import { clamp } from '../music';

interface KnobProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  log?: boolean;
  size?: number;
  color: string;
  format: (value: number) => string;
  onChange: (value: number) => void;
}

const START_ANGLE = -135;
const SWEEP_ANGLE = 270;

function toNormalized(value: number, min: number, max: number, log?: boolean): number {
  const clamped = clamp(value, min, max);
  if (log && min > 0) {
    return (Math.log(clamped) - Math.log(min)) / (Math.log(max) - Math.log(min));
  }
  return (clamped - min) / (max - min);
}

function fromNormalized(norm: number, min: number, max: number, step: number, log?: boolean): number {
  const t = clamp(norm, 0, 1);
  const raw = log && min > 0 ? min * Math.pow(max / min, t) : min + t * (max - min);
  const quantized = Math.round(raw / step) * step;
  return clamp(Number(quantized.toFixed(4)), min, max);
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startDeg));
  const y1 = cy + r * Math.sin(rad(startDeg));
  const x2 = cx + r * Math.cos(rad(endDeg));
  const y2 = cy + r * Math.sin(rad(endDeg));
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

export const Knob: React.FC<KnobProps> = ({
  label,
  value,
  min,
  max,
  step = 0.01,
  defaultValue,
  log,
  size = 44,
  color,
  format,
  onChange,
}) => {
  const dragRef = useRef<{ startY: number; startNorm: number } | null>(null);
  const norm = toNormalized(value, min, max, log);
  const angle = START_ANGLE + norm * SWEEP_ANGLE;
  const cx = size / 2;
  const cy = size / 2;
  const ringR = size / 2 - 4;
  const capR = size / 2 - 9;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startY: e.clientY, startNorm: norm };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dy = dragRef.current.startY - e.clientY;
    const sensitivity = e.shiftKey ? 320 : 140;
    const nextNorm = clamp(dragRef.current.startNorm + dy / sensitivity, 0, 1);
    onChange(fromNormalized(nextNorm, min, max, step, log));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.04 : -0.04;
    onChange(fromNormalized(norm + delta, min, max, step, log));
  };

  const handleDoubleClick = () => {
    if (defaultValue !== undefined) {
      onChange(defaultValue);
    }
  };

  const valueArc =
    norm > 0.008 ? arcPath(cx, cy, ringR, START_ANGLE, START_ANGLE + norm * SWEEP_ANGLE) : '';

  return (
    <div
      className="knob"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      onDoubleClick={handleDoubleClick}
      role="slider"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      title={`${label}: ${format(value)} (drag, wheel, double-click reset)`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="knob-svg">
        {/* Track arc */}
        <path
          d={arcPath(cx, cy, ringR, START_ANGLE, START_ANGLE + SWEEP_ANGLE)}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={3}
          strokeLinecap="round"
        />
        {/* Illuminated value arc */}
        {valueArc && (
          <path
            d={valueArc}
            fill="none"
            stroke={color}
            strokeWidth={3}
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 4px ${color})` }}
          />
        )}
        {/* Outer bevel shadow */}
        <circle cx={cx} cy={cy} r={capR + 1.5} fill="#0a0b0e" />
        {/* Brushed aluminum cap */}
        <circle cx={cx} cy={cy} r={capR} className="knob-cap" />
        <circle
          cx={cx}
          cy={cy}
          r={Math.max(4, capR - 3)}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={1}
        />
        {/* Indicator notch */}
        <g transform={`rotate(${angle} ${cx} ${cy})`}>
          <line
            x1={cx}
            y1={cy - capR + 2.5}
            x2={cx}
            y2={cy - capR + 8}
            stroke={color}
            strokeWidth={2.2}
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 3px ${color})` }}
          />
        </g>
      </svg>
      <span className="knob-label">{label}</span>
      <span className="knob-val" style={{ color }}>
        {format(value)}
      </span>
    </div>
  );
};
