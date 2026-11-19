import React, { useState } from 'react';
import {
  Home,
  GraduationCap,
  Briefcase,
  Heart,
  MapPin,
  Search,
  Plus,
  Navigation,
  Trash2,
  Pencil,
  Calendar,
} from 'lucide-react';
import { FavouriteCategory, FavouritePlace, Place } from '../utils/types.ts';
import { favouriteToPlace } from '../hooks/useFavourites.ts';

interface FavouritesPreviewCardProps {
  favourites: FavouritePlace[];
  isLoading?: boolean;
  onAddClick: () => void;
  onEditClick?: (fav: FavouritePlace) => void;
  onRemoveClick: (favId: string) => void;
  onNavigatePlace: (place: Place) => void;
  onSetStart?: (place: Place) => void;
  onSetDest?: (place: Place) => void;
  onViewAll?: () => void;
  maxItems?: number;
}

export function getCategoryIcon(category: FavouriteCategory) {
  switch (category) {
    case 'Home':
      return <Home className="w-4 h-4 text-cyan-400" />;
    case 'College / University':
      return <GraduationCap className="w-4 h-4 text-blue-400" />;
    case 'Workplace':
      return <Briefcase className="w-4 h-4 text-emerald-400" />;
    case 'Frequently Visited':
      return <Heart className="w-4 h-4 text-rose-400" />;
    default:
      return <MapPin className="w-4 h-4 text-slate-300" />;
  }
}

export const FavouritesPreviewCard: React.FC<FavouritesPreviewCardProps> = ({
  favourites,
  isLoading = false,
  onAddClick,
  onEditClick,
  onRemoveClick,
  onNavigatePlace,
  onSetStart,
  onSetDest,
  onViewAll,
  maxItems,
}) => {
  const [query, setQuery] = useState('');

  const filtered = favourites.filter(fav => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      fav.place_name.toLowerCase().includes(q) ||
      fav.address.toLowerCase().includes(q) ||
      fav.category.toLowerCase().includes(q)
    );
  });

  const visibleItems = maxItems ? filtered.slice(0, maxItems) : filtered;

  return (
    <div className="glass-panel rounded-2xl p-5 flex flex-col gap-4 border border-white/10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white tracking-tight">Your Favourite Places</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Quick access to your personal saved Bengaluru destinations
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onViewAll && favourites.length > 0 && (
            <button
              type="button"
              onClick={onViewAll}
              className="px-3 py-1.5 rounded-lg bg-slate-900/70 border border-white/10 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap"
            >
              View All ({favourites.length})
            </button>
          )}
          <button
            type="button"
            onClick={onAddClick}
            className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Favourite</span>
          </button>
        </div>
      </div>

      {favourites.length > 0 && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900/60 border border-white/10 focus-within:border-cyan-400">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search saved places by name, address, or category..."
            className="bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none w-full"
          />
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[1, 2, 3].map(n => (
            <div
              key={n}
              className="h-28 rounded-xl bg-slate-900/50 border border-white/5 animate-pulse"
            />
          ))}
        </div>
      ) : favourites.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 bg-slate-950/50 p-6 flex flex-col items-center text-center gap-3">
          {/* Custom SVG Illustration */}
          <svg
            viewBox="0 0 120 84"
            className="w-28 h-20 text-cyan-400"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="12"
              y="14"
              width="96"
              height="56"
              rx="10"
              stroke="currentColor"
              strokeOpacity="0.25"
              strokeWidth="1.5"
              fill="#0f172a"
            />
            <path
              d="M24 54 C40 38, 54 60, 74 34 C82 24, 92 30, 98 26"
              stroke="#38bdf8"
              strokeOpacity="0.55"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <circle cx="60" cy="36" r="11" fill="#0891b2" fillOpacity="0.25" stroke="#22d3ee" strokeWidth="1.5" />
            <path
              d="M60 41.5 C60 41.5 54 37.5 54 33.8 C54 31.8 55.5 30.5 57.2 30.5 C58.4 30.5 59.4 31.2 60 32.1 C60.6 31.2 61.6 30.5 62.8 30.5 C64.5 30.5 66 31.8 66 33.8 C66 37.5 60 41.5 60 41.5 Z"
              fill="#22d3ee"
            />
          </svg>

          <p className="text-xs text-slate-300 max-w-md leading-relaxed">
            No favourite places saved yet. Save your frequently visited locations for quicker navigation.
          </p>

          <button
            type="button"
            onClick={onAddClick}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-blue-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>Add Favourite</span>
          </button>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="p-6 text-center text-xs text-slate-400 border border-white/10 rounded-xl bg-slate-900/40">
          No saved favourite places match "{query}".
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleItems.map(fav => {
            const asPlace = favouriteToPlace(fav);
            return (
              <div
                key={fav.favourite_id}
                className="p-3.5 rounded-xl bg-slate-900/55 border border-white/10 hover:border-cyan-400/40 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-950/80 border border-white/10 flex items-center justify-center shrink-0">
                        {getCategoryIcon(fav.category)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-xs font-bold text-white truncate">{fav.place_name}</h3>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                          <span>{fav.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono text-[10px]">
                            <Calendar className="w-3 h-3" />
                            {new Date(fav.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {onEditClick && (
                        <button
                          type="button"
                          onClick={() => onEditClick(fav)}
                          title="Rename or edit category"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-white/5"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveClick(fav.favourite_id)}
                        title="Remove from favourites"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 line-clamp-1">{fav.address}</p>
                  <div className="text-[10px] font-mono text-slate-500 tabular-nums">
                    {fav.latitude.toFixed(4)}, {fav.longitude.toFixed(4)}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-2 border-t border-white/5">
                  {onSetStart && (
                    <button
                      type="button"
                      onClick={() => onSetStart(asPlace)}
                      className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 font-medium"
                    >
                      Set Start
                    </button>
                  )}
                  {onSetDest && (
                    <button
                      type="button"
                      onClick={() => onSetDest(asPlace)}
                      className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 font-medium"
                    >
                      Set Dest
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigatePlace(asPlace)}
                    className="ml-auto px-2.5 py-1 rounded-md bg-blue-600/30 hover:bg-blue-600/50 border border-cyan-400/30 text-[11px] font-semibold text-cyan-200 flex items-center gap-1"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>Navigate</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
