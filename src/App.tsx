import React, { useState, useEffect, useRef, useCallback } from 'react';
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
import { areLocationsIdentical } from './utils/geoUtils.ts';
import { getDefaultPreferences } from './algorithms/costFunction.ts';
import {
  FavouriteCategory,
  Place,
  RoutePreferences,
  RoutingAlgorithmId,
  SavedRoute,
  TravelMode,
} from './utils/types.ts';
import { BENGALURU_PLACES } from './data/bengaluruPlaces.ts';

function getDefaultSavedPlaces(): Place[] {
  return [
    BENGALURU_PLACES.find(p => p.id === 'vidhana-soudha')!,
    BENGALURU_PLACES.find(p => p.id === 'cubbon-park')!,
    BENGALURU_PLACES.find(p => p.id === 'ub-city')!,
    BENGALURU_PLACES.find(p => p.id === 'mg-road-metro')!,
  ].filter(Boolean);
}

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

function sanitizeCachedSavedRoutes(items: SavedRoute[]): SavedRoute[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter(
      item =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        item.source &&
        typeof item.source.lat === 'number' &&
        typeof item.source.lng === 'number' &&
        item.destination &&
        typeof item.destination.lat === 'number' &&
        typeof item.destination.lng === 'number'
    )
    .map(item => {
      const mode: TravelMode =
        item.preferences?.travelMode &&
        ['driving', 'cycling', 'walking', 'transit'].includes(item.preferences.travelMode)
          ? item.preferences.travelMode
          : 'driving';
      return {
        ...item,
        coordinates: Array.isArray(item.coordinates) ? item.coordinates : [],
        preferences: item.preferences
          ? { ...getDefaultPreferences('balanced', mode), ...item.preferences, travelMode: mode }
          : getDefaultPreferences('balanced', mode),
      };
    });
}

function writeLocalJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

interface BackendSavedRouteRecord {
  id: string;
  user_id: string;
  route_name: string;
  source_name: string;
  source_latitude: number;
  source_longitude: number;
  source_address?: string;
  destination_name: string;
  destination_latitude: number;
  destination_longitude: number;
  destination_address?: string;
  distance_km: number;
  estimated_time: number;
  travel_mode: string;
  algorithm_name: string;
  route_geometry: [number, number][];
  preferences?: Record<string, unknown>;
  traffic_level?: 'low' | 'moderate' | 'heavy';
  cost?: number;
  created_at: string;
}

function mapServerRecordToSavedRoute(rec: BackendSavedRouteRecord): SavedRoute {
  const mode = (['driving', 'cycling', 'walking', 'transit'].includes(rec.travel_mode)
    ? rec.travel_mode
    : 'driving') as TravelMode;
  const algo = (['dijkstra', 'bellman_ford', 'greedy_bfs', 'a_star', 'bfs', 'dfs'].includes(
    rec.algorithm_name
  )
    ? rec.algorithm_name
    : 'a_star') as RoutingAlgorithmId;

  const fallbackPrefs = getDefaultPreferences(
    mode === 'transit' ? 'transit' : mode === 'walking' ? 'walking' : mode === 'cycling' ? 'cycling' : 'balanced',
    mode
  );
  const prefs =
    rec.preferences && typeof rec.preferences === 'object'
      ? ({ ...fallbackPrefs, ...rec.preferences, travelMode: mode } as RoutePreferences)
      : fallbackPrefs;

  return {
    id: rec.id,
    name: rec.route_name,
    source: {
      id: `sr-src-${rec.id}`,
      name: rec.source_name,
      category: 'landmark',
      categoryLabel: 'Saved Origin',
      address: rec.source_address || 'Bengaluru, Karnataka',
      lat: rec.source_latitude,
      lng: rec.source_longitude,
    },
    destination: {
      id: `sr-dst-${rec.id}`,
      name: rec.destination_name,
      category: 'landmark',
      categoryLabel: 'Saved Destination',
      address: rec.destination_address || 'Bengaluru, Karnataka',
      lat: rec.destination_latitude,
      lng: rec.destination_longitude,
    },
    preferences: prefs,
    algorithmId: algo,
    distanceKm: rec.distance_km,
    durationMin: rec.estimated_time,
    cost: rec.cost,
    coordinates: Array.isArray(rec.route_geometry) ? rec.route_geometry : [],
    trafficLevel: rec.traffic_level,
    savedAt: rec.created_at,
  };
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

  // Shared navigation state inside authenticated workspace
  const [source, setSource] = useState<Place | null>(null);
  const [destination, setDestination] = useState<Place | null>(null);
  const [pendingTravelMode, setPendingTravelMode] = useState<TravelMode | undefined>(undefined);
  const [pendingPreferences, setPendingPreferences] = useState<RoutePreferences | null>(null);
  const [pendingRestoreTick, setPendingRestoreTick] = useState(0);
  const [defaultTravelMode, setDefaultTravelMode] = useState<TravelMode>('driving');
  const [defaultAlgorithm, setDefaultAlgorithm] = useState<RoutingAlgorithmId>('a_star');

  const [savedPlaces, setSavedPlaces] = useState<Place[]>(() => getDefaultSavedPlaces());
  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>([]);
  const [recentDestinations, setRecentDestinations] = useState<Place[]>([]);
  const hydratedUserIdRef = useRef<string | null>(null);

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

  // Hydrate per-user saved places, saved routes (/api/saved-routes), and recent destinations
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
    const routesCacheKey = `pathwise_saved_routes_${currentUserId}`;
    const recentsCacheKey = `pathwise_recent_dests_${currentUserId}`;

    async function loadUserData() {
      const cachedRoutes = sanitizeCachedSavedRoutes(
        readLocalJson<SavedRoute[]>(routesCacheKey, [])
      );
      const cachedRecents = readLocalJson<Place[]>(recentsCacheKey, []).filter(
        p => p && typeof p.lat === 'number' && typeof p.lng === 'number' && typeof p.name === 'string'
      );

      try {
        const [userDataRes, routesRes] = await Promise.all([
          authFetch('/api/user/data'),
          authFetch('/api/saved-routes'),
        ]);
        if (!active) return;

        if (userDataRes.ok) {
          const json = await userDataRes.json();
          const data = json?.data || {};
          const places = Array.isArray(data.savedPlaces) ? (data.savedPlaces as Place[]) : [];
          const serverRecents = Array.isArray(data.recentDestinations)
            ? (data.recentDestinations as Place[])
            : [];
          setSavedPlaces(places.length > 0 ? places : getDefaultSavedPlaces());
          setRecentDestinations(serverRecents.length > 0 ? serverRecents : cachedRecents);
        } else {
          setRecentDestinations(cachedRecents);
        }

        if (routesRes.ok) {
          const rJson = await routesRes.json();
          const serverRecords = Array.isArray(rJson?.savedRoutes)
            ? (rJson.savedRoutes as BackendSavedRouteRecord[])
            : [];
          const mapped = serverRecords.map(mapServerRecordToSavedRoute);
          setSavedRoutes(mapped.length > 0 ? mapped : cachedRoutes);
        } else {
          setSavedRoutes(cachedRoutes);
        }
      } catch {
        if (active) {
          setSavedRoutes(cachedRoutes);
          setRecentDestinations(cachedRecents);
        }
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

  // Keep localStorage cache synchronized with savedRoutes
  useEffect(() => {
    if (!user || hydratedUserIdRef.current !== user.id) return;
    writeLocalJson(`pathwise_saved_routes_${user.id}`, savedRoutes);
  }, [user, savedRoutes]);

  // Persist user saved places & recent destinations to backend & localStorage
  useEffect(() => {
    if (!user || hydratedUserIdRef.current !== user.id) return;

    writeLocalJson(`pathwise_recent_dests_${user.id}`, recentDestinations);

    const timer = window.setTimeout(() => {
      authFetch('/api/user/data', {
        method: 'PUT',
        body: JSON.stringify({ savedPlaces, recentDestinations }),
      }).catch(() => {
        // localStorage backup remains intact
      });
    }, 200);

    return () => window.clearTimeout(timer);
  }, [user, savedPlaces, recentDestinations, authFetch]);

  const recordRecentDestination = useCallback((place: Place) => {
    setRecentDestinations(prev => {
      const filtered = prev.filter(p => !areLocationsIdentical(p, place));
      return [place, ...filtered].slice(0, 10);
    });
  }, []);

  const removeRecentDestination = useCallback((place: Place) => {
    setRecentDestinations(prev => prev.filter(p => !areLocationsIdentical(p, place)));
  }, []);

  const clearRecentDestinations = useCallback(() => {
    setRecentDestinations([]);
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

  const handleSaveRoute = useCallback(
    async (newRoute: SavedRoute): Promise<{ ok: boolean; error?: string }> => {
      const normalizedName = newRoute.name.trim().toLowerCase();
      if (!normalizedName || newRoute.name.trim().length < 2) {
        return { ok: false, error: 'Route name must be at least 2 characters.' };
      }

      const existing = savedRoutes.find(r => r.name.trim().toLowerCase() === normalizedName);
      if (existing) {
        return { ok: false, error: `A saved route named "${existing.name}" already exists.` };
      }

      const sameCorridor = savedRoutes.find(
        r =>
          areLocationsIdentical(r.source, newRoute.source) &&
          areLocationsIdentical(r.destination, newRoute.destination) &&
          r.preferences.travelMode === newRoute.preferences.travelMode &&
          (r.algorithmId || 'a_star') === (newRoute.algorithmId || 'a_star')
      );
      if (sameCorridor) {
        return {
          ok: false,
          error: `This exact corridor is already saved as "${sameCorridor.name}".`,
        };
      }

      try {
        const res = await authFetch('/api/saved-routes', {
          method: 'POST',
          body: JSON.stringify({
            id: newRoute.id,
            route_name: newRoute.name.trim(),
            source_name: newRoute.source.name,
            source_latitude: newRoute.source.lat,
            source_longitude: newRoute.source.lng,
            source_address: newRoute.source.address,
            destination_name: newRoute.destination.name,
            destination_latitude: newRoute.destination.lat,
            destination_longitude: newRoute.destination.lng,
            destination_address: newRoute.destination.address,
            distance_km: newRoute.distanceKm,
            estimated_time: newRoute.durationMin,
            travel_mode: newRoute.preferences.travelMode,
            algorithm_name: newRoute.algorithmId || 'a_star',
            route_geometry: newRoute.coordinates || [],
            preferences: newRoute.preferences,
            traffic_level: newRoute.trafficLevel,
            cost: newRoute.cost,
            created_at: newRoute.savedAt,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, error: data.error || 'Unable to save route.' };
        }
        const savedRecord = data.savedRoute
          ? mapServerRecordToSavedRoute(data.savedRoute as BackendSavedRouteRecord)
          : newRoute;
        setSavedRoutes(prev => [savedRecord, ...prev]);
        return { ok: true };
      } catch {
        setSavedRoutes(prev => [newRoute, ...prev]);
        return { ok: true };
      }
    },
    [savedRoutes, authFetch]
  );

  const handleRenameRoute = useCallback(
    async (routeId: string, newName: string): Promise<{ ok: boolean; error?: string }> => {
      const trimmed = newName.trim();
      if (trimmed.length < 2) {
        return { ok: false, error: 'Route name must be at least 2 characters.' };
      }

      const duplicate = savedRoutes.find(
        r => r.id !== routeId && r.name.trim().toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error: `Another saved route named "${duplicate.name}" already exists.`,
        };
      }

      try {
        const res = await authFetch(`/api/saved-routes/${encodeURIComponent(routeId)}`, {
          method: 'PATCH',
          body: JSON.stringify({ route_name: trimmed }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok && res.status !== 404) {
          return { ok: false, error: data.error || 'Unable to rename route.' };
        }
        setSavedRoutes(prev =>
          prev.map(r => (r.id === routeId ? { ...r, name: trimmed } : r))
        );
        return { ok: true };
      } catch {
        setSavedRoutes(prev =>
          prev.map(r => (r.id === routeId ? { ...r, name: trimmed } : r))
        );
        return { ok: true };
      }
    },
    [savedRoutes, authFetch]
  );

  const handleRemoveRoute = useCallback(
    (routeId: string) => {
      setSavedRoutes(prev => prev.filter(r => r.id !== routeId));
      authFetch(`/api/saved-routes/${encodeURIComponent(routeId)}`, {
        method: 'DELETE',
      }).catch(() => {});
    },
    [authFetch]
  );

  const handleRemovePlace = useCallback((placeId: string) => {
    setSavedPlaces(prev => prev.filter(p => p.id !== placeId));
  }, []);

  const handleSelectPage = (page: ActivePage) => {
    navigateTo(pageToRoute(page));
  };

  const handleSelectSavedRoute = useCallback(
    (sr: SavedRoute) => {
      setSource(sr.source);
      setDestination(sr.destination);
      setPendingTravelMode(sr.preferences.travelMode);
      setPendingPreferences(sr.preferences);
      if (sr.algorithmId) {
        setDefaultAlgorithm(sr.algorithmId);
      }
      setPendingRestoreTick(t => t + 1);
      navigateTo('/plan');
    },
    [navigateTo]
  );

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

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none bg-[#07111F] text-[#F8FAFC] flex flex-col">
      <div className="relative flex-1 w-full overflow-hidden">
        <Sidebar
          activePage={activePage}
          onSelectPage={handleSelectPage}
          user={user}
          onGoHome={() => navigateTo('/')}
          onLogout={handleWorkspaceLogout}
        />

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
              onRenameSavedRoute={handleRenameRoute}
              onDeleteSavedRoute={handleRemoveRoute}
              onLoadSavedRoute={handleSelectSavedRoute}
              initialTravelMode={pendingTravelMode || defaultTravelMode}
              initialAlgorithm={defaultAlgorithm}
              initialPreferences={pendingPreferences}
              pendingRestoreTick={pendingRestoreTick}
              onTravelModeSynced={() => {
                setPendingTravelMode(undefined);
                setPendingPreferences(null);
              }}
              favourites={favourites}
              isFavouritePlace={isFavouritePlace}
              onToggleFavouritePlace={p => handleToggleFavouritePlace(p)}
              recentDestinations={recentDestinations}
              onRecordRecentDestination={recordRecentDestination}
              onRemoveRecentDestination={removeRecentDestination}
              onClearRecentDestinations={clearRecentDestinations}
              onOpenArena={() => navigateTo('/compare')}
            />
          )}

          {activePage === 'explore' && (
            <Explore
              onNavigateToPlace={handleNavigateToPlace}
              onSetSource={handleSetSourceAndPlan}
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
              onRenameRoute={handleRenameRoute}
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
      </div>
    </div>
  );
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#07111F] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#0B172A] border border-red-500/35 p-6 shadow-2xl space-y-4">
            <h1 className="text-lg font-bold text-white">PathWise encountered a display error</h1>
            <p className="text-xs text-slate-300 leading-relaxed">{this.state.message}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white cursor-pointer"
              >
                Reload App
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.history.replaceState({}, '', '/');
                  } catch {
                    // ignore
                  }
                  window.location.reload();
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Return to Home
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <RootErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </RootErrorBoundary>
  );
}
