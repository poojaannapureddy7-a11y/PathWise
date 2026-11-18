import React, { useState } from 'react';
import { ArrowRight, ChevronDown, Clock, Navigation, ShieldCheck, Route } from 'lucide-react';
import type { AppRoutePath } from '../../utils/router.ts';

interface HeroSectionProps {
  isAuthenticated: boolean;
  onNavigate: (path: AppRoutePath) => void;
}

interface DemoRouteOption {
  id: 'fastest' | 'shortest' | 'less_traffic';
  label: string;
  corridor: string;
  duration: string;
  distance: string;
  tag: string;
  strokeColor: string;
  pathD: string;
  note: string;
}

const DEMO_ROUTES: DemoRouteOption[] = [
  {
    id: 'fastest',
    label: 'Fastest Corridor',
    corridor: 'Elevated Express Link via Hosur Rd',
    duration: '26 min',
    distance: '17.4 km',
    tag: 'Fastest',
    strokeColor: '#3B82F6',
    pathD: 'M 72 132 C 138 148, 195 208, 266 250 C 318 282, 362 316, 412 346',
    note: 'Minimizes travel duration using arterial expressways',
  },
  {
    id: 'less_traffic',
    label: 'Less Traffic Route',
    corridor: 'Cubbon Perimeter → Koramangala Bypass',
    duration: '29 min',
    distance: '18.2 km',
    tag: 'Less Traffic',
    strokeColor: '#10B981',
    pathD: 'M 72 132 C 150 112, 238 146, 294 214 C 344 274, 378 308, 412 346',
    note: 'Avoids congested Silk Board surface bottlenecks',
  },
  {
    id: 'shortest',
    label: 'Shortest Distance',
    corridor: 'Lalbagh → Dairy Circle Direct Link',
    duration: '34 min',
    distance: '14.6 km',
    tag: 'Shortest',
    strokeColor: '#94A3B8',
    pathD: 'M 72 132 C 96 206, 152 272, 240 302 C 308 326, 364 338, 412 346',
    note: 'Minimizes total road distance across central links',
  },
];

export const HeroSection: React.FC<HeroSectionProps> = ({ isAuthenticated, onNavigate }) => {
  const [selectedRouteId, setSelectedRouteId] = useState<DemoRouteOption['id']>('less_traffic');

  const activeRoute = DEMO_ROUTES.find(r => r.id === selectedRouteId) || DEMO_ROUTES[1];

  const handleDiscoverClick = () => {
    const target = document.getElementById('how-it-works');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="home"
      className="relative pt-28 pb-20 lg:pt-36 lg:pb-28 bg-[#07111F] text-white overflow-hidden"
    >
      {/* Subtle ambient navy/blue radial gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-[520px] h-[520px] rounded-full bg-blue-600/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 right-0 w-[460px] h-[460px] rounded-full bg-emerald-500/10 blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        {/* Left Copy Column */}
        <div className="lg:col-span-6 space-y-6 animate-fade-up">
          <p className="text-sm font-semibold text-blue-400 tracking-wide">
            Your Journey. Your Preferences. Your Path.
          </p>

          <h1 className="text-[clamp(2.25rem,4.2vw,3.75rem)] font-extrabold tracking-tight leading-[1.08] text-white text-balance">
            Navigate Bengaluru Your Way.
          </h1>

          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
            Every journey is different. Why should every route be the same? PathWise helps you
            discover routes across Bengaluru based on your personal preferences, travel priorities,
            and real-world road conditions.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold shadow-lg shadow-blue-600/30 transition-all hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
            >
              <span>Start Exploring</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleDiscoverClick}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-100 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Discover How It Works</span>
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Route className="w-3.5 h-3.5 text-blue-400" />
              Multi-criteria graph routing
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Dijkstra, Bellman-Ford &amp; Greedy BFS
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span>Bengaluru Urban Network</span>
          </div>
        </div>

        {/* Right Column: Interactive Bengaluru Map Illustration */}
        <div className="lg:col-span-6">
          <div className="relative rounded-2xl bg-[#0B172A] border border-white/10 shadow-2xl overflow-hidden p-4 sm:p-5">
            {/* Map Header */}
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/10">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  Vidhana Soudha to Electronic City
                </div>
                <div className="text-xs text-slate-400 truncate">
                  Illustrative Bengaluru corridor comparison
                </div>
              </div>
              <span className="text-xs font-mono text-emerald-400 whitespace-nowrap shrink-0">
                3 routes computed
              </span>
            </div>

            {/* Interactive Vector Map Surface */}
            <div className="relative mt-3 rounded-xl bg-[#07111F] border border-white/10 overflow-hidden">
              <svg
                viewBox="0 0 480 400"
                className="w-full h-auto block"
                role="img"
                aria-label="Interactive illustration of Bengaluru road network with alternative preference routes"
              >
                {/* Subtle Grid & Urban Road Network */}
                <g stroke="#1E293B" strokeWidth="1" opacity="0.75">
                  <line x1="0" y1="80" x2="480" y2="80" />
                  <line x1="0" y1="160" x2="480" y2="160" />
                  <line x1="0" y1="240" x2="480" y2="240" />
                  <line x1="0" y1="320" x2="480" y2="320" />
                  <line x1="96" y1="0" x2="96" y2="400" />
                  <line x1="192" y1="0" x2="192" y2="400" />
                  <line x1="288" y1="0" x2="288" y2="400" />
                  <line x1="384" y1="0" x2="384" y2="400" />
                </g>

                {/* Bengaluru Arterial Road Mesh */}
                <g fill="none" stroke="#1E3A5F" strokeWidth="2.5" strokeLinecap="round" opacity="0.65">
                  <path d="M 30 95 Q 160 72 310 112 T 455 102" />
                  <path d="M 45 205 Q 175 182 290 218 T 448 258" />
                  <path d="M 110 35 Q 135 160 120 365" />
                  <path d="M 245 30 Q 258 190 278 370" />
                  <path d="M 358 45 Q 348 200 398 375" />
                  <path d="M 55 310 Q 190 345 340 290" />
                </g>

                {/* Green Park Footprint (Cubbon / Lalbagh) */}
                <ellipse cx="145" cy="118" rx="34" ry="20" fill="#064E3B" opacity="0.45" />
                <ellipse cx="148" cy="264" rx="28" ry="18" fill="#064E3B" opacity="0.4" />

                {/* Neighborhood Labels */}
                <g fill="#64748B" fontSize="9.5" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="600">
                  <text x="152" y="102">MG Road</text>
                  <text x="292" y="138">Indiranagar</text>
                  <text x="294" y="204">Koramangala</text>
                  <text x="208" y="274">Silk Board</text>
                  <text x="108" y="294">Jayanagar</text>
                  <text x="352" y="218">HSR Layout</text>
                </g>

                {/* Non-selected Alternative Routes */}
                {DEMO_ROUTES.filter(r => r.id !== activeRoute.id).map(route => (
                  <path
                    key={route.id}
                    d={route.pathD}
                    fill="none"
                    stroke={route.strokeColor}
                    strokeWidth="3"
                    strokeDasharray="6 6"
                    opacity="0.4"
                    className="cursor-pointer transition-opacity hover:opacity-75"
                    onClick={() => setSelectedRouteId(route.id)}
                  />
                ))}

                {/* Active Highlighted Route + Animated Flow */}
                <path
                  d={activeRoute.pathD}
                  fill="none"
                  stroke={activeRoute.strokeColor}
                  strokeWidth="8"
                  strokeLinecap="round"
                  opacity="0.22"
                />
                <path
                  d={activeRoute.pathD}
                  fill="none"
                  stroke={activeRoute.strokeColor}
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <path
                  d={activeRoute.pathD}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray="8 16"
                  className="animate-route-dash"
                  opacity="0.85"
                />

                {/* Start Marker: Vidhana Soudha */}
                <g className="animate-float-marker">
                  <circle cx="72" cy="132" r="14" fill="#2563EB" opacity="0.25" />
                  <circle cx="72" cy="132" r="7" fill="#3B82F6" stroke="#FFFFFF" strokeWidth="2.5" />
                  <rect x="24" y="96" width="96" height="22" rx="6" fill="#0F172A" stroke="#3B82F6" strokeOpacity="0.55" />
                  <text
                    x="72"
                    y="110"
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    Vidhana Soudha
                  </text>
                </g>

                {/* Destination Marker: Electronic City */}
                <g className="animate-float-marker" style={{ animationDelay: '1.1s' }}>
                  <circle cx="412" cy="346" r="14" fill="#10B981" opacity="0.25" />
                  <circle cx="412" cy="346" r="7" fill="#10B981" stroke="#FFFFFF" strokeWidth="2.5" />
                  <rect x="348" y="362" width="104" height="22" rx="6" fill="#0F172A" stroke="#10B981" strokeOpacity="0.6" />
                  <text
                    x="400"
                    y="376"
                    textAnchor="middle"
                    fill="#ECFDF5"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    Electronic City
                  </text>
                </g>
              </svg>

              {/* Floating Active Route Summary Card */}
              <div className="sm:absolute sm:left-3 sm:bottom-3 m-3 sm:m-0 sm:max-w-[260px] rounded-xl bg-[#0B172A]/95 backdrop-blur-md border border-white/15 p-3 shadow-xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5 text-blue-400" />
                    {activeRoute.label}
                  </span>
                  <span
                    className={`text-[11px] font-semibold ${
                      activeRoute.id === 'less_traffic' ? 'text-emerald-400' : 'text-blue-400'
                    }`}
                  >
                    {activeRoute.tag}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1 truncate">{activeRoute.corridor}</div>
                <div className="flex items-center gap-3 mt-2 text-xs font-mono tabular-nums text-slate-200">
                  <span className="inline-flex items-center gap-1 font-bold text-white">
                    <Clock className="w-3 h-3 text-slate-400" />
                    {activeRoute.duration}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span>{activeRoute.distance}</span>
                </div>
              </div>
            </div>

            {/* Interactive Route Switcher Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-3">
              {DEMO_ROUTES.map(route => {
                const isActive = route.id === activeRoute.id;
                return (
                  <button
                    key={route.id}
                    type="button"
                    onClick={() => setSelectedRouteId(route.id)}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-blue-600/15 border-blue-400/70 shadow-sm'
                        : 'bg-slate-900/50 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-[11px] font-semibold ${
                          route.id === 'less_traffic'
                            ? 'text-emerald-400'
                            : route.id === 'fastest'
                            ? 'text-blue-400'
                            : 'text-slate-300'
                        }`}
                      >
                        {route.tag}
                      </span>
                      <span className="text-xs font-mono font-bold text-white tabular-nums">
                        {route.duration}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 mt-1 tabular-nums">
                      {route.distance}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
