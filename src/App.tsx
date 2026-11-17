import React, { useState, useEffect } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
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
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  // Shared navigation state
  const [source, setSource] = useState<Place | null>(null);
  const [destination, setDestination] = useState<Place | null>(null);

  useEffect(() => {
    const handler = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  // Saved Places & Routes in LocalStorage
  const [savedPlaces, setSavedPlaces] = useState<Place[]>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_PLACES_KEY);
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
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
    <div className="relative w-screen h-screen overflow-hidden bg-[#07111F] text-[#F8FAFC] flex flex-col">
      {quotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 bg-amber-950/90 border-b border-amber-500/40 px-4 py-2 text-xs text-amber-200 flex items-center justify-between gap-4"
        >
          <span>
            Map quota limit reached for the free demo key. Switch to a custom Google Cloud key to resume full map rendering.{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-300"
            >
              Learn more
            </a>
          </span>
          <button
            onClick={() => setQuotaExceeded(false)}
            className="text-amber-300 hover:text-white font-semibold shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="relative flex-1 w-full overflow-hidden">
        <Sidebar activePage={activePage} onSelectPage={setActivePage} />

        <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={['marker', 'routes']} region="IN" language="en">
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
                onSelectPlaceAsSource={p => {
                  setSource(p);
                  setActivePage('dashboard');
                }}
                onSelectPlaceAsDest={p => {
                  setDestination(p);
                  setActivePage('dashboard');
                }}
              />
            )}

            {activePage === 'about' && <About />}
          </main>
        </APIProvider>
      </div>
    </div>
  );
}
