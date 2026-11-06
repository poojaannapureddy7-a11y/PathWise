import { Graph } from './Graph.ts';
import { runAStar } from './AStar.ts';
import { runDijkstra } from './Dijkstra.ts';
import { reconstructRoute } from './PathReconstruction.ts';
import { getDefaultPreferences } from './costFunction.ts';
import { RoutePreferences, RouteResult } from '../utils/types.ts';

/**
 * Calculates similarity between two paths based on Jaccard node overlap.
 */
function calculatePathOverlap(path1: string[], path2: string[]): number {
  if (path1.length === 0 || path2.length === 0) return 0;
  const set1 = new Set(path1);
  const set2 = new Set(path2);
  let intersection = 0;
  for (const item of set1) {
    if (set2.has(item)) intersection++;
  }
  const union = new Set([...path1, ...path2]).size;
  return intersection / union;
}

export function generateAlternativeRoutes(
  graph: Graph,
  startNodeId: string,
  targetNodeId: string,
  userPrefs: RoutePreferences,
  preferredAlgorithm: 'A*' | 'Dijkstra' = 'A*'
): RouteResult[] {
  const routes: RouteResult[] = [];

  // 1. Primary Optimal Route
  const primaryResult = preferredAlgorithm === 'A*'
    ? runAStar(graph, startNodeId, targetNodeId, userPrefs)
    : runDijkstra(graph, startNodeId, targetNodeId, userPrefs);

  if (primaryResult.pathNodeIds.length < 2) {
    return [];
  }

  const primaryTitle =
    userPrefs.profile === 'fastest' ? 'Fastest Route' :
    userPrefs.profile === 'shortest' ? 'Shortest Route' :
    userPrefs.profile === 'walking' ? 'Walking Friendly' :
    userPrefs.profile === 'cycling' ? 'Cycling Priority' :
    userPrefs.profile === 'avoid_tolls' ? 'Toll-Free Route' :
    userPrefs.profile === 'fewer_turns' ? 'Fewer Turns Corridor' : 'Recommended Route';

  const primaryRoute = reconstructRoute(
    graph,
    primaryResult.pathNodeIds,
    userPrefs,
    preferredAlgorithm === 'A*' ? 'A* Search' : 'Dijkstra',
    primaryTitle,
    'Best balance of your active preferences'
  );

  if (primaryRoute) {
    routes.push(primaryRoute);
  }

  // 2. Alternative Route via Edge Penalty (Plateau / KSP heuristic)
  // Penalize edges used in the primary route
  const edgePenalties = new Map<string, number>();
  for (let i = 0; i < primaryResult.pathNodeIds.length - 1; i++) {
    const u = primaryResult.pathNodeIds[i];
    const v = primaryResult.pathNodeIds[i + 1];
    edgePenalties.set(`${u}--${v}`, 2.2);
    edgePenalties.set(`${v}--${u}`, 2.2);
  }

  const altResult1 = runAStar(graph, startNodeId, targetNodeId, userPrefs, { edgePenalties });

  if (
    altResult1.pathNodeIds.length >= 2 &&
    calculatePathOverlap(primaryResult.pathNodeIds, altResult1.pathNodeIds) < 0.85
  ) {
    const altRoute1 = reconstructRoute(
      graph,
      altResult1.pathNodeIds,
      userPrefs,
      'A* Search',
      'Alternative Corridor',
      'Diversion avoiding primary congested segments'
    );
    if (altRoute1) {
      routes.push(altRoute1);
    }
  }

  // 3. Alternative Route with complementary profile
  const complementaryProfile =
    userPrefs.profile === 'fastest' ? 'shortest' :
    userPrefs.profile === 'shortest' ? 'fastest' :
    userPrefs.avoidTolls ? 'fastest' : 'avoid_tolls';

  const compPrefs = getDefaultPreferences(complementaryProfile, userPrefs.travelMode);
  const compResult = runDijkstra(graph, startNodeId, targetNodeId, compPrefs);

  if (compResult.pathNodeIds.length >= 2) {
    const isDuplicate = routes.some(
      r => calculatePathOverlap(r.pathNodeIds, compResult.pathNodeIds) > 0.82
    );

    if (!isDuplicate) {
      const compTitle =
        complementaryProfile === 'shortest' ? 'Shortest Route' :
        complementaryProfile === 'fastest' ? 'Fastest Highway Route' :
        complementaryProfile === 'avoid_tolls' ? 'Toll-Free Route' : 'Balanced Route';

      const compRoute = reconstructRoute(
        graph,
        compResult.pathNodeIds,
        compPrefs,
        'Dijkstra',
        compTitle,
        `Optimized for ${complementaryProfile.replace('_', ' ')}`
      );
      if (compRoute) {
        routes.push(compRoute);
      }
    }
  }

  return routes;
}
