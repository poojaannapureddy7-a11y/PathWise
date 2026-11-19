import { Graph } from './Graph.ts';
import { runDijkstra } from './Dijkstra.ts';
import { runAStar } from './AStar.ts';
import { runAlgorithm } from './algorithmBenchmark.ts';
import { reconstructRoute } from './PathReconstruction.ts';
import { getDefaultPreferences } from './costFunction.ts';
import {
  PreferenceProfile,
  RoutePreferences,
  RouteResult,
  RoutingAlgorithmId,
} from '../utils/types.ts';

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
  preferredAlgorithm: RoutingAlgorithmId = 'dijkstra'
): RouteResult[] {
  const routes: RouteResult[] = [];

  // 1. Primary Route using the user's chosen DSA algorithm
  const primaryResult = runAlgorithm(
    graph,
    preferredAlgorithm,
    startNodeId,
    targetNodeId,
    userPrefs
  );

  if (primaryResult.pathNodeIds.length < 2) {
    return [];
  }

  let primaryTitle =
    userPrefs.preferLessTraffic || userPrefs.profile === 'less_traffic'
      ? 'Less Traffic Corridor'
      : userPrefs.profile === 'fastest'
      ? 'Fastest Route'
      : userPrefs.profile === 'shortest'
      ? 'Shortest Route'
      : userPrefs.profile === 'walking'
      ? 'Walking Friendly'
      : userPrefs.profile === 'cycling'
      ? 'Cycling Priority'
      : userPrefs.profile === 'avoid_tolls'
      ? 'Toll-Free Route'
      : userPrefs.profile === 'fewer_turns'
      ? 'Fewer Turns Corridor'
      : userPrefs.profile === 'transit'
      ? 'Recommended Transit Route'
      : userPrefs.profile === 'custom'
      ? 'Custom Weighted Route'
      : 'Recommended Route';

  let primaryTagline = userPrefs.preferLessTraffic
    ? 'Diverts around high-congestion Bengaluru bottlenecks'
    : 'Optimized from your live preference weights';

  if (preferredAlgorithm === 'bfs') {
    primaryTitle = `Fewest Segments (${primaryResult.edgeHops} Edges)`;
    primaryTagline = 'Unweighted BFS minimum-edge path (ignores travel time & distance weights)';
  } else if (preferredAlgorithm === 'dfs') {
    primaryTitle = `DFS Traversal (${primaryResult.edgeHops} Edges)`;
    primaryTagline = 'Unweighted depth-first traversal (educational; does not minimize distance or time)';
  } else if (userPrefs.travelMode === 'transit') {
    primaryTitle = 'Recommended Metro + BMTC Route';
    primaryTagline = 'Simulated Bengaluru Namma Metro & BMTC corridor';
  }

  const primaryRoute = reconstructRoute(
    graph,
    primaryResult.pathNodeIds,
    userPrefs,
    preferredAlgorithm,
    primaryTitle,
    primaryTagline
  );

  if (primaryRoute) {
    routes.push(primaryRoute);
  }

  // 2. Alternative Route via Edge Penalty (Plateau / KSP diversion)
  // Note: BFS/DFS ignore edge weights since they are unweighted, so use A* for weighted diversion
  const altAlgo: RoutingAlgorithmId =
    preferredAlgorithm === 'bfs' || preferredAlgorithm === 'dfs' ? 'a_star' : preferredAlgorithm;
  const edgePenalties = new Map<string, number>();
  for (let i = 0; i < primaryResult.pathNodeIds.length - 1; i++) {
    const u = primaryResult.pathNodeIds[i];
    const v = primaryResult.pathNodeIds[i + 1];
    edgePenalties.set(`${u}--${v}`, 2.4);
    edgePenalties.set(`${v}--${u}`, 2.4);
  }

  const altResult1 = runAlgorithm(graph, altAlgo, startNodeId, targetNodeId, userPrefs, {
    edgePenalties,
  });

  if (
    altResult1.pathNodeIds.length >= 2 &&
    calculatePathOverlap(primaryResult.pathNodeIds, altResult1.pathNodeIds) < 0.85
  ) {
    const altTitle =
      preferredAlgorithm === 'bfs' || preferredAlgorithm === 'dfs'
        ? 'Weighted Optimal Route (A*)'
        : userPrefs.travelMode === 'transit'
        ? 'Alternative Transit Corridor'
        : 'Alternative Corridor';
    const altTagline =
      preferredAlgorithm === 'bfs' || preferredAlgorithm === 'dfs'
        ? 'Minimizes weighted time, distance, and traffic rather than unweighted traversal'
        : 'Secondary diversion avoiding primary segments';

    const altRoute1 = reconstructRoute(
      graph,
      altResult1.pathNodeIds,
      userPrefs,
      altAlgo,
      altTitle,
      altTagline
    );
    if (altRoute1) {
      routes.push(altRoute1);
    }
  }

  // 3. Complementary profile corridor
  let complementaryProfile: PreferenceProfile =
    !userPrefs.preferLessTraffic && userPrefs.profile !== 'less_traffic'
      ? 'less_traffic'
      : userPrefs.avoidTolls
      ? 'fastest'
      : 'avoid_tolls';

  if (userPrefs.travelMode === 'walking') {
    complementaryProfile = userPrefs.preferParks ? 'shortest' : 'walking';
  } else if (userPrefs.travelMode === 'cycling') {
    complementaryProfile = userPrefs.profile === 'shortest' ? 'cycling' : 'shortest';
  } else if (userPrefs.travelMode === 'transit') {
    complementaryProfile = userPrefs.profile === 'shortest' ? 'transit' : 'less_traffic';
  }

  const compPrefs = getDefaultPreferences(complementaryProfile, userPrefs.travelMode);
  const compAlgo: RoutingAlgorithmId =
    preferredAlgorithm === 'a_star' ? 'a_star' : 'dijkstra';
  const compResult =
    compAlgo === 'a_star'
      ? runAStar(graph, startNodeId, targetNodeId, compPrefs)
      : runDijkstra(graph, startNodeId, targetNodeId, compPrefs);

  if (compResult.pathNodeIds.length >= 2) {
    const isDuplicate = routes.some(
      r => calculatePathOverlap(r.pathNodeIds, compResult.pathNodeIds) > 0.82
    );

    if (!isDuplicate) {
      const compTitle =
        userPrefs.travelMode === 'transit'
          ? 'Low-Congestion Transit Option'
          : complementaryProfile === 'less_traffic'
          ? 'Low-Traffic Bypass'
          : complementaryProfile === 'fastest'
          ? 'Fastest Highway Route'
          : complementaryProfile === 'shortest'
          ? 'Shortest Distance Option'
          : complementaryProfile === 'walking'
          ? 'Scenic Pedestrian Route'
          : 'Toll-Free Route';

      const compRoute = reconstructRoute(
        graph,
        compResult.pathNodeIds,
        compPrefs,
        compAlgo,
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
