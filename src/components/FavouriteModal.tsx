import React, { useState, useEffect } from 'react';
import { X, Search, MapPin, Heart, AlertCircle, Loader2 } from 'lucide-react';
import { FavouriteCategory, FavouritePlace, Place } from '../utils/types.ts';
import { searchLocations } from '../services/geocodingService.ts';
import { CreateFavouriteInput, UpdateFavouriteInput } from '../hooks/useFavourites.ts';

export const FAVOURITE_CATEGORIES: FavouriteCategory[] = [
  'Home',
  'College / University',
  'Workplace',
  'Frequently Visited',
  'Other',
];

interface FavouriteModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingFavourite?: FavouritePlace | null;
  initialPlace?: Place | null;
  onCreate: (
    input: CreateFavouriteInput
  ) => Promise<{ ok: true; favourite: FavouritePlace } | { ok: false; error: string }>;
  onUpdate?: (
    favouriteId: string,
    patch: UpdateFavouriteInput
  ) => Promise<{ ok: true; favourite: FavouritePlace } | { ok: false; error: string }>;
}

export const FavouriteModal: React.FC<FavouriteModalProps> = ({
  isOpen,
  onClose,
  editingFavourite,
  initialPlace,
  onCreate,
  onUpdate,
}) => {
  const isEditMode = Boolean(editingFavourite);

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const [placeName, setPlaceName] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('12.9716');
  const [longitude, setLongitude] = useState('77.5946');
  const [category, setCategory] = useState<FavouriteCategory>('Frequently Visited');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setSuggestions([]);
    if (editingFavourite) {
      setPlaceName(editingFavourite.place_name);
      setAddress(editingFavourite.address);
      setLatitude(String(editingFavourite.latitude));
      setLongitude(String(editingFavourite.longitude));
      setCategory(editingFavourite.category);
      setSearchQuery('');
    } else if (initialPlace) {
      setPlaceName(initialPlace.name);
      setAddress(initialPlace.address);
      setLatitude(String(initialPlace.lat));
      setLongitude(String(initialPlace.lng));
      setCategory(initialPlace.category === 'college' ? 'College / University' : 'Frequently Visited');
      setSearchQuery(initialPlace.name);
    } else {
      setPlaceName('');
      setAddress('');
      setLatitude('12.9716');
      setLongitude('77.5946');
      setCategory('Home');
      setSearchQuery('');
    }
  }, [isOpen, editingFavourite, initialPlace]);

  useEffect(() => {
    if (!isOpen || isEditMode || !searchQuery.trim()) {
      setSuggestions([]);
      return;
    }
    if (placeName && searchQuery.trim() === placeName.trim()) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      const results = await searchLocations(searchQuery);
      setSuggestions(results.slice(0, 6));
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchQuery, isOpen, isEditMode, placeName]);

  if (!isOpen) return null;

  const handlePickSuggestion = (place: Place) => {
    setPlaceName(place.name);
    setAddress(place.address);
    setLatitude(String(place.lat));
    setLongitude(String(place.lng));
    setSearchQuery(place.name);
    setSuggestions([]);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = placeName.trim();
    const trimmedAddr = address.trim() || 'Bengaluru, Karnataka';
    const latNum = Number(latitude);
    const lngNum = Number(longitude);

    if (trimmedName.length < 2) {
      setError('Please enter a place name (at least 2 characters).');
      return;
    }
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      setError('Please enter valid numeric latitude and longitude coordinates.');
      return;
    }

    setSubmitting(true);
    try {
      if (isEditMode && editingFavourite && onUpdate) {
        const res = await onUpdate(editingFavourite.favourite_id, {
          place_name: trimmedName,
          address: trimmedAddr,
          category,
          latitude: latNum,
          longitude: lngNum,
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onClose();
      } else {
        const res = await onCreate({
          place_name: trimmedName,
          latitude: latNum,
          longitude: lngNum,
          address: trimmedAddr,
          category,
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4">
      <div className="glass-panel w-full max-w-lg rounded-2xl border border-cyan-500/30 shadow-2xl p-6 text-slate-100 space-y-4">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
              <Heart className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {isEditMode ? 'Edit Favourite Place' : 'Add Favourite Place'}
              </h2>
              <p className="text-xs text-slate-400">
                {isEditMode
                  ? 'Rename or recategorize your saved Bengaluru location.'
                  : 'Search any Bengaluru place or save custom coordinates.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isEditMode && (
            <div className="relative">
              <label className="text-xs font-medium text-slate-300 block mb-1.5">
                Search Bengaluru Location
              </label>
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900/70 border border-white/10 focus-within:border-cyan-400">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search Indiranagar, Christ University, Silk Board..."
                  className="bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none w-full"
                />
              </div>

              {suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-50 glass-dropdown rounded-xl p-1 shadow-2xl max-h-48 overflow-y-auto">
                  {suggestions.map(place => (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => handlePickSuggestion(place)}
                      className="w-full text-left p-2.5 hover:bg-blue-600/20 rounded-lg flex items-start gap-2 transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">
                          {place.name}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{place.address}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-slate-300 block mb-1.5">
              Favourite Label / Place Name
            </label>
            <input
              type="text"
              value={placeName}
              onChange={e => setPlaceName(e.target.value)}
              placeholder="e.g., Home – Indiranagar"
              className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              required
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-300 block mb-1.5">
              Address or Location Description
            </label>
            <input
              type="text"
              value={address}
              onChange={e => setAddress(e.target.value)}
              placeholder="100 Feet Road, Indiranagar, Bengaluru"
              className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-300 block mb-1.5">Category</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {FAVOURITE_CATEGORIES.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-medium border text-left transition-colors ${
                    category === cat
                      ? 'bg-blue-600/25 border-cyan-400/70 text-cyan-200'
                      : 'bg-slate-900/50 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1">
                Latitude
              </label>
              <input
                type="number"
                step="0.0001"
                value={latitude}
                onChange={e => setLatitude(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-900/70 border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-cyan-400 tabular-nums"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1">
                Longitude
              </label>
              <input
                type="number"
                step="0.0001"
                value={longitude}
                onChange={e => setLongitude(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-900/70 border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-cyan-400 tabular-nums"
              />
            </div>
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs font-semibold text-slate-300 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold flex items-center gap-2 disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isEditMode ? 'Save Changes' : 'Save Favourite'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
