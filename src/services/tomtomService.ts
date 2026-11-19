import { TomTomConfig } from '@tomtom-org/maps-sdk/core';
import type { Avoidable, Place as TomTomPlace, Routes, SearchPlaceProps } from '@tomtom-org/maps-sdk/core';
import {
  calculateRoute,
  discoverPlaces,
  reverseGeocode as ttReverseGeocode,
  type CalculateRouteParams,
} from '@tomtom-org/maps-sdk/services';
import { GeoPoint, Place, RoutePreferences } from '../utils/types.ts';
import { haversineDistanceKm } from '../utils/geoUtils.ts';

export const BENGALURU_COORDS: [number, number] = [77.5946, 12.9716]; // [lng, lat]

let configuredKey: string | null = null;

export function getTomTomApiKey(): string {
  return (import.meta.env.VITE_TOMTOM_API_KEY || '').trim();
}

export function hasTomTomApiKey(): boolean {
  const key = getTomTomApiKey();
  return (
    key.length >= 12 &&
    !key.includes('YOUR_') &&
    !key.includes('PLACEHOLDER') &&
    key !== 'undefined'
  );
}

export function ensureTomTomConfigured(): string | null {
  const key = getTomTomApiKey();
  if (!hasTomTomApiKey()) return null;
  if (configuredKey !== key) {
    TomTomConfig.instance.put({
      apiKey: key,
      language: 'en-GB',
      geopoliticalView: 'IN',
    });
    configuredKey = key;
  }
  return key;
}

function mapTomTomCategory(categories: string[] | undefined): {
  category: Place['category'];
  label: string;
} {
  const joined = (categories || []).join(' ').toLowerCase();
  if (joined.includes('restaurant') || joined.includes('cafe') || joined.includes('food')) {
    return { category: 'food', label: 'Food & Dining' };
  }
  if (joined.includes('park') || joined.includes('garden') || joined.includes('recreation')) {
    return { category: 'park', label: 'Park & Nature' };
  }
  if (joined.includes('university') || joined.includes('college') || joined.includes('school')) {
    return { category: 'college', label: 'University' };
  }
  if (joined.includes('hospital') || joined.includes('clinic') || joined.includes('medical')) {
    return { category: 'hospital', label: 'Hospital' };
  }
  if (joined.includes('railway') || joined.includes('metro') || joined.includes('station')) {
    return { category: 'metro', label: 'Transit Station' };
  }
  if (joined.includes('shop') || joined.includes('mall') || joined.includes('market')) {
    return { category: 'shopping', label: 'Shopping' };
  }
  if (joined.includes('hotel') || joined.includes('lodging')) {
    return { category: 'hotel', label: 'Hotel' };
  }
  return { category: 'landmark', label: 'Bengaluru Place' };
}

function toPathWisePlace(item: TomTomPlace<SearchPlaceProps>): Place {
  const [lng, lat] = item.geometry.coordinates;
  const props = item.properties;
  const poiName = props.poi?.name;
  const freeform = props.address?.freeformAddress || '';
  const name =
    poiName ||
    props.address?.streetName ||
    props.address?.municipalitySubdivision ||
    freeform.split(',')[0] ||
    `Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;

  const mapped = mapTomTomCategory(props.poi?.categories);

  return {
    id: `tt-${item.id || `${lat.toFixed(5)}-${lng.toFixed(5)}`}`,
    name,
    category: mapped.category,
    categoryLabel: mapped.label,
    address: freeform || 'Bengaluru, Karnataka, India',
    lat,
    lng,
    description: poiName ? mapped.label : 'TomTom Geocoded Location',
  };
}

export async function searchTomTomPlaces(
  query: string,
  signal?: AbortSignal
): Promise<{ places: Place[]; error?: string }> {
  if (!ensureTomTomConfigured()) {
    return { places: [] };
  }

  try {
    const res = await discoverPlaces({
      query,
      geoBias: {
        position: BENGALURU_COORDS,
        radiusMeters: 45000,
      },
      filters: {
        countries: ['IND'],
      },
      limit: 8,
      signal,
    });

    const places = (res.features || [])
      .map(toPathWisePlace)
      .filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lng));

    return { places };
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      return { places: [] };
    }
    const msg = err?.message || 'TomTom Search request failed.';
    return { places: [], error: msg };
  }
}

export async function reverseGeocodeTomTom(point: GeoPoint): Promise<Place | null> {
  if (!ensureTomTomConfigured()) return null;

  try {
    const res = await ttReverseGeocode({
      position: [point.lng, point.lat],
    });
    const addr = res.properties?.address;
    if (!addr) return null;

    const withinBengaluru =
      haversineDistanceKm(point, { lat: BENGALURU_COORDS[1], lng: BENGALURU_COORDS[0] }) <= 55;

    const name =
      addr.streetName ||
      addr.municipalitySubdivision ||
      addr.municipality ||
      (addr.freeformAddress ? addr.freeformAddress.split(',')[0] : '') ||
      `Location (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)})`;

    return {
      id: `tt-rev-${Date.now()}`,
      name,
      category: 'landmark',
      categoryLabel: 'TomTom Geocoded',
      address:
        addr.freeformAddress ||
        (withinBengaluru
          ? 'Bengaluru, Karnataka, India'
          : `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`),
      lat: point.lat,
      lng: point.lng,
      description: 'TomTom Reverse Geocoded Address',
    };
  } catch {
    return null;
  }
}

export interface TomTomCalculatedRoutesResult {
  routes: Routes;
  distanceKm: number;
  durationMin: number;
  freeFlowDurationMin: number;
  trafficDelayMin: number;
  coordinates: [number, number][];
}

export async function calculateTomTomRoutes(params: {
  source: Place;
  destination: Place;
  preferences: RoutePreferences;
}): Promise<TomTomCalculatedRoutesResult | null> {
  if (!ensureTomTomConfigured()) return null;

  const { source, destination, preferences } = params;
  const routeType: NonNullable<CalculateRouteParams['costModel']>['routeType'] =
    preferences.profile === 'shortest'
      ? 'short'
      : preferences.preferParks || preferences.profile === 'cycling'
      ? 'thrilling'
      : 'fast';

  const avoid: Avoidable[] = [];
  if (preferences.avoidTolls) avoid.push('tollRoads');
  if (preferences.avoidHighways) avoid.push('motorways');

  const routes = await calculateRoute({
    locations: [
      [source.lng, source.lat],
      [destination.lng, destination.lat],
    ],
    computeTravelTimeFor: 'all',
    maxAlternatives: 2,
    guidance: { type: 'coded' },
    costModel: {
      routeType,
      ...(avoid.length > 0 ? { avoid } : {}),
      traffic: preferences.trafficAware === false ? 'historical' : 'live',
    },
  });

  const primary = routes.features?.[0];
  if (!primary) return null;

  const summary = primary.properties.summary;
  const distanceKm = Number(((summary.lengthInMeters || 0) / 1000).toFixed(2));
  const durationMin = Number(((summary.travelTimeInSeconds || 0) / 60).toFixed(1));
  const noTrafficSec = summary.noTrafficTravelTimeInSeconds ?? summary.travelTimeInSeconds ?? 0;
  const freeFlowDurationMin = Number((noTrafficSec / 60).toFixed(1));
  const delaySec =
    typeof summary.trafficDelayInSeconds === 'number'
      ? summary.trafficDelayInSeconds
      : Math.max(0, (summary.travelTimeInSeconds || 0) - noTrafficSec);
  const trafficDelayMin = Number((Math.max(0, delaySec) / 60).toFixed(1));
  const coordinates = (primary.geometry?.coordinates || []) as [number, number][];

  return {
    routes,
    distanceKm,
    durationMin,
    freeFlowDurationMin,
    trafficDelayMin,
    coordinates,
  };
}
