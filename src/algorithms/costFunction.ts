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

const DISTANCE_NORM = 1.0;
const TIME_NORM = 3.2;

/**
 * Calculates normalized non-negative edge cost according to user preference weights.
 * Normalizes effective weights internally so tuning any slider shifts the route
 * accurately relative to the other criteria.
 */
export function calculateEdgeCost(
  edge: GraphEdge,
  prefs: RoutePreferences,
  edgePenaltyMultiplier: number = 1.0
): EdgeCostResult {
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
  const isMotorized = prefs.travelMode === 'driving' || prefs.travelMode === 'transit';
  const traffic = getEdgeTrafficMultiplier(edge);

  if (prefs.travelMode === 'walking') {
    effectiveTimeMin = (edge.distanceKm / 4.5) * 60;
  } else if (prefs.travelMode === 'cycling') {
    effectiveTimeMin = (edge.distanceKm / 15) * 60;
  } else if (prefs.trafficAware !== false && isMotorized) {
    effectiveTimeMin = edge.travelTimeMin * traffic.multiplier;
    if (prefs.preferLessTraffic) {
      // Amplify congested corridor delay when Less Traffic is active
      effectiveTimeMin *= traffic.severity === 'severe' ? 1.55 : traffic.severity === 'heavy' ? 1.3 : 1.0;
    }
  }

  const normalizedTime = effectiveTimeMin / TIME_NORM;
  const timeCost = wT * normalizedTime * 1.4;

  // 3. Turn & Intersection Complexity component (scaled for meaningful weight tuning)
  const turnCost = wR * ((edge.turnPenalty || 0.2) * 5.2 + 0.08);

  // 4. Dynamic Preference Penalty based on toggles & mode
  let rawPreferencePenalty = edge.preferencePenalty || 0;

  if (prefs.preferLessTraffic && isMotorized) {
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

  if (prefs.avoidTolls && edge.isToll) {
    rawPreferencePenalty += 18.0;
  }

  if (prefs.avoidHighways && edge.roadType === 'highway') {
    rawPreferencePenalty += 5.5;
  }

  if (prefs.preferParks) {
    if (edge.roadType === 'scenic_park') {
      rawPreferencePenalty -= 1.4;
    } else {
      rawPreferencePenalty += 0.95;
    }
  }

  if (prefs.travelMode === 'cycling' || prefs.preferCyclePaths) {
    const cyclePenalty = (1 - edge.cycleSuitability) * 3.4;
    rawPreferencePenalty += cyclePenalty;
    if (edge.roadType === 'highway') {
      rawPreferencePenalty += 6.0;
    }
  }

  if (prefs.travelMode === 'walking' || prefs.preferPedestrian) {
    const walkPenalty = (1 - edge.walkSuitability) * 3.8;
    rawPreferencePenalty += walkPenalty;
    if (edge.roadType === 'highway') {
      rawPreferencePenalty += 8.5;
    }
  }

  // Give wP weight genuine leverage even when toggles are off by scoring road stress/type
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
    case 'custom':
    default:
      return base;
  }
}
