import React, { useState } from 'react';
import {
  Compass,
  Search,
  MapPin,
  Star,
  Navigation,
  Utensils,
  Trees,
  GraduationCap,
  Train,
  ShoppingBag,
  Building2,
  HeartPulse,
  Landmark,
  Heart,
} from 'lucide-react';
import { Place } from '../utils/types.ts';
import { PlaceCategoryFilter, getExplorePlaces } from '../services/placeSearchService.ts';
import { MapView } from '../components/MapView.tsx';

interface ExploreProps {
  onNavigateToPlace: (place: Place) => void;
  onSetSource: (place: Place) => void;
  useGoogleMaps?: boolean;
  isFavouritePlace?: (place: Place) => boolean;
  onToggleFavouritePlace?: (place: Place) => void;
}

export const Explore: React.FC<ExploreProps> = ({
  onNavigateToPlace,
  onSetSource,
  useGoogleMaps = false,
  isFavouritePlace,
  onToggleFavouritePlace,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<PlaceCategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSelectedPlace, setActiveSelectedPlace] = useState<Place | null>(null);

  const places = getExplorePlaces(selectedCategory, searchQuery);

  const categories: { id: PlaceCategoryFilter; label: string; icon: React.ReactNode }[] = [
    { id: 'all', label: 'All Places', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'landmark', label: 'Landmarks', icon: <Landmark className="w-3.5 h-3.5" /> },
    { id: 'food', label: 'Food & Dining', icon: <Utensils className="w-3.5 h-3.5" /> },
    { id: 'park', label: 'Parks & Nature', icon: <Trees className="w-3.5 h-3.5" /> },
    { id: 'metro', label: 'Namma Metro', icon: <Train className="w-3.5 h-3.5" /> },
    { id: 'shopping', label: 'Shopping', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
    { id: 'college', label: 'Universities', icon: <GraduationCap className="w-3.5 h-3.5" /> },
    { id: 'tech_park', label: 'Tech Parks', icon: <Building2 className="w-3.5 h-3.5" /> },
    { id: 'hospital', label: 'Hospitals', icon: <HeartPulse className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#07111F]">
      <MapView
        source={null}
        destination={activeSelectedPlace}
        onSourceChange={() => {}}
        onDestinationChange={p => setActiveSelectedPlace(p)}
        routes={[]}
        selectedRouteIndex={0}
        pickMode="none"
        onSetPickMode={() => {}}
        explorePlaces={places}
        onNavigateToPlace={onNavigateToPlace}
        useGoogleMaps={useGoogleMaps}
        isFavouritePlace={isFavouritePlace}
        onToggleFavouritePlace={onToggleFavouritePlace}
      />

      <div className="absolute left-16 top-4 bottom-4 z-20 w-96 max-w-[calc(100vw-5rem)] pointer-events-auto flex flex-col gap-3">
        <div className="glass-panel rounded-2xl p-4 shadow-2xl flex flex-col max-h-full">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-tight">Explore Bengaluru</h2>
              <p className="text-[10px] text-slate-400">
                Discover landmarks, cafes, colleges & save favourites
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-2 bg-slate-900/70 rounded-xl border border-white/10 focus-within:border-cyan-400 transition-colors mb-3">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search places, cafes, parks..."
              className="bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none w-full"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none mb-2">
            {categories.map(cat => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-colors shrink-0 ${
                    active
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-900/60 border border-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  {cat.icon}
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider px-1">
              {places.length} Locations Found
            </div>

            {places.map(place => {
              const isFav = isFavouritePlace ? isFavouritePlace(place) : false;
              return (
                <div
                  key={place.id}
                  onClick={() => setActiveSelectedPlace(place)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    activeSelectedPlace?.id === place.id
                      ? 'bg-blue-950/70 border-cyan-400/80 shadow-md ring-1 ring-cyan-400/40'
                      : 'bg-slate-900/40 border-white/5 hover:border-white/15 hover:bg-slate-900/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[9px] font-mono font-semibold text-cyan-400 uppercase">
                        {place.categoryLabel}
                      </span>
                      <h4 className="font-bold text-xs text-white truncate">{place.name}</h4>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {place.rating && (
                        <div className="flex items-center gap-1 text-[11px] text-amber-400 font-mono">
                          <Star className="w-3 h-3 fill-amber-400" />
                          <span>{place.rating}</span>
                        </div>
                      )}
                      {onToggleFavouritePlace && (
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            onToggleFavouritePlace(place);
                          }}
                          title={isFav ? 'Remove from Favourites' : 'Add to Favourites'}
                          className={`p-1 rounded-lg border transition-colors ${
                            isFav
                              ? 'bg-rose-500/20 border-rose-400/50 text-rose-400'
                              : 'bg-slate-900/70 border-white/10 text-slate-400 hover:text-rose-300'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-400' : ''}`} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-1 truncate">
                    <MapPin className="w-3 h-3 shrink-0 text-slate-500" />
                    <span className="truncate">{place.address}</span>
                  </div>

                  <div className="flex items-center gap-2 mt-2 pt-2 border-t border-white/5">
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        onSetSource(place);
                      }}
                      className="text-[10px] text-slate-300 hover:text-white px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 transition-colors"
                    >
                      Set Start
                    </button>
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        onNavigateToPlace(place);
                      }}
                      className="text-[10px] text-cyan-300 hover:text-cyan-200 px-2 py-1 rounded bg-blue-600/30 hover:bg-blue-600/50 border border-cyan-400/30 transition-colors flex items-center gap-1 ml-auto"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>Navigate</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
