import React, { useState, useEffect } from 'react';
import { Sidebar, ActivePage } from './components/Sidebar.tsx';
import { Dashboard } from './pages/Dashboard.tsx';
import { Explore } from './pages/Explore.tsx';
import { DSAVisualizer } from './pages/DSAVisualizer.tsx';
import { SavedPlaces } from './pages/SavedPlaces.tsx';
import { About } from './pages/About.tsx';
import { Place, SavedRoute } from './utils/types.ts';
import { BENGALURU_PLACES } from './data/bengaluruPlaces.ts';

const LOCAL_STORAGE_PLACES_KEY = 'pathwise_saved_places_v1';
const LOCAL_STORAGE_ROUTES_KEY = 'pathwise_saved_routes_v1';

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');

  // Shared navigation state
  const [source, setSource] = useState<Place | null>(null);
  const [destination, setDestination] = useState<Place | null>(null);

  // Saved Places & Routes in LocalStorage
  const [savedPlaces, setSavedPlaces] = useState<Place[]>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_PLACES_KEY);
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
    // Default initial favorites
    return [
      BENGALURU_PLACES.find(p => p.id === 'vidhana-soudha')!,
      BENGALURU_PLACES.find(p => p.id === 'cubbon-park')!,
      BENGALURU_PLACES.find(p => p.id === 'ub-city')!,
      BENGALURU_PLACES.find(p => p.id === 'mg-road-metro')!,
    ].filter(Boolean);
  });

  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_ROUTES_KEY);
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
    return [];
  });

  // Sync to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_PLACES_KEY, JSON.stringify(savedPlaces));
    } catch (e) {
      console.warn('Failed to save places to LocalStorage:', e);
    }
  }, [savedPlaces]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_ROUTES_KEY, JSON.stringify(savedRoutes));
    } catch (e) {
      console.warn('Failed to save routes to LocalStorage:', e);
    }
  }, [savedRoutes]);

  const handleSaveRoute = (newRoute: SavedRoute) => {
    setSavedRoutes(prev => {
      const exists = prev.some(r => r.name === newRoute.name);
      if (exists) return prev;
      return [newRoute, ...prev];
    });
  };

  const handleRemoveRoute = (routeId: string) => {
    setSavedRoutes(prev => prev.filter(r => r.id !== routeId));
  };

  const handleRemovePlace = (placeId: string) => {
    setSavedPlaces(prev => prev.filter(p => p.id !== placeId));
  };

  const handleSelectSavedRoute = (sr: SavedRoute) => {
    setSource(sr.source);
    setDestination(sr.destination);
    setActivePage('dashboard');
  };

  const handleNavigateFromExplore = (place: Place) => {
    setDestination(place);
    setActivePage('dashboard');
  };

  const handleSetSourceFromExplore = (place: Place) => {
    setSource(place);
    setActivePage('dashboard');
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#07111F] text-[#F8FAFC]">
      {/* Floating Slim Navigation Sidebar */}
      <Sidebar activePage={activePage} onSelectPage={setActivePage} />

      {/* Main Content Area */}
      <main className="w-full h-full">
        {activePage === 'dashboard' && (
          <Dashboard
            source={source}
            destination={destination}
            onSourceChange={setSource}
            onDestinationChange={setDestination}
            savedRoutes={savedRoutes}
            onSaveRoute={handleSaveRoute}
          />
        )}

        {activePage === 'explore' && (
          <Explore
            onNavigateToPlace={handleNavigateFromExplore}
            onSetSource={handleSetSourceFromExplore}
          />
        )}

        {activePage === 'visualizer' && <DSAVisualizer />}

        {activePage === 'saved' && (
          <SavedPlaces
            savedPlaces={savedPlaces}
            savedRoutes={savedRoutes}
            onRemovePlace={handleRemovePlace}
            onRemoveRoute={handleRemoveRoute}
            onSelectRoute={handleSelectSavedRoute}
            onSelectPlaceAsSource={(p) => {
              setSource(p);
              setActivePage('dashboard');
            }}
            onSelectPlaceAsDest={(p) => {
              setDestination(p);
              setActivePage('dashboard');
            }}
          />
        )}

        {activePage === 'about' && <About />}
      </main>
    </div>
  );
}
