import { Graph } from '../algorithms/Graph.ts';
import { buildBengaluruRoadGraph } from '../data/sampleRoadNetwork.ts';
import { generateAlternativeRoutes } from '../algorithms/AlternativeRoutes.ts';
import { compareTwoAlgorithms, runAlgorithm } from '../algorithms/algorithmBenchmark.ts';
import {
  AlgorithmComparisonReport,
  Place,
  RoutePreferences,
  RouteResult,
  RoutingAlgorithmId,
  VisualizerStep,
} from '../utils/types.ts';

let roadGraph: Graph | null = null;

export function getRoadGraph(): Graph {
  if (!roadGraph) {
    roadGraph = buildBengaluruRoadGraph();
  }
  return roadGraph!;
}

function buildSnappedGraph(
  source: Place,
  destination: Place,
  prefs: RoutePreferences
): { graph: Graph; tempSourceId: string; tempDestId: string } {
  const baseGraph = getRoadGraph();
  const graph = baseGraph.clone();

  const sourceNearest = graph.findKNearestNodes({ lat: source.lat, lng: source.lng }, 2);
  const destNearest = graph.findKNearestNodes({ lat: destination.lat, lng: destination.lng }, 2);

  if (sourceNearest.length === 0 || destNearest.length === 0) {
    throw new Error('Could not find road network connections for the selected locations in Bengaluru.');
  }

  const tempSourceId = `user_src_${Date.now()}`;
  graph.addNode({
    id: tempSourceId,
    name: source.name,
    lat: source.lat,
    lng: source.lng,
    type: 'landmark',
  });

  for (const item of sourceNearest) {
    const dist = Math.max(0.05, item.distanceKm);
    const speed = prefs.travelMode === 'walking' ? 4.5 : prefs.travelMode === 'cycling' ? 15 : 25;
    const time = (dist / speed) * 60;
    graph.addEdge(
      {
        from: tempSourceId,
        to: item.node.id,
        name: `Approach from ${source.name}`,
        distanceKm: Number(dist.toFixed(2)),
        travelTimeMin: Number(time.toFixed(1)),
        roadType: 'local',
        speedLimitKmh: 30,
        turnPenalty: 0.1,
        isToll: false,
        tollFeeInr: 0,
        walkSuitability: 0.9,
        cycleSuitability: 0.85,
        preferencePenalty: 0,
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

  for (const item of destNearest) {
    const dist = Math.max(0.05, item.distanceKm);
    const speed = prefs.travelMode === 'walking' ? 4.5 : prefs.travelMode === 'cycling' ? 15 : 25;
    const time = (dist / speed) * 60;
    graph.addEdge(
      {
        from: item.node.id,
        to: tempDestId,
        name: `Approach to ${destination.name}`,
        distanceKm: Number(dist.toFixed(2)),
        travelTimeMin: Number(time.toFixed(1)),
        roadType: 'local',
        speedLimitKmh: 30,
        turnPenalty: 0.1,
        isToll: false,
        tollFeeInr: 0,
        walkSuitability: 0.9,
        cycleSuitability: 0.85,
        preferencePenalty: 0,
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

export function calculateRoutes(
  source: Place,
  destination: Place,
  prefs: RoutePreferences,
  preferredAlgorithm: RoutingAlgorithmId = 'astar'
): RouteResult[] {
  const { graph, tempSourceId, tempDestId } = buildSnappedGraph(source, destination, prefs);
  return generateAlternativeRoutes(graph, tempSourceId, tempDestId, prefs, preferredAlgorithm);
}

export function compareAlgorithmsForRoute(
  source: Place,
  destination: Place,
  prefs: RoutePreferences,
  algoA: RoutingAlgorithmId,
  algoB: RoutingAlgorithmId
): AlgorithmComparisonReport {
  const { graph, tempSourceId, tempDestId } = buildSnappedGraph(source, destination, prefs);
  return compareTwoAlgorithms(graph, algoA, algoB, tempSourceId, tempDestId, prefs);
}

export function getVisualizerTrace(
  algorithm: RoutingAlgorithmId,
  startNodeId: string,
  targetNodeId: string,
  prefs: RoutePreferences
): {
  steps: VisualizerStep[];
  finalPath: string[];
  totalCost: number;
  metrics: {
    nodesVisited: number;
    edgesExplored: number;
    heapOperations: number;
    executionTimeMs: number;
  };
} {
  const graph = getRoadGraph();
  const res = runAlgorithm(graph, algorithm, startNodeId, targetNodeId, prefs, {
    recordSteps: true,
  });
  return {
    steps: res.steps || [],
    finalPath: res.pathNodeIds,
    totalCost: res.totalCost,
    metrics: res.metrics,
  };
}
