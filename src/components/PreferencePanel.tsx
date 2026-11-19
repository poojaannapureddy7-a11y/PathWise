import React from 'react';
import {
  Sliders,
  Zap,
  ShieldAlert,
  Trees,
  Bike,
  RotateCcw,
  Cpu,
  Activity,
  TrafficCone,
  Info,
} from 'lucide-react';
import {
  ALGORITHM_CATALOG,
  PreferenceProfile,
  RoutePreferences,
  RoutingAlgorithmId,
} from '../utils/types.ts';
import { getDefaultPreferences } from '../algorithms/costFunction.ts';

interface PreferencePanelProps {
  preferences: RoutePreferences;
  onChange: (updated: RoutePreferences) => void;
  preferredAlgorithm: RoutingAlgorithmId;
  onAlgorithmChange: (algo: RoutingAlgorithmId) => void;
  onClose?: () => void;
}

const ALGO_LIST: RoutingAlgorithmId[] = [
  'dijkstra',
  'a_star',
  'bellman_ford',
  'greedy_bfs',
  'bfs',
  'dfs',
];

export const PreferencePanel: React.FC<PreferencePanelProps> = ({
  preferences,
  onChange,
  preferredAlgorithm,
  onAlgorithmChange,
}) => {
  const isWalking = preferences.travelMode === 'walking';
  const isCycling = preferences.travelMode === 'cycling';
  const isTransit = preferences.travelMode === 'transit';
  const isUnweighted = preferredAlgorithm === 'bfs' || preferredAlgorithm === 'dfs';

  const tollsUnsupported = isWalking || isCycling || isTransit;
  const trafficUnsupported = isWalking;

  const handleProfileSelect = (profile: PreferenceProfile) => {
    const next = getDefaultPreferences(profile, preferences.travelMode);
    onChange(next);
  };

  const updateWeight = (
    key: 'distanceWeight' | 'timeWeight' | 'turnWeight' | 'preferenceWeight',
    val: number
  ) => {
    const clamped = Math.max(0, Math.min(1, Number(val.toFixed(2))));
    const allKeys: ('distanceWeight' | 'timeWeight' | 'turnWeight' | 'preferenceWeight')[] = [
      'distanceWeight',
      'timeWeight',
      'turnWeight',
      'preferenceWeight',
    ];
    const otherKeys = allKeys.filter(k => k !== key);
    const remaining = Math.max(0, 1 - clamped);
    const otherSum = otherKeys.reduce((acc, k) => acc + preferences[k], 0);

    const nextWeights: Record<string, number> = {
      distanceWeight: preferences.distanceWeight,
      timeWeight: preferences.timeWeight,
      turnWeight: preferences.turnWeight,
      preferenceWeight: preferences.preferenceWeight,
      [key]: clamped,
    };

    if (otherSum > 0.001) {
      for (const k of otherKeys) {
        nextWeights[k] = Number(((preferences[k] / otherSum) * remaining).toFixed(3));
      }
    } else {
      const share = Number((remaining / otherKeys.length).toFixed(3));
      for (const k of otherKeys) {
        nextWeights[k] = share;
      }
    }

    onChange({
      ...preferences,
      profile: 'custom',
      distanceWeight: nextWeights.distanceWeight,
      timeWeight: nextWeights.timeWeight,
      turnWeight: nextWeights.turnWeight,
      preferenceWeight: nextWeights.preferenceWeight,
    });
  };

  const toggleOption = (
    key:
      | 'avoidTolls'
      | 'avoidHighways'
      | 'preferParks'
      | 'preferCyclePaths'
      | 'preferPedestrian'
      | 'preferLessTraffic'
  ) => {
    const nextVal = !preferences[key];
    onChange({
      ...preferences,
      profile: 'custom',
      [key]: nextVal,
      trafficAware: key === 'preferLessTraffic' && nextVal ? true : preferences.trafficAware,
    });
  };

  const toggleTrafficAware = () => {
    if (trafficUnsupported) return;
    onChange({
      ...preferences,
      trafficAware: preferences.trafficAware === false,
    });
  };

  const handleReset = () => {
    const defaultProfile: PreferenceProfile =
      isTransit ? 'transit' : isWalking ? 'walking' : isCycling ? 'cycling' : 'balanced';
    onChange(getDefaultPreferences(defaultProfile, preferences.travelMode));
  };

  const weightSum = Math.max(
    0.05,
    preferences.distanceWeight +
      preferences.timeWeight +
      preferences.turnWeight +
      preferences.preferenceWeight
  );
  const pctD = Math.round((preferences.distanceWeight / weightSum) * 100);
  const pctT = Math.round((preferences.timeWeight / weightSum) * 100);
  const pctR = Math.round((preferences.turnWeight / weightSum) * 100);
  const pctP = Math.max(0, 100 - pctD - pctT - pctR);

  const profiles: { id: PreferenceProfile; label: string; desc: string }[] = [
    { id: 'fastest', label: 'Fastest', desc: 'Prioritizes rapid arterial & express links' },
    { id: 'shortest', label: 'Shortest', desc: 'Minimizes total geographical distance' },
    { id: 'less_traffic', label: 'Less Traffic', desc: 'Avoids Silk Board, ORR & congestion' },
    { id: 'balanced', label: 'Balanced', desc: 'Harmonizes time, turns & distance' },
    { id: 'avoid_tolls', label: 'Avoid Tolls', desc: 'Avoids elevated tollways & NICE road' },
    { id: 'fewer_turns', label: 'Fewer Turns', desc: 'Prefers straight continuous corridors' },
    { id: 'cycling', label: 'Cycling', desc: 'Favors bike-friendly & shaded streets' },
    { id: 'walking', label: 'Walking', desc: 'Prioritizes parks & pedestrian paths' },
  ];

  return (
    <div className="flex flex-col gap-4 text-xs text-slate-200 max-h-72 overflow-y-auto pr-1">
      {isUnweighted && (
        <div className="p-2.5 rounded-lg bg-amber-950/50 border border-amber-500/35 text-[11px] text-amber-200 flex items-start gap-2">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            {preferredAlgorithm === 'dfs'
              ? 'Unweighted DFS is selected: it explores deeply along adjacency order using a LIFO stack for reachability without optimizing cost weights or traffic.'
              : 'Unweighted BFS is selected: it finds the path with the fewest road segments (edges) and does not use cost weights or traffic penalties.'}
          </span>
        </div>
      )}

      {/* Profile Selector Chips */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="font-semibold text-slate-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-cyan-400" />
            Preference Profile
          </span>
          <button
            type="button"
            onClick={handleReset}
            className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {profiles.map(p => {
            const isActive = preferences.profile === p.id;
            const disabledForMode =
              (p.id === 'avoid_tolls' && tollsUnsupported) ||
              (p.id === 'less_traffic' && trafficUnsupported);
            return (
              <button
                key={p.id}
                type="button"
                disabled={disabledForMode}
                onClick={() => handleProfileSelect(p.id)}
                title={disabledForMode ? `Not applicable for ${preferences.travelMode} mode` : p.desc}
                className={`text-left p-2 rounded-lg transition-all border disabled:opacity-40 disabled:cursor-not-allowed ${
                  isActive
                    ? 'bg-blue-600/25 border-cyan-400/70 text-cyan-300 shadow-sm shadow-cyan-500/20'
                    : 'bg-slate-900/40 border-white/5 text-slate-400 hover:text-slate-200 hover:border-white/15'
                }`}
              >
                <div className="font-semibold text-[11px]">{p.label}</div>
                <div className="text-[10px] text-slate-400 leading-tight mt-0.5 line-clamp-1">
                  {disabledForMode ? `Disabled in ${preferences.travelMode}` : p.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sliders for Normalized Weights */}
      <div className="space-y-3 bg-slate-900/50 p-3 rounded-xl border border-white/5">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
          <span className="flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-blue-400" />
            Normalized Weight Mix
          </span>
          <span className="font-mono text-cyan-400 text-[10px]">
            D:{pctD}% T:{pctT}% R:{pctR}% P:{pctP}%
          </span>
        </div>

        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-slate-400">Distance Importance (w₁ / wD)</span>
            <span className="font-mono text-slate-200">{pctD}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            disabled={isUnweighted}
            value={preferences.distanceWeight}
            onChange={e => updateWeight('distanceWeight', parseFloat(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 disabled:opacity-40"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-slate-400">Travel Time Importance (w₂ / wT)</span>
            <span className="font-mono text-slate-200">{pctT}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            disabled={isUnweighted}
            value={preferences.timeWeight}
            onChange={e => updateWeight('timeWeight', parseFloat(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500 disabled:opacity-40"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-slate-400">Turn Minimization (w₄ / wR)</span>
            <span className="font-mono text-slate-200">{pctR}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            disabled={isUnweighted}
            value={preferences.turnWeight}
            onChange={e => updateWeight('turnWeight', parseFloat(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-400 disabled:opacity-40"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-slate-400">Traffic & Preference Enforcement (w₃,w₅ / wP)</span>
            <span className="font-mono text-slate-200">{pctP}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            disabled={isUnweighted}
            value={preferences.preferenceWeight}
            onChange={e => updateWeight('preferenceWeight', parseFloat(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400 disabled:opacity-40"
          />
        </div>
      </div>

      {/* Avoid / Prefer / Traffic Toggles */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={trafficUnsupported || isUnweighted}
          onClick={() => toggleOption('preferLessTraffic')}
          title={
            trafficUnsupported
              ? 'Not supported in Walking mode (pedestrian walkways have no road traffic delay)'
              : 'Penalize congested junctions'
          }
          className={`col-span-2 flex items-center justify-between p-2 rounded-lg border text-left transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
            preferences.preferLessTraffic && !trafficUnsupported
              ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
              : 'bg-slate-900/40 border-white/5 text-slate-400 hover:text-slate-200'
          }`}
        >
          <span className="flex items-center gap-2 font-medium text-[11px]">
            <TrafficCone className="w-4 h-4 shrink-0 text-cyan-400" />
            {trafficUnsupported
              ? 'Less Traffic Navigation (Not applicable in Walking)'
              : 'Less Traffic Navigation (Avoid Bottlenecks)'}
          </span>
          <span className="font-mono text-[10px]">
            {trafficUnsupported ? 'N/A' : preferences.preferLessTraffic ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          disabled={trafficUnsupported || isUnweighted}
          onClick={toggleTrafficAware}
          className={`col-span-2 flex items-center justify-between p-2 rounded-lg border text-left transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
            preferences.trafficAware !== false && !trafficUnsupported
              ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
              : 'bg-slate-900/40 border-white/5 text-slate-400 hover:text-slate-200'
          }`}
        >
          <span className="flex items-center gap-2 font-medium text-[11px]">
            <Activity className="w-4 h-4 shrink-0" />
            Bengaluru Traffic-Aware ETA Weighting
          </span>
          <span className="font-mono text-[10px]">
            {trafficUnsupported ? 'N/A' : preferences.trafficAware !== false ? 'ACTIVE' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          disabled={tollsUnsupported || isUnweighted}
          onClick={() => toggleOption('avoidTolls')}
          title={tollsUnsupported ? 'Tolls are already excluded in this mode' : 'Avoid toll plazas'}
          className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
            preferences.avoidTolls
              ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
              : 'bg-slate-900/40 border-white/5 text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span className="font-medium text-[11px]">
            {tollsUnsupported ? 'Tolls N/A' : 'Avoid Tolls'}
          </span>
        </button>

        <button
          type="button"
          disabled={tollsUnsupported || isUnweighted}
          onClick={() => toggleOption('avoidHighways')}
          title={tollsUnsupported ? 'Expressways excluded in this mode' : 'Avoid high-speed highways'}
          className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
            preferences.avoidHighways
              ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
              : 'bg-slate-900/40 border-white/5 text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span className="font-medium text-[11px]">
            {tollsUnsupported ? 'Highways N/A' : 'Avoid Highways'}
          </span>
        </button>

        <button
          type="button"
          disabled={isUnweighted}
          onClick={() => toggleOption('preferParks')}
          className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all disabled:opacity-40 ${
            preferences.preferParks
              ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
              : 'bg-slate-900/40 border-white/5 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Trees className="w-4 h-4 shrink-0" />
          <span className="font-medium text-[11px]">Prefer Parks</span>
        </button>

        <button
          type="button"
          disabled={isUnweighted || (!isCycling && preferences.travelMode === 'driving')}
          title={
            !isCycling && preferences.travelMode === 'driving'
              ? 'Cycle lanes apply primarily in Cycling mode'
              : 'Favor cycle-friendly streets'
          }
          onClick={() => toggleOption('preferCyclePaths')}
          className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
            preferences.preferCyclePaths
              ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
              : 'bg-slate-900/40 border-white/5 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Bike className="w-4 h-4 shrink-0" />
          <span className="font-medium text-[11px]">Cycle Lanes</span>
        </button>
      </div>

      {/* 6-Algorithm Engine Selector */}
      <div className="bg-slate-900/50 p-3 rounded-xl border border-white/5 space-y-2">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-cyan-400" />
          <div>
            <div className="font-semibold text-slate-200 text-[11px]">
              Routing Algorithm Engine (6 Algorithms)
            </div>
            <div className="text-[10px] text-slate-400">
              Select from 6 manual TypeScript graph algorithms
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {ALGO_LIST.map(id => {
            const info = ALGORITHM_CATALOG[id];
            const active = preferredAlgorithm === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onAlgorithmChange(id)}
                className={`flex items-center justify-between px-2.5 py-2 rounded-lg border text-left transition-colors ${
                  active
                    ? 'bg-blue-600/25 border-cyan-400/70 text-white'
                    : 'bg-slate-950/50 border-white/5 text-slate-400 hover:text-white hover:border-white/15'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <div className="font-semibold text-[11px]">{info.name}</div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {info.mainApproach} · {info.optimalityLabel}
                  </div>
                </div>
                <span className="font-mono text-[10px] text-cyan-300 shrink-0">
                  {info.timeComplexity}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Cost Function Formula Banner */}
      <div className="p-2.5 rounded-lg bg-blue-950/40 border border-blue-500/20 font-mono text-[10px] text-cyan-300/90 leading-relaxed">
        <span className="text-slate-400 font-sans font-medium block mb-1">
          Normalized Active Cost Formula:
        </span>
        Cost(e) = ({(pctD / 100).toFixed(2)}×D) + ({(pctT / 100).toFixed(2)}×T) + (
        {(pctR / 100).toFixed(2)}×R) + ({(pctP / 100).toFixed(2)}×(Traffic + Pref))
      </div>
    </div>
  );
};
