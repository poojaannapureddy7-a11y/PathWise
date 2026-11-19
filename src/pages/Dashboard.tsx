import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  AlgorithmComparisonReport,
  Place,
  RoutePreferences,
  RouteResult,
  RoutingAlgorithmId,
  SavedRoute,
  TravelMode,
} from '../utils/types.ts';
import { BENGALURU_PLACES } from '../data/bengaluruPlaces.ts';
import { getDefaultPreferences } from '../algorithms/costFunction.ts';
import { calculateRoutes, compareAlgorithmsForRoute } from '../services/roadNetworkService.ts';
import { MapView } from '../components/MapView.tsx';
import { SearchPanel } from '../components/SearchPanel.tsx';
import { AlgorithmComparisonModal } from '../components/AlgorithmComparisonModal.tsx';

interface DashboardProps {
  source: Place | null;
  destination: Place | null;
  onSourceChange: (place: Place | null) => void;
  onDestinationChange: (place: Place | null) => void;
  savedRoutes: SavedRoute[];
  onSaveRoute: (route: SavedRoute) => void;
  useGoogleMaps?: boolean;
  initialTravelMode?: TravelMode;
  initialAlgorithm?: RoutingAlgorithmId;
  onTravelModeSynced?: () => void;
  isFavouritePlace?: (place: Place) => boolean;
  onToggleFavouritePlace?: (place: Place) => void;
  onRecordRecentDestination?: (place: Place) => void;
  onOpenArena?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  source,
  destination,
  onSourceChange,
  onDestinationChange,
  savedRoutes,
  onSaveRoute,
  useGoogleMaps = false,
  initialTravelMode,
  initialAlgorithm,
  onTravelModeSynced,
  isFavouritePlace,
  onToggleFavouritePlace,
  onRecordRecentDestination,
  onOpenArena,
}) => {
  const [preferences, setPreferences] = useState<RoutePreferences>(
    getDefaultPreferences('balanced', initialTravelMode || 'driving')
  );
  const [preferredAlgorithm, setPreferredAlgorithm] = useState<RoutingAlgorithmId>(
    initialAlgorithm || 'a_star'
  );
  const [routes, setRoutes] = useState<RouteResult[]>([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [isCalculating, setIsCalculating] = useState(false);
  const [pickMode, setPickMode] = useState<'none' | 'source' | 'destination'>('none');
  const [error, setError] = useState<string | null>(null);

  const [showTraffic, setShowTraffic] = useState(true);
  const [trafficTick, setTrafficTick] = useState(0);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [compareAlgoA, setCompareAlgoA] = useState<RoutingAlgorithmId>('a_star');
  const [compareAlgoB, setCompareAlgoB] = useState<RoutingAlgorithmId>('dijkstra');
  const [compareObjective, setCompareObjective] =
    useState<AlgorithmComparisonReport['selectedObjective']>('weighted_cost');

  useEffect(() => {
    if (initialTravelMode) {
      const profile =
        initialTravelMode === 'walking'
          ? 'walking'
          : initialTravelMode === 'cycling'
          ? 'cycling'
          : initialTravelMode === 'transit'
          ? 'transit'
          : 'balanced';
      setPreferences(getDefaultPreferences(profile, initialTravelMode));
      onTravelModeSynced?.();
    }
  }, [initialTravelMode, onTravelModeSynced]);

  useEffect(() => {
    if (initialAlgorithm) {
      setPreferredAlgorithm(initialAlgorithm);
    }
  }, [initialAlgorithm]);

  useEffect(() => {
    if (!source && !destination) {
      const defaultSrc =
        BENGALURU_PLACES.find(p => p.id === 'vidhana-soudha') || BENGALURU_PLACES[0];
      const defaultDest =
        BENGALURU_PLACES.find(p => p.id === 'electronic-city') || BENGALURU_PLACES[1];
      onSourceChange(defaultSrc);
      onDestinationChange(defaultDest);

      try {
        const computed = calculateRoutes(
          defaultSrc,
          defaultDest,
          preferences,
          preferredAlgorithm
        );
        setRoutes(computed);
        setSelectedRouteIndex(0);
      } catch (err) {
        console.warn('Initial route calculation notice:', err);
      }
    }
  }, []);

  useEffect(() => {
    if (destination && onRecordRecentDestination) {
      onRecordRecentDestination(destination);
    }
  }, [destination?.id, destination?.name]);

  const runLiveCalculation = (
    src: Place,
    dst: Place,
    prefs: RoutePreferences,
    algo: RoutingAlgorithmId
  ) => {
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
      console.error('Routing calculation error:', err);
      setError(
        err.message || 'Route calculation failed. Please try a different location in Bengaluru.'
      );
    }
  };

  const handleCalculateRoute = () => {
    if (!source || !destination) {
      setError('Please choose both start location and destination.');
      return;
    }

    setIsCalculating(true);
    setError(null);
    runLiveCalculation(source, destination, preferences, preferredAlgorithm);
    setIsCalculating(false);
  };

  useEffect(() => {
    if (source && destination) {
      runLiveCalculation(source, destination, preferences, preferredAlgorithm);
    }
  }, [preferences, preferredAlgorithm, source, destination, trafficTick]);

  const handleToggleTraffic = () => {
    const next = !showTraffic;
    setShowTraffic(next);
    setPreferences(prev => ({ ...prev, trafficAware: next }));
  };

  const handleTrafficRefresh = useCallback(() => {
    setTrafficTick(t => t + 1);
  }, []);

  const comparisonReport: AlgorithmComparisonReport | null = useMemo(() => {
    if (!isCompareOpen || !source || !destination) return null;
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
  }, [isCompareOpen, source, destination, preferences, compareAlgoA, compareAlgoB, compareObjective]);

  const handleSaveRoute = (route: RouteResult) => {
    if (!source || !destination) return;
    const newSaved: SavedRoute = {
      id: `saved-${Date.now()}`,
      name: `${source.name} → ${destination.name}`,
      source,
      destination,
      preferences,
      distanceKm: route.totalDistanceKm,
      durationMin: route.totalDurationMin,
      savedAt: new Date().toISOString(),
    };
    onSaveRoute(newSaved);
  };

  const savedRouteIds = new Set(
    savedRoutes.map(sr => `${sr.source.name} → ${sr.destination.name}`)
  );

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#07111F]">
      <MapView
        source={source}
        destination={destination}
        onSourceChange={onSourceChange}
        onDestinationChange={onDestinationChange}
        routes={routes}
        selectedRouteIndex={selectedRouteIndex}
        pickMode={pickMode}
        onSetPickMode={setPickMode}
        showTraffic={showTraffic}
        onToggleTraffic={handleToggleTraffic}
        travelMode={preferences.travelMode}
        onTrafficRefresh={handleTrafficRefresh}
        useGoogleMaps={useGoogleMaps}
        isFavouritePlace={isFavouritePlace}
        onToggleFavouritePlace={onToggleFavouritePlace}
      />

      <SearchPanel
        source={source}
        destination={destination}
        onSourceChange={onSourceChange}
        onDestinationChange={onDestinationChange}
        preferences={preferences}
        onPreferencesChange={setPreferences}
        preferredAlgorithm={preferredAlgorithm}
        onAlgorithmChange={setPreferredAlgorithm}
        onOpenComparison={() => setIsCompareOpen(true)}
        routes={routes}
        selectedRouteIndex={selectedRouteIndex}
        onSelectRouteIndex={setSelectedRouteIndex}
        isCalculating={isCalculating}
        onCalculateRoute={handleCalculateRoute}
        pickMode={pickMode}
        onSetPickMode={setPickMode}
        onSaveRoute={handleSaveRoute}
        savedRouteIds={savedRouteIds}
        error={error}
        onClearError={() => setError(null)}
        isFavouritePlace={isFavouritePlace}
        onToggleFavouritePlace={onToggleFavouritePlace}
      />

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
