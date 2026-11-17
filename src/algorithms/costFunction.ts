import { GraphEdge, RoutePreferences } from '../utils/types.ts';
import { getEdgeTrafficMultiplier } from '../services/trafficService.ts';

export interface EdgeCostResult {
  totalCost: number;
  breakdown: {
    distanceCost: number;
    timeCost: number;
    turnCost: number;
    preferenceCost: number;
  };
}

/**
 * Normalization baselines:
 * - Distance baseline: 1 km ~ 1.0 unit
 * - Travel time baseline: 2.5 minutes ~ 1.0 unit (assuming avg city speed ~ 25 km/h)
 * - Turn penalty baseline: 1 moderate turn ~ 0.5 unit
 * - Preference penalty: 0 to 1.0 unit
 */
const DISTANCE_NORM = 1.0;
const TIME_NORM = 2.5;

/**
 * Calculates normalized non-negative edge cost according to user preference weights.
 */
export function calculateEdgeCost(
  edge: GraphEdge,
  prefs: RoutePreferences,
  edgePenaltyMultiplier: number = 1.0
): EdgeCostResult {
  // 1. Normalized Distance component
  const normalizedDistance = edge.distanceKm / DISTANCE_NORM;
  const distanceCost = prefs.distanceWeight * normalizedDistance;

  // 2. Adjust travel time for mode and live Bengaluru traffic
  let effectiveTimeMin = edge.travelTimeMin;
  if (prefs.travelMode === 'walking') {
    // Avg walking speed ~ 4.5 km/h -> 1 km is ~13.3 mins
    effectiveTimeMin = (edge.distanceKm / 4.5) * 60;
  } else if (prefs.travelMode === 'cycling') {
    // Avg cycling speed ~ 15 km/h -> 1 km is 4 mins
    effectiveTimeMin = (edge.distanceKm / 15) * 60;
  } else if (prefs.trafficAware !== false) {
    const traffic = getEdgeTrafficMultiplier(edge);
    effectiveTimeMin = edge.travelTimeMin * traffic.multiplier;
  }
  const normalizedTime = effectiveTimeMin / TIME_NORM;
  const timeCost = prefs.timeWeight * normalizedTime;

  // 3. Turn Penalty component
  const turnCost = prefs.turnWeight * (edge.turnPenalty || 0.2);

  // 4. Dynamic Preference Penalty based on toggles & mode
  let rawPreferencePenalty = edge.preferencePenalty || 0;

  // Avoid tolls penalty
  if (prefs.avoidTolls && edge.isToll) {
    rawPreferencePenalty += 4.5; // Strong penalty to divert from tolls
  }

  // Avoid highways penalty
  if (prefs.avoidHighways && edge.roadType === 'highway') {
    rawPreferencePenalty += 3.0;
  }

  // Prefer parks / scenic
  if (prefs.preferParks) {
    if (edge.roadType === 'scenic_park') {
      rawPreferencePenalty -= 1.0; // Significant bonus
    } else {
      rawPreferencePenalty += 0.4;
    }
  }

  // Cycling mode preference
  if (prefs.travelMode === 'cycling' || prefs.preferCyclePaths) {
    // edge.cycleSuitability is 0 to 1 (1 is ideal bike path, 0 is dangerous expressway)
    const cyclePenalty = (1 - edge.cycleSuitability) * 3.0;
    rawPreferencePenalty += cyclePenalty;
    if (edge.roadType === 'highway') {
      rawPreferencePenalty += 5.0; // Avoid high-speed highways when biking
    }
  }

  // Walking mode preference
  if (prefs.travelMode === 'walking' || prefs.preferPedestrian) {
    const walkPenalty = (1 - edge.walkSuitability) * 3.5;
    rawPreferencePenalty += walkPenalty;
    if (edge.roadType === 'highway') {
      rawPreferencePenalty += 8.0;
    }
  }

  // Clamp preference penalty to non-negative impact relative to baseline
  const normalizedPrefPenalty = Math.max(0, rawPreferencePenalty);
  const preferenceCost = prefs.preferenceWeight * normalizedPrefPenalty;

  // Total cost must always remain strictly positive for Dijkstra & A*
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
 * Returns default preference weights for each profile.
 */
export function getDefaultPreferences(profile: RoutePreferences['profile'], mode: RoutePreferences['travelMode'] = 'driving'): RoutePreferences {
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
    travelMode: mode,
    trafficAware: true,
  };

  switch (profile) {
    case 'fastest':
      return {
        ...base,
        distanceWeight: 0.15,
        timeWeight: 0.70,
        turnWeight: 0.05,
        preferenceWeight: 0.10,
        avoidTolls: false,
      };
    case 'shortest':
      return {
        ...base,
        distanceWeight: 0.75,
        timeWeight: 0.15,
        turnWeight: 0.05,
        preferenceWeight: 0.05,
        avoidTolls: false,
      };
    case 'balanced':
      return {
        ...base,
        distanceWeight: 0.40,
        timeWeight: 0.40,
        turnWeight: 0.10,
        preferenceWeight: 0.10,
      };
    case 'fewer_turns':
      return {
        ...base,
        distanceWeight: 0.25,
        timeWeight: 0.25,
        turnWeight: 0.45,
        preferenceWeight: 0.05,
      };
    case 'avoid_tolls':
      return {
        ...base,
        distanceWeight: 0.30,
        timeWeight: 0.30,
        turnWeight: 0.10,
        preferenceWeight: 0.30,
        avoidTolls: true,
      };
    case 'walking':
      return {
        ...base,
        travelMode: 'walking',
        distanceWeight: 0.35,
        timeWeight: 0.20,
        turnWeight: 0.05,
        preferenceWeight: 0.40,
        preferPedestrian: true,
        preferParks: true,
      };
    case 'cycling':
      return {
        ...base,
        travelMode: 'cycling',
        distanceWeight: 0.30,
        timeWeight: 0.30,
        turnWeight: 0.10,
        preferenceWeight: 0.30,
        preferCyclePaths: true,
      };
    case 'custom':
    default:
      return base;
  }
}
