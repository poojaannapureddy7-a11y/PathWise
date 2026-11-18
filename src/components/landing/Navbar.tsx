import React, { useState, useRef, useEffect } from 'react';
import { Menu, X, ChevronDown, LayoutDashboard, LogOut, User as UserIcon } from 'lucide-react';
import { PathWiseLogo } from './PathWiseLogo.tsx';
import type { AuthUser } from '../../context/AuthContext.tsx';
import type { AppRoutePath } from '../../utils/router.ts';

interface NavbarProps {
  user: AuthUser | null;
  onNavigate: (path: AppRoutePath) => void;
  onLogout: () => Promise<void>;
}

const NAV_LINKS = [
  { label: 'Home', targetId: 'home' },
  { label: 'About Us', targetId: 'about' },
  { label: 'Features', targetId: 'features' },
  { label: 'How It Works', targetId: 'how-it-works' },
  { label: 'Reviews', targetId: 'reviews' },
];

export const Navbar: React.FC<NavbarProps> = ({ user, onNavigate, onLogout }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const scrollToSection = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLogoutClick = async () => {
    setProfileOpen(false);
    setMobileOpen(false);
    await onLogout();
    onNavigate('/');
  };

  const initials = user?.fullName
    ? user.fullName
        .split(/\s+/)
        .slice(0, 2)
        .map(p => p[0]?.toUpperCase() || '')
        .join('')
    : 'PW';

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-[#07111F]/90 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand */}
        <PathWiseLogo onClick={() => scrollToSection('home')} />

        {/* Zone 2: Navigation links (Desktop) */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_LINKS.map(link => (
            <button
              key={link.targetId}
              type="button"
              onClick={() => scrollToSection(link.targetId)}
              className="text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer hover:underline underline-offset-4 decoration-blue-400/70"
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Auth / Dashboard Actions (Desktop) */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {user ? (
            <div className="flex items-center gap-3" ref={profileRef}>
              <button
                type="button"
                onClick={() => onNavigate('/dashboard')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen(prev => !prev)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-sm text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-expanded={profileOpen}
                  aria-haspopup="menu"
                >
                  <span className="w-6 h-6 rounded-full bg-blue-600/30 border border-blue-400/40 text-blue-200 text-xs font-bold flex items-center justify-center">
                    {initials}
                  </span>
                  <span className="max-w-[120px] truncate font-medium">{user.fullName}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {profileOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-xl bg-[#0B172A] border border-white/15 shadow-2xl p-2 text-sm z-50"
                  >
                    <div className="px-3 py-2 border-b border-white/10 mb-1">
                      <div className="font-semibold text-white truncate flex items-center gap-1.5">
                        <UserIcon className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        <span className="truncate">{user.fullName}</span>
                      </div>
                      <div className="text-xs text-slate-400 truncate mt-0.5">{user.email}</div>
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        onNavigate('/dashboard');
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-slate-200 hover:bg-white/5 flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <LayoutDashboard className="w-4 h-4 text-blue-400" />
                      <span>Open Navigation Dashboard</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogoutClick}
                      className="w-full text-left px-3 py-2 rounded-lg text-red-300 hover:bg-red-500/10 flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-200 hover:text-white hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/register')}
                className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm shadow-blue-600/30"
              >
                Get Started
              </button>
            </>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen(prev => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="lg:hidden p-2.5 rounded-lg text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#0B172A] border-t border-white/10 px-4 py-4 space-y-2 shadow-2xl">
          {NAV_LINKS.map(link => (
            <button
              key={link.targetId}
              type="button"
              onClick={() => scrollToSection(link.targetId)}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              {link.label}
            </button>
          ))}

          <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
            {user ? (
              <>
                <div className="px-3 py-1.5 text-xs text-slate-400">
                  Signed in as <span className="text-white font-semibold">{user.fullName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate('/dashboard');
                  }}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Go to Dashboard</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogoutClick}
                  className="w-full py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-red-300 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate('/login');
                  }}
                  className="w-full py-2.5 px-4 rounded-lg border border-white/15 text-slate-100 hover:bg-white/5 text-sm font-semibold cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate('/register');
                  }}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
