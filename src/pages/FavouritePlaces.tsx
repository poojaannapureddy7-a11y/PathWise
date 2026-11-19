import React, { useState, useMemo } from 'react';
import { Heart, ShieldCheck, Plus } from 'lucide-react';
import { FavouriteCategory, FavouritePlace, Place } from '../utils/types.ts';
import { CreateFavouriteInput, UpdateFavouriteInput } from '../hooks/useFavourites.ts';
import { FavouritesPreviewCard } from '../components/FavouritesPreviewCard.tsx';
import { FAVOURITE_CATEGORIES, FavouriteModal } from '../components/FavouriteModal.tsx';

interface FavouritePlacesProps {
  favourites: FavouritePlace[];
  isLoading: boolean;
  error: string | null;
  onAddFavourite: (
    input: CreateFavouriteInput
  ) => Promise<{ ok: true; favourite: FavouritePlace } | { ok: false; error: string }>;
  onUpdateFavourite: (
    id: string,
    patch: UpdateFavouriteInput
  ) => Promise<{ ok: true; favourite: FavouritePlace } | { ok: false; error: string }>;
  onRemoveFavourite: (id: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  onNavigatePlace: (place: Place) => void;
  onSetStart: (place: Place) => void;
  onSetDest: (place: Place) => void;
}

export const FavouritePlaces: React.FC<FavouritePlacesProps> = ({
  favourites,
  isLoading,
  error,
  onAddFavourite,
  onUpdateFavourite,
  onRemoveFavourite,
  onNavigatePlace,
  onSetStart,
  onSetDest,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | FavouriteCategory>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFav, setEditingFav] = useState<FavouritePlace | null>(null);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: favourites.length };
    for (const cat of FAVOURITE_CATEGORIES) counts[cat] = 0;
    for (const fav of favourites) {
      counts[fav.category] = (counts[fav.category] || 0) + 1;
    }
    return counts;
  }, [favourites]);

  const filteredFavourites = useMemo(() => {
    if (selectedCategory === 'All') return favourites;
    return favourites.filter(f => f.category === selectedCategory);
  }, [favourites, selectedCategory]);

  return (
    <div className="w-full h-full p-6 pl-20 overflow-y-auto bg-[#07111F] text-slate-100 flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/20 text-cyan-300 border border-blue-500/30 inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Private Account Storage
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1 flex items-center gap-2">
            <Heart className="w-5 h-5 text-rose-400 fill-rose-400" />
            <span>Favourite Places</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Save, categorize, rename, and launch instant navigation to your personal Bengaluru locations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingFav(null);
            setModalOpen(true);
          }}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-cyan-500/20 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Favourite</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(['All', ...FAVOURITE_CATEGORIES] as const).map(cat => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                active
                  ? 'bg-blue-600/25 border-cyan-400/70 text-cyan-200'
                  : 'bg-slate-900/60 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {cat} ({categoryCounts[cat] ?? 0})
            </button>
          );
        })}
      </div>

      <FavouritesPreviewCard
        favourites={filteredFavourites}
        isLoading={isLoading}
        onAddClick={() => {
          setEditingFav(null);
          setModalOpen(true);
        }}
        onEditClick={fav => {
          setEditingFav(fav);
          setModalOpen(true);
        }}
        onRemoveClick={id => {
          onRemoveFavourite(id);
        }}
        onNavigatePlace={onNavigatePlace}
        onSetStart={onSetStart}
        onSetDest={onSetDest}
      />

      <FavouriteModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        editingFavourite={editingFav}
        onCreate={onAddFavourite}
        onUpdate={onUpdateFavourite}
      />
    </div>
  );
};
