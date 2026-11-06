import { Graph } from './Graph.ts';
import { RoutePreferences, RouteResult, TurnInstruction } from '../utils/types.ts';
import { calculateBearing, classifyTurn, haversineDistanceKm } from '../utils/geoUtils.ts';
import { calculateEdgeCost } from './costFunction.ts';

export function reconstructRoute(
  graph: Graph,
  pathNodeIds: string[],
  prefs: RoutePreferences,
  algorithmUsed: 'Dijkstra' | 'A* Search',
  title: string = 'Recommended Route',
  tagline: string = 'Optimized for current preferences'
): RouteResult | null {
  if (pathNodeIds.length < 2) return null;

  const coordinates: [number, number][] = [];
  const instructions: TurnInstruction[] = [];

  let totalDistanceKm = 0;
  let totalDurationMin = 0;
  let hasTolls = false;
  let tollFeeTotal = 0;
  let turnCount = 0;

  let totalDistCost = 0;
  let totalTimeCost = 0;
  let totalTurnCost = 0;
  let totalPrefCost = 0;
  let totalCost = 0;

  // Track bearings for turn calculation
  let prevBearing: number | null = null;

  for (let i = 0; i < pathNodeIds.length; i++) {
    const currentNode = graph.getNode(pathNodeIds[i]);
    if (!currentNode) continue;

    // Add node coordinates
    if (coordinates.length === 0 || coordinates[coordinates.length - 1][0] !== currentNode.lng || coordinates[coordinates.length - 1][1] !== currentNode.lat) {
      coordinates.push([currentNode.lng, currentNode.lat]);
    }

    if (i < pathNodeIds.length - 1) {
      const nextNode = graph.getNode(pathNodeIds[i + 1]);
      if (!nextNode) continue;

      const edge = graph.getEdge(pathNodeIds[i], pathNodeIds[i + 1]);
      const segDistance = edge ? edge.distanceKm : haversineDistanceKm(
        { lat: currentNode.lat, lng: currentNode.lng },
        { lat: nextNode.lat, lng: nextNode.lng }
      );

      let segDuration = edge ? edge.travelTimeMin : (segDistance / 30) * 60;
      if (prefs.travelMode === 'walking') {
        segDuration = (segDistance / 4.5) * 60;
      } else if (prefs.travelMode === 'cycling') {
        segDuration = (segDistance / 15) * 60;
      }

      totalDistanceKm += segDistance;
      totalDurationMin += segDuration;

      if (edge?.isToll) {
        hasTolls = true;
        tollFeeTotal += edge.tollFeeInr || 0;
      }

      // Cost breakdown
      if (edge) {
        const costRes = calculateEdgeCost(edge, prefs);
        totalCost += costRes.totalCost;
        totalDistCost += costRes.breakdown.distanceCost;
        totalTimeCost += costRes.breakdown.timeCost;
        totalTurnCost += costRes.breakdown.turnCost;
        totalPrefCost += costRes.breakdown.preferenceCost;
      }

      // Add edge detailed coordinates if available
      if (edge?.coordinates && edge.coordinates.length > 0) {
        for (const pt of edge.coordinates) {
          coordinates.push(pt);
        }
      }

      // Compute turn instruction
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
            turnType === 'turn_left' ? 'Turn left onto' :
            turnType === 'turn_right' ? 'Turn right onto' :
            turnType === 'slight_left' ? 'Slight left onto' :
            turnType === 'slight_right' ? 'Slight right onto' : 'Make a U-turn onto';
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
      // Final arrival step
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

  // Calculate a realistic preference match score (0-100%)
  let penaltyRatio = 0;
  if (prefs.avoidTolls && hasTolls) penaltyRatio += 0.25;
  if (prefs.profile === 'fewer_turns' && turnCount > 6) penaltyRatio += 0.15;
  if (prefs.profile === 'walking' && totalDistanceKm > 8) penaltyRatio += 0.1;
  const matchScore = Math.max(72, Math.min(99, Math.round((1 - penaltyRatio) * 96)));

  return {
    id: `route-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    title,
    tagline,
    pathNodeIds,
    coordinates,
    totalDistanceKm: Number(totalDistanceKm.toFixed(2)),
    totalDurationMin: Number(totalDurationMin.toFixed(1)),
    turnCount,
    intersectionCount: pathNodeIds.length,
    hasTolls,
    tollFeeTotal,
    algorithmUsed,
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
