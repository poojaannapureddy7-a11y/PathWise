import React, { useState, useEffect } from 'react';
import {
  ArrowUpDown,
  Car,
  Bike,
  Footprints,
  Train,
  Sliders,
  Navigation2,
  MapPin,
  X,
  Compass,
  AlertCircle,
  BarChart3,
  Cpu,
  TrafficCone,
  Heart,
  Info,
} from 'lucide-react';
import {
  ALGORITHM_CATALOG,
  Place,
  RoutePreferences,
  RouteResult,
  RoutingAlgorithmId,
  TravelMode,
} from '../utils/types.ts';
import { searchLocations } from '../services/geocodingService.ts';
import { PreferencePanel } from './PreferencePanel.tsx';
import { RouteCard } from './RouteCard.tsx';
import { getDefaultPreferences } from '../algorithms/costFunction.ts';

interface SearchPanelProps {
  source: Place | null;
  destination: Place | null;
  onSourceChange: (place: Place | null) => void;
  onDestinationChange: (place: Place | null) => void;
  preferences: RoutePreferences;
  onPreferencesChange: (prefs: RoutePreferences) => void;
  preferredAlgorithm: RoutingAlgorithmId;
  onAlgorithmChange: (algo: RoutingAlgorithmId) => void;
  onOpenComparison: () => void;
  routes: RouteResult[];
  selectedRouteIndex: number;
  onSelectRouteIndex: (idx: number) => void;
  isCalculating: boolean;
  onCalculateRoute: () => void;
  pickMode: 'none' | 'source' | 'destination';
  onSetPickMode: (mode: 'none' | 'source' | 'destination') => void;
  onSaveRoute: (route: RouteResult) => void;
  savedRouteIds: Set<string>;
  error: string | null;
  onClearError: () => void;
  isFavouritePlace?: (place: Place) => boolean;
  onToggleFavouritePlace?: (place: Place) => void;
}

const ALGO_OPTIONS: RoutingAlgorithmId[] = [
  'dijkstra',
  'a_star',
  'bellman_ford',
  'greedy_bfs',
  'bfs',
];

export const SearchPanel: React.FC<SearchPanelProps> = ({
  source,
  destination,
  onSourceChange,
  onDestinationChange,
  preferences,
  onPreferencesChange,
  preferredAlgorithm,
  onAlgorithmChange,
  onOpenComparison,
  routes,
  selectedRouteIndex,
  onSelectRouteIndex,
  isCalculating,
  onCalculateRoute,
  pickMode,
  onSetPickMode,
  onSaveRoute,
  savedRouteIds,
  error,
  onClearError,
  isFavouritePlace,
  onToggleFavouritePlace,
}) => {
  const [sourceQuery, setSourceQuery] = useState(source?.name || '');
  const [destQuery, setDestQuery] = useState(destination?.name || '');
  const [sourceSuggestions, setSourceSuggestions] = useState<Place[]>([]);
  const [destSuggestions, setDestSuggestions] = useState<Place[]>([]);
  const [activeInput, setActiveInput] = useState<'source' | 'destination' | null>(null);
  const [showPreferences, setShowPreferences] = useState(false);

  useEffect(() => {
    if (source) setSourceQuery(source.name);
  }, [source]);

  useEffect(() => {
    if (destination) setDestQuery(destination.name);
  }, [destination]);

  useEffect(() => {
    if (activeInput !== 'source' || !sourceQuery || sourceQuery === source?.name) {
      setSourceSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      const results = await searchLocations(sourceQuery);
      setSourceSuggestions(results);
    }, 280);
    return () => clearTimeout(timer);
  }, [sourceQuery, activeInput, source]);

  useEffect(() => {
    if (activeInput !== 'destination' || !destQuery || destQuery === destination?.name) {
      setDestSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      const results = await searchLocations(destQuery);
      setDestSuggestions(results);
    }, 280);
    return () => clearTimeout(timer);
  }, [destQuery, activeInput, destination]);

  const handleSwap = () => {
    const tempSrc = source;
    const tempDest = destination;
    onSourceChange(tempDest);
    onDestinationChange(tempSrc);
  };

  const handleSelectSource = (place: Place) => {
    onSourceChange(place);
    setSourceQuery(place.name);
    setSourceSuggestions([]);
    setActiveInput(null);
  };

  const handleSelectDestination = (place: Place) => {
    onDestinationChange(place);
    setDestQuery(place.name);
    setDestSuggestions([]);
    setActiveInput(null);
  };

  const handleTravelMode = (mode: TravelMode) => {
    if (mode === 'transit') {
      onPreferencesChange(getDefaultPreferences('transit', 'transit'));
      return;
    }
    if (mode === 'walking') {
      onPreferencesChange(getDefaultPreferences('walking', 'walking'));
      return;
    }
    if (mode === 'cycling') {
      onPreferencesChange(getDefaultPreferences('cycling', 'cycling'));
      return;
    }
    onPreferencesChange(
      getDefaultPreferences(
        preferences.profile === 'transit' ? 'balanced' : preferences.profile,
        mode
      )
    );
  };

  const handleQuickLessTraffic = () => {
    if (preferences.travelMode === 'walking') return;
    if (preferences.preferLessTraffic) {
      onPreferencesChange(getDefaultPreferences('balanced', preferences.travelMode));
    } else {
      onPreferencesChange(getDefaultPreferences('less_traffic', preferences.travelMode));
    }
  };

  const travelModes: { id: TravelMode; label: string; icon: React.ReactNode }[] = [
    { id: 'driving', label: 'Driving', icon: <Car className="w-4 h-4" /> },
    { id: 'cycling', label: 'Cycling', icon: <Bike className="w-4 h-4" /> },
    { id: 'walking', label: 'Walking', icon: <Footprints className="w-4 h-4" /> },
    { id: 'transit', label: 'Public Transport (Simulated Metro/BMTC)', icon: <Train className="w-4 h-4" /> },
  ];

  const activeAlgoInfo = ALGORITHM_CATALOG[preferredAlgorithm];
  const srcFav = source && isFavouritePlace ? isFavouritePlace(source) : false;
  const dstFav = destination && isFavouritePlace ? isFavouritePlace(destination) : false;

  return (
    <div className="absolute left-16 top-4 z-20 w-[420px] max-w-[calc(100vw-5rem)] pointer-events-auto flex flex-col gap-3">
      <div className="glass-panel rounded-2xl p-4 shadow-2xl transition-all">
        {/* Top Bar: Title & Travel Mode Tabs */}
        <div className="flex items-center justify-between mb-3 pb-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center text-white shadow-md shadow-blue-500/30">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-white">Plan Route</h2>
              <span className="text-[10px] text-slate-400 font-mono">
                {preferences.travelMode === 'transit'
                  ? 'Simulated Bengaluru Metro & BMTC'
                  : 'Bengaluru Road & Traffic Graph'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-900/60 rounded-xl border border-white/5">
            {travelModes.map(tm => {
              const active = preferences.travelMode === tm.id;
              return (
                <button
                  key={tm.id}
                  type="button"
                  onClick={() => handleTravelMode(tm.id)}
                  title={tm.label}
                  className={`p-1.5 rounded-lg transition-colors ${
                    active
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {tm.icon}
                </button>
              );
            })}
          </div>
        </div>

        {/* Inputs Section */}
        <div className="space-y-2 relative">
          <div className="relative">
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-900/60 rounded-xl border border-white/10 focus-within:border-cyan-400/80 transition-all">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 ring-4 ring-cyan-400/20 shrink-0" />
              <input
                type="text"
                value={sourceQuery}
                placeholder="Choose start location or landmark..."
                onChange={e => {
                  setSourceQuery(e.target.value);
                  onClearError();
                }}
                onFocus={() => setActiveInput('source')}
                className="bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none w-full"
              />
              {source && onToggleFavouritePlace && (
                <button
                  type="button"
                  onClick={() => onToggleFavouritePlace(source)}
                  title={srcFav ? 'Remove start from Favourites' : 'Save start to Favourites'}
                  className={`p-0.5 transition-colors ${
                    srcFav ? 'text-rose-400' : 'text-slate-400 hover:text-rose-300'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${srcFav ? 'fill-rose-400' : ''}`} />
                </button>
              )}
              {sourceQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSourceQuery('');
                    onSourceChange(null);
                  }}
                  className="text-slate-400 hover:text-white p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onSetPickMode(pickMode === 'source' ? 'none' : 'source')}
                title="Select start point directly on map"
                className={`p-1 rounded-md text-[11px] font-semibold transition-colors flex items-center gap-1 shrink-0 ${
                  pickMode === 'source'
                    ? 'bg-cyan-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-cyan-400 hover:bg-white/5'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span className="text-[10px]">Pick</span>
              </button>
            </div>

            {activeInput === 'source' && sourceSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-50 glass-dropdown rounded-xl p-1 shadow-2xl max-h-60 overflow-y-auto">
                {sourceSuggestions.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectSource(p)}
                    className="w-full text-left p-2.5 hover:bg-blue-600/20 rounded-lg flex items-start gap-2.5 transition-colors"
                  >
                    <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-xs text-white truncate">{p.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{p.address}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end -my-1 pr-4 relative z-10">
            <button
              type="button"
              onClick={handleSwap}
              title="Swap Start and Destination"
              className="p-1 rounded-full bg-slate-800 border border-white/10 hover:border-cyan-400/50 text-slate-400 hover:text-cyan-400 shadow transition-colors"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative">
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-900/60 rounded-xl border border-white/10 focus-within:border-cyan-400/80 transition-all">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 ring-4 ring-blue-500/20 shrink-0" />
              <input
                type="text"
                value={destQuery}
                placeholder="Choose destination..."
                onChange={e => {
                  setDestQuery(e.target.value);
                  onClearError();
                }}
                onFocus={() => setActiveInput('destination')}
                className="bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none w-full"
              />
              {destination && onToggleFavouritePlace && (
                <button
                  type="button"
                  onClick={() => onToggleFavouritePlace(destination)}
                  title={dstFav ? 'Remove destination from Favourites' : 'Save destination to Favourites'}
                  className={`p-0.5 transition-colors ${
                    dstFav ? 'text-rose-400' : 'text-slate-400 hover:text-rose-300'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${dstFav ? 'fill-rose-400' : ''}`} />
                </button>
              )}
              {destQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setDestQuery('');
                    onDestinationChange(null);
                  }}
                  className="text-slate-400 hover:text-white p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onSetPickMode(pickMode === 'destination' ? 'none' : 'destination')}
                title="Select destination directly on map"
                className={`p-1 rounded-md text-[11px] font-semibold transition-colors flex items-center gap-1 shrink-0 ${
                  pickMode === 'destination'
                    ? 'bg-blue-500 text-white shadow'
                    : 'text-slate-400 hover:text-blue-400 hover:bg-white/5'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span className="text-[10px]">Pick</span>
              </button>
            </div>

            {activeInput === 'destination' && destSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-50 glass-dropdown rounded-xl p-1 shadow-2xl max-h-60 overflow-y-auto">
                {destSuggestions.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectDestination(p)}
                    className="w-full text-left p-2.5 hover:bg-blue-600/20 rounded-lg flex items-start gap-2.5 transition-colors"
                  >
                    <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-xs text-white truncate">{p.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{p.address}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {pickMode !== 'none' && (
          <div className="mt-2.5 p-2 rounded-lg bg-cyan-950/60 border border-cyan-500/40 text-xs text-cyan-300 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-cyan-400 animate-bounce" />
              Click anywhere on the map to set {pickMode === 'source' ? 'start' : 'destination'}
            </span>
            <button
              type="button"
              onClick={() => onSetPickMode('none')}
              className="text-[10px] underline hover:text-white"
            >
              Cancel
            </button>
          </div>
        )}

        {error && (
          <div className="mt-2.5 p-2 rounded-lg bg-red-950/50 border border-red-500/30 text-xs text-red-300 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
              {error}
            </span>
            <button type="button" onClick={onClearError} className="p-0.5 text-red-400 hover:text-white">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Algorithm Selector, Less Traffic Button & Tune Weights */}
        <div className="mt-3 pt-3 border-t border-white/5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <select
                value={preferredAlgorithm}
                onChange={e => onAlgorithmChange(e.target.value as RoutingAlgorithmId)}
                className="bg-slate-900/80 border border-white/10 rounded-lg px-2 py-1 text-[11px] font-semibold text-white focus:outline-none focus:border-cyan-400 flex-1 min-w-0"
              >
                {ALGO_OPTIONS.map(id => (
                  <option key={id} value={id}>
                    {ALGORITHM_CATALOG[id].shortName} — {ALGORITHM_CATALOG[id].timeComplexity}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onOpenComparison}
              disabled={!source || !destination}
              className="flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 hover:bg-cyan-500/25 disabled:opacity-40 transition-colors shrink-0"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Compare</span>
            </button>
          </div>

          {preferredAlgorithm === 'bfs' && (
            <div className="p-2 rounded-lg bg-amber-950/40 border border-amber-500/30 text-[10px] text-amber-200 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Unweighted BFS minimizes road segments (edges) level-by-level; distance, time, and traffic weights are ignored.
              </span>
            </div>
          )}

          {preferences.travelMode === 'transit' && (
            <div className="p-2 rounded-lg bg-blue-950/40 border border-cyan-500/30 text-[10px] text-cyan-200 flex items-start gap-1.5">
              <Train className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
              <span>
                Using Simulated Sample Bengaluru Namma Metro & BMTC schedules (includes wait time, transfers & fare estimate).
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleQuickLessTraffic}
              disabled={preferences.travelMode === 'walking' || preferredAlgorithm === 'bfs'}
              title={
                preferences.travelMode === 'walking'
                  ? 'Traffic avoidance does not apply to pedestrian walkways'
                  : 'Prioritize corridors with less traffic congestion'
              }
              className={`flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                preferences.preferLessTraffic
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300 shadow-sm shadow-emerald-500/15'
                  : 'bg-slate-900/40 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              <TrafficCone className="w-3.5 h-3.5" />
              <span>Less Traffic</span>
            </button>

            <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
              <span className="text-[10px] text-slate-400 uppercase">Mode:</span>
              <span className="font-semibold capitalize text-cyan-400 font-mono">
                {preferences.travelMode}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowPreferences(!showPreferences)}
              className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border transition-colors ${
                showPreferences
                  ? 'bg-blue-600/30 border-cyan-400/60 text-cyan-300'
                  : 'bg-slate-900/40 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{showPreferences ? 'Close' : 'Tune Weights'}</span>
            </button>
          </div>
        </div>

        {showPreferences && (
          <div className="mt-3 pt-3 border-t border-white/5">
            <PreferencePanel
              preferences={preferences}
              onChange={onPreferencesChange}
              preferredAlgorithm={preferredAlgorithm}
              onAlgorithmChange={onAlgorithmChange}
            />
          </div>
        )}

        <button
          type="button"
          onClick={onCalculateRoute}
          disabled={isCalculating || !source || !destination}
          className={`w-full mt-3 py-2.5 px-4 rounded-xl text-xs font-bold transition-all shadow-lg flex items-center justify-center gap-2 ${
            !source || !destination
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-white/5'
              : 'bg-gradient-to-r from-blue-600 via-cyan-500 to-blue-500 hover:from-blue-500 hover:to-cyan-400 text-white shadow-blue-500/30 hover:shadow-cyan-500/40 active:scale-[0.99]'
          }`}
        >
          {isCalculating ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Running {activeAlgoInfo.shortName} Algorithm...</span>
            </>
          ) : (
            <>
              <Navigation2 className="w-4 h-4 fill-white" />
              <span>Find Best Routes ({activeAlgoInfo.shortName})</span>
            </>
          )}
        </button>
      </div>

      {routes.length > 0 && (
        <div className="space-y-2 max-h-[calc(100vh-30rem)] overflow-y-auto pr-1">
          <div className="flex items-center justify-between px-1 text-xs text-slate-400">
            <span>{routes.length} Computed Corridors</span>
            <span className="text-[10px] font-mono text-cyan-400">Click card to select</span>
          </div>

          {routes.map((route, idx) => (
            <RouteCard
              key={route.id}
              route={route}
              isSelected={selectedRouteIndex === idx}
              onSelect={() => onSelectRouteIndex(idx)}
              onSave={onSaveRoute}
              isSaved={savedRouteIds.has(`${source?.name} → ${destination?.name}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
