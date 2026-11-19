import React from 'react';
import { Place } from '../utils/types.ts';
import { MapPin, Navigation, Star, X, ArrowRight, Heart } from 'lucide-react';

interface PlaceCardProps {
  place: Place;
  onClose: () => void;
  onSetAsSource: (place: Place) => void;
  onSetAsDestination: (place: Place) => void;
  onNavigateHere: (place: Place) => void;
  isFavourite?: boolean;
  onToggleFavourite?: (place: Place) => void;
}

export const PlaceCard: React.FC<PlaceCardProps> = ({
  place,
  onClose,
  onSetAsSource,
  onSetAsDestination,
  onNavigateHere,
  isFavourite = false,
  onToggleFavourite,
}) => {
  return (
    <div className="glass-panel rounded-2xl p-4 shadow-2xl border border-cyan-500/30 w-80 max-w-[calc(100vw-2rem)] text-slate-100 animate-in fade-in zoom-in-95 duration-200">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="text-[10px] font-semibold tracking-wider text-cyan-400 uppercase">
            {place.categoryLabel}
          </span>
          <h3 className="text-base font-bold text-white leading-tight mt-0.5 truncate">
            {place.name}
          </h3>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onToggleFavourite && (
            <button
              type="button"
              onClick={() => onToggleFavourite(place)}
              title={isFavourite ? 'Saved in Favourites (click to remove)' : 'Add to Favourites'}
              className={`p-1.5 rounded-lg border transition-colors ${
                isFavourite
                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-400'
                  : 'bg-slate-900/60 border-white/10 text-slate-400 hover:text-rose-300 hover:border-rose-400/40'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isFavourite ? 'fill-rose-400' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Address & Meta */}
      <div className="flex items-start gap-1.5 text-xs text-slate-300 mt-2">
        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
        <span className="line-clamp-2">{place.address}</span>
      </div>

      {place.description && (
        <p className="text-xs text-slate-400 mt-2 leading-relaxed line-clamp-2">
          {place.description}
        </p>
      )}

      {/* Rating & Coordinates */}
      <div className="flex items-center justify-between text-[11px] text-slate-400 mt-3 pt-2 border-t border-white/5">
        <div className="flex items-center gap-1">
          {place.rating ? (
            <>
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <span className="font-semibold text-slate-200">{place.rating}</span>
            </>
          ) : (
            <span className="text-slate-400">Bengaluru Landmark</span>
          )}
        </div>
        <span className="font-mono text-[10px] text-slate-500">
          {place.lat.toFixed(4)}, {place.lng.toFixed(4)}
        </span>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2 mt-3 pt-2 border-t border-white/5">
        <button
          type="button"
          onClick={() => onSetAsSource(place)}
          className="px-3 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 border border-white/5"
        >
          <span>Set as Start</span>
        </button>

        <button
          type="button"
          onClick={() => onSetAsDestination(place)}
          className="px-3 py-2 rounded-lg bg-blue-600/30 hover:bg-blue-600/50 text-cyan-300 hover:text-cyan-200 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 border border-cyan-400/30"
        >
          <span>Set as Dest</span>
        </button>
      </div>

      {onToggleFavourite && (
        <button
          type="button"
          onClick={() => onToggleFavourite(place)}
          className={`w-full mt-2 py-1.5 px-3 rounded-lg border text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
            isFavourite
              ? 'bg-rose-500/15 border-rose-400/40 text-rose-300 hover:bg-rose-500/25'
              : 'bg-slate-900/70 border-white/10 text-slate-200 hover:border-rose-400/40 hover:text-rose-300'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${isFavourite ? 'fill-rose-400' : ''}`} />
          <span>{isFavourite ? 'Saved in Favourites' : 'Add to Favourites'}</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => onNavigateHere(place)}
        className="w-full mt-2 py-2 px-3 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-1.5"
      >
        <Navigation className="w-3.5 h-3.5 fill-white" />
        <span>Calculate Route Here</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
