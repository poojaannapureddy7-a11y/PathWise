import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  MapPin,
  Navigation2,
  ArrowRight,
  Clock,
  Activity,
  Sparkles,
  Heart,
  BarChart3,
  Route,
  Compass,
} from 'lucide-react';
import type { AuthUser } from '../context/AuthContext.tsx';
import type { AppRoutePath } from '../utils/router.ts';
import {
  FavouriteCategory,
  FavouritePlace,
  Place,
  RouteResult,
  TravelMode,
} from '../utils/types.ts';
import { BENGALURU_PLACES } from '../data/bengaluruPlaces.ts';
import { searchLocations } from '../services/geocodingService.ts';
import { getBengaluruTrafficSummary } from '../services/trafficService.ts';
import { getDefaultPreferences } from '../algorithms/costFunction.ts';
import { calculateRoutes } from '../services/roadNetworkService.ts';
import { formatDistance, formatDuration } from '../utils/geoUtils.ts';
import { CreateFavouriteInput, UpdateFavouriteInput } from '../hooks/useFavourites.ts';
import { FavouritesPreviewCard } from '../components/FavouritesPreviewCard.tsx';
import { FavouriteModal } from '../components/FavouriteModal.tsx';
import { TravelModeCards } from '../components/TravelModeCards.tsx';

interface HomeDashboardProps {
  user: AuthUser;
  favourites: FavouritePlace[];
  favouritesLoading: boolean;
  onAddFavourite: (
    input: CreateFavouriteInput
  ) => Promise<{ ok: true; favourite: FavouritePlace } | { ok: false; error: string }>;
  onUpdateFavourite: (
    id: string,
    patch: UpdateFavouriteInput
  ) => Promise<{ ok: true; favourite: FavouritePlace } | { ok: false; error: string }>;
  onRemoveFavourite: (id: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  recentDestinations: Place[];
  onSetSource: (place: Place) => void;
  onSetDestination: (place: Place) => void;
  onLaunchPlan: (opts: {
    source?: Place | null;
    destination?: Place | null;
    travelMode?: TravelMode;
  }) => void;
  onNavigate: (path: AppRoutePath) => void;
  isFavouritePlace: (place: Place) => boolean;
  onToggleFavouritePlace: (place: Place, category?: FavouriteCategory) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  user,
  favourites,
  favouritesLoading,
  onAddFavourite,
  onUpdateFavourite,
  onRemoveFavourite,
  recentDestinations,
  onSetSource,
  onSetDestination,
  onLaunchPlan,
  onNavigate,
  isFavouritePlace,
  onToggleFavouritePlace,
}) => {
  const [quickOriginQuery, setQuickOriginQuery] = useState('Vidhana Soudha');
  const [quickDestQuery, setQuickDestQuery] = useState('Electronic City');
  const [quickOrigin, setQuickOrigin] = useState<Place | null>(
    () => BENGALURU_PLACES.find(p => p.id === 'vidhana-soudha') || BENGALURU_PLACES[0]
  );
  const [quickDest, setQuickDest] = useState<Place | null>(
    () => BENGALURU_PLACES.find(p => p.id === 'electronic-city') || BENGALURU_PLACES[1]
  );
  const [originSuggestions, setOriginSuggestions] = useState<Place[]>([]);
  const [destSuggestions, setDestSuggestions] = useState<Place[]>([]);
  const [selectedMode, setSelectedMode] = useState<TravelMode>('driving');

  const [favModalOpen, setFavModalOpen] = useState(false);
  const [editingFav, setEditingFav] = useState<FavouritePlace | null>(null);
  const [initialFavPlace, setInitialFavPlace] = useState<Place | null>(null);

  const trafficSummary = useMemo(() => getBengaluruTrafficSummary(), []);

  useEffect(() => {
    if (!quickOriginQuery.trim() || (quickOrigin && quickOriginQuery === quickOrigin.name)) {
      setOriginSuggestions([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      const res = await searchLocations(quickOriginQuery);
      setOriginSuggestions(res.slice(0, 5));
    }, 220);
    return () => window.clearTimeout(timer);
  }, [quickOriginQuery, quickOrigin]);

  useEffect(() => {
    if (!quickDestQuery.trim() || (quickDest && quickDestQuery === quickDest.name)) {
      setDestSuggestions([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      const res = await searchLocations(quickDestQuery);
      setDestSuggestions(res.slice(0, 5));
    }, 220);
    return () => window.clearTimeout(timer);
  }, [quickDestQuery, quickDest]);

  const recommendedPreview: RouteResult | null = useMemo(() => {
    const src = quickOrigin || BENGALURU_PLACES[0];
    const favFirst = favourites[0]
      ? ({
          id: `fav-${favourites[0].favourite_id}`,
          name: favourites[0].place_name,
          category: 'landmark',
          categoryLabel: favourites[0].category,
          address: favourites[0].address,
          lat: favourites[0].latitude,
          lng: favourites[0].longitude,
        } as Place)
      : null;
    const dst =
      quickDest ||
      favFirst ||
      BENGALURU_PLACES.find(p => p.id === 'indiranagar') ||
      BENGALURU_PLACES[2];

    if (!src || !dst || src.id === dst.id) return null;
    try {
      const profile =
        selectedMode === 'walking'
          ? 'walking'
          : selectedMode === 'cycling'
          ? 'cycling'
          : selectedMode === 'transit'
          ? 'transit'
          : 'balanced';
      const prefs = getDefaultPreferences(profile, selectedMode);
      const computed = calculateRoutes(src, dst, prefs, 'a_star');
      return computed[0] || null;
    } catch {
      return null;
    }
  }, [quickOrigin, quickDest, favourites, selectedMode]);

  const firstName = user.fullName.split(' ')[0] || 'Explorer';

  return (
    <div className="w-full h-full p-6 pl-20 overflow-y-auto bg-[#07111F] text-slate-100 flex flex-col gap-6">
      {/* Welcoming Header + Live Corridor Badge */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-blue-500/20 text-cyan-300 border border-blue-500/30">
              PathWise Bengaluru Workspace
            </span>
            <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-slate-900 border border-white/10 text-slate-300 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              {trafficSummary.istTimeLabel} · {trafficSummary.periodLabel} ·{' '}
              <span className="text-emerald-400">{trafficSummary.greenCorridors} clear</span> /{' '}
              <span className="text-red-400">{trafficSummary.redCorridors} congested</span>
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1.5">
            Welcome back, {firstName}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Plan preference-based routes across Bengaluru, manage your private favourite places, or benchmark 5 graph algorithms.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('/compare')}
            className="px-3.5 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-xs font-semibold text-cyan-300 flex items-center gap-1.5 transition-colors"
          >
            <BarChart3 className="w-4 h-4" />
            <span>Algorithm Arena</span>
          </button>
          <button
            type="button"
            onClick={() => onLaunchPlan({ source: quickOrigin, destination: quickDest, travelMode: selectedMode })}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-cyan-500/25 transition-all"
          >
            <Navigation2 className="w-4 h-4" />
            <span>Open Route Planner</span>
          </button>
        </div>
      </div>

      {/* Quick Route Search Card */}
      <div className="glass-panel rounded-2xl p-5 border border-cyan-500/25 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Search className="w-4 h-4 text-cyan-400" />
              <span>Quick Route Search</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Pick origin, destination, and mode to jump straight into live multi-criteria routing
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
          {/* Origin */}
          <div className="md:col-span-5 relative">
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">
              Starting Point
            </label>
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-900/75 border border-white/10 focus-within:border-cyan-400">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shrink-0" />
              <input
                type="text"
                value={quickOriginQuery}
                onChange={e => {
                  setQuickOriginQuery(e.target.value);
                  if (quickOrigin && e.target.value !== quickOrigin.name) {
                    setQuickOrigin(null);
                  }
                }}
                placeholder="Search starting location in Bengaluru..."
                className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-full"
              />
            </div>
            {originSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-40 glass-dropdown rounded-xl p-1 shadow-2xl max-h-48 overflow-y-auto">
                {originSuggestions.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setQuickOrigin(p);
                      setQuickOriginQuery(p.name);
                      setOriginSuggestions([]);
                    }}
                    className="w-full text-left p-2 rounded-lg hover:bg-blue-600/20 flex items-start gap-2"
                  >
                    <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{p.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{p.address}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Destination */}
          <div className="md:col-span-5 relative">
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">
              Destination
            </label>
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-900/75 border border-white/10 focus-within:border-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
              <input
                type="text"
                value={quickDestQuery}
                onChange={e => {
                  setQuickDestQuery(e.target.value);
                  if (quickDest && e.target.value !== quickDest.name) {
                    setQuickDest(null);
                  }
                }}
                placeholder="Search Bengaluru destination..."
                className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-full"
              />
            </div>
            {destSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-40 glass-dropdown rounded-xl p-1 shadow-2xl max-h-48 overflow-y-auto">
                {destSuggestions.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setQuickDest(p);
                      setQuickDestQuery(p.name);
                      setDestSuggestions([]);
                    }}
                    className="w-full text-left p-2 rounded-lg hover:bg-blue-600/20 flex items-start gap-2"
                  >
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{p.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{p.address}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Launch Button */}
          <div className="md:col-span-2 md:pt-5">
            <button
              type="button"
              onClick={() =>
                onLaunchPlan({
                  source: quickOrigin,
                  destination: quickDest,
                  travelMode: selectedMode,
                })
              }
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-blue-500/20"
            >
              <span>Plan Route</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Your Favourite Places Card */}
      <FavouritesPreviewCard
        favourites={favourites}
        isLoading={favouritesLoading}
        maxItems={6}
        onAddClick={() => {
          setEditingFav(null);
          setInitialFavPlace(null);
          setFavModalOpen(true);
        }}
        onEditClick={fav => {
          setEditingFav(fav);
          setInitialFavPlace(null);
          setFavModalOpen(true);
        }}
        onRemoveClick={favId => {
          onRemoveFavourite(favId);
        }}
        onNavigatePlace={place => {
          onSetDestination(place);
          onLaunchPlan({ destination: place, travelMode: selectedMode });
        }}
        onSetStart={place => {
          onSetSource(place);
          onLaunchPlan({ source: place, travelMode: selectedMode });
        }}
        onSetDest={place => {
          onSetDestination(place);
          onLaunchPlan({ destination: place, travelMode: selectedMode });
        }}
        onViewAll={() => onNavigate('/favourites')}
      />

      {/* Travel Mode Selector Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-white">Choose Travel Mode</h2>
            <p className="text-xs text-slate-400">
              Each mode changes road accessibility, speed modeling, and transit simulation
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onLaunchPlan({
                source: quickOrigin,
                destination: quickDest,
                travelMode: selectedMode,
              })
            }
            className="text-xs text-cyan-300 hover:text-cyan-200 font-semibold flex items-center gap-1"
          >
            <span>Open {selectedMode} planner</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <TravelModeCards
          selectedMode={selectedMode}
          onSelectMode={mode => setSelectedMode(mode)}
        />
      </div>

      {/* Bottom Two-Column Section: Recent Destinations & Recommended Route Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recently Searched Destinations */}
        <div className="glass-panel rounded-2xl p-5 border border-white/10 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              <span>Recently Searched Destinations</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/explore')}
              className="text-xs text-cyan-300 hover:text-cyan-200 flex items-center gap-1"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Explore More</span>
            </button>
          </div>

          {recentDestinations.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-white/10 bg-slate-950/40 text-center text-xs text-slate-400">
              Your recently searched Bengaluru destinations will appear here as you plan routes.
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentDestinations.slice(0, 5).map(place => {
                const isFav = isFavouritePlace(place);
                return (
                  <div
                    key={`${place.id}-${place.name}`}
                    className="p-3 rounded-xl bg-slate-900/55 border border-white/10 hover:border-cyan-400/35 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{place.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{place.address}</div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleFavouritePlace(place, 'Frequently Visited')}
                        title={isFav ? 'Remove from Favourites' : 'Save to Favourites'}
                        className={`p-1.5 rounded-lg border transition-colors ${
                          isFav
                            ? 'bg-rose-500/20 border-rose-400/50 text-rose-400'
                            : 'bg-slate-800 border-white/10 text-slate-400 hover:text-rose-300'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-400' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onLaunchPlan({ destination: place, travelMode: selectedMode })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-blue-600/30 hover:bg-blue-600/50 border border-cyan-400/30 text-[11px] font-semibold text-cyan-200"
                      >
                        Route Here
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recommended Route Preview */}
        <div className="glass-panel rounded-2xl p-5 border border-white/10 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>Recommended Route Preview (A*)</span>
              </h2>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-400/30 capitalize">
                {selectedMode === 'transit' ? 'Simulated Transit' : selectedMode}
              </span>
            </div>

            {recommendedPreview ? (
              <div className="p-4 rounded-xl bg-slate-900/65 border border-cyan-500/25 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Route className="w-3.5 h-3.5 text-cyan-400" />
                      <span>
                        {quickOrigin?.name || 'Vidhana Soudha'} →{' '}
                        {quickDest?.name || favourites[0]?.place_name || 'Indiranagar'}
                      </span>
                    </div>
                    <p className="text-[11px] text-cyan-300 mt-1">
                      {recommendedPreview.recommendationReason}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-950/70 border border-white/5">
                    <span className="text-[10px] text-slate-400 block">Duration</span>
                    <span className="font-bold font-mono text-white tabular-nums">
                      {formatDuration(recommendedPreview.totalDurationMin)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/70 border border-white/5">
                    <span className="text-[10px] text-slate-400 block">Distance</span>
                    <span className="font-bold font-mono text-white tabular-nums">
                      {formatDistance(recommendedPreview.totalDistanceKm)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/70 border border-white/5">
                    <span className="text-[10px] text-slate-400 block">Route Cost</span>
                    <span className="font-bold font-mono text-cyan-300 tabular-nums">
                      {recommendedPreview.cost}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-slate-900/50 border border-white/10 text-xs text-slate-400">
                Select two distinct Bengaluru locations above to preview an A* recommended route.
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() =>
                onLaunchPlan({
                  source: quickOrigin,
                  destination: quickDest,
                  travelMode: selectedMode,
                })
              }
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Navigation2 className="w-3.5 h-3.5" />
              <span>Customize Preferences on Map</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/compare')}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
            >
              <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Compare All 5 Algorithms</span>
            </button>
          </div>
        </div>
      </div>

      <FavouriteModal
        isOpen={favModalOpen}
        onClose={() => setFavModalOpen(false)}
        editingFavourite={editingFav}
        initialPlace={initialFavPlace}
        onCreate={onAddFavourite}
        onUpdate={onUpdateFavourite}
      />
    </div>
  );
};
