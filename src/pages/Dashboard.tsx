import React, { useState, useEffect } from 'react';
import { Place, RoutePreferences, RouteResult, SavedRoute } from '../utils/types.ts';
import { BENGALURU_PLACES } from '../data/bengaluruPlaces.ts';
import { getDefaultPreferences } from '../algorithms/costFunction.ts';
import { calculateRoutes } from '../services/roadNetworkService.ts';
import { MapView } from '../components/MapView.tsx';
import { SearchPanel } from '../components/SearchPanel.tsx';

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
  const [preferredAlgorithm, setPreferredAlgorithm] = useState<'A*' | 'Dijkstra'>('A*');
  const [routes, setRoutes] = useState<RouteResult[]>([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [isCalculating, setIsCalculating] = useState(false);
  const [pickMode, setPickMode] = useState<'none' | 'source' | 'destination'>('none');
  const [error, setError] = useState<string | null>(null);

  // Initialize with a default route if none exists
  useEffect(() => {
    if (!source && !destination) {
      const defaultSrc = BENGALURU_PLACES.find(p => p.id === 'vidhana-soudha') || BENGALURU_PLACES[0];
      const defaultDest = BENGALURU_PLACES.find(p => p.id === 'ub-city') || BENGALURU_PLACES[1];
      onSourceChange(defaultSrc);
      onDestinationChange(defaultDest);

      // Trigger initial route
      try {
        const computed = calculateRoutes(defaultSrc, defaultDest, preferences, preferredAlgorithm);
        setRoutes(computed);
        setSelectedRouteIndex(0);
      } catch (err) {
        console.warn('Initial route calculation notice:', err);
      }
    }
  }, []);

  // Recalculate route whenever source, destination, preferences, or algorithm change
  const handleCalculateRoute = () => {
    if (!source || !destination) {
      setError('Please choose both start location and destination.');
      return;
    }

    setIsCalculating(true);
    setError(null);

    // Run in requestAnimationFrame to allow UI loader to render smoothly
    setTimeout(() => {
      try {
        const computed = calculateRoutes(source, destination, preferences, preferredAlgorithm);
        if (computed.length === 0) {
          setError('No valid road route found between the selected locations. Try selecting nearby major roads.');
          setRoutes([]);
        } else {
          setRoutes(computed);
          setSelectedRouteIndex(0);
        }
      } catch (err: any) {
        console.error('Routing calculation error:', err);
        setError(err.message || 'Route calculation failed. Please try a different location in Bengaluru.');
      } finally {
        setIsCalculating(false);
      }
    }, 60);
  };

  // Automatically recalculate when preferences or algorithm change if both endpoints are set
  useEffect(() => {
    if (source && destination && routes.length > 0) {
      handleCalculateRoute();
    }
  }, [preferences, preferredAlgorithm]);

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
      {/* 3D Map View */}
      <MapView
        source={source}
        destination={destination}
        onSourceChange={onSourceChange}
        onDestinationChange={onDestinationChange}
        routes={routes}
        selectedRouteIndex={selectedRouteIndex}
        pickMode={pickMode}
        onSetPickMode={setPickMode}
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
    </div>
  );
};
