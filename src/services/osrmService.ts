import { GeoPoint, RouteResult, RouteTrafficSegment, TravelMode } from '../utils/types.ts';
import { haversineDistanceKm } from '../utils/geoUtils.ts';

const OSRM_BASE_URL = 'https://router.project-osrm.org/route/v1';

interface OsrmRouteGeometry {
  coordinates: [number, number][];
  distanceMeters: number;
  durationSec: number;
}

function getOsrmProfile(travelMode: TravelMode): 'driving' | 'cycling' | 'foot' {
  if (travelMode === 'cycling') return 'cycling';
  if (travelMode === 'walking') return 'foot';
  return 'driving';
}

function getCumulativeDistancesKm(coords: [number, number][]): number[] {
  if (coords.length === 0) return [];
  const dists = [0];
  for (let i = 1; i < coords.length; i++) {
    const segKm = haversineDistanceKm(
      { lat: coords[i - 1][1], lng: coords[i - 1][0] },
      { lat: coords[i][1], lng: coords[i][0] }
    );
    dists.push(dists[i - 1] + segKm);
  }
  return dists;
}

function getCoordinateAtFraction(coords: [number, number][], fraction: number): [number, number] {
  if (coords.length === 0) return [77.5946, 12.9716];
  if (coords.length === 1) return coords[0];
  const cum = getCumulativeDistancesKm(coords);
  const total = cum[cum.length - 1];
  if (total <= 0) return coords[Math.floor(coords.length * fraction)];
  const target = total * Math.max(0, Math.min(1, fraction));
  for (let i = 1; i < cum.length; i++) {
    if (cum[i] >= target) {
      return coords[i];
    }
  }
  return coords[coords.length - 1];
}

function minDistanceToPolylineKm(point: [number, number], polyline: [number, number][]): number {
  if (polyline.length === 0) return Infinity;
  let minKm = Infinity;
  // Sample polyline for fast proximity check
  const step = Math.max(1, Math.floor(polyline.length / 40));
  for (let i = 0; i < polyline.length; i += step) {
    const d = haversineDistanceKm(
      { lat: point[1], lng: point[0] },
      { lat: polyline[i][1], lng: polyline[i][0] }
    );
    if (d < minKm) minKm = d;
  }
  return minKm;
}

function areGeometriesSimilar(a: [number, number][], b: [number, number][]): boolean {
  if (a.length < 2 || b.length < 2) return false;
  const checks = [0.25, 0.5, 0.75];
  let totalDiff = 0;
  for (const frac of checks) {
    const pt = getCoordinateAtFraction(a, frac);
    totalDiff += minDistanceToPolylineKm(pt, b);
  }
  return totalDiff / checks.length < 0.45;
}

/**
 * Slices a high-resolution road-snapped polyline proportionally across the
 * route's trafficSegments so traffic colors align cleanly along actual streets
 * with zero gaps between adjacent segments.
 */
function sliceSnappedCoordsToTrafficSegments(
  snappedCoords: [number, number][],
  existingSegments: RouteTrafficSegment[]
): RouteTrafficSegment[] {
  if (snappedCoords.length < 2 || existingSegments.length === 0) {
    return existingSegments;
  }

  const cumSnapped = getCumulativeDistancesKm(snappedCoords);
  const totalSnappedKm = cumSnapped[cumSnapped.length - 1];
  if (totalSnappedKm <= 0) return existingSegments;

  const segLengths = existingSegments.map(seg => {
    const c = getCumulativeDistancesKm(seg.coordinates);
    return Math.max(0.05, c[c.length - 1] || 0.05);
  });
  const totalSegKm = segLengths.reduce((acc, v) => acc + v, 0);
  if (totalSegKm <= 0) return existingSegments;

  const updated: RouteTrafficSegment[] = [];
  let startIdx = 0;
  let runningFraction = 0;

  for (let s = 0; s < existingSegments.length; s++) {
    const seg = existingSegments[s];
    runningFraction += segLengths[s] / totalSegKm;
    const isLast = s === existingSegments.length - 1;
    const targetDist = totalSnappedKm * Math.min(1, runningFraction);

    let endIdx = startIdx;
    if (isLast) {
      endIdx = snappedCoords.length - 1;
    } else {
      while (endIdx < snappedCoords.length - 1 && cumSnapped[endIdx] < targetDist) {
        endIdx++;
      }
      if (endIdx <= startIdx && startIdx < snappedCoords.length - 1) {
        endIdx = startIdx + 1;
      }
    }

    const slice = snappedCoords.slice(startIdx, endIdx + 1);
    if (slice.length >= 2) {
      updated.push({
        ...seg,
        coordinates: slice,
      });
    } else if (startIdx < snappedCoords.length - 1) {
      updated.push({
        ...seg,
        coordinates: [snappedCoords[startIdx], snappedCoords[startIdx + 1]],
      });
    } else {
      updated.push(seg);
    }

    startIdx = Math.min(endIdx, snappedCoords.length - 1);
  }

  return updated;
}

async function fetchOsrmRoutes(
  waypoints: [number, number][],
  profile: 'driving' | 'cycling' | 'foot',
  alternatives: boolean,
  timeoutMs = 7000
): Promise<OsrmRouteGeometry[]> {
  if (waypoints.length < 2) return [];
  const coordPath = waypoints.map(([lng, lat]) => `${lng.toFixed(6)},${lat.toFixed(6)}`).join(';');
  const url = `${OSRM_BASE_URL}/${profile}/${coordPath}?overview=full&geometries=geojson&alternatives=${
    alternatives ? 'true' : 'false'
  }&continue_straight=true&steps=false`;

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];
    const json = await res.json();
    if (json?.code !== 'Ok' || !Array.isArray(json.routes)) return [];

    return json.routes
      .filter((r: any) => Array.isArray(r?.geometry?.coordinates) && r.geometry.coordinates.length >= 2)
      .map((r: any) => ({
        coordinates: r.geometry.coordinates as [number, number][],
        distanceMeters: Number(r.distance || 0),
        durationSec: Number(r.duration || 0),
      }));
  } catch {
    return [];
  } finally {
    globalThis.clearTimeout(timer);
  }
}

async function fetchOsrmWithFallback(
  waypoints: [number, number][],
  travelMode: TravelMode,
  alternatives: boolean
): Promise<OsrmRouteGeometry[]> {
  const primaryProfile = getOsrmProfile(travelMode);
  const routes = await fetchOsrmRoutes(waypoints, primaryProfile, alternatives);
  if (routes.length > 0 || primaryProfile === 'driving') {
    return routes;
  }
  return fetchOsrmRoutes(waypoints, 'driving', alternatives);
}

/**
 * Snaps calculated DSA route geometries onto real Bengaluru streets via the
 * public OSRM routing API while keeping all algorithm metrics, costs, and
 * traffic-density segment coloring intact.
 */
export async function snapRoutesWithOSRM(
  routes: RouteResult[],
  source: GeoPoint,
  destination: GeoPoint,
  travelMode: TravelMode
): Promise<RouteResult[]> {
  if (routes.length === 0) return routes;

  const directWaypoints: [number, number][] = [
    [source.lng, source.lat],
    [destination.lng, destination.lat],
  ];

  const directOsrmRoutes = await fetchOsrmWithFallback(directWaypoints, travelMode, true);
  if (directOsrmRoutes.length === 0) {
    return routes;
  }

  const primaryOsrm = directOsrmRoutes[0];
  const directDistKm = Math.max(0.5, primaryOsrm.distanceMeters / 1000);

  const snappedResults = await Promise.all(
    routes.map(async (route, idx) => {
      let chosenOsrm: OsrmRouteGeometry | null = null;

      if (idx === 0) {
        // Check if primary DSA corridor closely matches direct OSRM or took a deliberate detour (e.g. avoidTolls / lessTraffic)
        const midPt = getCoordinateAtFraction(route.coordinates, 0.5);
        const midDriftKm = minDistanceToPolylineKm(midPt, primaryOsrm.coordinates);

        if (midDriftKm <= 1.4 || route.coordinates.length < 3) {
          chosenOsrm = primaryOsrm;
        } else {
          // Check if one of OSRM's built-in alternatives matches the DSA corridor
          const matchingAlt = directOsrmRoutes.find(
            alt => minDistanceToPolylineKm(midPt, alt.coordinates) <= 1.2
          );
          if (matchingAlt) {
            chosenOsrm = matchingAlt;
          } else {
            const viaRoutes = await fetchOsrmWithFallback(
              [directWaypoints[0], midPt, directWaypoints[1]],
              travelMode,
              false
            );
            const candidate = viaRoutes[0];
            if (candidate && candidate.distanceMeters / 1000 <= directDistKm * 2.1) {
              chosenOsrm = candidate;
            } else {
              chosenOsrm = primaryOsrm;
            }
          }
        }
      } else {
        // Alternative DSA route: prefer distinct OSRM corridor or via-midpoint OSRM street snap
        const midPt = getCoordinateAtFraction(route.coordinates, 0.5);
        const directMatch = directOsrmRoutes.find(
          (alt, aIdx) => aIdx > 0 && minDistanceToPolylineKm(midPt, alt.coordinates) <= 1.3
        );
        if (directMatch) {
          chosenOsrm = directMatch;
        } else {
          const viaRoutes = await fetchOsrmWithFallback(
            [directWaypoints[0], midPt, directWaypoints[1]],
            travelMode,
            false
          );
          const candidate = viaRoutes[0];
          if (
            candidate &&
            candidate.distanceMeters / 1000 <= directDistKm * 2.2 &&
            !areGeometriesSimilar(candidate.coordinates, primaryOsrm.coordinates)
          ) {
            chosenOsrm = candidate;
          } else if (directOsrmRoutes[idx]) {
            chosenOsrm = directOsrmRoutes[idx];
          } else if (candidate && candidate.distanceMeters / 1000 <= directDistKm * 2.2) {
            chosenOsrm = candidate;
          } else {
            chosenOsrm = primaryOsrm;
          }
        }
      }

      if (!chosenOsrm || chosenOsrm.coordinates.length < 2) {
        return route;
      }

      const snappedCoords = chosenOsrm.coordinates;
      const snappedSegments = sliceSnappedCoordsToTrafficSegments(
        snappedCoords,
        route.trafficSegments || []
      );

      return {
        ...route,
        coordinates: snappedCoords,
        trafficSegments: snappedSegments,
      };
    })
  );

  return snappedResults;
}
