import { Graph } from '../algorithms/Graph.ts';
import { buildBengaluruRoadGraph } from '../data/sampleRoadNetwork.ts';
import { buildBengaluruTransitGraph } from '../data/bengaluruTransitNetwork.ts';
import { generateAlternativeRoutes } from '../algorithms/AlternativeRoutes.ts';
import { compareTwoAlgorithms, runAlgorithm } from '../algorithms/algorithmBenchmark.ts';
import {
  AlgorithmComparisonReport,
  Place,
  RoutePreferences,
  RouteResult,
  RoutingAlgorithmId,
  TravelMode,
  VisualizerStep,
} from '../utils/types.ts';

const modeGraphCache = new Map<string, Graph>();

export function getRoadGraph(mode?: TravelMode): Graph {
  const key = mode || 'default';
  let cached = modeGraphCache.get(key);
  if (!cached) {
    cached = mode === 'transit' ? buildBengaluruTransitGraph() : buildBengaluruRoadGraph(mode);
    modeGraphCache.set(key, cached);
  }
  return cached;
}

function buildSnappedGraph(
  source: Place,
  destination: Place,
  prefs: RoutePreferences
): { graph: Graph; tempSourceId: string; tempDestId: string } {
  const baseGraph = getRoadGraph(prefs.travelMode);
  const graph = baseGraph.clone();

  const sourceNearest = graph.findKNearestNodes({ lat: source.lat, lng: source.lng }, 3);
  const destNearest = graph.findKNearestNodes({ lat: destination.lat, lng: destination.lng }, 3);

  if (sourceNearest.length === 0 || destNearest.length === 0) {
    throw new Error('Could not find network connections for the selected locations in Bengaluru.');
  }

  const pickSnapAnchors = (candidates: typeof sourceNearest) => {
    const nonToll = candidates.filter(c => c.node.type !== 'toll_plaza');
    const pool = nonToll.length > 0 ? nonToll : candidates;
    const primary = pool[0];
    if (primary.distanceKm > 0.65 && pool.length > 1) {
      return [primary, pool[1]];
    }
    return [primary];
  };

  const sourceAnchors = pickSnapAnchors(sourceNearest);
  const destAnchors = pickSnapAnchors(destNearest);

  const isTransit = prefs.travelMode === 'transit';
  const snapSpeed =
    prefs.travelMode === 'walking' || isTransit
      ? 4.5
      : prefs.travelMode === 'cycling'
      ? 15
      : 25;

  const tempSourceId = `user_src_${Date.now()}`;
  graph.addNode({
    id: tempSourceId,
    name: source.name,
    lat: source.lat,
    lng: source.lng,
    type: 'landmark',
  });

  for (const item of sourceAnchors) {
    const dist = Math.max(0.05, item.distanceKm);
    const time = (dist / snapSpeed) * 60;
    graph.addEdge(
      {
        from: tempSourceId,
        to: item.node.id,
        name: isTransit ? `Walk to ${item.node.name}` : `Approach from ${source.name}`,
        distanceKm: Number(dist.toFixed(2)),
        travelTimeMin: Number(time.toFixed(1)),
        roadType: isTransit ? 'pedestrian' : 'local',
        speedLimitKmh: isTransit ? 5 : 30,
        turnPenalty: 0.05,
        isToll: false,
        tollFeeInr: 0,
        walkSuitability: 0.95,
        cycleSuitability: 0.85,
        preferencePenalty: 0,
        allowedModes: [prefs.travelMode],
        transitInfo: isTransit
          ? {
              lineType: 'walk_transfer',
              lineName: 'Walk Access',
              lineCode: 'WALK',
              lineColor: '#94A3B8',
              waitTimeMin: 0,
              stopsCount: 0,
              fareInr: 0,
            }
          : undefined,
        coordinates: [
          [source.lng, source.lat],
          [item.node.lng, item.node.lat],
        ],
      },
      true
    );
  }

  const tempDestId = `user_dst_${Date.now()}`;
  graph.addNode({
    id: tempDestId,
    name: destination.name,
    lat: destination.lat,
    lng: destination.lng,
    type: 'landmark',
  });

  for (const item of destAnchors) {
    const dist = Math.max(0.05, item.distanceKm);
    const time = (dist / snapSpeed) * 60;
    graph.addEdge(
      {
        from: item.node.id,
        to: tempDestId,
        name: isTransit ? `Walk to ${destination.name}` : `Approach to ${destination.name}`,
        distanceKm: Number(dist.toFixed(2)),
        travelTimeMin: Number(time.toFixed(1)),
        roadType: isTransit ? 'pedestrian' : 'local',
        speedLimitKmh: isTransit ? 5 : 30,
        turnPenalty: 0.05,
        isToll: false,
        tollFeeInr: 0,
        walkSuitability: 0.95,
        cycleSuitability: 0.85,
        preferencePenalty: 0,
        allowedModes: [prefs.travelMode],
        transitInfo: isTransit
          ? {
              lineType: 'walk_transfer',
              lineName: 'Walk Egress',
              lineCode: 'WALK',
              lineColor: '#94A3B8',
              waitTimeMin: 0,
              stopsCount: 0,
              fareInr: 0,
            }
          : undefined,
        coordinates: [
          [item.node.lng, item.node.lat],
          [destination.lng, destination.lat],
        ],
      },
      true
    );
  }

  return { graph, tempSourceId, tempDestId };
}

import {
  areLocationsIdentical,
  isValidGeoPoint,
  isWithinBengaluruCoverage,
  SAME_LOCATION_ERROR,
} from '../utils/geoUtils.ts';

function validateEndpoints(source: Place, destination: Place): void {
  if (!source || !destination) {
    throw new Error('Please choose both a starting point and a destination.');
  }
  if (!isValidGeoPoint(source) || !isValidGeoPoint(destination)) {
    throw new Error('Selected location coordinates are invalid. Please pick valid locations.');
  }
  if (areLocationsIdentical(source, destination)) {
    throw new Error(SAME_LOCATION_ERROR);
  }
  if (!isWithinBengaluruCoverage(source) || !isWithinBengaluruCoverage(destination)) {
    throw new Error(
      'Selected location is outside the Bengaluru local road graph coverage radius (60 km). Select Bengaluru locations for graph algorithms or use TomTom Routing API when enabled.'
    );
  }
}

export function calculateRoutes(
  source: Place,
  destination: Place,
  prefs: RoutePreferences,
  preferredAlgorithm: RoutingAlgorithmId = 'dijkstra'
): RouteResult[] {
  validateEndpoints(source, destination);
  const { graph, tempSourceId, tempDestId } = buildSnappedGraph(source, destination, prefs);
  return generateAlternativeRoutes(graph, tempSourceId, tempDestId, prefs, preferredAlgorithm);
}

export function compareAlgorithmsForRoute(
  source: Place,
  destination: Place,
  prefs: RoutePreferences,
  algoA: RoutingAlgorithmId,
  algoB: RoutingAlgorithmId,
  selectedObjective: AlgorithmComparisonReport['selectedObjective'] = 'weighted_cost'
): AlgorithmComparisonReport {
  validateEndpoints(source, destination);
  const { graph, tempSourceId, tempDestId } = buildSnappedGraph(source, destination, prefs);
  return compareTwoAlgorithms(
    graph,
    algoA,
    algoB,
    tempSourceId,
    tempDestId,
    prefs,
    selectedObjective
  );
}

export function getVisualizerTrace(
  algorithm: RoutingAlgorithmId,
  startNodeId: string,
  targetNodeId: string,
  prefs: RoutePreferences,
  options?: {
    customGraph?: Graph;
    allowNegativeCustomWeight?: boolean;
  }
): {
  steps: VisualizerStep[];
  finalPath: string[];
  totalCost: number;
  hasNegativeCycle?: boolean;
  metrics: {
    nodesVisited: number;
    edgesExplored: number;
    heapOperations: number;
    executionTimeMs: number;
  };
} {
  const graph = options?.customGraph || getRoadGraph(prefs.travelMode);
  const res = runAlgorithm(graph, algorithm, startNodeId, targetNodeId, prefs, {
    recordSteps: true,
    allowNegativeCustomWeight: options?.allowNegativeCustomWeight,
  });
  return {
    steps: res.steps || [],
    finalPath: res.pathNodeIds,
    totalCost: res.totalCost,
    hasNegativeCycle: res.hasNegativeCycle,
    metrics: res.metrics,
  };
}
