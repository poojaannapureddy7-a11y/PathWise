import { GeoPoint, TurnInstruction } from './types.ts';

const EARTH_RADIUS_KM = 6371.0088;

/**
 * Calculates great-circle distance between two coordinates using the Haversine formula.
 */
export function haversineDistanceKm(p1: GeoPoint, p2: GeoPoint): number {
  const dLat = toRadians(p2.lat - p1.lat);
  const dLng = toRadians(p2.lng - p1.lng);
  const lat1 = toRadians(p1.lat);
  const lat2 = toRadians(p2.lat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_KM * c;
}

export function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

/**
 * Calculates the forward azimuth / initial bearing from p1 to p2 in degrees (0 - 360).
 */
export function calculateBearing(p1: GeoPoint, p2: GeoPoint): number {
  const lat1 = toRadians(p1.lat);
  const lat2 = toRadians(p2.lat);
  const dLng = toRadians(p2.lng - p1.lng);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);

  const brng = toDegrees(Math.atan2(y, x));
  return (brng + 360) % 360;
}

/**
 * Classifies turn type based on bearing angle difference.
 */
export function classifyTurn(prevBearing: number, nextBearing: number): TurnInstruction['type'] {
  let diff = (nextBearing - prevBearing + 360) % 360;
  if (diff > 180) diff -= 360; // -180 to +180

  if (Math.abs(diff) <= 20) return 'straight';
  if (diff > 20 && diff <= 55) return 'slight_right';
  if (diff > 55 && diff <= 135) return 'turn_right';
  if (diff < -20 && diff >= -55) return 'slight_left';
  if (diff < -55 && diff >= -135) return 'turn_left';
  return 'u_turn';
}

/**
 * Formats distance cleanly (e.g. 850 m or 4.2 km).
 */
export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

/**
 * Formats duration cleanly (e.g. 14 min or 1 hr 25 min).
 */
export function formatDuration(durationMin: number): string {
  const rounded = Math.round(durationMin);
  if (rounded < 60) {
    return `${Math.max(1, rounded)} min`;
  }
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins > 0 ? `${hours} hr ${mins} min` : `${hours} hr`;
}

/**
 * Interpolates extra points between two coordinates for smoother visual curves on the 3D map.
 */
export function interpolatePoints(p1: [number, number], p2: [number, number], steps: number = 2): [number, number][] {
  const result: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const fraction = i / steps;
    const lng = p1[0] + (p2[0] - p1[0]) * fraction;
    const lat = p1[1] + (p2[1] - p1[1]) * fraction;
    result.push([lng, lat]);
  }
  return result;
}

export const SAME_LOCATION_ERROR =
  'Starting point and destination are the same. Please select a different destination.';

export const BENGALURU_CENTER_POINT: GeoPoint = {
  lat: 12.9716,
  lng: 77.5946,
};

export function isValidGeoPoint(point: GeoPoint | null | undefined): point is GeoPoint {
  if (!point) return false;
  return (
    typeof point.lat === 'number' &&
    typeof point.lng === 'number' &&
    Number.isFinite(point.lat) &&
    Number.isFinite(point.lng) &&
    point.lat >= -90 &&
    point.lat <= 90 &&
    point.lng >= -180 &&
    point.lng <= 180
  );
}

export function isWithinBengaluruCoverage(point: GeoPoint | null | undefined): boolean {
  if (!isValidGeoPoint(point)) return false;
  return haversineDistanceKm(point, BENGALURU_CENTER_POINT) <= 60;
}

function isEphemeralPlaceId(id: string): boolean {
  return (
    id.startsWith('rev-') ||
    id.startsWith('picked-') ||
    id.startsWith('photon-') ||
    id.startsWith('gps-') ||
    id.startsWith('custom-')
  );
}

function normalizeLabel(value?: string): string {
  return (value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Reliably determines whether two selected places refer to the same physical location
 * using canonical IDs, normalized coordinates (~30m threshold), or normalized place names.
 */
export function areLocationsIdentical(
  a: { id?: string; name?: string; address?: string; lat: number; lng: number } | null | undefined,
  b: { id?: string; name?: string; address?: string; lat: number; lng: number } | null | undefined
): boolean {
  if (!a || !b) return false;

  if (
    a.id &&
    b.id &&
    !isEphemeralPlaceId(a.id) &&
    !isEphemeralPlaceId(b.id) &&
    a.id === b.id
  ) {
    return true;
  }

  if (isValidGeoPoint(a) && isValidGeoPoint(b)) {
    const distKm = haversineDistanceKm({ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng });
    if (distKm < 0.03) {
      return true;
    }

    const nameA = normalizeLabel(a.name);
    const nameB = normalizeLabel(b.name);
    if (nameA && nameB && nameA === nameB && distKm < 0.35) {
      return true;
    }
  }

  return false;
}

