import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Cpu,
  ChevronUp,
  ChevronDown,
  BarChart3,
  Info,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  ALGORITHM_CATALOG,
  AlgorithmComparisonReport,
  FavouritePlace,
  GeoPoint,
  MapStyleMode,
  Place,
  ProviderRouteMetrics,
  RoutePreferences,
  RouteResult,
  RoutingAlgorithmId,
  SavedRoute,
  TravelMode,
} from '../utils/types.ts';
import { BENGALURU_PLACES } from '../data/bengaluruPlaces.ts';
import { getDefaultPreferences } from '../algorithms/costFunction.ts';
import { calculateRoutes, compareAlgorithmsForRoute } from '../services/roadNetworkService.ts';
import { reverseGeocode } from '../services/geocodingService.ts';
import {
  areLocationsIdentical,
  formatDistance,
  formatDuration,
  SAME_LOCATION_ERROR,
} from '../utils/geoUtils.ts';
import { MapView } from '../components/MapView.tsx';
import { SearchPanel } from '../components/SearchPanel.tsx';
import { AlgorithmComparisonModal } from '../components/AlgorithmComparisonModal.tsx';

interface DashboardProps {
  source: Place | null;
  destination: Place | null;
  onSourceChange: (place: Place | null) => void;
  onDestinationChange: (place: Place | null) => void;
  savedRoutes: SavedRoute[];
  onSaveRoute: (route: SavedRoute) => Promise<{ ok: boolean; error?: string }>;
  onRenameSavedRoute: (routeId: string, newName: string) => Promise<{ ok: boolean; error?: string }>;
  onDeleteSavedRoute: (routeId: string) => void;
  onLoadSavedRoute: (savedRoute: SavedRoute) => void;
  initialTravelMode?: TravelMode;
  initialAlgorithm?: RoutingAlgorithmId;
  initialPreferences?: RoutePreferences | null;
  pendingRestoreTick?: number;
  onTravelModeSynced?: () => void;
  favourites?: FavouritePlace[];
  isFavouritePlace?: (place: Place) => boolean;
  onToggleFavouritePlace?: (place: Place) => void;
  recentDestinations: Place[];
  onRecordRecentDestination?: (place: Place) => void;
  onRemoveRecentDestination: (place: Place) => void;
  onClearRecentDestinations: () => void;
  onOpenArena?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  source,
  destination,
  onSourceChange,
  onDestinationChange,
  savedRoutes,
  onSaveRoute,
  onRenameSavedRoute,
  onDeleteSavedRoute,
  onLoadSavedRoute,
  initialTravelMode,
  initialAlgorithm,
  initialPreferences,
  pendingRestoreTick = 0,
  onTravelModeSynced,
  favourites = [],
  isFavouritePlace,
  onToggleFavouritePlace,
  recentDestinations,
  onRecordRecentDestination,
  onRemoveRecentDestination,
  onClearRecentDestinations,
  onOpenArena,
}) => {
  const [preferences, setPreferences] = useState<RoutePreferences>(
    initialPreferences || getDefaultPreferences('balanced', initialTravelMode || 'driving')
  );
  const [preferredAlgorithm, setPreferredAlgorithm] = useState<RoutingAlgorithmId>(
    initialAlgorithm || 'a_star'
  );
  const [routes, setRoutes] = useState<RouteResult[]>([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [isCalculating, setIsCalculating] = useState(false);
  const [pickMode, setPickMode] = useState<'none' | 'source' | 'destination'>('none');
  const [error, setError] = useState<string | null>(null);

  const [mapStyle, setMapStyle] = useState<MapStyleMode>('dark');
  const [showTraffic, setShowTraffic] = useState(true);
  const [showMarkers, setShowMarkers] = useState(true);
  const [trafficTick, setTrafficTick] = useState(0);
  const [fitRouteTick, setFitRouteTick] = useState(0);

  // Live Browser GPS state
  const [currentLocation, setCurrentLocation] = useState<GeoPoint | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const sourceManuallySetRef = useRef<boolean>(false);

  // TomTom Routing API metrics when active
  const [providerRouteMetrics, setProviderRouteMetrics] =
    useState<ProviderRouteMetrics | null>(null);

  // Algorithm Comparison Modal & Expandable Insights drawer
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [compareAlgoA, setCompareAlgoA] = useState<RoutingAlgorithmId>('a_star');
  const [compareAlgoB, setCompareAlgoB] = useState<RoutingAlgorithmId>('dijkstra');
  const [compareObjective, setCompareObjective] =
    useState<AlgorithmComparisonReport['selectedObjective']>('weighted_cost');
  const [insightsExpanded, setInsightsExpanded] = useState(false);

  const isSameLocation = useMemo(
    () => areLocationsIdentical(source, destination),
    [source, destination]
  );

  // Sync restored Saved Route preferences/algorithm when launched
  useEffect(() => {
    if (initialPreferences) {
      setPreferences(initialPreferences);
    } else if (initialTravelMode) {
      const profile =
        initialTravelMode === 'walking'
          ? 'walking'
          : initialTravelMode === 'cycling'
          ? 'cycling'
          : initialTravelMode === 'transit'
          ? 'transit'
          : 'balanced';
      setPreferences(getDefaultPreferences(profile, initialTravelMode));
    }
    if (initialAlgorithm) {
      setPreferredAlgorithm(initialAlgorithm);
    }
    if (pendingRestoreTick > 0) {
      setFitRouteTick(t => t + 1);
    }
    if (initialTravelMode || initialPreferences) {
      onTravelModeSynced?.();
    }
  }, [initialTravelMode, initialAlgorithm, initialPreferences, pendingRestoreTick, onTravelModeSynced]);

  // Seed default route on very first visit if both endpoints are unset
  useEffect(() => {
    if (!source && !destination) {
      const defaultSrc =
        BENGALURU_PLACES.find(p => p.id === 'vidhana-soudha') || BENGALURU_PLACES[0];
      const defaultDest =
        BENGALURU_PLACES.find(p => p.id === 'electronic-city') || BENGALURU_PLACES[1];
      onSourceChange(defaultSrc);
      onDestinationChange(defaultDest);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (destination && !isSameLocation && onRecordRecentDestination) {
      onRecordRecentDestination(destination);
    }
  }, [destination?.id, destination?.name, isSameLocation, onRecordRecentDestination]);

  const handleManualSourceChange = useCallback(
    (place: Place | null) => {
      sourceManuallySetRef.current = Boolean(place);
      onSourceChange(place);
    },
    [onSourceChange]
  );

  const startLocationWatcher = useCallback(() => {
    if (!navigator.geolocation || watchIdRef.current !== null) return;
    watchIdRef.current = navigator.geolocation.watchPosition(
      pos => {
        setCurrentLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );
  }, []);

  const formatGeoErrorMessage = (err: GeolocationPositionError): string => {
    switch (err.code) {
      case err.PERMISSION_DENIED:
        return 'Location permission denied. Please enable location access in browser settings.';
      case err.POSITION_UNAVAILABLE:
        return 'Your position is currently unavailable. Check device GPS or network connectivity.';
      case err.TIMEOUT:
        return 'Location request timed out. Please try again.';
      default:
        return 'Unable to retrieve your current location.';
    }
  };

  const handleUseCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      async pos => {
        const coords: GeoPoint = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setCurrentLocation(coords);
        startLocationWatcher();

        try {
          const resolved = await reverseGeocode(coords);
          sourceManuallySetRef.current = false;
          onSourceChange({
            ...resolved,
            id: `gps-${Date.now()}`,
            categoryLabel: 'Current GPS',
          });
          setError(null);
        } catch {
          sourceManuallySetRef.current = false;
          onSourceChange({
            id: `gps-${Date.now()}`,
            name: `Current Location (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
            category: 'landmark',
            categoryLabel: 'Current GPS',
            address: `${coords.lat.toFixed(4)}°, ${coords.lng.toFixed(4)}°`,
            lat: coords.lat,
            lng: coords.lng,
          });
        } finally {
          setIsLocating(false);
        }
      },
      err => {
        setIsLocating(false);
        setLocationError(formatGeoErrorMessage(err));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  }, [onSourceChange, startLocationWatcher]);

  const handleLocateMeOnMap = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      async pos => {
        const coords: GeoPoint = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setCurrentLocation(coords);
        startLocationWatcher();

        if (!source && !sourceManuallySetRef.current) {
          try {
            const resolved = await reverseGeocode(coords);
            onSourceChange({
              ...resolved,
              id: `gps-${Date.now()}`,
              categoryLabel: 'Current GPS',
            });
          } catch {
            // Keep marker updated
          }
        }
        setIsLocating(false);
      },
      err => {
        setIsLocating(false);
        setLocationError(formatGeoErrorMessage(err));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  }, [source, onSourceChange, startLocationWatcher]);

  const runLiveCalculation = useCallback(
    (
      src: Place | null,
      dst: Place | null,
      prefs: RoutePreferences,
      algo: RoutingAlgorithmId
    ) => {
      if (!src || !dst) {
        setRoutes([]);
        setProviderRouteMetrics(null);
        return;
      }
      if (areLocationsIdentical(src, dst)) {
        setRoutes([]);
        setProviderRouteMetrics(null);
        setError(SAME_LOCATION_ERROR);
        return;
      }

      setIsCalculating(true);
      try {
        const computed = calculateRoutes(src, dst, prefs, algo);
        if (computed.length === 0) {
          setError(
            'No valid road route found between the selected locations. Try selecting nearby major roads.'
          );
          setRoutes([]);
        } else {
          setError(null);
          setRoutes(computed);
          setSelectedRouteIndex(0);
        }
      } catch (err: any) {
        const message = err?.message || 'Route calculation failed.';
        setError(message);
        setRoutes([]);
      } finally {
        setIsCalculating(false);
      }
    },
    []
  );

  const handleCalculateRoute = () => {
    if (!source || !destination) {
      setError('Please choose both a valid start location and destination.');
      setRoutes([]);
      return;
    }
    if (isSameLocation) {
      setError(SAME_LOCATION_ERROR);
      setRoutes([]);
      setProviderRouteMetrics(null);
      return;
    }
    setError(null);
    runLiveCalculation(source, destination, preferences, preferredAlgorithm);
  };

  useEffect(() => {
    if (!source || !destination) {
      setRoutes([]);
      setProviderRouteMetrics(null);
      setError(null);
      return;
    }
    if (isSameLocation) {
      setRoutes([]);
      setProviderRouteMetrics(null);
      setError(SAME_LOCATION_ERROR);
      return;
    }
    runLiveCalculation(source, destination, preferences, preferredAlgorithm);
  }, [preferences, preferredAlgorithm, source, destination, trafficTick, isSameLocation, runLiveCalculation]);

  const handleToggleTraffic = () => {
    const next = !showTraffic;
    setShowTraffic(next);
    setPreferences(prev => ({ ...prev, trafficAware: next }));
  };

  const handleTrafficRefresh = useCallback(() => {
    setTrafficTick(t => t + 1);
  }, []);

  const comparisonReport: AlgorithmComparisonReport | null = useMemo(() => {
    if (!isCompareOpen || !source || !destination || isSameLocation) return null;
    try {
      return compareAlgorithmsForRoute(
        source,
        destination,
        preferences,
        compareAlgoA,
        compareAlgoB,
        compareObjective
      );
    } catch {
      return null;
    }
  }, [
    isCompareOpen,
    source,
    destination,
    isSameLocation,
    preferences,
    compareAlgoA,
    compareAlgoB,
    compareObjective,
  ]);

  const handleSaveRouteWithName = async (
    route: RouteResult,
    customName: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!source || !destination || isSameLocation) {
      return { ok: false, error: 'Cannot save a route without distinct start and destination.' };
    }
    const useProviderCoords =
      selectedRouteIndex === 0 &&
      providerRouteMetrics?.routeCoordinates &&
      providerRouteMetrics.routeCoordinates.length >= 2;

    const newSaved: SavedRoute = {
      id: `rt_${Date.now()}`,
      name: customName.trim(),
      source,
      destination,
      preferences,
      algorithmId: route.algorithmId,
      distanceKm: providerRouteMetrics ? providerRouteMetrics.distanceKm : route.totalDistanceKm,
      durationMin: providerRouteMetrics ? providerRouteMetrics.durationMin : route.totalDurationMin,
      cost: route.cost,
      coordinates: useProviderCoords
        ? providerRouteMetrics!.routeCoordinates
        : route.coordinates,
      trafficLevel: route.trafficLevel,
      savedAt: new Date().toISOString(),
    };
    return onSaveRoute(newSaved);
  };

  const selectedRoute = routes[selectedRouteIndex] || null;
  const activeAlgoInfo = ALGORITHM_CATALOG[preferredAlgorithm];

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#07111F]">
      <MapView
        source={source}
        destination={destination}
        onSourceChange={handleManualSourceChange}
        onDestinationChange={onDestinationChange}
        routes={routes}
        selectedRouteIndex={selectedRouteIndex}
        onSelectRouteIndex={setSelectedRouteIndex}
        pickMode={pickMode}
        onSetPickMode={setPickMode}
        showTraffic={showTraffic}
        onToggleTraffic={handleToggleTraffic}
        travelMode={preferences.travelMode}
        onTrafficRefresh={handleTrafficRefresh}
        isFavouritePlace={isFavouritePlace}
        onToggleFavouritePlace={onToggleFavouritePlace}
        mapStyle={mapStyle}
        onChangeMapStyle={setMapStyle}
        currentLocation={currentLocation}
        isLocating={isLocating}
        onLocateMe={handleLocateMeOnMap}
        showMarkers={showMarkers}
        onToggleShowMarkers={() => setShowMarkers(v => !v)}
        fitRouteTrigger={fitRouteTick}
        onProviderRouteMetrics={setProviderRouteMetrics}
      />

      <SearchPanel
        source={source}
        destination={destination}
        onSourceChange={handleManualSourceChange}
        onDestinationChange={onDestinationChange}
        preferences={preferences}
        onPreferencesChange={setPreferences}
        preferredAlgorithm={preferredAlgorithm}
        onAlgorithmChange={setPreferredAlgorithm}
        onOpenComparison={() => {
          if (!isSameLocation && source && destination) {
            setIsCompareOpen(true);
          }
        }}
        routes={routes}
        selectedRouteIndex={selectedRouteIndex}
        onSelectRouteIndex={setSelectedRouteIndex}
        isCalculating={isCalculating}
        onCalculateRoute={handleCalculateRoute}
        pickMode={pickMode}
        onSetPickMode={setPickMode}
        onSaveRouteWithName={handleSaveRouteWithName}
        savedRoutes={savedRoutes}
        onLoadSavedRoute={sr => {
          sourceManuallySetRef.current = true;
          onLoadSavedRoute(sr);
          setPreferences(sr.preferences);
          if (sr.algorithmId) setPreferredAlgorithm(sr.algorithmId);
          setFitRouteTick(t => t + 1);
        }}
        onRenameSavedRoute={onRenameSavedRoute}
        onDeleteSavedRoute={onDeleteSavedRoute}
        recentDestinations={recentDestinations}
        onRemoveRecentDestination={onRemoveRecentDestination}
        onClearRecentDestinations={onClearRecentDestinations}
        favourites={favourites}
        onUseCurrentLocation={handleUseCurrentLocation}
        isLocating={isLocating}
        locationError={locationError}
        onClearLocationError={() => setLocationError(null)}
        providerRouteMetrics={providerRouteMetrics}
        isSameLocation={isSameLocation}
        error={error}
        onClearError={() => setError(null)}
        isFavouritePlace={isFavouritePlace}
        onToggleFavouritePlace={onToggleFavouritePlace}
      />

      {/* Expandable Bottom-Right Algorithm Insights Drawer */}
      <div className="absolute right-20 bottom-6 z-20 pointer-events-auto hidden md:block">
        {!insightsExpanded ? (
          <button
            type="button"
            onClick={() => setInsightsExpanded(true)}
            className="glass-panel rounded-xl px-3.5 py-2 text-xs font-semibold text-white border border-cyan-500/30 hover:border-cyan-400 flex items-center gap-2 shadow-xl"
          >
            <Cpu className="w-4 h-4 text-cyan-400" />
            <span>Algorithm Insights: {activeAlgoInfo.shortName}</span>
            <span className="font-mono text-[10px] text-cyan-300">
              {activeAlgoInfo.timeComplexity}
            </span>
            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
          </button>
        ) : (
          <div className="glass-panel rounded-2xl p-4 w-80 xl:w-96 shadow-2xl border border-cyan-500/30 space-y-3 text-xs">
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-white/10">
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-cyan-400">
                  <Cpu className="w-3.5 h-3.5" />
                  <span>Algorithm Insights</span>
                </div>
                <h3 className="text-sm font-bold text-white mt-0.5">{activeAlgoInfo.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setInsightsExpanded(false)}
                aria-label="Collapse algorithm insights"
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-950/60 p-2.5 rounded-xl border border-white/5 font-mono">
              <div>
                <span className="text-[10px] font-sans text-slate-400 block">Time Complexity</span>
                <span className="text-cyan-300 font-semibold">{activeAlgoInfo.timeComplexity}</span>
              </div>
              <div>
                <span className="text-[10px] font-sans text-slate-400 block">Space Complexity</span>
                <span className="text-slate-200 font-semibold">{activeAlgoInfo.spaceComplexity}</span>
              </div>
            </div>

            <div
              className={`p-2.5 rounded-xl border text-[11px] flex items-start gap-2 ${
                activeAlgoInfo.objectiveType === 'unweighted'
                  ? 'bg-amber-950/40 border-amber-500/35 text-amber-200'
                  : 'bg-emerald-950/35 border-emerald-500/30 text-emerald-200'
              }`}
            >
              {activeAlgoInfo.objectiveType === 'unweighted' ? (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              )}
              <span>
                {activeAlgoInfo.objectiveType === 'unweighted'
                  ? `${activeAlgoInfo.shortName} optimizes unweighted graph traversal (${
                      preferredAlgorithm === 'bfs' ? 'minimum edges' : 'depth-first reachability'
                    }) rather than weighted road distance or travel time.`
                  : `${activeAlgoInfo.shortName} evaluates weighted multi-criteria edge costs (${activeAlgoInfo.optimalityLabel.toLowerCase()}).`}
              </span>
            </div>

            {selectedRoute && !isSameLocation ? (
              <div className="space-y-1.5 text-[11px] text-slate-300">
                <div className="flex items-center justify-between font-mono tabular-nums">
                  <span>Graph Traversal:</span>
                  <span className="text-white font-semibold">
                    {selectedRoute.intersectionCount} nodes · {selectedRoute.edgeHops} segments
                  </span>
                </div>
                <div className="flex items-center justify-between font-mono tabular-nums">
                  <span>Graph Route:</span>
                  <span className="text-cyan-300">
                    {formatDistance(selectedRoute.totalDistanceKm)} ·{' '}
                    {formatDuration(selectedRoute.totalDurationMin)}
                  </span>
                </div>
                {providerRouteMetrics && (
                  <div className="flex items-center justify-between font-mono tabular-nums">
                    <span>TomTom Routing API:</span>
                    <span className="text-emerald-300">
                      {formatDistance(providerRouteMetrics.distanceKm)} ·{' '}
                      {formatDuration(providerRouteMetrics.durationMin)}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>Calculate a valid route to view traversal performance.</span>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={!source || !destination || isSameLocation}
                onClick={() => setIsCompareOpen(true)}
                className="flex-1 py-1.5 px-3 rounded-lg bg-blue-600/25 hover:bg-blue-600/40 border border-cyan-400/35 text-cyan-200 font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Compare All 6</span>
              </button>
              {onOpenArena && (
                <button
                  type="button"
                  onClick={onOpenArena}
                  className="py-1.5 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 font-semibold"
                >
                  Arena
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <AlgorithmComparisonModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        source={source}
        destination={destination}
        algoA={compareAlgoA}
        algoB={compareAlgoB}
        onChangeAlgoA={setCompareAlgoA}
        onChangeAlgoB={setCompareAlgoB}
        selectedObjective={compareObjective}
        onChangeObjective={setCompareObjective}
        report={comparisonReport}
        onApplyWinner={winnerId => setPreferredAlgorithm(winnerId)}
        onOpenArena={onOpenArena}
      />
    </div>
  );
};
