import React, { useState, useEffect, useMemo } from 'react';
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
  Info,
  Crosshair,
  Loader2,
  Trash2,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Route,
  Search,
  Pencil,
  Check,
  Clock,
} from 'lucide-react';
import {
  ALGORITHM_CATALOG,
  FavouritePlace,
  Place,
  ProviderRouteMetrics,
  RoutePreferences,
  RouteResult,
  RoutingAlgorithmId,
  SavedRoute,
  TravelMode,
} from '../utils/types.ts';
import {
  areLocationsIdentical,
  formatDistance,
  formatDuration,
  SAME_LOCATION_ERROR,
} from '../utils/geoUtils.ts';
import { PreferencePanel } from './PreferencePanel.tsx';
import { RouteCard } from './RouteCard.tsx';
import { MiniRoutePreview } from './MiniRoutePreview.tsx';
import { LocationAutocompleteInput } from './LocationAutocompleteInput.tsx';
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
  onSaveRouteWithName: (
    route: RouteResult,
    customName: string
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  savedRoutes: SavedRoute[];
  onLoadSavedRoute: (savedRoute: SavedRoute) => void;
  onRenameSavedRoute: (
    routeId: string,
    newName: string
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onDeleteSavedRoute: (routeId: string) => void;
  recentDestinations: Place[];
  onRemoveRecentDestination: (place: Place) => void;
  onClearRecentDestinations: () => void;
  favourites?: FavouritePlace[];
  onUseCurrentLocation: () => void;
  isLocating: boolean;
  locationError: string | null;
  onClearLocationError: () => void;
  providerRouteMetrics: ProviderRouteMetrics | null;
  isSameLocation: boolean;
  error: string | null;
  onClearError: () => void;
  isFavouritePlace?: (place: Place) => boolean;
  onToggleFavouritePlace?: (place: Place) => void;
}

const ALGO_OPTIONS: RoutingAlgorithmId[] = [
  'a_star',
  'dijkstra',
  'bellman_ford',
  'greedy_bfs',
  'bfs',
  'dfs',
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
  onSaveRouteWithName,
  savedRoutes,
  onLoadSavedRoute,
  onRenameSavedRoute,
  onDeleteSavedRoute,
  recentDestinations,
  onRemoveRecentDestination,
  onClearRecentDestinations,
  favourites = [],
  onUseCurrentLocation,
  isLocating,
  locationError,
  onClearLocationError,
  providerRouteMetrics,
  isSameLocation,
  error,
  onClearError,
  isFavouritePlace,
  onToggleFavouritePlace,
}) => {
  const [sourceQuery, setSourceQuery] = useState(source?.name || '');
  const [destQuery, setDestQuery] = useState(destination?.name || '');
  const [showPreferences, setShowPreferences] = useState(false);
  const [activeTab, setActiveTab] = useState<'routes' | 'saved' | 'favourites'>('routes');
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);

  // Saved Routes search & inline rename state
  const [savedSearchQuery, setSavedSearchQuery] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  // Bookmark / Custom Route Name state
  const [savePromptRoute, setSavePromptRoute] = useState<RouteResult | null>(null);
  const [customRouteName, setCustomRouteName] = useState('');
  const [isSavingRoute, setIsSavingRoute] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setSourceQuery(source?.name || '');
  }, [source]);

  useEffect(() => {
    setDestQuery(destination?.name || '');
  }, [destination]);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setSaveFeedback({ type, text });
    window.setTimeout(() => setSaveFeedback(null), 3500);
  };

  const handleSwap = () => {
    const tempSrc = source;
    const tempDest = destination;
    onSourceChange(tempDest);
    onDestinationChange(tempSrc);
    onClearError();
  };

  const handleSelectSource = (place: Place) => {
    onSourceChange(place);
    setSourceQuery(place.name);
    onClearError();
  };

  const handleSelectDestination = (place: Place) => {
    onDestinationChange(place);
    setDestQuery(place.name);
    onClearError();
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

  const findMatchingSavedRoute = (route: RouteResult | null): SavedRoute | undefined => {
    if (!route || !source || !destination) return undefined;
    return savedRoutes.find(
      sr =>
        areLocationsIdentical(sr.source, source) &&
        areLocationsIdentical(sr.destination, destination) &&
        sr.preferences.travelMode === preferences.travelMode &&
        (sr.algorithmId || 'a_star') === route.algorithmId
    );
  };

  const handleBookmarkClick = (route: RouteResult) => {
    if (!source || !destination) return;
    const existing = findMatchingSavedRoute(route);
    if (existing) {
      onDeleteSavedRoute(existing.id);
      showFeedback('success', `Removed "${existing.name}" from Saved Routes.`);
      return;
    }
    setSavePromptRoute(route);
    setCustomRouteName(`${source.name} → ${destination.name}`);
    setSaveFeedback(null);
  };

  const submitSaveRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!savePromptRoute) return;
    const trimmed = customRouteName.trim();
    if (!trimmed) {
      showFeedback('error', 'Please enter a route name.');
      return;
    }
    setIsSavingRoute(true);
    try {
      const res = await onSaveRouteWithName(savePromptRoute, trimmed);
      if (res.ok) {
        setSavePromptRoute(null);
        setCustomRouteName('');
        showFeedback('success', `Saved route "${trimmed}".`);
      } else {
        showFeedback('error', res.error || 'A route with this name or corridor is already saved.');
      }
    } finally {
      setIsSavingRoute(false);
    }
  };

  const submitRename = async (routeId: string) => {
    const trimmed = renameDraft.trim();
    if (trimmed.length < 2) {
      showFeedback('error', 'Route name must be at least 2 characters.');
      return;
    }
    const res = await onRenameSavedRoute(routeId, trimmed);
    if (res.ok) {
      setRenamingId(null);
      setRenameDraft('');
      showFeedback('success', `Renamed route to "${trimmed}".`);
    } else {
      showFeedback('error', res.error || 'Could not rename saved route.');
    }
  };

  const filteredSavedRoutes = useMemo(() => {
    const q = savedSearchQuery.trim().toLowerCase();
    if (!q) return savedRoutes;
    return savedRoutes.filter(sr => {
      const algo = sr.algorithmId ? ALGORITHM_CATALOG[sr.algorithmId]?.shortName || sr.algorithmId : '';
      return (
        sr.name.toLowerCase().includes(q) ||
        sr.source.name.toLowerCase().includes(q) ||
        sr.destination.name.toLowerCase().includes(q) ||
        sr.preferences.travelMode.toLowerCase().includes(q) ||
        algo.toLowerCase().includes(q)
      );
    });
  }, [savedRoutes, savedSearchQuery]);

  const travelModes: { id: TravelMode; label: string; icon: React.ReactNode }[] = [
    { id: 'driving', label: 'Driving', icon: <Car className="w-4 h-4" /> },
    { id: 'cycling', label: 'Cycling', icon: <Bike className="w-4 h-4" /> },
    { id: 'walking', label: 'Walking', icon: <Footprints className="w-4 h-4" /> },
    {
      id: 'transit',
      label: 'Public Transport (Simulated Metro/BMTC)',
      icon: <Train className="w-4 h-4" />,
    },
  ];

  const activeAlgoInfo = ALGORITHM_CATALOG[preferredAlgorithm];
  const srcFav = source && isFavouritePlace ? isFavouritePlace(source) : false;
  const dstFav = destination && isFavouritePlace ? isFavouritePlace(destination) : false;
  const selectedRoute = routes[selectedRouteIndex] || null;
  const activeSavedMatch = findMatchingSavedRoute(selectedRoute);
  const hasValidDistinctEndpoints = Boolean(source && destination && !isSameLocation);

  if (isPanelCollapsed) {
    return (
      <div className="absolute left-16 top-4 z-20 pointer-events-auto">
        <button
          type="button"
          onClick={() => setIsPanelCollapsed(false)}
          className="glass-panel rounded-xl px-3.5 py-2.5 text-xs font-bold text-white flex items-center gap-2 shadow-xl border border-cyan-500/30 hover:border-cyan-400"
        >
          <Compass className="w-4 h-4 text-cyan-400" />
          <span>Plan Route</span>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>
      </div>
    );
  }

  return (
    <div className="absolute left-16 top-4 bottom-4 z-20 w-[390px] xl:w-[410px] max-w-[calc(100vw-4.75rem)] pointer-events-none flex flex-col gap-2.5">
      {/* Main Planner Card */}
      <div className="glass-panel rounded-2xl p-3.5 shadow-2xl pointer-events-auto flex flex-col max-h-full overflow-y-auto">
        {/* Top Bar: Title, Mode Tabs, Collapse Button */}
        <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-white/5 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/30 shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold tracking-tight text-white truncate">Plan Route</h2>
              <span className="text-[10px] text-slate-400 font-mono block truncate">
                {preferences.travelMode === 'transit'
                  ? 'Simulated Bengaluru Metro & BMTC'
                  : 'Bengaluru Maps & Graph Pathfinding'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <div className="flex items-center gap-0.5 p-1 bg-slate-900/70 rounded-xl border border-white/5">
              {travelModes.map(tm => {
                const active = preferences.travelMode === tm.id;
                return (
                  <button
                    key={tm.id}
                    type="button"
                    onClick={() => handleTravelMode(tm.id)}
                    title={tm.label}
                    aria-label={tm.label}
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

            <button
              type="button"
              onClick={() => setIsPanelCollapsed(true)}
              title="Collapse Sidebar"
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Starting Point + Use Current Location + Destination Inputs */}
        <div className="space-y-2 relative">
          <LocationAutocompleteInput
            value={sourceQuery}
            selectedPlace={source}
            onQueryChange={val => {
              setSourceQuery(val);
              if (source && val !== source.name) {
                onSourceChange(null);
              }
              onClearError();
            }}
            onSelectPlace={handleSelectSource}
            onClear={() => {
              setSourceQuery('');
              onSourceChange(null);
              onClearError();
            }}
            placeholder="Choose starting location..."
            ariaLabel="Starting location"
            dotColorClass="bg-cyan-400"
            dotRingClass="ring-4 ring-cyan-400/20"
            focusBorderClass="focus-within:border-cyan-400/80"
            iconAccentClass="text-cyan-400"
            errorHighlight={isSameLocation}
            isFavourite={srcFav}
            onToggleFavourite={
              source && onToggleFavouritePlace ? () => onToggleFavouritePlace(source) : undefined
            }
            pickModeActive={pickMode === 'source'}
            onTogglePickMode={() => onSetPickMode(pickMode === 'source' ? 'none' : 'source')}
            pickActiveClass="bg-cyan-500 text-slate-950 shadow"
            pickIdleHoverClass="text-slate-400 hover:text-cyan-400 hover:bg-white/5"
          />

          {/* Use My Current Location + Swap Row */}
          <div className="flex items-center justify-between gap-2 px-0.5">
            <button
              type="button"
              onClick={onUseCurrentLocation}
              disabled={isLocating}
              className="flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-blue-600/15 hover:bg-blue-600/30 border border-blue-400/30 text-cyan-300 transition-colors disabled:opacity-60"
            >
              {isLocating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
              ) : (
                <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
              )}
              <span>{isLocating ? 'Detecting GPS...' : 'Use My Current Location'}</span>
            </button>

            <button
              type="button"
              onClick={handleSwap}
              title="Swap Start and Destination"
              aria-label="Swap start and destination"
              className="p-1.5 rounded-full bg-slate-800 border border-white/10 hover:border-cyan-400/50 text-slate-400 hover:text-cyan-400 shadow transition-colors"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
          </div>

          {locationError && (
            <div className="p-2 rounded-lg bg-amber-950/50 border border-amber-500/35 text-[11px] text-amber-200 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{locationError}</span>
              </span>
              <button
                type="button"
                onClick={onClearLocationError}
                className="p-0.5 text-amber-300 hover:text-white shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          <LocationAutocompleteInput
            value={destQuery}
            selectedPlace={destination}
            onQueryChange={val => {
              setDestQuery(val);
              if (destination && val !== destination.name) {
                onDestinationChange(null);
              }
              onClearError();
            }}
            onSelectPlace={handleSelectDestination}
            onClear={() => {
              setDestQuery('');
              onDestinationChange(null);
              onClearError();
            }}
            placeholder="Choose destination..."
            ariaLabel="Destination location"
            dotColorClass="bg-emerald-400"
            dotRingClass="ring-4 ring-emerald-400/20"
            focusBorderClass="focus-within:border-emerald-400/80"
            iconAccentClass="text-emerald-400"
            errorHighlight={isSameLocation}
            recentPlaces={recentDestinations}
            onRemoveRecent={onRemoveRecentDestination}
            onClearRecent={onClearRecentDestinations}
            isFavourite={dstFav}
            onToggleFavourite={
              destination && onToggleFavouritePlace
                ? () => onToggleFavouritePlace(destination)
                : undefined
            }
            pickModeActive={pickMode === 'destination'}
            onTogglePickMode={() =>
              onSetPickMode(pickMode === 'destination' ? 'none' : 'destination')
            }
            pickActiveClass="bg-emerald-500 text-slate-950 shadow"
            pickIdleHoverClass="text-slate-400 hover:text-emerald-400 hover:bg-white/5"
          />
        </div>

        {pickMode !== 'none' && (
          <div className="mt-2.5 p-2 rounded-lg bg-cyan-950/60 border border-cyan-500/40 text-xs text-cyan-300 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-cyan-400" />
              Click anywhere on map to set {pickMode === 'source' ? 'start' : 'destination'}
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

        {(isSameLocation || error) && (
          <div
            role="alert"
            className="mt-2.5 p-2.5 rounded-xl bg-red-950/55 border border-red-500/40 text-xs text-red-200 flex items-start justify-between gap-2"
          >
            <span className="flex items-start gap-1.5">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{isSameLocation ? SAME_LOCATION_ERROR : error}</span>
            </span>
            {!isSameLocation && error && (
              <button
                type="button"
                onClick={onClearError}
                className="p-0.5 text-red-300 hover:text-white shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Distance, Estimated Travel Time & Bookmark Active Route Strip */}
        <div className="mt-2.5 p-2.5 rounded-xl bg-slate-900/75 border border-white/10">
          {!hasValidDistinctEndpoints ? (
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Distance &amp; ETA</span>
              <span className="font-mono text-slate-500">— km · — min</span>
            </div>
          ) : isCalculating ? (
            <div className="flex items-center gap-2 text-xs text-cyan-300">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Calculating route distance &amp; travel time...</span>
            </div>
          ) : providerRouteMetrics ? (
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5 min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-white font-mono tabular-nums">
                    {formatDistance(providerRouteMetrics.distanceKm)} ·{' '}
                    {formatDuration(providerRouteMetrics.durationMin)}
                  </span>
                  <span className="text-[10px] font-mono text-emerald-300 shrink-0">
                    TomTom Routing API
                  </span>
                </div>
                {selectedRoute && (
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono tabular-nums">
                    <span>
                      Graph ({activeAlgoInfo.shortName}): {formatDistance(selectedRoute.totalDistanceKm)} ·{' '}
                      {formatDuration(selectedRoute.totalDurationMin)}
                    </span>
                    {typeof providerRouteMetrics.trafficDelayMin === 'number' &&
                      providerRouteMetrics.trafficDelayMin > 0 && (
                        <span className="text-amber-300">
                          +{providerRouteMetrics.trafficDelayMin}m delay
                        </span>
                      )}
                  </div>
                )}
              </div>

              {selectedRoute && (
                <button
                  type="button"
                  onClick={() => handleBookmarkClick(selectedRoute)}
                  title={activeSavedMatch ? 'Bookmarked (click to remove)' : 'Bookmark this route'}
                  className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 shrink-0 transition-colors ${
                    activeSavedMatch
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-300 hover:bg-amber-500/30'
                      : 'bg-slate-800/90 border-white/15 text-slate-200 hover:border-cyan-400/60 hover:text-cyan-300'
                  }`}
                >
                  {activeSavedMatch ? (
                    <BookmarkCheck className="w-3.5 h-3.5 fill-amber-400/30 text-amber-300" />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5" />
                  )}
                  <span>{activeSavedMatch ? 'Saved' : 'Bookmark'}</span>
                </button>
              )}
            </div>
          ) : selectedRoute ? (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-xs text-white font-mono tabular-nums">
                  {formatDistance(selectedRoute.totalDistanceKm)} ·{' '}
                  {formatDuration(selectedRoute.totalDurationMin)}
                </div>
                <div className="text-[10px] font-mono text-cyan-300 capitalize">
                  {preferences.travelMode} · {activeAlgoInfo.shortName}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleBookmarkClick(selectedRoute)}
                title={activeSavedMatch ? 'Bookmarked (click to remove)' : 'Bookmark this route'}
                className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 shrink-0 transition-colors ${
                  activeSavedMatch
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-300 hover:bg-amber-500/30'
                    : 'bg-slate-800/90 border-white/15 text-slate-200 hover:border-cyan-400/60 hover:text-cyan-300'
                }`}
              >
                {activeSavedMatch ? (
                  <BookmarkCheck className="w-3.5 h-3.5 fill-amber-400/30 text-amber-300" />
                ) : (
                  <Bookmark className="w-3.5 h-3.5" />
                )}
                <span>{activeSavedMatch ? 'Saved' : 'Bookmark'}</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Ready to compute corridor</span>
              <span className="font-mono text-slate-500">— km · — min</span>
            </div>
          )}
        </div>

        {/* Algorithm Selector, Less Traffic Button & Tune Weights */}
        <div className="mt-2.5 pt-2.5 border-t border-white/5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <select
                value={preferredAlgorithm}
                onChange={e => onAlgorithmChange(e.target.value as RoutingAlgorithmId)}
                aria-label="Routing algorithm"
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
              disabled={!hasValidDistinctEndpoints}
              className="flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 hover:bg-cyan-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Compare</span>
            </button>
          </div>

          {(preferredAlgorithm === 'bfs' || preferredAlgorithm === 'dfs') && (
            <div className="p-2 rounded-lg bg-amber-950/40 border border-amber-500/30 text-[10px] text-amber-200 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <span>
                {preferredAlgorithm === 'bfs'
                  ? 'Unweighted BFS minimizes graph edges (road segments); use Dijkstra or A* for weighted road routes.'
                  : 'Unweighted DFS explores depth-first for reachability demonstration; use Dijkstra or A* for shortest weighted routes.'}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleQuickLessTraffic}
              disabled={
                preferences.travelMode === 'walking' ||
                preferredAlgorithm === 'bfs' ||
                preferredAlgorithm === 'dfs'
              }
              className={`flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                preferences.preferLessTraffic
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                  : 'bg-slate-900/40 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              <TrafficCone className="w-3.5 h-3.5" />
              <span>Less Traffic</span>
            </button>

            <span className="text-[11px] font-semibold capitalize text-cyan-400 font-mono">
              {preferences.travelMode}
            </span>

            <button
              type="button"
              onClick={() => setShowPreferences(!showPreferences)}
              className={`flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-colors ${
                showPreferences
                  ? 'bg-blue-600/30 border-cyan-400/60 text-cyan-300'
                  : 'bg-slate-900/40 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{showPreferences ? 'Close' : 'Weights'}</span>
            </button>
          </div>
        </div>

        {showPreferences && (
          <div className="mt-2.5 pt-2.5 border-t border-white/5">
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
          disabled={isCalculating || !hasValidDistinctEndpoints}
          className={`w-full mt-2.5 py-2.5 px-4 rounded-xl text-xs font-bold transition-all shadow-lg flex items-center justify-center gap-2 ${
            !hasValidDistinctEndpoints
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-white/5'
              : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/25 active:scale-[0.99]'
          }`}
        >
          {isCalculating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Running {activeAlgoInfo.shortName}...</span>
            </>
          ) : (
            <>
              <Navigation2 className="w-4 h-4 fill-white" />
              <span>Find Best Route ({activeAlgoInfo.shortName})</span>
            </>
          )}
        </button>

        {/* Save Route Confirmation / Inline Naming Prompt */}
        {saveFeedback && (
          <div
            className={`mt-2.5 p-2 rounded-lg text-[11px] flex items-center gap-1.5 border ${
              saveFeedback.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                : 'bg-red-950/55 border-red-500/40 text-red-200'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{saveFeedback.text}</span>
          </div>
        )}

        {savePromptRoute && (
          <form
            onSubmit={submitSaveRoute}
            className="mt-2.5 p-2.5 rounded-xl bg-slate-900/90 border border-cyan-400/40 space-y-2"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-cyan-300">
              <span className="flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5" />
                Name this Saved Route
              </span>
              <button
                type="button"
                onClick={() => setSavePromptRoute(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <input
              type="text"
              value={customRouteName}
              onChange={e => setCustomRouteName(e.target.value)}
              placeholder="e.g., Morning Commute"
              autoFocus
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSavePromptRoute(null)}
                className="px-2.5 py-1 rounded-lg text-[11px] text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingRoute}
                className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold disabled:opacity-50"
              >
                {isSavingRoute ? 'Saving...' : 'Save Route'}
              </button>
            </div>
          </form>
        )}

        {/* Tabbed Results, Saved Routes & Favourite Places */}
        <div className="mt-3 pt-2.5 border-t border-white/10">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-950/70 border border-white/5 text-[11px] font-semibold mb-2.5">
            <button
              type="button"
              onClick={() => setActiveTab('routes')}
              className={`py-1.5 rounded-lg transition-colors ${
                activeTab === 'routes'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Routes ({routes.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`py-1.5 rounded-lg transition-colors ${
                activeTab === 'saved'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Saved ({savedRoutes.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('favourites')}
              className={`py-1.5 rounded-lg transition-colors ${
                activeTab === 'favourites'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Favourites ({favourites.length})
            </button>
          </div>

          {activeTab === 'routes' && (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {routes.length === 0 ? (
                <div className="p-4 text-center text-[11px] text-slate-400 rounded-xl border border-dashed border-white/10">
                  {isSameLocation
                    ? 'Select two different locations to view calculated routes.'
                    : 'Choose start & destination and click Find Best Route.'}
                </div>
              ) : (
                routes.map((route, idx) => (
                  <RouteCard
                    key={route.id}
                    route={route}
                    isSelected={selectedRouteIndex === idx}
                    onSelect={() => onSelectRouteIndex(idx)}
                    onSave={handleBookmarkClick}
                    isSaved={Boolean(findMatchingSavedRoute(route))}
                  />
                ))
              )}
            </div>
          )}

          {activeTab === 'saved' && (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {selectedRoute && hasValidDistinctEndpoints && (
                <button
                  type="button"
                  onClick={() => handleBookmarkClick(selectedRoute)}
                  className="w-full py-2 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  {activeSavedMatch ? (
                    <>
                      <BookmarkCheck className="w-3.5 h-3.5 text-amber-300" />
                      <span>Active Route Bookmarked (Click to Remove)</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>Bookmark Active Route with Custom Name</span>
                    </>
                  )}
                </button>
              )}

              {savedRoutes.length > 0 && (
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900/80 border border-white/10 focus-within:border-cyan-400/70">
                  <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={savedSearchQuery}
                    onChange={e => setSavedSearchQuery(e.target.value)}
                    placeholder="Search saved routes..."
                    className="bg-transparent text-[11px] text-white placeholder-slate-500 focus:outline-none w-full"
                  />
                  {savedSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setSavedSearchQuery('')}
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}

              {savedRoutes.length === 0 ? (
                <div className="p-4 text-center text-[11px] text-slate-400 rounded-xl border border-dashed border-white/10">
                  <Route className="w-6 h-6 text-slate-600 mx-auto mb-1.5" />
                  No saved routes yet. Bookmark any calculated route to save it here.
                </div>
              ) : filteredSavedRoutes.length === 0 ? (
                <div className="p-4 text-center text-[11px] text-slate-400 rounded-xl border border-dashed border-white/10">
                  No saved routes match &ldquo;{savedSearchQuery}&rdquo;.
                </div>
              ) : (
                filteredSavedRoutes.map(sr => {
                  const algoLabel = sr.algorithmId
                    ? ALGORITHM_CATALOG[sr.algorithmId]?.shortName || sr.algorithmId
                    : 'A*';
                  const isEditingName = renamingId === sr.id;

                  return (
                    <div
                      key={sr.id}
                      onClick={() => {
                        if (!isEditingName) onLoadSavedRoute(sr);
                      }}
                      className="p-2.5 rounded-xl bg-slate-900/60 hover:bg-slate-900 border border-white/10 hover:border-cyan-400/40 cursor-pointer transition-all flex items-start gap-2.5"
                    >
                      <MiniRoutePreview coordinates={sr.coordinates} />
                      <div className="min-w-0 flex-1">
                        {isEditingName ? (
                          <div
                            onClick={e => e.stopPropagation()}
                            className="flex items-center gap-1 mb-1"
                          >
                            <input
                              type="text"
                              value={renameDraft}
                              onChange={e => setRenameDraft(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  void submitRename(sr.id);
                                } else if (e.key === 'Escape') {
                                  setRenamingId(null);
                                }
                              }}
                              autoFocus
                              className="flex-1 min-w-0 px-2 py-0.5 rounded bg-slate-950 border border-cyan-400 text-xs text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => void submitRename(sr.id)}
                              title="Confirm rename"
                              className="p-1 rounded bg-emerald-600/30 text-emerald-300 hover:bg-emerald-600/50"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingId(null)}
                              title="Cancel rename"
                              className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white truncate">{sr.name}</span>
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-blue-500/20 text-cyan-300 border border-blue-500/30 shrink-0">
                              {algoLabel}
                            </span>
                          </div>
                        )}
                        <div className="text-[10px] text-slate-400 truncate">
                          {sr.source.name} → {sr.destination.name}
                        </div>
                        <div className="text-[10px] font-mono text-cyan-300 mt-0.5 tabular-nums flex flex-wrap items-center gap-1.5">
                          <span>{formatDistance(sr.distanceKm)}</span>
                          <span>·</span>
                          <span>{formatDuration(sr.durationMin)}</span>
                          <span>·</span>
                          <span className="capitalize">{sr.preferences.travelMode}</span>
                        </div>
                        <div className="text-[9px] text-slate-500 mt-0.5 flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" />
                          <span>{new Date(sr.savedAt).toLocaleString()}</span>
                        </div>
                      </div>
                      <div
                        onClick={e => e.stopPropagation()}
                        className="flex flex-col gap-1 shrink-0"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(sr.id);
                            setRenameDraft(sr.name);
                          }}
                          title="Rename saved route"
                          aria-label={`Rename ${sr.name}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/15"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSavedRoute(sr.id)}
                          title="Delete saved route"
                          aria-label={`Delete ${sr.name}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-300 hover:bg-red-500/15"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'favourites' && (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {favourites.length === 0 ? (
                <div className="p-4 text-center text-[11px] text-slate-400 rounded-xl border border-dashed border-white/10">
                  No favourite places saved yet. Click the heart icon on any place to save it.
                </div>
              ) : (
                favourites.map(fav => {
                  const placeObj: Place = {
                    id: `fav-${fav.favourite_id}`,
                    name: fav.place_name,
                    category: 'landmark',
                    categoryLabel: fav.category,
                    address: fav.address,
                    lat: fav.latitude,
                    lng: fav.longitude,
                  };
                  return (
                    <div
                      key={fav.favourite_id}
                      className="p-2.5 rounded-xl bg-slate-900/60 border border-white/10 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white truncate">
                          {fav.place_name}
                        </span>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 shrink-0">
                          {fav.category}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{fav.address}</div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleSelectSource(placeObj)}
                          className="flex-1 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-slate-200"
                        >
                          Set Start
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectDestination(placeObj)}
                          className="flex-1 py-1 rounded-lg bg-blue-600/30 hover:bg-blue-600/50 border border-cyan-400/30 text-[10px] font-semibold text-cyan-200"
                        >
                          Set Dest
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
