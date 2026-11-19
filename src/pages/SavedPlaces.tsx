import React from 'react';
import { Bookmark, MapPin, Trash2, ArrowRight, Route, Clock, Heart } from 'lucide-react';
import { Place, SavedRoute } from '../utils/types.ts';
import { formatDistance, formatDuration } from '../utils/geoUtils.ts';

interface SavedPlacesProps {
  savedPlaces: Place[];
  savedRoutes: SavedRoute[];
  onRemovePlace: (placeId: string) => void;
  onRemoveRoute: (routeId: string) => void;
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
  onSelectRoute,
  onSelectPlaceAsSource,
  onSelectPlaceAsDest,
  isFavouritePlace,
  onToggleFavouritePlace,
}) => {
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
          Route History & Saved Corridors
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Persistently stored routes and bookmarked Bengaluru corridors tied to your PathWise account.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Saved Routes Section */}
        <div className="glass-panel rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Route className="w-4 h-4 text-cyan-400" />
              <span>Saved Routes ({savedRoutes.length})</span>
            </h2>
          </div>

          {savedRoutes.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-white/10 rounded-xl">
              <Route className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <div>No saved routes yet.</div>
              <div className="text-[10px] text-slate-600 mt-1">
                Calculate any route in Plan Your Route and click the bookmark icon to save it here.
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {savedRoutes.map(item => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-slate-900/50 border border-white/5 hover:border-cyan-400/30 transition-all flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-xs text-white">{item.name}</h4>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5 font-mono">
                        <span>{formatDistance(item.distanceKm)}</span>
                        <span>·</span>
                        <span>{formatDuration(item.durationMin)}</span>
                        <span>·</span>
                        <span className="capitalize">
                          {item.preferences.profile.replace('_', ' ')}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => onRemoveRoute(item.id)}
                      className="p-1.5 rounded text-slate-500 hover:text-red-400 hover:bg-white/5 transition-colors"
                      title="Remove saved route"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(item.savedAt).toLocaleDateString()}
                    </span>

                    <button
                      onClick={() => onSelectRoute(item)}
                      className="px-3 py-1 rounded-lg bg-blue-600/30 hover:bg-blue-600/50 text-cyan-300 text-xs font-semibold flex items-center gap-1 border border-cyan-400/30 transition-colors"
                    >
                      <span>Load Route</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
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
                          onClick={() => onSelectPlaceAsSource(place)}
                          className="text-[10px] text-slate-300 hover:text-white px-2 py-0.5 rounded bg-slate-800"
                        >
                          Set Start
                        </button>
                        <button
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
