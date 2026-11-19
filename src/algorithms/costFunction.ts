import { GraphEdge, RoutePreferences } from '../utils/types.ts';
import { getEdgeTrafficMultiplier } from '../services/trafficService.ts';
import { haversineDistanceKm } from '../utils/geoUtils.ts';
import { Graph } from './Graph.ts';

export interface EdgeCostResult {
  totalCost: number;
  breakdown: {
    distanceCost: number;
    timeCost: number;
    turnCost: number;
    preferenceCost: number;
  };
}

const DISTANCE_NORM = 1.0;
const TIME_NORM = 3.2;

/**
 * Calculates normalized edge cost according to user preference weights and travel mode.
 * For standard navigation, costs remain strictly non-negative (>= 0.001) to preserve
 * Dijkstra and A* optimality guarantees.
 * Only isolated educational negative-weight demos pass edges with explicit `customWeight`.
 */
export function calculateEdgeCost(
  edge: GraphEdge,
  prefs: RoutePreferences,
  edgePenaltyMultiplier: number = 1.0,
  allowNegativeCustomWeight: boolean = false
): EdgeCostResult {
  if (allowNegativeCustomWeight && typeof edge.customWeight === 'number') {
    return {
      totalCost: edge.customWeight,
      breakdown: {
        distanceCost: edge.customWeight,
        timeCost: 0,
        turnCost: 0,
        preferenceCost: 0,
      },
    };
  }

  const weightSum = Math.max(
    0.05,
    prefs.distanceWeight + prefs.timeWeight + prefs.turnWeight + prefs.preferenceWeight
  );
  const wD = prefs.distanceWeight / weightSum;
  const wT = prefs.timeWeight / weightSum;
  const wR = prefs.turnWeight / weightSum;
  const wP = prefs.preferenceWeight / weightSum;

  // 1. Normalized Distance component
  const normalizedDistance = edge.distanceKm / DISTANCE_NORM;
  const distanceCost = wD * normalizedDistance * 1.4;

  // 2. Travel time adjusted for mode & live Bengaluru traffic
  let effectiveTimeMin = edge.travelTimeMin;
  const traffic = getEdgeTrafficMultiplier(edge);

  if (prefs.travelMode === 'walking') {
    effectiveTimeMin = (edge.distanceKm / 4.5) * 60;
  } else if (prefs.travelMode === 'cycling') {
    effectiveTimeMin = (edge.distanceKm / 15) * 60;
  } else if (prefs.travelMode === 'transit') {
    if (edge.transitInfo) {
      const waitMin = edge.transitInfo.waitTimeMin || 0;
      if (edge.transitInfo.lineType === 'metro') {
        // Dedicated grade-separated rail is unaffected by surface road traffic
        effectiveTimeMin = edge.travelTimeMin + waitMin * 0.75;
      } else if (edge.transitInfo.lineType === 'bus') {
        const busTrafficFactor =
          prefs.trafficAware !== false ? 1 + (traffic.multiplier - 1) * 0.65 : 1.0;
        effectiveTimeMin = edge.travelTimeMin * busTrafficFactor + waitMin * 0.8;
      } else {
        effectiveTimeMin = (edge.distanceKm / 4.5) * 60 + waitMin;
      }
    } else {
      effectiveTimeMin = (edge.distanceKm / 4.5) * 60;
    }
  } else if (prefs.trafficAware !== false && prefs.travelMode === 'driving') {
    effectiveTimeMin = edge.travelTimeMin * traffic.multiplier;
    if (prefs.preferLessTraffic) {
      effectiveTimeMin *=
        traffic.severity === 'severe' ? 1.55 : traffic.severity === 'heavy' ? 1.3 : 1.0;
    }
  }

  const normalizedTime = effectiveTimeMin / TIME_NORM;
  const timeCost = wT * normalizedTime * 1.4;

  // 3. Turn & Intersection Complexity component
  const turnCost = wR * ((edge.turnPenalty || 0.2) * 5.2 + 0.08);

  // 4. Dynamic Preference Penalty based on toggles & mode
  let rawPreferencePenalty = edge.preferencePenalty || 0;

  if (prefs.preferLessTraffic && prefs.travelMode === 'driving') {
    if (traffic.severity === 'severe') {
      rawPreferencePenalty += 6.5;
    } else if (traffic.severity === 'heavy') {
      rawPreferencePenalty += 3.8;
    } else if (traffic.severity === 'moderate') {
      rawPreferencePenalty += 1.5;
    } else {
      rawPreferencePenalty += 0.05;
    }
  }

  if (prefs.avoidTolls && edge.isToll && prefs.travelMode === 'driving') {
    rawPreferencePenalty += 18.0;
  }

  if (prefs.avoidHighways && edge.roadType === 'highway' && prefs.travelMode === 'driving') {
    rawPreferencePenalty += 5.5;
  }

  if (prefs.preferParks && (prefs.travelMode === 'walking' || prefs.travelMode === 'cycling' || prefs.travelMode === 'driving')) {
    if (edge.roadType === 'scenic_park') {
      rawPreferencePenalty -= 1.4;
    } else {
      rawPreferencePenalty += 0.95;
    }
  }

  if (prefs.travelMode === 'cycling' || (prefs.preferCyclePaths && prefs.travelMode !== 'transit')) {
    const cyclePenalty = (1 - edge.cycleSuitability) * 3.4;
    rawPreferencePenalty += cyclePenalty;
    if (edge.roadType === 'highway') {
      rawPreferencePenalty += 6.0;
    }
  }

  if (prefs.travelMode === 'walking' || (prefs.preferPedestrian && prefs.travelMode !== 'transit')) {
    const walkPenalty = (1 - edge.walkSuitability) * 3.8;
    rawPreferencePenalty += walkPenalty;
    if (edge.roadType === 'highway') {
      rawPreferencePenalty += 8.5;
    }
  }

  if (prefs.travelMode === 'transit' && edge.transitInfo) {
    if (edge.transitInfo.lineType === 'walk_transfer') {
      rawPreferencePenalty += 0.85; // Slight friction for transfers
    } else if (edge.transitInfo.lineType === 'metro') {
      rawPreferencePenalty += 0.1; // High reliability preference
    } else {
      rawPreferencePenalty += prefs.preferLessTraffic ? 0.95 : 0.45;
    }
  }

  if (
    !prefs.preferLessTraffic &&
    !prefs.avoidTolls &&
    !prefs.avoidHighways &&
    !prefs.preferParks &&
    prefs.travelMode === 'driving'
  ) {
    const roadComfortPenalty =
      edge.roadType === 'scenic_park'
        ? 0.02
        : traffic.severity === 'severe'
        ? 4.2
        : traffic.severity === 'heavy'
        ? 2.2
        : traffic.severity === 'moderate'
        ? 0.75
        : edge.roadType === 'local'
        ? 0.45
        : 0.12;
    rawPreferencePenalty += roadComfortPenalty;
  }

  const normalizedPrefPenalty = Math.max(0.02, rawPreferencePenalty);
  const preferenceCost = wP * normalizedPrefPenalty * 1.9;

  const baseCost = distanceCost + timeCost + turnCost + preferenceCost;
  const totalCost = Math.max(0.001, baseCost * edgePenaltyMultiplier);

  return {
    totalCost,
    breakdown: {
      distanceCost: Number(distanceCost.toFixed(3)),
      timeCost: Number(timeCost.toFixed(3)),
      turnCost: Number(turnCost.toFixed(3)),
      preferenceCost: Number(preferenceCost.toFixed(3)),
    },
  };
}

/**
 * Admissible and consistent A* heuristic h(n) in the exact same normalized cost units
 * produced by `calculateEdgeCost`.
 *
 * Proof of admissibility:
 * - Straight-line Haversine distance <= sum of actual edge distances along any path.
 * - Mode max speed upper-bounds every edge's effective speed, so straight-line min travel time
 *   <= sum of actual effective edge times along any path.
 * - Turn cost and preference cost are strictly non-negative, so dropping them keeps h(n) <= true cost.
 */
export function calculateAdmissibleHeuristic(
  nodeId: string,
  targetNodeId: string,
  graph: Graph,
  prefs: RoutePreferences
): number {
  if (nodeId === targetNodeId) return 0;
  const node = graph.getNode(nodeId);
  const target = graph.getNode(targetNodeId);
  if (!node || !target) return 0;

  const straightLineKm = haversineDistanceKm(
    { lat: node.lat, lng: node.lng },
    { lat: target.lat, lng: target.lng }
  );

  const weightSum = Math.max(
    0.05,
    prefs.distanceWeight + prefs.timeWeight + prefs.turnWeight + prefs.preferenceWeight
  );
  const wD = prefs.distanceWeight / weightSum;
  const wT = prefs.timeWeight / weightSum;

  const maxSpeedKmh =
    prefs.travelMode === 'walking'
      ? 4.5
      : prefs.travelMode === 'cycling'
      ? 15.0
      : prefs.travelMode === 'transit'
      ? 72.0
      : 95.0; // Strictly >= max driving speed even during off-peak night flow

  const minTimeMin = (straightLineKm / maxSpeedKmh) * 60;
  const hDist = wD * (straightLineKm / DISTANCE_NORM) * 1.4;
  const hTime = wT * (minTimeMin / TIME_NORM) * 1.4;

  return Math.max(0, hDist + hTime);
}

export function getDefaultPreferences(
  profile: RoutePreferences['profile'],
  mode: RoutePreferences['travelMode'] = 'driving'
): RoutePreferences {
  const base: RoutePreferences = {
    profile,
    distanceWeight: 0.35,
    timeWeight: 0.45,
    turnWeight: 0.1,
    preferenceWeight: 0.1,
    avoidTolls: false,
    avoidHighways: false,
    preferParks: false,
    preferCyclePaths: mode === 'cycling',
    preferPedestrian: mode === 'walking',
    preferLessTraffic: false,
    travelMode: mode,
    trafficAware: true,
  };

  switch (profile) {
    case 'fastest':
      return {
        ...base,
        distanceWeight: 0.12,
        timeWeight: 0.76,
        turnWeight: 0.06,
        preferenceWeight: 0.06,
      };
    case 'shortest':
      return {
        ...base,
        distanceWeight: 0.84,
        timeWeight: 0.06,
        turnWeight: 0.05,
        preferenceWeight: 0.05,
      };
    case 'less_traffic':
      return {
        ...base,
        distanceWeight: 0.15,
        timeWeight: 0.45,
        turnWeight: 0.05,
        preferenceWeight: 0.35,
        preferLessTraffic: true,
        trafficAware: true,
      };
    case 'balanced':
      return {
        ...base,
        distanceWeight: 0.35,
        timeWeight: 0.4,
        turnWeight: 0.1,
        preferenceWeight: 0.15,
      };
    case 'fewer_turns':
      return {
        ...base,
        distanceWeight: 0.14,
        timeWeight: 0.1,
        turnWeight: 0.72,
        preferenceWeight: 0.04,
      };
    case 'avoid_tolls':
      return {
        ...base,
        distanceWeight: 0.25,
        timeWeight: 0.3,
        turnWeight: 0.1,
        preferenceWeight: 0.35,
        avoidTolls: true,
      };
    case 'walking':
      return {
        ...base,
        travelMode: 'walking',
        distanceWeight: 0.35,
        timeWeight: 0.2,
        turnWeight: 0.05,
        preferenceWeight: 0.4,
        preferPedestrian: true,
        preferParks: true,
      };
    case 'cycling':
      return {
        ...base,
        travelMode: 'cycling',
        distanceWeight: 0.3,
        timeWeight: 0.3,
        turnWeight: 0.1,
        preferenceWeight: 0.3,
        preferCyclePaths: true,
      };
    case 'transit':
      return {
        ...base,
        travelMode: 'transit',
        distanceWeight: 0.12,
        timeWeight: 0.56,
        turnWeight: 0.04,
        preferenceWeight: 0.28,
        trafficAware: true,
      };
    case 'custom':
    default:
      return base;
  }
}
