import React from 'react';
/** Circular progress made with SVG; the offset of the stroke shows the percentage. */
export function ProgressRing({ pct, color }) {
  const r = 27;
  const c = 2 * Math.PI * r;
  return (
    <svg className="ring" viewBox="0 0 64 64" role="img" aria-label={`${pct}% saved`}>
      <circle className="track" cx="32" cy="32" r={r} />
      <circle className="value" cx="32" cy="32" r={r} stroke={color}
        strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c} />
      <text x="32" y="37" textAnchor="middle">{pct}%</text>
    </svg>
  );
}
