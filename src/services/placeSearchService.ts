import { Place, GeoPoint } from '../utils/types.ts';
import { BENGALURU_PLACES } from '../data/bengaluruPlaces.ts';
import { haversineDistanceKm } from '../utils/geoUtils.ts';

export type PlaceCategoryFilter =
  | 'all'
  | 'food'
  | 'park'
  | 'college'
  | 'metro'
  | 'shopping'
  | 'hospital'
  | 'tech_park'
  | 'landmark'
  | 'transit';

export function getExplorePlaces(
  category: PlaceCategoryFilter = 'all',
  searchQuery: string = '',
  referencePoint?: GeoPoint
): (Place & { distanceKm?: number })[] {
  let list = [...BENGALURU_PLACES];

  if (category !== 'all') {
    list = list.filter(p => p.category === category);
  }

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    list = list.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.address.toLowerCase().includes(q) ||
      p.categoryLabel.toLowerCase().includes(q)
    );
  }

  if (referencePoint) {
    const withDist = list.map(p => ({
      ...p,
      distanceKm: Number(haversineDistanceKm(referencePoint, { lat: p.lat, lng: p.lng }).toFixed(1)),
    }));
    withDist.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    return withDist;
  }

  return list;
}
