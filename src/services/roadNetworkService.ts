import { Graph } from '../algorithms/Graph.ts';
import { buildBengaluruRoadGraph } from '../data/sampleRoadNetwork.ts';
import { generateAlternativeRoutes } from '../algorithms/AlternativeRoutes.ts';
import { runDijkstra } from '../algorithms/Dijkstra.ts';
import { runAStar } from '../algorithms/AStar.ts';
import { Place, RoutePreferences, RouteResult, VisualizerStep } from '../utils/types.ts';
import { haversineDistanceKm } from '../utils/geoUtils.ts';

// Singleton graph instance
let roadGraph: Graph | null = null;

export function getRoadGraph(): Graph {
  if (!roadGraph) {
    roadGraph = buildBengaluruRoadGraph();
  }
  return roadGraph!;
}

/**
 * Calculates optimal routes between arbitrary source and destination in Bengaluru.
 * Connects arbitrary user coordinates to nearest road network nodes via temporary graph connectors.
 */
export function calculateRoutes(
  source: Place,
  destination: Place,
  prefs: RoutePreferences,
  preferredAlgorithm: 'A*' | 'Dijkstra' = 'A*'
): RouteResult[] {
  const baseGraph = getRoadGraph();
  const graph = baseGraph.clone();

  // Find nearest road nodes to source and destination
  const sourceNearest = graph.findKNearestNodes({ lat: source.lat, lng: source.lng }, 2);
  const destNearest = graph.findKNearestNodes({ lat: destination.lat, lng: destination.lng }, 2);

  if (sourceNearest.length === 0 || destNearest.length === 0) {
    throw new Error('Could not find road network connections for the selected locations in Bengaluru.');
  }

  // Create temporary source node
  const tempSourceId = `user_src_${Date.now()}`;
  graph.addNode({
    id: tempSourceId,
    name: source.name,
    lat: source.lat,
    lng: source.lng,
    type: 'landmark',
  });

  // Connect temporary source node to its nearest 2 road junctions
  for (const item of sourceNearest) {
    const dist = Math.max(0.05, item.distanceKm);
    const speed = prefs.travelMode === 'walking' ? 4.5 : prefs.travelMode === 'cycling' ? 15 : 25;
    const time = (dist / speed) * 60;
    graph.addEdge({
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
      coordinates: [[source.lng, source.lat], [item.node.lng, item.node.lat]],
    }, true);
  }

  // Create temporary destination node
  const tempDestId = `user_dst_${Date.now()}`;
  graph.addNode({
    id: tempDestId,
    name: destination.name,
    lat: destination.lat,
    lng: destination.lng,
    type: 'landmark',
  });

  // Connect temporary destination node to its nearest 2 road junctions
  for (const item of destNearest) {
    const dist = Math.max(0.05, item.distanceKm);
    const speed = prefs.travelMode === 'walking' ? 4.5 : prefs.travelMode === 'cycling' ? 15 : 25;
    const time = (dist / speed) * 60;
    graph.addEdge({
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
      coordinates: [[item.node.lng, item.node.lat], [destination.lng, destination.lat]],
    }, true);
  }

  // Generate routes using manual DSA algorithms
  const routes = generateAlternativeRoutes(
    graph,
    tempSourceId,
    tempDestId,
    prefs,
    preferredAlgorithm
  );

  return routes;
}

/**
 * Generates an interactive step-by-step trace of Dijkstra or A* execution
 * on a clean representative Bengaluru subgraph for the DSA Visualizer.
 */
export function getVisualizerTrace(
  algorithm: 'Dijkstra' | 'A*',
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

  if (algorithm === 'Dijkstra') {
    const res = runDijkstra(graph, startNodeId, targetNodeId, prefs, { recordSteps: true });
    return {
      steps: res.steps || [],
      finalPath: res.pathNodeIds,
      totalCost: res.totalCost,
      metrics: res.metrics,
    };
  } else {
    const res = runAStar(graph, startNodeId, targetNodeId, prefs, { recordSteps: true });
    return {
      steps: res.steps || [],
      finalPath: res.pathNodeIds,
      totalCost: res.totalCost,
      metrics: res.metrics,
    };
  }
}
