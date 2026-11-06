import React from 'react';
import { Sliders, Zap, ShieldAlert, Trees, Bike, Footprints, RotateCcw, Cpu } from 'lucide-react';
import { RoutePreferences, PreferenceProfile } from '../utils/types.ts';
import { getDefaultPreferences } from '../algorithms/costFunction.ts';

interface PreferencePanelProps {
  preferences: RoutePreferences;
  onChange: (updated: RoutePreferences) => void;
  preferredAlgorithm: 'A*' | 'Dijkstra';
  onAlgorithmChange: (algo: 'A*' | 'Dijkstra') => void;
  onClose?: () => void;
}

export const PreferencePanel: React.FC<PreferencePanelProps> = ({
  preferences,
  onChange,
  preferredAlgorithm,
  onAlgorithmChange,
}) => {
  const handleProfileSelect = (profile: PreferenceProfile) => {
    const next = getDefaultPreferences(profile, preferences.travelMode);
    onChange(next);
  };

  const updateWeight = (key: 'distanceWeight' | 'timeWeight' | 'turnWeight' | 'preferenceWeight', val: number) => {
    onChange({
      ...preferences,
      profile: 'custom',
      [key]: val,
    });
  };

  const toggleOption = (key: 'avoidTolls' | 'avoidHighways' | 'preferParks' | 'preferCyclePaths' | 'preferPedestrian') => {
    onChange({
      ...preferences,
      profile: 'custom',
      [key]: !preferences[key],
    });
  };

  const handleReset = () => {
    onChange(getDefaultPreferences('balanced', preferences.travelMode));
  };

  const profiles: { id: PreferenceProfile; label: string; desc: string }[] = [
    { id: 'fastest', label: 'Fastest', desc: 'Prioritizes arterial & high-speed corridors' },
    { id: 'shortest', label: 'Shortest', desc: 'Minimizes total geographical distance' },
    { id: 'balanced', label: 'Balanced', desc: 'Harmonizes travel time, turns & distance' },
    { id: 'avoid_tolls', label: 'Avoid Tolls', desc: 'Avoids elevated tollways & NICE road' },
    { id: 'fewer_turns', label: 'Fewer Turns', desc: 'Prefers long direct arterial stretches' },
    { id: 'cycling', label: 'Cycling', desc: 'Favors bike-friendly & shaded roads' },
    { id: 'walking', label: 'Walking', desc: 'Prioritizes parks & pedestrian walkways' },
  ];

  return (
    <div className="flex flex-col gap-4 text-xs text-slate-200">
      {/* Profile Selector Chips */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="font-semibold text-slate-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-cyan-400" />
            Preference Profile
          </span>
          <button
            onClick={handleReset}
            className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {profiles.map(p => {
            const isActive = preferences.profile === p.id;
            return (
              <button
                key={p.id}
                onClick={() => handleProfileSelect(p.id)}
                className={`text-left p-2 rounded-lg transition-all border ${
                  isActive
                    ? 'bg-blue-600/25 border-cyan-400/70 text-cyan-300 shadow-sm shadow-cyan-500/20'
                    : 'bg-slate-900/40 border-white/5 text-slate-400 hover:text-slate-200 hover:border-white/15'
                }`}
              >
                <div className="font-semibold text-[11px]">{p.label}</div>
                <div className="text-[10px] text-slate-400 leading-tight mt-0.5 line-clamp-1">{p.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sliders for Multi-Criteria Normalized Weights */}
      <div className="space-y-3 bg-slate-900/50 p-3 rounded-xl border border-white/5">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
          <span className="flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-blue-400" />
            Normalized Weight Allocation
          </span>
          <span className="font-mono text-cyan-400 text-[10px]">
            wD: {Math.round(preferences.distanceWeight * 100)}% | wT: {Math.round(preferences.timeWeight * 100)}%
          </span>
        </div>

        {/* Distance Weight */}
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-slate-400">Distance Importance (wD)</span>
            <span className="font-mono text-slate-200">{Math.round(preferences.distanceWeight * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={preferences.distanceWeight}
            onChange={e => updateWeight('distanceWeight', parseFloat(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Time Weight */}
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-slate-400">Travel Time Importance (wT)</span>
            <span className="font-mono text-slate-200">{Math.round(preferences.timeWeight * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={preferences.timeWeight}
            onChange={e => updateWeight('timeWeight', parseFloat(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
        </div>

        {/* Turn Minimization */}
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-slate-400">Turn Minimization (wR)</span>
            <span className="font-mono text-slate-200">{Math.round(preferences.turnWeight * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={preferences.turnWeight}
            onChange={e => updateWeight('turnWeight', parseFloat(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-400"
          />
        </div>

        {/* Preference Penalty */}
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-slate-400">Preference Enforcement (wP)</span>
            <span className="font-mono text-slate-200">{Math.round(preferences.preferenceWeight * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={preferences.preferenceWeight}
            onChange={e => updateWeight('preferenceWeight', parseFloat(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
          />
        </div>
      </div>

      {/* Avoid / Prefer Toggles */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => toggleOption('avoidTolls')}
          className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all ${
            preferences.avoidTolls
              ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
              : 'bg-slate-900/40 border-white/5 text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span className="font-medium text-[11px]">Avoid Tolls</span>
        </button>

        <button
          onClick={() => toggleOption('avoidHighways')}
          className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all ${
            preferences.avoidHighways
              ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
              : 'bg-slate-900/40 border-white/5 text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span className="font-medium text-[11px]">Avoid Highways</span>
        </button>

        <button
          onClick={() => toggleOption('preferParks')}
          className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all ${
            preferences.preferParks
              ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
              : 'bg-slate-900/40 border-white/5 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Trees className="w-4 h-4 shrink-0" />
          <span className="font-medium text-[11px]">Prefer Parks</span>
        </button>

        <button
          onClick={() => toggleOption('preferCyclePaths')}
          className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all ${
            preferences.preferCyclePaths
              ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
              : 'bg-slate-900/40 border-white/5 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Bike className="w-4 h-4 shrink-0" />
          <span className="font-medium text-[11px]">Cycle Lanes</span>
        </button>
      </div>

      {/* Algorithm Engine Selector */}
      <div className="bg-slate-900/50 p-3 rounded-xl border border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-cyan-400" />
          <div>
            <div className="font-semibold text-slate-200 text-[11px]">Core Graph Engine</div>
            <div className="text-[10px] text-slate-400">Manual JavaScript DSA algorithm</div>
          </div>
        </div>

        <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-white/10">
          <button
            onClick={() => onAlgorithmChange('A*')}
            className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
              preferredAlgorithm === 'A*'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            A* Search
          </button>
          <button
            onClick={() => onAlgorithmChange('Dijkstra')}
            className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
              preferredAlgorithm === 'Dijkstra'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Dijkstra
          </button>
        </div>
      </div>

      {/* Cost Function Formula Banner */}
      <div className="p-2.5 rounded-lg bg-blue-950/40 border border-blue-500/20 font-mono text-[10px] text-cyan-300/90 leading-relaxed">
        <span className="text-slate-400 font-sans font-medium block mb-1">Normalized Optimization Cost:</span>
        Cost(e) = ({preferences.distanceWeight.toFixed(2)} × D) + ({preferences.timeWeight.toFixed(2)} × T) + ({preferences.turnWeight.toFixed(2)} × R) + ({preferences.preferenceWeight.toFixed(2)} × P)
      </div>
    </div>
  );
};
