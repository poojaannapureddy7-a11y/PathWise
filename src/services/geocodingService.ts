import { Place, GeoPoint } from '../utils/types.ts';
import { BENGALURU_PLACES } from '../data/bengaluruPlaces.ts';
import { haversineDistanceKm } from '../utils/geoUtils.ts';
import {
  hasTomTomApiKey,
  reverseGeocodeTomTom,
  searchTomTomPlaces,
} from './tomtomService.ts';

// Central Bengaluru coordinates for search bias
const BENGALURU_CENTER_LAT = 12.9716;
const BENGALURU_CENTER_LNG = 77.5946;

export interface LocationSearchResult {
  places: Place[];
  fromApi: boolean;
  provider?: 'tomtom' | 'photon' | 'local';
  error?: string;
}

/**
 * Searches Bengaluru places using:
 * 1) Local curated Bengaluru landmark index (instant relevance)
 * 2) TomTom Places Search / Geocoding API (when VITE_TOMTOM_API_KEY is configured)
 * 3) OpenStreetMap Photon API fallback (when TomTom API key is unavailable)
 */
export async function searchLocationsWithStatus(query: string): Promise<LocationSearchResult> {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) return { places: [], fromApi: false, provider: 'local' };

  const localMatches = BENGALURU_PLACES.filter(place => {
    return (
      place.name.toLowerCase().includes(cleanQuery) ||
      place.address.toLowerCase().includes(cleanQuery) ||
      place.categoryLabel.toLowerCase().includes(cleanQuery)
    );
  });

  if (hasTomTomApiKey()) {
    const ttRes = await searchTomTomPlaces(query);
    if (ttRes.places.length > 0) {
      const combined = [...localMatches];
      for (const tp of ttRes.places) {
        if (
          !combined.some(
            c =>
              c.name.toLowerCase() === tp.name.toLowerCase() ||
              haversineDistanceKm({ lat: c.lat, lng: c.lng }, { lat: tp.lat, lng: tp.lng }) < 0.18
          )
        ) {
          combined.push(tp);
        }
      }
      return { places: combined.slice(0, 8), fromApi: true, provider: 'tomtom' };
    }
    if (ttRes.error && localMatches.length === 0) {
      return {
        places: [],
        fromApi: false,
        provider: 'tomtom',
        error: `TomTom Search error: ${ttRes.error}`,
      };
    }
  }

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
          const address = [props.street, props.suburb, props.city || 'Bengaluru']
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
          return p.lat >= 12.6 && p.lat <= 13.4 && p.lng >= 77.3 && p.lng <= 77.9;
        });

      const combined = [...localMatches];
      for (const pr of photonResults) {
        if (
          !combined.some(
            c => haversineDistanceKm({ lat: c.lat, lng: c.lng }, { lat: pr.lat, lng: pr.lng }) < 0.25
          )
        ) {
          combined.push(pr);
        }
      }
      return { places: combined.slice(0, 8), fromApi: true, provider: 'photon' };
    }
    return {
      places: localMatches.slice(0, 8),
      fromApi: false,
      provider: 'local',
      error: localMatches.length === 0 ? 'Location search service returned an unexpected response.' : undefined,
    };
  } catch (err) {
    console.warn('Geocoding API unavailable, using local place index:', err);
    return {
      places: localMatches.slice(0, 8),
      fromApi: false,
      provider: 'local',
      error:
        localMatches.length === 0
          ? 'Could not reach online geocoding service and no local Bengaluru matches were found.'
          : undefined,
    };
  }
}

/**
 * Searches places using TomTom / Photon API with instant curated Bengaluru matches.
 */
export async function searchLocations(query: string): Promise<Place[]> {
  const res = await searchLocationsWithStatus(query);
  return res.places;
}

/**
 * Reverse geocodes any GPS or clicked coordinate to a readable place name and address.
 */
export async function reverseGeocode(point: GeoPoint): Promise<Place> {
  if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) {
    throw new Error('Invalid coordinates provided for reverse geocoding.');
  }

  // Check if close to known curated Bengaluru landmark
  const nearbyKnown = BENGALURU_PLACES.find(p => {
    return haversineDistanceKm(point, { lat: p.lat, lng: p.lng }) < 0.28;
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

  // Prefer TomTom Reverse Geocoding when configured
  if (hasTomTomApiKey()) {
    const ttPlace = await reverseGeocodeTomTom(point);
    if (ttPlace) return ttPlace;
  }

  const withinBengaluru =
    haversineDistanceKm(point, { lat: BENGALURU_CENTER_LAT, lng: BENGALURU_CENTER_LNG }) <= 45;

  try {
    const response = await fetch(
      `https://photon.komoot.io/reverse?lat=${point.lat}&lon=${point.lng}`,
      { signal: AbortSignal.timeout(3500) }
    );
    if (response.ok) {
      const data = await response.json();
      const first = data.features?.[0];
      if (first) {
        const props = first.properties || {};
        const locality = props.city || props.town || props.village || props.county;
        const name =
          props.name ||
          props.street ||
          props.suburb ||
          locality ||
          `Location (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)})`;
        const addressParts = [
          props.street,
          props.suburb || props.district,
          locality,
          props.state,
          props.country,
        ].filter(Boolean);
        const uniqueAddress = Array.from(new Set(addressParts)).join(', ');

        return {
          id: `rev-${Date.now()}`,
          name,
          category: 'landmark',
          categoryLabel: props.osm_value ? String(props.osm_value).replace('_', ' ') : 'GPS Location',
          address:
            uniqueAddress ||
            (withinBengaluru
              ? 'Bengaluru, Karnataka'
              : `${point.lat.toFixed(4)}°, ${point.lng.toFixed(4)}°`),
          lat: point.lat,
          lng: point.lng,
          description: 'Geocoded coordinates',
        };
      }
    }
  } catch (err) {
    console.warn('Reverse geocode error:', err);
  }

  return {
    id: `rev-${Date.now()}`,
    name: `Location (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)})`,
    category: 'landmark',
    categoryLabel: 'Custom Point',
    address: withinBengaluru
      ? `Bengaluru (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)})`
      : `Coordinates: ${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`,
    lat: point.lat,
    lng: point.lng,
    description: 'Custom coordinates',
  };
}

