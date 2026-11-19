import { useState, useEffect, useCallback } from 'react';
import { FavouriteCategory, FavouritePlace, Place } from '../utils/types.ts';
import { haversineDistanceKm } from '../utils/geoUtils.ts';
import { useAuth } from '../context/AuthContext.tsx';

export interface CreateFavouriteInput {
  place_name: string;
  latitude: number;
  longitude: number;
  address: string;
  category: FavouriteCategory;
}

export interface UpdateFavouriteInput {
  place_name?: string;
  address?: string;
  category?: FavouriteCategory;
  latitude?: number;
  longitude?: number;
}

export function favouriteToPlace(fav: FavouritePlace): Place {
  return {
    id: `fav-${fav.favourite_id}`,
    name: fav.place_name,
    category: fav.category === 'College / University' ? 'college' : 'landmark',
    categoryLabel: fav.category,
    address: fav.address,
    lat: fav.latitude,
    lng: fav.longitude,
    description: `Saved under ${fav.category}`,
  };
}

export function useFavourites() {
  const { user, authFetch } = useAuth();
  const [favourites, setFavourites] = useState<FavouritePlace[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshFavourites = useCallback(async () => {
    if (!user) {
      setFavourites([]);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await authFetch('/api/favourites');
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load favourite places.');
        return;
      }
      setFavourites(Array.isArray(data.favourites) ? data.favourites : []);
    } catch {
      setError('Network error while loading favourite places.');
    } finally {
      setIsLoading(false);
    }
  }, [user, authFetch]);

  useEffect(() => {
    refreshFavourites();
  }, [refreshFavourites]);

  const addFavourite = useCallback(
    async (
      input: CreateFavouriteInput
    ): Promise<{ ok: true; favourite: FavouritePlace } | { ok: false; error: string }> => {
      try {
        const res = await authFetch('/api/favourites', {
          method: 'POST',
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (!res.ok) {
          return {
            ok: false,
            error: data.error || 'Could not save favourite place.',
          };
        }
        const created = data.favourite as FavouritePlace;
        setFavourites(prev => [created, ...prev]);
        return { ok: true, favourite: created };
      } catch {
        return { ok: false, error: 'Network error while saving favourite place.' };
      }
    },
    [authFetch]
  );

  const updateFavourite = useCallback(
    async (
      favouriteId: string,
      patch: UpdateFavouriteInput
    ): Promise<{ ok: true; favourite: FavouritePlace } | { ok: false; error: string }> => {
      try {
        const res = await authFetch(`/api/favourites/${encodeURIComponent(favouriteId)}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        const data = await res.json();
        if (!res.ok) {
          return {
            ok: false,
            error: data.error || 'Could not update favourite place.',
          };
        }
        const updated = data.favourite as FavouritePlace;
        setFavourites(prev =>
          prev.map(item => (item.favourite_id === favouriteId ? updated : item))
        );
        return { ok: true, favourite: updated };
      } catch {
        return { ok: false, error: 'Network error while updating favourite place.' };
      }
    },
    [authFetch]
  );

  const removeFavourite = useCallback(
    async (favouriteId: string): Promise<{ ok: true } | { ok: false; error: string }> => {
      try {
        const res = await authFetch(`/api/favourites/${encodeURIComponent(favouriteId)}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (!res.ok) {
          return {
            ok: false,
            error: data.error || 'Could not remove favourite place.',
          };
        }
        setFavourites(prev => prev.filter(item => item.favourite_id !== favouriteId));
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while removing favourite place.' };
      }
    },
    [authFetch]
  );

  const findMatchingFavourite = useCallback(
    (place: Place | null): FavouritePlace | undefined => {
      if (!place) return undefined;
      const lower = place.name.trim().toLowerCase();
      return favourites.find(fav => {
        if (fav.place_name.trim().toLowerCase() === lower) return true;
        const distKm = haversineDistanceKm(
          { lat: fav.latitude, lng: fav.longitude },
          { lat: place.lat, lng: place.lng }
        );
        return distKm <= 0.035;
      });
    },
    [favourites]
  );

  const togglePlaceFavourite = useCallback(
    async (
      place: Place,
      category: FavouriteCategory = 'Frequently Visited'
    ): Promise<{ ok: true; action: 'added' | 'removed' } | { ok: false; error: string }> => {
      const existing = findMatchingFavourite(place);
      if (existing) {
        const res = await removeFavourite(existing.favourite_id);
        if (!res.ok) return res;
        return { ok: true, action: 'removed' };
      }
      const res = await addFavourite({
        place_name: place.name,
        latitude: place.lat,
        longitude: place.lng,
        address: place.address,
        category,
      });
      if (!res.ok) return res;
      return { ok: true, action: 'added' };
    },
    [findMatchingFavourite, removeFavourite, addFavourite]
  );

  return {
    favourites,
    isLoading,
    error,
    refreshFavourites,
    addFavourite,
    updateFavourite,
    removeFavourite,
    findMatchingFavourite,
    togglePlaceFavourite,
  };
}
