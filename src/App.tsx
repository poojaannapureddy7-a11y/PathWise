import React, { useState, useEffect, useRef, useCallback } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { Loader2 } from 'lucide-react';
import { Sidebar, ActivePage } from './components/Sidebar.tsx';
import { HomeDashboard } from './pages/HomeDashboard.tsx';
import { Dashboard } from './pages/Dashboard.tsx';
import { Explore } from './pages/Explore.tsx';
import { FavouritePlaces } from './pages/FavouritePlaces.tsx';
import { AlgorithmArena } from './pages/AlgorithmArena.tsx';
import { DSAVisualizer } from './pages/DSAVisualizer.tsx';
import { SavedPlaces } from './pages/SavedPlaces.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { About } from './pages/About.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { useFavourites } from './hooks/useFavourites.ts';
import { AppRoutePath, isProtectedPath, useAppPathname } from './utils/router.ts';
import {
  FavouriteCategory,
  Place,
  RoutingAlgorithmId,
  SavedRoute,
  TravelMode,
} from './utils/types.ts';
import { BENGALURU_PLACES } from './data/bengaluruPlaces.ts';

const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();

function getDefaultSavedPlaces(): Place[] {
  return [
    BENGALURU_PLACES.find(p => p.id === 'vidhana-soudha')!,
    BENGALURU_PLACES.find(p => p.id === 'cubbon-park')!,
    BENGALURU_PLACES.find(p => p.id === 'ub-city')!,
    BENGALURU_PLACES.find(p => p.id === 'mg-road-metro')!,
  ].filter(Boolean);
}

function pageToRoute(page: ActivePage): AppRoutePath {
  switch (page) {
    case 'home':
      return '/dashboard';
    case 'dashboard':
      return '/plan';
    case 'explore':
      return '/explore';
    case 'favourites':
      return '/favourites';
    case 'compare':
      return '/compare';
    case 'visualizer':
      return '/visualizer';
    case 'saved':
      return '/saved';
    case 'profile':
      return '/profile';
    case 'about':
      return '/about';
    default:
      return '/dashboard';
  }
}

function routeToPage(path: AppRoutePath): ActivePage {
  switch (path) {
    case '/plan':
      return 'dashboard';
    case '/explore':
      return 'explore';
    case '/favourites':
      return 'favourites';
    case '/compare':
      return 'compare';
    case '/visualizer':
      return 'visualizer';
    case '/saved':
      return 'saved';
    case '/profile':
      return 'profile';
    case '/about':
      return 'about';
    case '/dashboard':
    default:
      return 'home';
  }
}

function AppContent() {
  const { user, isLoading, logout, authFetch } = useAuth();
  const { pathname, navigateTo } = useAppPathname();
  const {
    favourites,
    isLoading: favouritesLoading,
    error: favouritesError,
    addFavourite,
    updateFavourite,
    removeFavourite,
    findMatchingFavourite,
    togglePlaceFavourite,
  } = useFavourites();

  const [redirectAfterLogin, setRedirectAfterLogin] = useState<AppRoutePath>('/dashboard');
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [mapsAuthFailed, setMapsAuthFailed] = useState(false);

  // Shared navigation state inside authenticated workspace
  const [source, setSource] = useState<Place | null>(null);
  const [destination, setDestination] = useState<Place | null>(null);
  const [pendingTravelMode, setPendingTravelMode] = useState<TravelMode | undefined>(undefined);
  const [defaultTravelMode, setDefaultTravelMode] = useState<TravelMode>('driving');
  const [defaultAlgorithm, setDefaultAlgorithm] = useState<RoutingAlgorithmId>('a_star');

  const [savedPlaces, setSavedPlaces] = useState<Place[]>(() => getDefaultSavedPlaces());
  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>([]);
  const [recentDestinations, setRecentDestinations] = useState<Place[]>([]);
  const hydratedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    const quotaHandler = () => setQuotaExceeded(true);
    const authHandler = () => setMapsAuthFailed(true);
    window.addEventListener('gmp-quota-exceeded', quotaHandler);
    window.addEventListener('gmp-map-auth-error', authHandler);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', quotaHandler);
      window.removeEventListener('gmp-map-auth-error', authHandler);
    };
  }, []);

  // Only attempt to load Google Maps JS SDK when a non-placeholder key exists and auth has not failed
  const useGoogleMaps = Boolean(
    GOOGLE_MAPS_API_KEY &&
      GOOGLE_MAPS_API_KEY.length > 10 &&
      !GOOGLE_MAPS_API_KEY.includes('YOUR_') &&
      !mapsAuthFailed
  );

  // Route protection & post-auth redirect
  useEffect(() => {
    if (isLoading) return;

    if (!user && isProtectedPath(pathname)) {
      setRedirectAfterLogin(pathname);
      setAuthNotice('Please log in to access your PathWise navigation workspace.');
      navigateTo('/login', { replace: true });
      return;
    }

    if (user && (pathname === '/login' || pathname === '/register')) {
      setAuthNotice(null);
      navigateTo(redirectAfterLogin || '/dashboard', { replace: true });
    }
  }, [isLoading, user, pathname, redirectAfterLogin, navigateTo]);

  // Hydrate per-user saved places, routes, and recent destinations when user logs in
  useEffect(() => {
    if (!user) {
      hydratedUserIdRef.current = null;
      setSavedPlaces(getDefaultSavedPlaces());
      setSavedRoutes([]);
      setRecentDestinations([]);
      return;
    }

    let active = true;
    const currentUserId = user.id;

    async function loadUserData() {
      try {
        const res = await authFetch('/api/user/data');
        if (!active) return;
        if (res.ok) {
          const json = await res.json();
          const data = json?.data || {};
          const places = Array.isArray(data.savedPlaces) ? (data.savedPlaces as Place[]) : [];
          const routes = Array.isArray(data.savedRoutes) ? (data.savedRoutes as SavedRoute[]) : [];
          const recents = Array.isArray(data.recentDestinations)
            ? (data.recentDestinations as Place[])
            : [];

          if (places.length === 0 && routes.length === 0) {
            setSavedPlaces(getDefaultSavedPlaces());
            setSavedRoutes([]);
          } else {
            setSavedPlaces(places);
            setSavedRoutes(routes);
          }
          setRecentDestinations(recents);
        }
      } catch {
        // Fallback cleanly to defaults if request fails
      } finally {
        if (active) {
          hydratedUserIdRef.current = currentUserId;
        }
      }
    }

    loadUserData();
    return () => {
      active = false;
    };
  }, [user, authFetch]);

  // Persist user saved places, routes & recent destinations whenever updated after hydration
  useEffect(() => {
    if (!user || hydratedUserIdRef.current !== user.id) return;

    const timer = window.setTimeout(() => {
      authFetch('/api/user/data', {
        method: 'PUT',
        body: JSON.stringify({ savedPlaces, savedRoutes, recentDestinations }),
      }).catch(() => {
        // Silent fallback
      });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [user, savedPlaces, savedRoutes, recentDestinations, authFetch]);

  const recordRecentDestination = useCallback((place: Place) => {
    setRecentDestinations(prev => {
      const filtered = prev.filter(
        p => p.name.toLowerCase() !== place.name.toLowerCase()
      );
      return [place, ...filtered].slice(0, 8);
    });
  }, []);

  const isFavouritePlace = useCallback(
    (place: Place) => Boolean(findMatchingFavourite(place)),
    [findMatchingFavourite]
  );

  const handleToggleFavouritePlace = useCallback(
    (place: Place, category: FavouriteCategory = 'Frequently Visited') => {
      void togglePlaceFavourite(place, category);
    },
    [togglePlaceFavourite]
  );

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

  const handleSelectPage = (page: ActivePage) => {
    navigateTo(pageToRoute(page));
  };

  const handleSelectSavedRoute = (sr: SavedRoute) => {
    setSource(sr.source);
    setDestination(sr.destination);
    setPendingTravelMode(sr.preferences.travelMode);
    navigateTo('/plan');
  };

  const handleNavigateToPlace = (place: Place) => {
    setDestination(place);
    navigateTo('/plan');
  };

  const handleSetSourceAndPlan = (place: Place) => {
    setSource(place);
    navigateTo('/plan');
  };

  const handleLaunchPlan = (opts: {
    source?: Place | null;
    destination?: Place | null;
    travelMode?: TravelMode;
    algorithm?: RoutingAlgorithmId;
  }) => {
    if (opts.source) setSource(opts.source);
    if (opts.destination) setDestination(opts.destination);
    if (opts.travelMode) setPendingTravelMode(opts.travelMode);
    if (opts.algorithm) setDefaultAlgorithm(opts.algorithm);
    navigateTo('/plan');
  };

  const handleWorkspaceLogout = async () => {
    await logout();
    setSource(null);
    setDestination(null);
    setAuthNotice(null);
    navigateTo('/');
  };

  if (
    isLoading &&
    (isProtectedPath(pathname) || pathname === '/login' || pathname === '/register')
  ) {
    return (
      <div className="min-h-screen w-full bg-[#07111F] text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 text-blue-400 animate-spin" />
        <p className="text-sm text-slate-300 font-medium">Verifying your PathWise session...</p>
      </div>
    );
  }

  if (pathname === '/') {
    return (
      <LandingPage
        user={user}
        onNavigate={path => {
          setAuthNotice(null);
          navigateTo(path);
        }}
        onLogout={logout}
      />
    );
  }

  if (pathname === '/login') {
    return (
      <LoginPage
        onNavigate={(path, opts) => {
          if (path !== '/login') setAuthNotice(null);
          navigateTo(path, opts);
        }}
        redirectTo={redirectAfterLogin}
        notice={authNotice}
      />
    );
  }

  if (pathname === '/register') {
    return (
      <RegisterPage
        onNavigate={(path, opts) => {
          setAuthNotice(null);
          navigateTo(path, opts);
        }}
        redirectTo={redirectAfterLogin}
      />
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen w-full bg-[#07111F] text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 text-blue-400 animate-spin" />
        <p className="text-sm text-slate-300 font-medium">Redirecting to PathWise Login...</p>
      </div>
    );
  }

  const activePage = routeToPage(pathname);

  const workspaceMain = (
    <main className="w-full h-full">
      {activePage === 'home' && (
        <HomeDashboard
          user={user}
          favourites={favourites}
          favouritesLoading={favouritesLoading}
          onAddFavourite={addFavourite}
          onUpdateFavourite={updateFavourite}
          onRemoveFavourite={removeFavourite}
          recentDestinations={recentDestinations}
          onSetSource={setSource}
          onSetDestination={setDestination}
          onLaunchPlan={handleLaunchPlan}
          onNavigate={navigateTo}
          isFavouritePlace={isFavouritePlace}
          onToggleFavouritePlace={handleToggleFavouritePlace}
        />
      )}

      {activePage === 'dashboard' && (
        <Dashboard
          source={source}
          destination={destination}
          onSourceChange={setSource}
          onDestinationChange={setDestination}
          savedRoutes={savedRoutes}
          onSaveRoute={handleSaveRoute}
          useGoogleMaps={useGoogleMaps}
          initialTravelMode={pendingTravelMode || defaultTravelMode}
          initialAlgorithm={defaultAlgorithm}
          onTravelModeSynced={() => setPendingTravelMode(undefined)}
          isFavouritePlace={isFavouritePlace}
          onToggleFavouritePlace={p => handleToggleFavouritePlace(p)}
          onRecordRecentDestination={recordRecentDestination}
          onOpenArena={() => navigateTo('/compare')}
        />
      )}

      {activePage === 'explore' && (
        <Explore
          onNavigateToPlace={handleNavigateToPlace}
          onSetSource={handleSetSourceAndPlan}
          useGoogleMaps={useGoogleMaps}
          isFavouritePlace={isFavouritePlace}
          onToggleFavouritePlace={p => handleToggleFavouritePlace(p)}
        />
      )}

      {activePage === 'favourites' && (
        <FavouritePlaces
          favourites={favourites}
          isLoading={favouritesLoading}
          error={favouritesError}
          onAddFavourite={addFavourite}
          onUpdateFavourite={updateFavourite}
          onRemoveFavourite={removeFavourite}
          onNavigatePlace={handleNavigateToPlace}
          onSetStart={handleSetSourceAndPlan}
          onSetDest={handleNavigateToPlace}
        />
      )}

      {activePage === 'compare' && (
        <AlgorithmArena
          initialSource={source}
          initialDestination={destination}
          onApplyToPlanner={opts =>
            handleLaunchPlan({
              source: opts.source,
              destination: opts.destination,
              algorithm: opts.algorithm,
              travelMode: opts.travelMode,
            })
          }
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
          onSelectPlaceAsSource={handleSetSourceAndPlan}
          onSelectPlaceAsDest={handleNavigateToPlace}
          isFavouritePlace={isFavouritePlace}
          onToggleFavouritePlace={p => handleToggleFavouritePlace(p)}
        />
      )}

      {activePage === 'profile' && (
        <ProfilePage
          user={user}
          favouritesCount={favourites.length}
          savedRoutesCount={savedRoutes.length}
          recentDestinationsCount={recentDestinations.length}
          defaultTravelMode={defaultTravelMode}
          defaultAlgorithm={defaultAlgorithm}
          onChangeDefaultTravelMode={setDefaultTravelMode}
          onChangeDefaultAlgorithm={setDefaultAlgorithm}
          onNavigate={navigateTo}
          onLogout={handleWorkspaceLogout}
        />
      )}

      {activePage === 'about' && <About />}
    </main>
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none bg-[#07111F] text-[#F8FAFC] flex flex-col">
      {quotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 bg-amber-950/90 border-b border-amber-500/40 px-4 py-2 text-xs text-amber-200 flex items-center justify-between gap-4"
        >
          <span>
            Unable to load Google Maps tiles or live route data. Please check your network, API key configuration, or API quota.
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
        <Sidebar
          activePage={activePage}
          onSelectPage={handleSelectPage}
          user={user}
          onGoHome={() => navigateTo('/')}
          onLogout={handleWorkspaceLogout}
        />

        {useGoogleMaps ? (
          <APIProvider
            apiKey={GOOGLE_MAPS_API_KEY}
            libraries={['marker', 'routes']}
            region="IN"
            language="en"
          >
            {workspaceMain}
          </APIProvider>
        ) : (
          workspaceMain
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
