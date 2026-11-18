import React, { useState, useEffect, useRef } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { Loader2 } from 'lucide-react';
import { Sidebar, ActivePage } from './components/Sidebar.tsx';
import { Dashboard } from './pages/Dashboard.tsx';
import { Explore } from './pages/Explore.tsx';
import { DSAVisualizer } from './pages/DSAVisualizer.tsx';
import { SavedPlaces } from './pages/SavedPlaces.tsx';
import { About } from './pages/About.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { AppRoutePath, isProtectedPath, useAppPathname } from './utils/router.ts';
import { Place, SavedRoute } from './utils/types.ts';
import { BENGALURU_PLACES } from './data/bengaluruPlaces.ts';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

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
    case 'explore':
      return '/explore';
    case 'visualizer':
      return '/visualizer';
    case 'saved':
      return '/saved';
    case 'about':
      return '/about';
    case 'dashboard':
    default:
      return '/dashboard';
  }
}

function routeToPage(path: AppRoutePath): ActivePage {
  switch (path) {
    case '/explore':
      return 'explore';
    case '/visualizer':
      return 'visualizer';
    case '/saved':
      return 'saved';
    case '/about':
      return 'about';
    case '/dashboard':
    default:
      return 'dashboard';
  }
}

function AppContent() {
  const { user, isLoading, logout, authFetch } = useAuth();
  const { pathname, navigateTo } = useAppPathname();

  const [redirectAfterLogin, setRedirectAfterLogin] = useState<AppRoutePath>('/dashboard');
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  // Shared navigation state inside authenticated workspace
  const [source, setSource] = useState<Place | null>(null);
  const [destination, setDestination] = useState<Place | null>(null);

  const [savedPlaces, setSavedPlaces] = useState<Place[]>(() => getDefaultSavedPlaces());
  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>([]);
  const hydratedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    const handler = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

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

  // Hydrate per-user saved places & routes when user logs in
  useEffect(() => {
    if (!user) {
      hydratedUserIdRef.current = null;
      setSavedPlaces(getDefaultSavedPlaces());
      setSavedRoutes([]);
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

          if (places.length === 0 && routes.length === 0) {
            setSavedPlaces(getDefaultSavedPlaces());
            setSavedRoutes([]);
          } else {
            setSavedPlaces(places);
            setSavedRoutes(routes);
          }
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

  // Persist user saved places & routes whenever updated after hydration
  useEffect(() => {
    if (!user || hydratedUserIdRef.current !== user.id) return;

    const timer = window.setTimeout(() => {
      authFetch('/api/user/data', {
        method: 'PUT',
        body: JSON.stringify({ savedPlaces, savedRoutes }),
      }).catch(() => {
        // Silent fallback
      });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [user, savedPlaces, savedRoutes, authFetch]);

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
    navigateTo('/dashboard');
  };

  const handleNavigateFromExplore = (place: Place) => {
    setDestination(place);
    navigateTo('/dashboard');
  };

  const handleSetSourceFromExplore = (place: Place) => {
    setSource(place);
    navigateTo('/dashboard');
  };

  const handleWorkspaceLogout = async () => {
    await logout();
    setSource(null);
    setDestination(null);
    setAuthNotice(null);
    navigateTo('/');
  };

  // Show loading state while checking auth on protected or auth routes
  if (isLoading && (isProtectedPath(pathname) || pathname === '/login' || pathname === '/register')) {
    return (
      <div className="min-h-screen w-full bg-[#07111F] text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 text-blue-400 animate-spin" />
        <p className="text-sm text-slate-300 font-medium">Verifying your PathWise session...</p>
      </div>
    );
  }

  // Public Landing Page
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

  // Authentication Routes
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

  // Protected Workspace Guard Fallback while redirect effect fires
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
        <Sidebar
          activePage={activePage}
          onSelectPage={handleSelectPage}
          user={user}
          onGoHome={() => navigateTo('/')}
          onLogout={handleWorkspaceLogout}
        />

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
                  navigateTo('/dashboard');
                }}
                onSelectPlaceAsDest={p => {
                  setDestination(p);
                  navigateTo('/dashboard');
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

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
