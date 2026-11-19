import React from 'react';
import {
  Navigation2,
  Compass,
  Bookmark,
  GitGraph,
  Info,
  Home,
  LogOut,
  Heart,
  BarChart3,
  LayoutDashboard,
  UserCog,
} from 'lucide-react';
import type { AuthUser } from '../context/AuthContext.tsx';

export type ActivePage =
  | 'home'
  | 'dashboard'
  | 'explore'
  | 'favourites'
  | 'compare'
  | 'visualizer'
  | 'saved'
  | 'profile'
  | 'about';

interface SidebarProps {
  activePage: ActivePage;
  onSelectPage: (page: ActivePage) => void;
  user?: AuthUser | null;
  onGoHome?: () => void;
  onLogout?: () => Promise<void> | void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onSelectPage,
  user,
  onGoHome,
  onLogout,
}) => {
  const navItems: { id: ActivePage; label: string; icon: React.ReactNode; tooltip: string }[] = [
    {
      id: 'home',
      label: 'Home Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
      tooltip: 'Home Dashboard, Favourites & Quick Search',
    },
    {
      id: 'dashboard',
      label: 'Plan Your Route',
      icon: <Navigation2 className="w-4 h-4" />,
      tooltip: 'Plan Route & Multi-Criteria Navigation',
    },
    {
      id: 'explore',
      label: 'Explore',
      icon: <Compass className="w-4 h-4" />,
      tooltip: 'Explore Bengaluru Landmarks & Places',
    },
    {
      id: 'favourites',
      label: 'Favourite Places',
      icon: <Heart className="w-4 h-4" />,
      tooltip: 'Personal Private Saved Locations',
    },
    {
      id: 'compare',
      label: 'Algorithm Arena',
      icon: <BarChart3 className="w-4 h-4" />,
      tooltip: 'Compare All 5 Algorithms & Complexity',
    },
    {
      id: 'visualizer',
      label: 'DSA Visualizer',
      icon: <GitGraph className="w-4 h-4" />,
      tooltip: 'Step-by-Step Interactive Trace (5 Algorithms)',
    },
    {
      id: 'saved',
      label: 'Route History',
      icon: <Bookmark className="w-4 h-4" />,
      tooltip: 'Saved Routes & Corridors',
    },
    {
      id: 'profile',
      label: 'Profile & Settings',
      icon: <UserCog className="w-4 h-4" />,
      tooltip: 'Account Info & Preferences',
    },
    {
      id: 'about',
      label: 'About',
      icon: <Info className="w-4 h-4" />,
      tooltip: 'Architecture, Cost Model & Documentation',
    },
  ];

  const initials = user?.fullName
    ? user.fullName
        .split(/\s+/)
        .slice(0, 2)
        .map(p => p[0]?.toUpperCase() || '')
        .join('')
    : 'PW';

  return (
    <aside className="fixed left-3 top-3 bottom-3 z-30 w-12 glass-panel rounded-2xl flex flex-col items-center justify-between py-3 shadow-2xl pointer-events-auto">
      {/* Brand Logo */}
      <div
        className="flex flex-col items-center gap-1 group relative cursor-pointer"
        onClick={() => onSelectPage('home')}
      >
        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 via-cyan-500 to-blue-400 flex items-center justify-center text-white shadow-lg shadow-cyan-500/30 group-hover:scale-105 transition-transform">
          <Navigation2 className="w-4 h-4 fill-white" />
        </div>
        <div className="absolute left-14 top-1 px-2.5 py-1 bg-slate-900 border border-cyan-400/30 text-white rounded-md text-xs font-bold tracking-tight shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
          PathWise Dashboard
        </div>
      </div>

      {/* Main Nav Items */}
      <nav className="flex flex-col items-center gap-1.5">
        {navItems.map(item => {
          const isActive = activePage === item.id;
          return (
            <div key={item.id} className="relative group">
              <button
                type="button"
                onClick={() => onSelectPage(item.id)}
                aria-label={item.label}
                className={`p-2 rounded-xl transition-all duration-200 relative flex items-center justify-center cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30 ring-1 ring-cyan-400/50'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {item.icon}
                {isActive && (
                  <span className="absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-4 bg-cyan-400 rounded-r-full shadow-sm shadow-cyan-400" />
                )}
              </button>

              {/* Floating Tooltip */}
              <div className="absolute left-14 top-1/2 -translate-y-1/2 px-2.5 py-1.5 bg-slate-900/95 border border-white/10 text-slate-100 rounded-lg text-xs font-medium shadow-2xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
                <div className="font-semibold">{item.label}</div>
                <div className="text-[10px] text-slate-400">{item.tooltip}</div>
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom User & Landing / Logout Controls */}
      <div className="flex flex-col items-center gap-2">
        {onGoHome && (
          <div className="relative group">
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Back to Landing Page"
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" />
            </button>
            <div className="absolute left-14 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-slate-900 border border-white/10 text-slate-100 rounded-md text-xs font-medium shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
              Public Landing Page
            </div>
          </div>
        )}

        {user && (
          <div className="relative group">
            <button
              type="button"
              onClick={() => onSelectPage('profile')}
              className="w-7 h-7 rounded-full bg-blue-600/30 border border-blue-400/40 text-blue-200 text-[11px] font-bold flex items-center justify-center"
            >
              {initials}
            </button>
            <div className="absolute left-14 bottom-0 px-2.5 py-1.5 bg-slate-900 border border-white/10 text-slate-100 rounded-lg text-xs shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
              <div className="font-semibold">{user.fullName}</div>
              <div className="text-[10px] text-slate-400">{user.email}</div>
            </div>
          </div>
        )}

        {onLogout && (
          <div className="relative group">
            <button
              type="button"
              onClick={onLogout}
              aria-label="Logout"
              className="p-1.5 rounded-xl text-slate-400 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <div className="absolute left-14 bottom-0 px-2.5 py-1 bg-slate-900 border border-red-500/30 text-red-200 rounded-md text-xs font-medium shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
              Logout
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
