import { Graph } from './Graph.ts';
import {
  ALGORITHM_CATALOG,
  RoutePreferences,
  RouteResult,
  RouteTrafficSegment,
  RoutingAlgorithmId,
  TransitDetails,
  TransitLeg,
  TurnInstruction,
} from '../utils/types.ts';
import { calculateBearing, classifyTurn, haversineDistanceKm } from '../utils/geoUtils.ts';
import { calculateEdgeCost } from './costFunction.ts';
import { getEdgeTrafficMultiplier, getTrafficColorHex } from '../services/trafficService.ts';
import { TRANSIT_NETWORK_LABEL } from '../data/bengaluruTransitNetwork.ts';

function buildRecommendationReason(
  algorithmId: RoutingAlgorithmId,
  prefs: RoutePreferences,
  edgeHops: number,
  hasTolls: boolean,
  trafficLevel: RouteResult['trafficLevel'],
  transitDetails?: TransitDetails
): string {
  if (algorithmId === 'bfs') {
    return `Breadth-First Search selected the path with the fewest road segments (${edgeHops} graph edges) in an unweighted traversal, ignoring physical distance, time, and traffic weights.`;
  }
  if (algorithmId === 'dfs') {
    return `Depth-First Search discovered a valid connected path (${edgeHops} graph edges) via LIFO stack traversal; it demonstrates graph reachability rather than shortest weighted routing.`;
  }

  if (prefs.travelMode === 'transit' && transitDetails) {
    const lineNames = Array.from(
      new Set(
        transitDetails.legs
          .filter(l => l.mode !== 'walk')
          .map(l => l.lineName)
      )
    );
    const linesText = lineNames.length > 0 ? lineNames.join(' + ') : 'walking links';
    return `Uses ${linesText} with ${transitDetails.transfers} transfer(s), ~${transitDetails.waitingTimeMin} min waiting, and ${transitDetails.walkingTimeMin} min walking (${transitDetails.networkLabel}).`;
  }

  if (prefs.travelMode === 'walking') {
    if (prefs.preferParks) {
      return 'Prioritizes pedestrian walkways and scenic park paths (Cubbon Park / Lalbagh) while avoiding high-speed highways.';
    }
    return 'Selects pedestrian-friendly corridors with lower intersection friction and avoids expressways.';
  }

  if (prefs.travelMode === 'cycling') {
    return 'Favors bike-suitable streets, green corridors, and manageable turns while penalizing expressways and heavy arterial bottlenecks.';
  }

  if (prefs.avoidTolls && !hasTolls) {
    return 'Avoids toll plazas and elevated expressway fees while balancing travel time and road comfort.';
  }
  if (prefs.preferLessTraffic || prefs.profile === 'less_traffic') {
    return trafficLevel === 'low'
      ? 'Bypasses high-congestion Bengaluru junctions via lower-traffic corridors.'
      : 'Balances congestion penalties against detour distance to minimize delay.';
  }
  if (prefs.profile === 'shortest') {
    return 'Minimizes physical route distance across the Bengaluru street graph.';
  }
  if (prefs.profile === 'fewer_turns') {
    return 'Follows continuous arterial spines to reduce turns and signal stops.';
  }
  if (algorithmId === 'greedy_bfs') {
    return 'Follows pure straight-line heuristic guidance toward the destination (fast exploration; optimality not guaranteed).';
  }
  return 'Balances distance, traffic-adjusted travel time, turns, and preference weights across Bengaluru corridors.';
}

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

  const transitLegs: TransitLeg[] = [];
  let activeTransitLine: string | null = null;
  let totalWaitTimeMin = 0;
  let totalWalkTimeMin = 0;
  let totalInVehicleTimeMin = 0;
  let totalTransitFareInr = 0;
  const allTransitStops: string[] = [];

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
      let segWaitMin = 0;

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
      } else if (prefs.travelMode === 'transit') {
        if (edge?.transitInfo) {
          const tInfo = edge.transitInfo;
          if (tInfo.lineType === 'walk_transfer') {
            segBaseDuration = (segDistance / 4.5) * 60;
            segDuration = segBaseDuration;
            totalWalkTimeMin += segDuration;
            weightedTrafficMult += segDistance * 1.0;

            const lastLeg = transitLegs[transitLegs.length - 1];
            if (lastLeg && lastLeg.mode === 'walk') {
              lastLeg.toStop = nextNode.name;
              lastLeg.durationMin = Number((lastLeg.durationMin + segDuration).toFixed(1));
              lastLeg.distanceKm = Number((lastLeg.distanceKm + segDistance).toFixed(2));
            } else {
              transitLegs.push({
                mode: 'walk',
                lineName: 'Walk Transfer / Access',
                lineColor: '#94A3B8',
                fromStop: currentNode.name,
                toStop: nextNode.name,
                stopsCount: 0,
                intermediateStops: [],
                durationMin: Number(segDuration.toFixed(1)),
                waitTimeMin: 0,
                distanceKm: Number(segDistance.toFixed(2)),
                fareInr: 0,
              });
            }
            activeTransitLine = null;
          } else {
            const isNewLineBoarding = activeTransitLine !== tInfo.lineName;
            segWaitMin = isNewLineBoarding ? tInfo.waitTimeMin : 0;
            if (tInfo.lineType === 'bus' && edge && trafficActive) {
              const traffic = getEdgeTrafficMultiplier(edge);
              segTrafficSeverity = traffic.severity;
              segTrafficMult = 1 + (traffic.multiplier - 1) * 0.65;
              segDuration = segBaseDuration * segTrafficMult;
            } else {
              segTrafficSeverity = 'low';
              segTrafficMult = 1.0;
              segDuration = segBaseDuration;
            }

            totalWaitTimeMin += segWaitMin;
            totalInVehicleTimeMin += segDuration;
            totalTransitFareInr += tInfo.fareInr;
            weightedTrafficMult += segDistance * segTrafficMult;

            if (allTransitStops.length === 0) {
              allTransitStops.push(currentNode.name);
            }
            for (const mid of tInfo.intermediateStops || []) {
              allTransitStops.push(mid);
            }
            allTransitStops.push(nextNode.name);

            const lastLeg = transitLegs[transitLegs.length - 1];
            if (!isNewLineBoarding && lastLeg && lastLeg.lineName === tInfo.lineName) {
              lastLeg.intermediateStops.push(lastLeg.toStop, ...(tInfo.intermediateStops || []));
              lastLeg.toStop = nextNode.name;
              lastLeg.stopsCount += tInfo.stopsCount;
              lastLeg.durationMin = Number((lastLeg.durationMin + segDuration).toFixed(1));
              lastLeg.distanceKm = Number((lastLeg.distanceKm + segDistance).toFixed(2));
              lastLeg.fareInr += tInfo.fareInr;
            } else {
              transitLegs.push({
                mode: tInfo.lineType,
                lineName: tInfo.lineName,
                lineColor: tInfo.lineColor,
                fromStop: currentNode.name,
                toStop: nextNode.name,
                stopsCount: tInfo.stopsCount,
                intermediateStops: [...(tInfo.intermediateStops || [])],
                durationMin: Number(segDuration.toFixed(1)),
                waitTimeMin: segWaitMin,
                distanceKm: Number(segDistance.toFixed(2)),
                fareInr: tInfo.fareInr,
              });
            }
            activeTransitLine = tInfo.lineName;
          }
        } else {
          segBaseDuration = (segDistance / 4.5) * 60;
          segDuration = segBaseDuration;
          totalWalkTimeMin += segDuration;
          weightedTrafficMult += segDistance * 1.0;
        }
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
        colorHex:
          prefs.travelMode === 'transit' && edge?.transitInfo
            ? edge.transitInfo.lineColor
            : getTrafficColorHex(segTrafficSeverity),
        multiplier: segTrafficMult,
        streetName: edge?.name || nextNode.name,
      });

      totalDistanceKm += segDistance;
      baseDurationMin += segBaseDuration + segWaitMin;
      totalDurationMin += segDuration + segWaitMin;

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

      if (prefs.travelMode === 'transit' && edge?.transitInfo) {
        const tInfo = edge.transitInfo;
        if (tInfo.lineType === 'walk_transfer') {
          turnType = 'walk';
          turnText = `Walk ${segDistance.toFixed(2)} km to ${nextNode.name}`;
        } else if (segWaitMin > 0) {
          turnType = transitLegs.filter(l => l.mode !== 'walk').length > 1 ? 'transfer_transit' : 'board_transit';
          turnText = `Board ${tInfo.lineName} at ${currentNode.name} towards ${nextNode.name} (~${segWaitMin} min wait)`;
        } else {
          turnType = 'straight';
          turnText = `Continue on ${tInfo.lineName} to ${nextNode.name}`;
        }
      } else if (prevBearing !== null) {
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
        durationMin: Number((segDuration + segWaitMin).toFixed(1)),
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
  const matchScore =
    algorithmId === 'bfs' || algorithmId === 'dfs'
      ? algorithmId === 'bfs'
        ? 80
        : 65
      : Math.max(70, Math.min(99, Math.round((1 - penaltyRatio) * 97)));
  const trafficDelayMin = trafficActive
    ? Math.max(0, Number((totalDurationMin - baseDurationMin).toFixed(1)))
    : 0;

  let transitDetails: TransitDetails | undefined;
  if (prefs.travelMode === 'transit') {
    const vehicleLegs = transitLegs.filter(l => l.mode !== 'walk');
    const transfers = Math.max(0, vehicleLegs.length - 1);
    const startingStop =
      vehicleLegs[0]?.fromStop || graph.getNode(pathNodeIds[0])?.name || 'Origin';
    const destinationStop =
      vehicleLegs[vehicleLegs.length - 1]?.toStop ||
      graph.getNode(pathNodeIds[pathNodeIds.length - 1])?.name ||
      'Destination';
    const uniqueStops = Array.from(new Set(allTransitStops)).filter(
      s => s !== startingStop && s !== destinationStop
    );

    transitDetails = {
      isSimulated: true,
      networkLabel: TRANSIT_NETWORK_LABEL,
      startingStop,
      destinationStop,
      intermediateStops: uniqueStops,
      transfers,
      waitingTimeMin: Number(totalWaitTimeMin.toFixed(1)),
      walkingTimeMin: Number(totalWalkTimeMin.toFixed(1)),
      inVehicleTimeMin: Number(totalInVehicleTimeMin.toFixed(1)),
      estimatedFareInr: Math.max(10, Math.round(totalTransitFareInr)),
      legs: transitLegs,
    };
  }

  const edgeHops = Math.max(0, pathNodeIds.length - 1);
  const recommendationReason = buildRecommendationReason(
    algorithmId,
    prefs,
    edgeHops,
    hasTolls,
    trafficLevel,
    transitDetails
  );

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
    edgeHops,
    isUnweighted: algorithmId === 'bfs' || algorithmId === 'dfs',
    hasTolls,
    tollFeeTotal,
    algorithmUsed: ALGORITHM_CATALOG[algorithmId].name,
    algorithmId,
    preferenceMatchScore: matchScore,
    cost: Number(totalCost.toFixed(2)),
    recommendationReason,
    transitDetails,
    instructions,
    costBreakdown: {
      distanceCost: Number(totalDistCost.toFixed(2)),
      timeCost: Number(totalTimeCost.toFixed(2)),
      turnCost: Number(totalTurnCost.toFixed(2)),
      preferenceCost: Number(totalPrefCost.toFixed(2)),
    },
  };
}
