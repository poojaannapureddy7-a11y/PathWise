import React from 'react';

interface MiniRoutePreviewProps {
  coordinates?: [number, number][];
  className?: string;
  strokeColor?: string;
}

export const MiniRoutePreview: React.FC<MiniRoutePreviewProps> = ({
  coordinates,
  className = 'w-14 h-10',
  strokeColor = '#22d3ee',
}) => {
  if (!coordinates || coordinates.length < 2) {
    return (
      <svg
        viewBox="0 0 56 40"
        className={`${className} rounded-lg bg-slate-950/70 border border-white/10 shrink-0`}
        aria-hidden="true"
      >
        <path
          d="M 8 32 Q 24 28 28 20 T 48 8"
          fill="none"
          stroke={strokeColor}
          strokeOpacity={0.5}
          strokeWidth={2}
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        <circle cx="8" cy="32" r="3" fill="#06b6d4" />
        <circle cx="48" cy="8" r="3" fill="#10b981" />
      </svg>
    );
  }

  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const [lng, lat] of coordinates) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }

  const spanLng = Math.max(0.002, maxLng - minLng);
  const spanLat = Math.max(0.002, maxLat - minLat);

  const pts = coordinates.map(([lng, lat]) => {
    const x = 7 + ((lng - minLng) / spanLng) * 42;
    const y = 33 - ((lat - minLat) / spanLat) * 26;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const first = pts[0].split(',');
  const last = pts[pts.length - 1].split(',');

  return (
    <svg
      viewBox="0 0 56 40"
      className={`${className} rounded-lg bg-slate-950/75 border border-white/10 shrink-0`}
      aria-hidden="true"
    >
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke={strokeColor}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={first[0]} cy={first[1]} r="2.8" fill="#06b6d4" stroke="#ffffff" strokeWidth="0.8" />
      <circle cx={last[0]} cy={last[1]} r="2.8" fill="#10b981" stroke="#ffffff" strokeWidth="0.8" />
    </svg>
  );
};
