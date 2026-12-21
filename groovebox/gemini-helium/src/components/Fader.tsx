import React, { useRef } from 'react';
import { clamp } from '../music';

interface FaderProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  defaultValue?: number;
  color: string;
  compact?: boolean;
  onChange: (value: number) => void;
}

export const Fader: React.FC<FaderProps> = ({
  label,
  value,
  min = 0,
  max = 1,
  defaultValue,
  color,
  compact = false,
  onChange,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const norm = clamp((value - min) / (max - min), 0, 1);

  const updateFromClientY = (clientY: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const t = clamp(1 - (clientY - rect.top) / rect.height, 0, 1);
    onChange(Number((min + t * (max - min)).toFixed(3)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    updateFromClientY(e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientY(e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      draggingRef.current = false;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.04 : -0.04;
    onChange(Number((min + clamp(norm + delta, 0, 1) * (max - min)).toFixed(3)));
  };

  const handleDoubleClick = () => {
    if (defaultValue !== undefined) onChange(defaultValue);
  };

  return (
    <div
      className={`fader ${compact ? 'fader-compact' : ''}`}
      onDoubleClick={handleDoubleClick}
      onWheel={handleWheel}
      role="slider"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      title={`${label}: ${Math.round(norm * 100)}%`}
    >
      <div
        ref={trackRef}
        className="fader-track"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className="fader-ticks" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="fader-slot">
          <div
            className="fader-fill"
            style={{
              height: `${norm * 100}%`,
              background: color,
              boxShadow: `0 0 8px ${color}`,
            }}
          />
        </div>
        <div className="fader-cap" style={{ bottom: `${norm * 100}%` }}>
          <span className="fader-cap-line" style={{ background: color, boxShadow: `0 0 4px ${color}` }} />
        </div>
      </div>
      <span className="fader-label">{label}</span>
    </div>
  );
};
