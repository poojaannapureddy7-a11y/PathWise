import React, { useState } from 'react';
import { RouteResult } from '../utils/types.ts';
import { formatDistance, formatDuration } from '../utils/geoUtils.ts';
import { Clock, CornerDownRight, ShieldAlert, ChevronDown, ChevronUp, Bookmark, BookmarkCheck, Sparkles, Activity } from 'lucide-react';

interface RouteCardProps {
  route: RouteResult;
  isSelected: boolean;
  onSelect: () => void;
  onSave?: (route: RouteResult) => void;
  isSaved?: boolean;
}

export const RouteCard: React.FC<RouteCardProps> = ({
  route,
  isSelected,
  onSelect,
  onSave,
  isSaved = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div
      onClick={onSelect}
      className={`rounded-xl transition-all cursor-pointer border p-3.5 ${
        isSelected
          ? 'bg-gradient-to-b from-blue-950/60 to-slate-900/80 border-cyan-400/80 shadow-lg shadow-cyan-500/15 ring-1 ring-cyan-400/30'
          : 'bg-slate-900/40 border-white/10 hover:border-white/20 hover:bg-slate-900/60'
      }`}
    >
      {/* Top Header: Title & Match Score */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-bold text-sm text-white tracking-tight">{route.title}</h4>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/20 text-cyan-300 border border-blue-500/30">
              {route.algorithmUsed}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">{route.tagline}</p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="text-right">
            <span className="text-[10px] font-mono text-cyan-400 block font-semibold">
              {route.preferenceMatchScore}%
            </span>
            <span className="text-[9px] text-slate-400 block">Match</span>
          </div>
          {onSave && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSave(route);
              }}
              title={isSaved ? 'Saved to favorites' : 'Save route to favorites'}
              className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-amber-400 transition-colors"
            >
              {isSaved ? <BookmarkCheck className="w-4 h-4 text-amber-400" /> : <Bookmark className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Main Metrics: Time & Distance */}
      <div className="flex flex-wrap items-baseline gap-2.5 my-2.5">
        <div className="flex items-baseline gap-1">
          <span className="text-xl font-extrabold text-white font-mono tabular-nums">
            {formatDuration(route.totalDurationMin)}
          </span>
        </div>
        {(route.trafficDelayMin || 0) > 0 && (
          <span className="text-[10px] font-mono text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/25">
            +{route.trafficDelayMin}m traffic
          </span>
        )}
        <span className="text-slate-500">·</span>
        <div className="text-xs font-mono text-slate-300 font-semibold tabular-nums">
          {formatDistance(route.totalDistanceKm)}
        </div>
        <span className="text-slate-500">·</span>
        <div className="text-xs text-slate-400 flex items-center gap-1">
          <CornerDownRight className="w-3.5 h-3.5 text-slate-400" />
          <span>{route.turnCount} {route.turnCount === 1 ? 'turn' : 'turns'}</span>
        </div>
      </div>

      {/* Toll & Intersection Attributes */}
      <div className="flex items-center gap-3 text-[11px] text-slate-400 border-t border-white/5 pt-2">
        <div className="flex items-center gap-1">
          <Activity className="w-3.5 h-3.5 text-blue-400" />
          <span>{route.intersectionCount} nodes</span>
        </div>
        <span className="text-slate-600">·</span>
        <div className="flex items-center gap-1">
          {route.hasTolls ? (
            <span className="text-amber-300 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
              Toll ₹{route.tollFeeTotal}
            </span>
          ) : (
            <span className="text-emerald-400">Toll-Free</span>
          )}
        </div>
        <span className="text-slate-600">·</span>
        <div className="font-mono text-[10px] text-slate-400">
          Cost: {route.cost}
        </div>
      </div>

      {/* Expand Turn Instructions Toggle */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          setIsExpanded(!isExpanded);
        }}
        className="w-full mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-cyan-400 hover:text-cyan-300 transition-colors"
      >
        <span>{isExpanded ? 'Hide turn-by-turn directions' : `View ${route.instructions.length} directions`}</span>
        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {/* Expandable Step-by-Step Directions */}
      {isExpanded && (
        <div className="mt-2 pt-2 space-y-2 border-t border-white/5 max-h-56 overflow-y-auto pr-1">
          {route.instructions.map((step, idx) => (
            <div key={idx} className="flex items-start gap-2 text-[11px]">
              <span className="font-mono text-[10px] text-slate-500 w-4 pt-0.5 shrink-0 text-right">
                {idx + 1}.
              </span>
              <div className="flex-1">
                <div className="text-slate-200">{step.instruction}</div>
                {step.distanceKm > 0 && (
                  <div className="text-[10px] text-slate-400 font-mono">
                    {formatDistance(step.distanceKm)} · {formatDuration(step.durationMin)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
