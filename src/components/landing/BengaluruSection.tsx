import React from 'react';
import { MapPin } from 'lucide-react';

const BENGALURU_HUBS = [
  { name: 'Electronic City', area: 'South IT & Expressway Corridor' },
  { name: 'Whitefield', area: 'East Tech Park Belt' },
  { name: 'Silk Board', area: 'Outer Ring Road & Hosur Interchange' },
  { name: 'MG Road', area: 'Central Business & Metro District' },
  { name: 'Indiranagar', area: '100 Feet Road & East Urban Core' },
  { name: 'Marathahalli', area: 'ORR Tech & Ring Corridor' },
  { name: 'Koramangala', area: 'Residential & Startup Hub' },
  { name: 'Hebbal', area: 'North Airport & Flyover Gateway' },
];

export const BengaluruSection: React.FC = () => {
  return (
    <section
      id="bengaluru"
      className="relative py-20 lg:py-24 bg-[#07111F] text-white overflow-hidden"
    >
      {/* Subtle Bengaluru Road Network Background */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 500"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
      >
        <g fill="none" stroke="#3B82F6" strokeWidth="1.2">
          <path d="M 40 90 Q 320 40 600 130 T 1160 100" />
          <path d="M 20 240 Q 380 180 680 280 T 1180 220" />
          <path d="M 80 410 Q 420 320 750 390 T 1140 350" />
          <path d="M 210 20 Q 250 240 190 480" />
          <path d="M 520 10 Q 560 250 610 490" />
          <path d="M 880 30 Q 830 240 940 480" />
        </g>
      </svg>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold text-blue-400 tracking-wide">
            Bengaluru Mobility Network
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-white text-balance">
            Designed Around the Streets of Bengaluru.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed">
            From the busy roads of Silk Board to the technology corridors of Whitefield, PathWise
            aims to make everyday urban navigation more flexible and preference-driven.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {BENGALURU_HUBS.map(hub => (
            <div
              key={hub.name}
              className="rounded-xl bg-[#0B172A]/85 backdrop-blur-sm border border-white/10 p-5 transition-all duration-200 hover:-translate-y-1 hover:border-blue-400/50"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-400/25 text-blue-400 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </span>
                <h3 className="font-bold text-base text-white tracking-tight">{hub.name}</h3>
              </div>
              <p className="mt-2.5 text-xs text-slate-400 leading-relaxed">{hub.area}</p>
            </div>
          ))}
        </div>

        <p className="mt-6 text-xs text-slate-400">
          Illustrative Bengaluru neighborhood corridors represented in the PathWise road network
          model.
        </p>
      </div>
    </section>
  );
};
