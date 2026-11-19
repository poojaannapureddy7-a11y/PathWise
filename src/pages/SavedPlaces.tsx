import React, { useState, useMemo } from 'react';
import {
  Bookmark,
  MapPin,
  Trash2,
  ArrowRight,
  Route,
  Clock,
  Heart,
  Search,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { ALGORITHM_CATALOG, Place, SavedRoute } from '../utils/types.ts';
import { formatDistance, formatDuration } from '../utils/geoUtils.ts';
import { MiniRoutePreview } from '../components/MiniRoutePreview.tsx';

interface SavedPlacesProps {
  savedPlaces: Place[];
  savedRoutes: SavedRoute[];
  onRemovePlace: (placeId: string) => void;
  onRemoveRoute: (routeId: string) => void;
  onRenameRoute: (
    routeId: string,
    newName: string
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onSelectRoute: (route: SavedRoute) => void;
  onSelectPlaceAsSource: (place: Place) => void;
  onSelectPlaceAsDest: (place: Place) => void;
  isFavouritePlace?: (place: Place) => boolean;
  onToggleFavouritePlace?: (place: Place) => void;
}

export const SavedPlaces: React.FC<SavedPlacesProps> = ({
  savedPlaces,
  savedRoutes,
  onRemovePlace,
  onRemoveRoute,
  onRenameRoute,
  onSelectRoute,
  onSelectPlaceAsSource,
  onSelectPlaceAsDest,
  isFavouritePlace,
  onToggleFavouritePlace,
}) => {
  const [routeSearchQuery, setRouteSearchQuery] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [renameFeedback, setRenameFeedback] = useState<string | null>(null);

  const filteredRoutes = useMemo(() => {
    const q = routeSearchQuery.trim().toLowerCase();
    if (!q) return savedRoutes;
    return savedRoutes.filter(item => {
      const algoName = item.algorithmId
        ? ALGORITHM_CATALOG[item.algorithmId]?.shortName || item.algorithmId
        : '';
      return (
        item.name.toLowerCase().includes(q) ||
        item.source.name.toLowerCase().includes(q) ||
        item.destination.name.toLowerCase().includes(q) ||
        item.preferences.travelMode.toLowerCase().includes(q) ||
        algoName.toLowerCase().includes(q)
      );
    });
  }, [savedRoutes, routeSearchQuery]);

  const handleRenameSubmit = async (routeId: string) => {
    const trimmed = renameDraft.trim();
    if (trimmed.length < 2) {
      setRenameFeedback('Route name must be at least 2 characters.');
      return;
    }
    const res = await onRenameRoute(routeId, trimmed);
    if (res.ok) {
      setRenamingId(null);
      setRenameDraft('');
      setRenameFeedback(null);
    } else {
      setRenameFeedback(res.error || 'Could not rename route.');
    }
  };

  return (
    <div className="w-full h-full p-6 pl-20 overflow-y-auto bg-[#07111F] text-slate-100 flex flex-col gap-6">
      {/* Header */}
      <div className="pb-4 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/20 text-cyan-300 border border-blue-500/30">
            User Account Synced
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
          Route History &amp; Saved Corridors
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Persistently stored custom-named routes and bookmarked stops tied to your PathWise account.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Saved Routes Section */}
        <div className="glass-panel rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Route className="w-4 h-4 text-cyan-400" />
              <span>Saved Routes ({savedRoutes.length})</span>
            </h2>

            {savedRoutes.length > 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-white/10 focus-within:border-cyan-400/70 w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={routeSearchQuery}
                  onChange={e => setRouteSearchQuery(e.target.value)}
                  placeholder="Search saved routes..."
                  className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-full"
                />
                {routeSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setRouteSearchQuery('')}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {renameFeedback && (
            <div className="p-2.5 rounded-xl bg-red-950/50 border border-red-500/40 text-xs text-red-200 flex items-center justify-between">
              <span>{renameFeedback}</span>
              <button
                type="button"
                onClick={() => setRenameFeedback(null)}
                className="text-red-300 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {savedRoutes.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-white/10 rounded-xl">
              <Route className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <div>No saved routes yet.</div>
              <div className="text-[10px] text-slate-600 mt-1">
                Calculate any route in Plan Your Route and click Bookmark to assign a name and save it here.
              </div>
            </div>
          ) : filteredRoutes.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-white/10 rounded-xl">
              No saved routes match &ldquo;{routeSearchQuery}&rdquo;.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRoutes.map(item => {
                const algoName = item.algorithmId
                  ? ALGORITHM_CATALOG[item.algorithmId]?.shortName || item.algorithmId
                  : 'A*';
                const isEditing = renamingId === item.id;

                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (!isEditing) onSelectRoute(item);
                    }}
                    className="p-3.5 rounded-xl bg-slate-900/50 border border-white/5 hover:border-cyan-400/40 cursor-pointer transition-all flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <MiniRoutePreview coordinates={item.coordinates} className="w-16 h-11" />
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div
                            onClick={e => e.stopPropagation()}
                            className="flex items-center gap-1.5 mb-1"
                          >
                            <input
                              type="text"
                              value={renameDraft}
                              onChange={e => setRenameDraft(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  void handleRenameSubmit(item.id);
                                } else if (e.key === 'Escape') {
                                  setRenamingId(null);
                                  setRenameFeedback(null);
                                }
                              }}
                              autoFocus
                              className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-slate-950 border border-cyan-400 text-xs text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => void handleRenameSubmit(item.id)}
                              title="Save name"
                              className="p-1.5 rounded-lg bg-emerald-600/30 text-emerald-300 hover:bg-emerald-600/50"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(null);
                                setRenameFeedback(null);
                              }}
                              title="Cancel"
                              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-xs text-white truncate">{item.name}</h4>
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-blue-500/20 text-cyan-300 border border-blue-500/30">
                              {algoName}
                            </span>
                          </div>
                        )}
                        <div className="text-[11px] text-slate-300 truncate mt-0.5">
                          {item.source.name} → {item.destination.name}
                        </div>
                        <div className="text-[10px] text-slate-400 flex flex-wrap items-center gap-1.5 mt-1 font-mono tabular-nums">
                          <span className="text-cyan-300 font-semibold">
                            {formatDistance(item.distanceKm)}
                          </span>
                          <span>·</span>
                          <span>{formatDuration(item.durationMin)}</span>
                          <span>·</span>
                          <span className="capitalize">{item.preferences.travelMode}</span>
                          <span>·</span>
                          <span className="capitalize">
                            {item.preferences.profile.replace('_', ' ')}
                          </span>
                        </div>
                      </div>

                      <div
                        onClick={e => e.stopPropagation()}
                        className="flex items-center gap-1 shrink-0"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(item.id);
                            setRenameDraft(item.name);
                            setRenameFeedback(null);
                          }}
                          className="p-1.5 rounded text-slate-400 hover:text-cyan-300 hover:bg-white/5 transition-colors"
                          title="Rename saved route"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveRoute(item.id)}
                          className="p-1.5 rounded text-slate-500 hover:text-red-400 hover:bg-white/5 transition-colors"
                          title="Remove saved route"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-white/5">
                      <span className="text-[10px] text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(item.savedAt).toLocaleString()}
                      </span>

                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          onSelectRoute(item);
                        }}
                        className="px-3 py-1 rounded-lg bg-blue-600/30 hover:bg-blue-600/50 text-cyan-300 text-xs font-semibold flex items-center gap-1 border border-cyan-400/30 transition-colors"
                      >
                        <span>Load on Map</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Saved Locations Section */}
        <div className="glass-panel rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-blue-400" />
              <span>Bookmarked Stops ({savedPlaces.length})</span>
            </h2>
          </div>

          {savedPlaces.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-white/10 rounded-xl">
              <MapPin className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <div>No bookmarked stops saved.</div>
              <div className="text-[10px] text-slate-600 mt-1">
                Explore places or search locations and save them to your Favourite Places.
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {savedPlaces.map(place => {
                const isFav = isFavouritePlace ? isFavouritePlace(place) : false;
                return (
                  <div
                    key={place.id}
                    className="p-3.5 rounded-xl bg-slate-900/50 border border-white/5 hover:border-blue-400/30 transition-all flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="text-[9px] font-mono font-semibold text-cyan-400 uppercase">
                        {place.categoryLabel}
                      </span>
                      <h4 className="font-bold text-xs text-white truncate">{place.name}</h4>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">{place.address}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          type="button"
                          onClick={() => onSelectPlaceAsSource(place)}
                          className="text-[10px] text-slate-300 hover:text-white px-2 py-0.5 rounded bg-slate-800"
                        >
                          Set Start
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectPlaceAsDest(place)}
                          className="text-[10px] text-cyan-300 hover:text-white px-2 py-0.5 rounded bg-blue-600/30"
                        >
                          Set Dest
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {onToggleFavouritePlace && (
                        <button
                          type="button"
                          onClick={() => onToggleFavouritePlace(place)}
                          title={isFav ? 'Remove from Favourites' : 'Add to Favourites'}
                          className={`p-1.5 rounded transition-colors ${
                            isFav
                              ? 'text-rose-400 bg-rose-500/15'
                              : 'text-slate-400 hover:text-rose-300 hover:bg-white/5'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-400' : ''}`} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemovePlace(place.id)}
                        className="p-1.5 rounded text-slate-500 hover:text-red-400 hover:bg-white/5 transition-colors"
                        title="Remove bookmark"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
