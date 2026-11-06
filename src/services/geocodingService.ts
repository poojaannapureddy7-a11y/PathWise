import { Place, GeoPoint } from '../utils/types.ts';
import { BENGALURU_PLACES } from '../data/bengaluruPlaces.ts';
import { haversineDistanceKm } from '../utils/geoUtils.ts';

// Central Bengaluru bounding box for search bias
const BENGALURU_CENTER_LAT = 12.9716;
const BENGALURU_CENTER_LNG = 77.5946;

/**
 * Searches places using Photon API, with instant local fuzzy match fallback.
 */
export async function searchLocations(query: string): Promise<Place[]> {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) return [];

  // 1. Instant local database match
  const localMatches = BENGALURU_PLACES.filter(place => {
    return (
      place.name.toLowerCase().includes(cleanQuery) ||
      place.address.toLowerCase().includes(cleanQuery) ||
      place.categoryLabel.toLowerCase().includes(cleanQuery)
    );
  });

  // 2. Fetch from Photon Geocoding API with Bengaluru bias
  try {
    const encoded = encodeURIComponent(`${query} Bengaluru`);
    const response = await fetch(
      `https://photon.komoot.io/api/?q=${encoded}&lat=${BENGALURU_CENTER_LAT}&lon=${BENGALURU_CENTER_LNG}&limit=6`,
      { signal: AbortSignal.timeout(3500) }
    );

    if (response.ok) {
      const data = await response.json();
      const photonResults: Place[] = (data.features || [])
        .map((feat: any, idx: number) => {
          const props = feat.properties || {};
          const coords = feat.geometry?.coordinates || [0, 0];
          const name = props.name || props.street || query;
          const address = [props.street, props.suburb, props.city, 'Bengaluru']
            .filter(Boolean)
            .join(', ');

          return {
            id: `photon-${props.osm_id || idx}-${Date.now()}`,
            name,
            category: (props.osm_value === 'college' || props.osm_value === 'university'
              ? 'college'
              : props.osm_value === 'park'
              ? 'park'
              : props.osm_value === 'hospital'
              ? 'hospital'
              : props.osm_value === 'subway' || props.osm_value === 'station'
              ? 'metro'
              : 'landmark') as Place['category'],
            categoryLabel: props.osm_value ? props.osm_value.replace('_', ' ') : 'Place',
            address: address || 'Bengaluru, Karnataka',
            lat: coords[1],
            lng: coords[0],
            description: props.type || 'Location in Bengaluru',
          };
        })
        .filter((p: Place) => {
          // Filter to roughly Karnataka / Bengaluru region (lat 12.5 - 13.5, lng 77.2 - 77.9)
          return p.lat >= 12.6 && p.lat <= 13.4 && p.lng >= 77.3 && p.lng <= 77.9;
        });

      // Combine with local matches, avoiding duplicates
      const combined = [...localMatches];
      for (const pr of photonResults) {
        if (!combined.some(c => haversineDistanceKm({ lat: c.lat, lng: c.lng }, { lat: pr.lat, lng: pr.lng }) < 0.25)) {
          combined.push(pr);
        }
      }
      return combined.slice(0, 8);
    }
  } catch (err) {
    // Network or timeout: fallback gracefully to local matches
    console.warn('Geocoding API unavailable, using local place index:', err);
  }

  return localMatches.slice(0, 8);
}

/**
 * Reverse geocodes coordinates to a readable address and place name.
 */
export async function reverseGeocode(point: GeoPoint): Promise<Place> {
  // Check if close to known place
  const nearbyKnown = BENGALURU_PLACES.find(p => {
    return haversineDistanceKm(point, { lat: p.lat, lng: p.lng }) < 0.3;
  });

  if (nearbyKnown) {
    return {
      ...nearbyKnown,
      id: `picked-${Date.now()}`,
      lat: point.lat,
      lng: point.lng,
      name: `${nearbyKnown.name} (Nearby)`,
    };
  }

  try {
    const response = await fetch(
      `https://photon.komoot.io/reverse?lat=${point.lat}&lon=${point.lng}`,
      { signal: AbortSignal.timeout(3000) }
    );
    if (response.ok) {
      const data = await response.json();
      const first = data.features?.[0];
      if (first) {
        const props = first.properties || {};
        const name = props.name || props.street || `Location (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)})`;
        const address = [props.street, props.suburb, props.city || 'Bengaluru'].filter(Boolean).join(', ');
        return {
          id: `rev-${Date.now()}`,
          name,
          category: 'landmark',
          categoryLabel: props.osm_value || 'Selected Point',
          address: address || 'Bengaluru, Karnataka',
          lat: point.lat,
          lng: point.lng,
          description: 'Custom selected point on map',
        };
      }
    }
  } catch (err) {
    console.warn('Reverse geocode error:', err);
  }

  return {
    id: `rev-${Date.now()}`,
    name: `Selected Location (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)})`,
    category: 'landmark',
    categoryLabel: 'Custom Point',
    address: 'Bengaluru, Karnataka',
    lat: point.lat,
    lng: point.lng,
    description: 'Custom coordinates on Bengaluru map',
  };
}
