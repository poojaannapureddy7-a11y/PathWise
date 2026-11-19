import React, { useState } from 'react';
import { RouteResult } from '../utils/types.ts';
import { formatDistance, formatDuration } from '../utils/geoUtils.ts';
import {
  CornerDownRight,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Bookmark,
  BookmarkCheck,
  Activity,
  Train,
  Bus,
  Footprints,
  Sparkles,
} from 'lucide-react';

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

  const trafficLabel =
    route.trafficLevel === 'heavy'
      ? 'Heavy Traffic'
      : route.trafficLevel === 'moderate'
      ? 'Moderate Traffic'
      : 'Less Traffic';

  const trafficColor =
    route.trafficLevel === 'heavy'
      ? 'text-red-300 bg-red-500/15 border-red-500/30'
      : route.trafficLevel === 'moderate'
      ? 'text-amber-300 bg-amber-500/15 border-amber-500/30'
      : 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30';

  return (
    <div
      onClick={onSelect}
      className={`rounded-xl transition-all cursor-pointer border p-3.5 ${
        isSelected
          ? 'bg-gradient-to-b from-blue-950/60 to-slate-900/80 border-cyan-400/80 shadow-lg shadow-cyan-500/15 ring-1 ring-cyan-400/30'
          : 'bg-slate-900/40 border-white/10 hover:border-white/20 hover:bg-slate-900/60'
      }`}
    >
      {/* Top Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4 className="font-bold text-sm text-white tracking-tight">{route.title}</h4>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/20 text-cyan-300 border border-blue-500/30">
              {route.algorithmUsed}
            </span>
            {route.isUnweighted && (
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Unweighted ({route.edgeHops} edges)
              </span>
            )}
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
              type="button"
              onClick={e => {
                e.stopPropagation();
                onSave(route);
              }}
              title={isSaved ? 'Bookmarked (click to remove from Saved Routes)' : 'Bookmark this route'}
              aria-label={isSaved ? 'Remove route bookmark' : 'Bookmark route'}
              className={`p-1.5 rounded-lg border transition-colors ${
                isSaved
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-300 hover:bg-amber-500/30'
                  : 'bg-slate-900/60 border-white/10 text-slate-400 hover:text-amber-300 hover:border-amber-400/40'
              }`}
            >
              {isSaved ? (
                <BookmarkCheck className="w-4 h-4 fill-amber-400/30 text-amber-300" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Main Metrics: Time, Traffic, Distance, Turns */}
      <div className="flex flex-wrap items-baseline gap-2 my-2.5">
        <span className="text-xl font-extrabold text-white font-mono tabular-nums">
          {formatDuration(route.totalDurationMin)}
        </span>
        {(route.trafficDelayMin || 0) > 0 && (
          <span className="text-[10px] font-mono text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/25">
            +{route.trafficDelayMin}m delay
          </span>
        )}
        {!route.transitDetails && (
          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${trafficColor}`}>
            {trafficLabel}
          </span>
        )}
        <span className="text-slate-500">·</span>
        <div className="text-xs font-mono text-slate-300 font-semibold tabular-nums">
          {formatDistance(route.totalDistanceKm)}
        </div>
        <span className="text-slate-500">·</span>
        <div className="text-xs text-slate-400 flex items-center gap-1">
          <CornerDownRight className="w-3.5 h-3.5 text-slate-400" />
          <span>
            {route.turnCount} {route.turnCount === 1 ? 'turn' : 'turns'}
          </span>
        </div>
      </div>

      {/* Recommended Because Callout */}
      {route.recommendationReason && (
        <div className="mb-2.5 p-2 rounded-lg bg-slate-950/60 border border-cyan-500/20 text-[11px] text-slate-300 flex items-start gap-1.5 leading-relaxed">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
          <span>
            <strong className="text-cyan-300">Recommended because:</strong>{' '}
            {route.recommendationReason}
          </span>
        </div>
      )}

      {/* Simulated Public Transport Details */}
      {route.transitDetails && (
        <div className="mb-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-cyan-500/25 space-y-2 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono text-cyan-300 font-semibold">
              {route.transitDetails.networkLabel}
            </span>
            <span className="text-[10px] font-mono text-emerald-300">
              Est. Fare ₹{route.transitDetails.estimatedFareInr}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono text-slate-300 bg-slate-900/70 p-1.5 rounded-lg">
            <div>Wait: {route.transitDetails.waitingTimeMin}m</div>
            <div>Walk: {route.transitDetails.walkingTimeMin}m</div>
            <div>Transfers: {route.transitDetails.transfers}</div>
          </div>

          <div className="text-[10px] text-slate-400">
            <span className="text-slate-200 font-semibold">{route.transitDetails.startingStop}</span>{' '}
            →{' '}
            <span className="text-slate-200 font-semibold">
              {route.transitDetails.destinationStop}
            </span>
            {route.transitDetails.intermediateStops.length > 0 && (
              <div className="mt-0.5 text-slate-400">
                Stops: {route.transitDetails.intermediateStops.slice(0, 5).join(', ')}
                {route.transitDetails.intermediateStops.length > 5
                  ? ` (+${route.transitDetails.intermediateStops.length - 5} more)`
                  : ''}
              </div>
            )}
          </div>

          <div className="space-y-1">
            {route.transitDetails.legs.map((leg, i) => (
              <div key={i} className="flex items-center justify-between gap-2 text-[10px]">
                <div className="flex items-center gap-1.5 min-w-0">
                  {leg.mode === 'metro' ? (
                    <Train className="w-3 h-3 shrink-0" style={{ color: leg.lineColor }} />
                  ) : leg.mode === 'bus' ? (
                    <Bus className="w-3 h-3 shrink-0" style={{ color: leg.lineColor }} />
                  ) : (
                    <Footprints className="w-3 h-3 text-slate-400 shrink-0" />
                  )}
                  <span className="truncate font-medium text-slate-200">{leg.lineName}</span>
                </div>
                <span className="font-mono text-slate-400 shrink-0">
                  {leg.stopsCount > 0 ? `${leg.stopsCount} stops · ` : ''}
                  {leg.durationMin}m
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Real-time Green / Yellow / Red Corridor Bar */}
      {route.trafficSegments && route.trafficSegments.length > 0 && (
        <div
          className="flex items-center gap-0.5 h-1.5 w-full rounded-full overflow-hidden bg-slate-950/80 mb-2.5"
          title="Segment-by-segment corridor indicator"
        >
          {route.trafficSegments.map((seg, i) => (
            <div
              key={i}
              style={{ backgroundColor: seg.colorHex }}
              className="h-full flex-1 opacity-90"
              title={`${seg.streetName}`}
            />
          ))}
        </div>
      )}

      {/* Toll & Weighted Cost Breakdown */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 border-t border-white/5 pt-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-blue-400" />
            <span>
              {route.intersectionCount} nodes · {route.edgeHops} edges
            </span>
          </div>
          <span className="text-slate-600">·</span>
          {route.hasTolls ? (
            <span className="text-amber-300 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
              Toll ₹{route.tollFeeTotal}
            </span>
          ) : (
            <span className="text-emerald-400">Toll-Free</span>
          )}
        </div>
        <div className="font-mono text-[10px] text-cyan-300">
          Cost: {route.cost} (D:{route.costBreakdown.distanceCost} T:{route.costBreakdown.timeCost}{' '}
          R:{route.costBreakdown.turnCost} P:{route.costBreakdown.preferenceCost})
        </div>
      </div>

      {/* Expand Turn Instructions Toggle */}
      <button
        type="button"
        onClick={e => {
          e.stopPropagation();
          setIsExpanded(!isExpanded);
        }}
        className="w-full mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-cyan-400 hover:text-cyan-300 transition-colors"
      >
        <span>
          {isExpanded ? 'Hide turn-by-turn directions' : `View ${route.instructions.length} directions`}
        </span>
        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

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
