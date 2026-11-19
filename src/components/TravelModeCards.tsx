import React from 'react';
import { Footprints, Bike, Car, Train, CheckCircle2 } from 'lucide-react';
import { TravelMode } from '../utils/types.ts';

interface TravelModeCardsProps {
  selectedMode: TravelMode;
  onSelectMode: (mode: TravelMode) => void;
  compact?: boolean;
}

const MODE_OPTIONS: {
  id: TravelMode;
  title: string;
  subtitle: string;
  detail: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'walking',
    title: 'Walking',
    subtitle: '4.5 km/h pedestrian',
    detail: 'Sidewalks, parks & footways; avoids expressways and toll roads.',
    icon: <Footprints className="w-5 h-5" />,
  },
  {
    id: 'cycling',
    title: 'Cycling',
    subtitle: '15 km/h urban bike',
    detail: 'Prefers cycle-friendly streets and green corridors over busy highways.',
    icon: <Bike className="w-5 h-5" />,
  },
  {
    id: 'driving',
    title: 'Driving',
    subtitle: 'Live traffic & tolls',
    detail: 'Models road speed limits, congestion delays, one-ways, and toll plazas.',
    icon: <Car className="w-5 h-5" />,
  },
  {
    id: 'transit',
    title: 'Public Transport',
    subtitle: 'Simulated Metro & BMTC',
    detail: 'Sample Bengaluru Metro + BMTC lines with stops, wait times & transfers.',
    icon: <Train className="w-5 h-5" />,
  },
];

export const TravelModeCards: React.FC<TravelModeCardsProps> = ({
  selectedMode,
  onSelectMode,
  compact = false,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
      {MODE_OPTIONS.map(mode => {
        const active = selectedMode === mode.id;
        return (
          <button
            key={mode.id}
            type="button"
            onClick={() => onSelectMode(mode.id)}
            className={`text-left rounded-xl border transition-all duration-200 cursor-pointer flex flex-col justify-between ${
              compact ? 'p-3' : 'p-4'
            } ${
              active
                ? 'bg-blue-600/20 border-cyan-400/80 text-white shadow-lg shadow-cyan-500/10'
                : 'bg-slate-900/50 border-white/10 text-slate-300 hover:border-white/25 hover:bg-slate-900/80'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  active
                    ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-400/40'
                    : 'bg-slate-800/80 text-slate-400 border border-white/5'
                }`}
              >
                {mode.icon}
              </div>
              {active && <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />}
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-white">{mode.title}</span>
                <span className="text-[11px] font-mono text-cyan-300 whitespace-nowrap">
                  {mode.subtitle}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{mode.detail}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
};
