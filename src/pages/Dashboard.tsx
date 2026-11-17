import React, { useState, useEffect, useMemo } from 'react';
import {
  AlgorithmComparisonReport,
  Place,
  RoutePreferences,
  RouteResult,
  RoutingAlgorithmId,
  SavedRoute,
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
}

export const Dashboard: React.FC<DashboardProps> = ({
  source,
  destination,
  onSourceChange,
  onDestinationChange,
  savedRoutes,
  onSaveRoute,
}) => {
  const [preferences, setPreferences] = useState<RoutePreferences>(
    getDefaultPreferences('balanced', 'driving')
  );
  const [preferredAlgorithm, setPreferredAlgorithm] = useState<RoutingAlgorithmId>('astar');
  const [routes, setRoutes] = useState<RouteResult[]>([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [isCalculating, setIsCalculating] = useState(false);
  const [pickMode, setPickMode] = useState<'none' | 'source' | 'destination'>('none');
  const [error, setError] = useState<string | null>(null);

  const [showTraffic, setShowTraffic] = useState(true);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [compareAlgoA, setCompareAlgoA] = useState<RoutingAlgorithmId>('astar');
  const [compareAlgoB, setCompareAlgoB] = useState<RoutingAlgorithmId>('dijkstra');

  useEffect(() => {
    if (!source && !destination) {
      const defaultSrc =
        BENGALURU_PLACES.find(p => p.id === 'vidhana-soudha') || BENGALURU_PLACES[0];
      const defaultDest =
        BENGALURU_PLACES.find(p => p.id === 'ub-city') || BENGALURU_PLACES[1];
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

  const handleCalculateRoute = () => {
    if (!source || !destination) {
      setError('Please choose both start location and destination.');
      return;
    }

    setIsCalculating(true);
    setError(null);

    setTimeout(() => {
      try {
        const computed = calculateRoutes(source, destination, preferences, preferredAlgorithm);
        if (computed.length === 0) {
          setError(
            'No valid road route found between the selected locations. Try selecting nearby major roads.'
          );
          setRoutes([]);
        } else {
          setRoutes(computed);
          setSelectedRouteIndex(0);
        }
      } catch (err: any) {
        console.error('Routing calculation error:', err);
        setError(
          err.message || 'Route calculation failed. Please try a different location in Bengaluru.'
        );
      } finally {
        setIsCalculating(false);
      }
    }, 60);
  };

  useEffect(() => {
    if (source && destination && routes.length > 0) {
      handleCalculateRoute();
    }
  }, [preferences, preferredAlgorithm]);

  const handleToggleTraffic = () => {
    const next = !showTraffic;
    setShowTraffic(next);
    setPreferences(prev => ({ ...prev, trafficAware: next }));
  };

  const comparisonReport: AlgorithmComparisonReport | null = useMemo(() => {
    if (!isCompareOpen || !source || !destination) return null;
    try {
      return compareAlgorithmsForRoute(
        source,
        destination,
        preferences,
        compareAlgoA,
        compareAlgoB
      );
    } catch {
      return null;
    }
  }, [isCompareOpen, source, destination, preferences, compareAlgoA, compareAlgoB]);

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
      {/* Google Maps Platform View with Live Bengaluru Traffic */}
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
      />

      {/* Floating Route Search & Results Panel */}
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
      />

      {/* Algorithm Time Complexity & Performance Comparison Modal */}
      <AlgorithmComparisonModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        source={source}
        destination={destination}
        algoA={compareAlgoA}
        algoB={compareAlgoB}
        onChangeAlgoA={setCompareAlgoA}
        onChangeAlgoB={setCompareAlgoB}
        report={comparisonReport}
        onApplyWinner={winnerId => setPreferredAlgorithm(winnerId)}
      />
    </div>
  );
};
