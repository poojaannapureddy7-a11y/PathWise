import { useEffect, useState, useCallback } from 'react';

export type AppRoutePath =
  | '/'
  | '/login'
  | '/register'
  | '/dashboard'
  | '/plan'
  | '/explore'
  | '/favourites'
  | '/compare'
  | '/visualizer'
  | '/saved'
  | '/profile'
  | '/about';

const PATH_CHANGE_EVENT = 'pathwise:navigate';

export function normalizeAppPath(pathname: string): AppRoutePath {
  const clean = pathname.replace(/\/+$/, '') || '/';
  switch (clean) {
    case '/':
    case '/login':
    case '/register':
    case '/dashboard':
    case '/plan':
    case '/explore':
    case '/favourites':
    case '/compare':
    case '/visualizer':
    case '/saved':
    case '/profile':
    case '/about':
      return clean;
    default:
      return '/';
  }
}

export function isProtectedPath(path: AppRoutePath): boolean {
  return (
    path === '/dashboard' ||
    path === '/plan' ||
    path === '/explore' ||
    path === '/favourites' ||
    path === '/compare' ||
    path === '/visualizer' ||
    path === '/saved' ||
    path === '/profile' ||
    path === '/about'
  );
}

export function navigate(to: AppRoutePath, options?: { replace?: boolean }): void {
  if (typeof window === 'undefined') return;
  const current = normalizeAppPath(window.location.pathname);
  if (current === to && !options?.replace) {
    window.dispatchEvent(new CustomEvent(PATH_CHANGE_EVENT));
    return;
  }
  if (options?.replace) {
    window.history.replaceState({}, '', to);
  } else {
    window.history.pushState({}, '', to);
  }
  window.dispatchEvent(new CustomEvent(PATH_CHANGE_EVENT));
}

export function useAppPathname(): {
  pathname: AppRoutePath;
  navigateTo: (to: AppRoutePath, options?: { replace?: boolean }) => void;
} {
  const [pathname, setPathname] = useState<AppRoutePath>(() =>
    typeof window !== 'undefined' ? normalizeAppPath(window.location.pathname) : '/'
  );

  useEffect(() => {
    const sync = () => {
      setPathname(normalizeAppPath(window.location.pathname));
    };
    window.addEventListener('popstate', sync);
    window.addEventListener(PATH_CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(PATH_CHANGE_EVENT, sync);
    };
  }, []);

  const navigateTo = useCallback((to: AppRoutePath, options?: { replace?: boolean }) => {
    navigate(to, options);
  }, []);

  return { pathname, navigateTo };
}
