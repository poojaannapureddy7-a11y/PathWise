import { Graph } from './Graph.ts';
import {
  ALGORITHM_CATALOG,
  RoutePreferences,
  RouteResult,
  RouteTrafficSegment,
  RoutingAlgorithmId,
  TurnInstruction,
} from '../utils/types.ts';
import { calculateBearing, classifyTurn, haversineDistanceKm } from '../utils/geoUtils.ts';
import { calculateEdgeCost } from './costFunction.ts';
import { getEdgeTrafficMultiplier, getTrafficColorHex } from '../services/trafficService.ts';

export function reconstructRoute(
  graph: Graph,
  pathNodeIds: string[],
  prefs: RoutePreferences,
  algorithmId: RoutingAlgorithmId,
  title: string = 'Recommended Route',
  tagline: string = 'Optimized for current preferences'
): RouteResult | null {
  if (pathNodeIds.length < 2) return null;

  const coordinates: [number, number][] = [];
  const trafficSegments: RouteTrafficSegment[] = [];
  const instructions: TurnInstruction[] = [];

  let totalDistanceKm = 0;
  let totalDurationMin = 0;
  let baseDurationMin = 0;
  let hasTolls = false;
  let tollFeeTotal = 0;
  let turnCount = 0;

  let totalDistCost = 0;
  let totalTimeCost = 0;
  let totalTurnCost = 0;
  let totalPrefCost = 0;
  let totalCost = 0;

  let weightedTrafficMult = 0;
  let prevBearing: number | null = null;
  const isMotorized = prefs.travelMode === 'driving' || prefs.travelMode === 'transit';
  const trafficActive = prefs.trafficAware !== false && isMotorized;

  for (let i = 0; i < pathNodeIds.length; i++) {
    const currentNode = graph.getNode(pathNodeIds[i]);
    if (!currentNode) continue;

    if (
      coordinates.length === 0 ||
      coordinates[coordinates.length - 1][0] !== currentNode.lng ||
      coordinates[coordinates.length - 1][1] !== currentNode.lat
    ) {
      coordinates.push([currentNode.lng, currentNode.lat]);
    }

    if (i < pathNodeIds.length - 1) {
      const nextNode = graph.getNode(pathNodeIds[i + 1]);
      if (!nextNode) continue;

      const edge = graph.getEdge(pathNodeIds[i], pathNodeIds[i + 1]);
      const segDistance = edge
        ? edge.distanceKm
        : haversineDistanceKm(
            { lat: currentNode.lat, lng: currentNode.lng },
            { lat: nextNode.lat, lng: nextNode.lng }
          );

      let segBaseDuration = edge ? edge.travelTimeMin : (segDistance / 30) * 60;
      let segDuration = segBaseDuration;

      let segTrafficSeverity: RouteTrafficSegment['severity'] = 'low';
      let segTrafficMult = 1.05;

      if (prefs.travelMode === 'walking') {
        segBaseDuration = (segDistance / 4.5) * 60;
        segDuration = segBaseDuration;
        weightedTrafficMult += segDistance * 1.0;
      } else if (prefs.travelMode === 'cycling') {
        segBaseDuration = (segDistance / 15) * 60;
        segDuration = segBaseDuration;
        weightedTrafficMult += segDistance * 1.05;
      } else if (edge) {
        const traffic = getEdgeTrafficMultiplier(edge);
        segTrafficSeverity = traffic.severity;
        segTrafficMult = traffic.multiplier;
        weightedTrafficMult += segDistance * traffic.multiplier;
        if (trafficActive) {
          segDuration = segBaseDuration * traffic.multiplier;
        }
      } else {
        weightedTrafficMult += segDistance * 1.1;
      }

      const segCoords: [number, number][] =
        edge?.coordinates && edge.coordinates.length >= 2
          ? edge.coordinates
          : [
              [currentNode.lng, currentNode.lat],
              [nextNode.lng, nextNode.lat],
            ];
      trafficSegments.push({
        coordinates: segCoords,
        severity: segTrafficSeverity,
        colorHex: getTrafficColorHex(segTrafficSeverity),
        multiplier: segTrafficMult,
        streetName: edge?.name || nextNode.name,
      });

      totalDistanceKm += segDistance;
      baseDurationMin += segBaseDuration;
      totalDurationMin += segDuration;

      if (edge?.isToll) {
        hasTolls = true;
        tollFeeTotal += edge.tollFeeInr || 0;
      }

      if (edge) {
        const costRes = calculateEdgeCost(edge, prefs);
        totalCost += costRes.totalCost;
        totalDistCost += costRes.breakdown.distanceCost;
        totalTimeCost += costRes.breakdown.timeCost;
        totalTurnCost += costRes.breakdown.turnCost;
        totalPrefCost += costRes.breakdown.preferenceCost;
      }

      if (edge?.coordinates && edge.coordinates.length > 0) {
        for (const pt of edge.coordinates) {
          coordinates.push(pt);
        }
      }

      const currentBearing = calculateBearing(
        { lat: currentNode.lat, lng: currentNode.lng },
        { lat: nextNode.lat, lng: nextNode.lng }
      );

      let turnType: TurnInstruction['type'] = 'straight';
      let turnText = `Head towards ${edge?.name || nextNode.name}`;

      if (prevBearing !== null) {
        turnType = classifyTurn(prevBearing, currentBearing);
        if (turnType !== 'straight') {
          turnCount++;
          const turnWord =
            turnType === 'turn_left'
              ? 'Turn left onto'
              : turnType === 'turn_right'
              ? 'Turn right onto'
              : turnType === 'slight_left'
              ? 'Slight left onto'
              : turnType === 'slight_right'
              ? 'Slight right onto'
              : 'Make a U-turn onto';
          turnText = `${turnWord} ${edge?.name || nextNode.name}`;
        } else {
          turnText = `Continue on ${edge?.name || nextNode.name}`;
        }
      }

      instructions.push({
        instruction: turnText,
        streetName: edge?.name || nextNode.name,
        distanceKm: Number(segDistance.toFixed(2)),
        durationMin: Number(segDuration.toFixed(1)),
        type: turnType,
        lat: currentNode.lat,
        lng: currentNode.lng,
      });

      prevBearing = currentBearing;
    } else {
      instructions.push({
        instruction: `Arrive at destination: ${currentNode.name}`,
        streetName: currentNode.name,
        distanceKm: 0,
        durationMin: 0,
        type: 'arrive',
        lat: currentNode.lat,
        lng: currentNode.lng,
      });
    }
  }

  const avgMult = totalDistanceKm > 0 ? weightedTrafficMult / totalDistanceKm : 1.1;
  const trafficLevel: RouteResult['trafficLevel'] =
    avgMult >= 1.55 ? 'heavy' : avgMult >= 1.28 ? 'moderate' : 'low';

  let penaltyRatio = 0;
  if (prefs.avoidTolls && hasTolls) penaltyRatio += 0.25;
  if (prefs.preferLessTraffic && trafficLevel === 'heavy') penaltyRatio += 0.18;
  if (prefs.profile === 'fewer_turns' && turnCount > 6) penaltyRatio += 0.15;
  if (prefs.profile === 'walking' && totalDistanceKm > 8) penaltyRatio += 0.1;
  const matchScore = Math.max(70, Math.min(99, Math.round((1 - penaltyRatio) * 97)));
  const trafficDelayMin = trafficActive
    ? Math.max(0, Number((totalDurationMin - baseDurationMin).toFixed(1)))
    : 0;

  return {
    id: `route-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    title,
    tagline,
    pathNodeIds,
    coordinates,
    trafficSegments,
    totalDistanceKm: Number(totalDistanceKm.toFixed(2)),
    totalDurationMin: Number(totalDurationMin.toFixed(1)),
    trafficDelayMin,
    trafficLevel,
    turnCount,
    intersectionCount: pathNodeIds.length,
    hasTolls,
    tollFeeTotal,
    algorithmUsed: ALGORITHM_CATALOG[algorithmId].name,
    algorithmId,
    preferenceMatchScore: matchScore,
    cost: Number(totalCost.toFixed(2)),
    instructions,
    costBreakdown: {
      distanceCost: Number(totalDistCost.toFixed(2)),
      timeCost: Number(totalTimeCost.toFixed(2)),
      turnCost: Number(totalTurnCost.toFixed(2)),
      preferenceCost: Number(totalPrefCost.toFixed(2)),
    },
  };
}
