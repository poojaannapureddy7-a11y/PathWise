import { Graph } from './Graph.ts';
import { runDijkstra } from './Dijkstra.ts';
import { runAStar } from './AStar.ts';
import { runBellmanFord } from './BellmanFord.ts';
import { runGreedyBFS } from './GreedyBFS.ts';
import { runBFS } from './BFS.ts';
import { runDFS } from './DFS.ts';
import { reconstructRoute } from './PathReconstruction.ts';
import {
  ALGORITHM_CATALOG,
  AlgorithmBenchmark,
  AlgorithmComparisonReport,
  RoutePreferences,
  RoutingAlgorithmId,
  VisualizerStep,
} from '../utils/types.ts';

export interface UnifiedAlgorithmResult {
  pathNodeIds: string[];
  totalCost: number;
  edgeHops: number;
  hasNegativeCycle?: boolean;
  negativeCycleNodes?: string[];
  metrics: {
    nodesVisited: number;
    edgesExplored: number;
    heapOperations: number;
    executionTimeMs: number;
  };
  steps?: VisualizerStep[];
}

export function runAlgorithm(
  graph: Graph,
  algorithmId: RoutingAlgorithmId,
  startNodeId: string,
  targetNodeId: string,
  prefs: RoutePreferences,
  options: {
    recordSteps?: boolean;
    edgePenalties?: Map<string, number>;
    allowNegativeCustomWeight?: boolean;
  } = {}
): UnifiedAlgorithmResult {
  switch (algorithmId) {
    case 'a_star': {
      const res = runAStar(graph, startNodeId, targetNodeId, prefs, options);
      return {
        pathNodeIds: res.pathNodeIds,
        totalCost: res.totalCost,
        edgeHops: Math.max(0, res.pathNodeIds.length - 1),
        metrics: res.metrics,
        steps: res.steps,
      };
    }
    case 'bfs': {
      const res = runBFS(graph, startNodeId, targetNodeId, options);
      const reconstructed =
        res.pathNodeIds.length >= 2
          ? reconstructRoute(graph, res.pathNodeIds, prefs, 'bfs')
          : null;
      return {
        pathNodeIds: res.pathNodeIds,
        totalCost: reconstructed ? reconstructed.cost : res.totalHops,
        edgeHops: res.totalHops === Infinity ? 0 : res.totalHops,
        metrics: {
          nodesVisited: res.metrics.nodesVisited,
          edgesExplored: res.metrics.edgesExplored,
          heapOperations: res.metrics.queueOperations,
          executionTimeMs: res.metrics.executionTimeMs,
        },
        steps: res.steps,
      };
    }
    case 'dfs': {
      const res = runDFS(graph, startNodeId, targetNodeId, options);
      const reconstructed =
        res.pathNodeIds.length >= 2
          ? reconstructRoute(graph, res.pathNodeIds, prefs, 'dfs')
          : null;
      return {
        pathNodeIds: res.pathNodeIds,
        totalCost: reconstructed ? reconstructed.cost : res.totalHops,
        edgeHops: res.totalHops === Infinity ? 0 : res.totalHops,
        metrics: {
          nodesVisited: res.metrics.nodesVisited,
          edgesExplored: res.metrics.edgesExplored,
          heapOperations: res.metrics.stackOperations,
          executionTimeMs: res.metrics.executionTimeMs,
        },
        steps: res.steps,
      };
    }
    case 'bellman_ford': {
      const res = runBellmanFord(graph, startNodeId, targetNodeId, prefs, options);
      return {
        pathNodeIds: res.pathNodeIds,
        totalCost: res.totalCost,
        edgeHops: Math.max(0, res.pathNodeIds.length - 1),
        hasNegativeCycle: res.hasNegativeCycle,
        negativeCycleNodes: res.negativeCycleNodes,
        metrics: {
          nodesVisited: res.metrics.nodesVisited,
          edgesExplored: res.metrics.edgesExplored,
          heapOperations: res.metrics.heapOperations,
          executionTimeMs: res.metrics.executionTimeMs,
        },
        steps: res.steps,
      };
    }
    case 'greedy_bfs': {
      const res = runGreedyBFS(graph, startNodeId, targetNodeId, prefs, options);
      return {
        pathNodeIds: res.pathNodeIds,
        totalCost: res.totalCost,
        edgeHops: Math.max(0, res.pathNodeIds.length - 1),
        metrics: res.metrics,
        steps: res.steps,
      };
    }
    case 'dijkstra':
    default: {
      const res = runDijkstra(graph, startNodeId, targetNodeId, prefs, options);
      return {
        pathNodeIds: res.pathNodeIds,
        totalCost: res.totalCost,
        edgeHops: Math.max(0, res.pathNodeIds.length - 1),
        metrics: res.metrics,
        steps: res.steps,
      };
    }
  }
}

export function benchmarkSingleAlgorithm(
  graph: Graph,
  algorithmId: RoutingAlgorithmId,
  startNodeId: string,
  targetNodeId: string,
  prefs: RoutePreferences,
  iterations: number = 20
): AlgorithmBenchmark {
  const info = ALGORITHM_CATALOG[algorithmId];
  const t0 = performance.now();
  let lastRes = runAlgorithm(graph, algorithmId, startNodeId, targetNodeId, prefs);
  for (let i = 1; i < iterations; i++) {
    lastRes = runAlgorithm(graph, algorithmId, startNodeId, targetNodeId, prefs);
  }
  const avgTimeMs = (performance.now() - t0) / iterations;

  const found =
    lastRes.pathNodeIds.length >= 2 &&
    lastRes.totalCost < Infinity &&
    !lastRes.hasNegativeCycle;
  const reconstructed = found
    ? reconstructRoute(graph, lastRes.pathNodeIds, prefs, algorithmId)
    : null;

  let summaryNote = info.bestSuitedFor;
  if (!found) {
    summaryNote = lastRes.hasNegativeCycle
      ? 'Aborted: negative-weight cycle detected'
      : 'No reachable path between selected nodes';
  } else if (algorithmId === 'bfs') {
    summaryNote = `Unweighted minimum segments: ${lastRes.edgeHops} edges (ignores edge weights)`;
  } else if (algorithmId === 'dfs') {
    summaryNote = `Unweighted depth-first traversal: ${lastRes.edgeHops} segments (not shortest-path optimal)`;
  } else if (algorithmId === 'greedy_bfs') {
    summaryNote = 'Pure heuristic traversal; optimality is not guaranteed';
  } else if (algorithmId === 'a_star') {
    summaryNote = 'Optimal weighted route guided by admissible geographic heuristic';
  } else if (algorithmId === 'bellman_ford') {
    summaryNote = 'Optimal weighted route verified across full edge-relaxation passes';
  } else {
    summaryNote = 'Guaranteed optimal weighted route via Binary Min-Heap';
  }

  return {
    algorithmId,
    name: info.name,
    shortName: info.shortName,
    mainApproach: info.mainApproach,
    optimalityLabel: info.optimalityLabel,
    timeComplexity: info.timeComplexity,
    spaceComplexity: info.spaceComplexity,
    optimalGuarantee: info.optimal,
    objectiveType: info.objectiveType,
    nodesVisited: lastRes.metrics.nodesVisited,
    edgesExplored: lastRes.metrics.edgesExplored,
    heapOperations: lastRes.metrics.heapOperations,
    executionTimeMs: Number(avgTimeMs.toFixed(3)),
    totalCost: found ? Number(lastRes.totalCost.toFixed(2)) : Infinity,
    distanceKm: reconstructed ? reconstructed.totalDistanceKm : 0,
    durationMin: reconstructed ? reconstructed.totalDurationMin : 0,
    pathLength: lastRes.pathNodeIds.length,
    edgeHops: lastRes.edgeHops,
    found,
    negativeCycleDetected: lastRes.hasNegativeCycle,
    summaryNote,
  };
}

export function benchmarkAllAlgorithms(
  graph: Graph,
  startNodeId: string,
  targetNodeId: string,
  prefs: RoutePreferences
): AlgorithmBenchmark[] {
  const ids: RoutingAlgorithmId[] = [
    'dijkstra',
    'a_star',
    'bellman_ford',
    'greedy_bfs',
    'bfs',
    'dfs',
  ];
  return ids.map(id => benchmarkSingleAlgorithm(graph, id, startNodeId, targetNodeId, prefs));
}

function selectWinnerByObjective(
  allBenchmarks: AlgorithmBenchmark[],
  objective: AlgorithmComparisonReport['selectedObjective']
): {
  winner: AlgorithmBenchmark;
  reasons: string[];
  verdictSummary: string;
} {
  const foundAll = allBenchmarks.filter(b => b.found);
  const foundWeighted = foundAll.filter(b => b.objectiveType === 'weighted');

  if (foundAll.length === 0) {
    const fallback = allBenchmarks[0];
    return {
      winner: fallback,
      verdictSummary:
        'No connected path exists between the chosen origin and destination under the active mode constraints.',
      reasons: [
        'All 6 algorithms terminated cleanly after exhausting reachable edges without finding a path.',
      ],
    };
  }

  if (objective === 'negative_weights') {
    const bf = allBenchmarks.find(b => b.algorithmId === 'bellman_ford') || foundAll[0];
    return {
      winner: bf,
      verdictSummary: `${bf.name} is the only algorithm in PathWise suitable for graphs with negative edge weights and negative-weight cycle detection.`,
      reasons: [
        'Dijkstra and A* assume strictly non-negative edge weights and can lock in suboptimal vertices when negative weights exist.',
        'Bellman-Ford runs |V|-1 relaxation passes plus a |V|-th cycle verification pass in O(V · E).',
        'BFS ignores edge weights completely, and Greedy BFS has no relaxation optimality guarantee.',
      ],
    };
  }

  if (objective === 'unweighted_min_edges') {
    const minHops = Math.min(...foundAll.map(b => b.edgeHops));
    const hopWinners = foundAll
      .filter(b => b.edgeHops === minHops)
      .sort((a, b) => {
        if (a.algorithmId === 'bfs') return -1;
        if (b.algorithmId === 'bfs') return 1;
        return a.nodesVisited - b.nodesVisited || a.executionTimeMs - b.executionTimeMs;
      });
    const winner = hopWinners[0];
    return {
      winner,
      verdictSummary: `${winner.name} is best suited for unweighted minimum-segment routing: it reached the destination in ${winner.edgeHops} road segments using a FIFO Queue in O(V + E).`,
      reasons: [
        `${winner.shortName} minimizes graph edge count (${winner.edgeHops} segments), whereas weighted algorithms may take more segments to reduce distance or traffic delay.`,
        `BFS inspected ${winner.nodesVisited} vertices and ${winner.edgesExplored} edges in ${winner.executionTimeMs} ms without needing priority-heap ordering.`,
      ],
    };
  }

  if (objective === 'greedy_exploration') {
    const pool = (foundWeighted.length > 0 ? foundWeighted : foundAll).slice().sort((a, b) => {
      if (a.nodesVisited !== b.nodesVisited) return a.nodesVisited - b.nodesVisited;
      return a.executionTimeMs - b.executionTimeMs;
    });
    const winner = pool[0];
    const optimalWeightedCost =
      foundWeighted.length > 0 ? Math.min(...foundWeighted.map(b => b.totalCost)) : winner.totalCost;
    const isOptimal = Math.abs(winner.totalCost - optimalWeightedCost) <= 0.05;
    return {
      winner,
      verdictSummary: `${winner.name} explored the fewest nodes (${winner.nodesVisited} nodes, ${winner.executionTimeMs} ms) for fast heuristic-driven discovery.`,
      reasons: [
        `${winner.shortName} visited ${winner.nodesVisited} nodes and ${winner.edgesExplored} edges.`,
        isOptimal
          ? `On this corridor it also matched the optimal weighted cost (${winner.totalCost}).`
          : `Trade-off: its route cost (${winner.totalCost}) is higher than the optimal weighted cost (${optimalWeightedCost}) because fast greedy exploration does not guarantee optimality.`,
      ],
    };
  }

  if (objective === 'shortest_distance') {
    const pool = (foundWeighted.length > 0 ? foundWeighted : foundAll).slice().sort((a, b) => {
      if (Math.abs(a.distanceKm - b.distanceKm) > 0.05) return a.distanceKm - b.distanceKm;
      if (a.nodesVisited !== b.nodesVisited) return a.nodesVisited - b.nodesVisited;
      return a.executionTimeMs - b.executionTimeMs;
    });
    const winner = pool[0];
    return {
      winner,
      verdictSummary: `${winner.name} produced the shortest route (${winner.distanceKm} km) while inspecting ${winner.nodesVisited} nodes in ${winner.executionTimeMs} ms.`,
      reasons: [
        `Achieved ${winner.distanceKm} km across ${winner.edgeHops} road segments.`,
        `Compared across ${foundWeighted.length} weighted algorithms separately from unweighted BFS.`,
      ],
    };
  }

  if (objective === 'heuristic_guided') {
    const heuristicAlgos = foundWeighted.filter(
      b => b.algorithmId === 'a_star' || b.algorithmId === 'greedy_bfs'
    );
    const pool = (heuristicAlgos.length > 0 ? heuristicAlgos : foundWeighted).slice();
    const optimalCost = Math.min(...foundWeighted.map(b => b.totalCost));
    pool.sort((a, b) => {
      const aOpt = Math.abs(a.totalCost - optimalCost) <= 0.05 ? 0 : 1;
      const bOpt = Math.abs(b.totalCost - optimalCost) <= 0.05 ? 0 : 1;
      if (aOpt !== bOpt) return aOpt - bOpt;
      if (a.nodesVisited !== b.nodesVisited) return a.nodesVisited - b.nodesVisited;
      return a.executionTimeMs - b.executionTimeMs;
    });
    const winner = pool[0];
    const dijkstra = foundWeighted.find(b => b.algorithmId === 'dijkstra');
    const reasons = [
      `${winner.shortName} used an admissible geographic heuristic h(n) to reach cost ${winner.totalCost} while visiting ${winner.nodesVisited} nodes.`,
    ];
    if (dijkstra && winner.nodesVisited <= dijkstra.nodesVisited) {
      const savedPct = Math.round(
        ((dijkstra.nodesVisited - winner.nodesVisited) / Math.max(1, dijkstra.nodesVisited)) * 100
      );
      reasons.push(
        `Reduced explored nodes by ${savedPct}% compared to uninformed Dijkstra (${dijkstra.nodesVisited} nodes).`
      );
    }
    return {
      winner,
      verdictSummary: `${winner.name} performed best for heuristic-guided navigation (${winner.nodesVisited} nodes visited, cost ${winner.totalCost}, ${winner.executionTimeMs} ms).`,
      reasons,
    };
  }

  // Default: 'weighted_cost' — compare weighted algorithms only (fair separation from unweighted BFS)
  const weightedPool = foundWeighted.length > 0 ? foundWeighted : foundAll;
  const optimalWeightedCost = Math.min(...weightedPool.map(b => b.totalCost));
  const sorted = weightedPool.slice().sort((a, b) => {
    const aOpt = a.optimalGuarantee && Math.abs(a.totalCost - optimalWeightedCost) <= 0.05 ? 0 : 1;
    const bOpt = b.optimalGuarantee && Math.abs(b.totalCost - optimalWeightedCost) <= 0.05 ? 0 : 1;
    if (aOpt !== bOpt) return aOpt - bOpt;
    if (a.nodesVisited !== b.nodesVisited) return a.nodesVisited - b.nodesVisited;
    if (a.edgesExplored !== b.edgesExplored) return a.edgesExplored - b.edgesExplored;
    return a.executionTimeMs - b.executionTimeMs;
  });

  const winner = sorted[0];
  const runnerUp = sorted[1] || winner;
  const bfsBench = foundAll.find(b => b.algorithmId === 'bfs');
  const bfBench = foundWeighted.find(b => b.algorithmId === 'bellman_ford');

  const reasons: string[] = [];
  reasons.push(
    `${winner.shortName} achieved the optimal weighted route cost (${winner.totalCost}, ${winner.distanceKm} km, ${winner.durationMin} min).`
  );
  if (runnerUp.algorithmId !== winner.algorithmId) {
    if (winner.nodesVisited < runnerUp.nodesVisited) {
      const reductionPct = Math.round(
        ((runnerUp.nodesVisited - winner.nodesVisited) / Math.max(1, runnerUp.nodesVisited)) * 100
      );
      reasons.push(
        `Expanded ${winner.nodesVisited} nodes vs ${runnerUp.nodesVisited} in ${runnerUp.shortName} (${reductionPct}% fewer explored nodes).`
      );
    } else {
      reasons.push(
        `Completed in ${winner.executionTimeMs} ms (${winner.nodesVisited} nodes) vs ${runnerUp.shortName}'s ${runnerUp.executionTimeMs} ms.`
      );
    }
  }
  if (bfBench && winner.algorithmId !== 'bellman_ford') {
    reasons.push(
      `Avoided Bellman-Ford's ${bfBench.edgesExplored} edge evaluations across full O(V·E) relaxation passes.`
    );
  }
  if (bfsBench) {
    reasons.push(
      `Note: BFS (${bfsBench.edgeHops} segments, cost ${bfsBench.totalCost}) optimizes unweighted edge count and is evaluated separately from weighted cost.`
    );
  }

  return {
    winner,
    verdictSummary: `${winner.name} performed best for weighted preference routing: optimal cost ${winner.totalCost} while visiting ${winner.nodesVisited} nodes in ${winner.executionTimeMs} ms.`,
    reasons,
  };
}

export function compareTwoAlgorithms(
  graph: Graph,
  algoAId: RoutingAlgorithmId,
  algoBId: RoutingAlgorithmId,
  startNodeId: string,
  targetNodeId: string,
  prefs: RoutePreferences,
  selectedObjective: AlgorithmComparisonReport['selectedObjective'] = 'weighted_cost'
): AlgorithmComparisonReport {
  const allBenchmarks = benchmarkAllAlgorithms(graph, startNodeId, targetNodeId, prefs);
  const algoA = allBenchmarks.find(b => b.algorithmId === algoAId) || allBenchmarks[0];
  const algoB = allBenchmarks.find(b => b.algorithmId === algoBId) || allBenchmarks[1];

  const { nodeCount, edgeCount } = graph.size();
  const { winner, reasons, verdictSummary } = selectWinnerByObjective(
    allBenchmarks,
    selectedObjective
  );

  return {
    algoA,
    algoB,
    allBenchmarks,
    winnerId: winner.algorithmId,
    winnerName: winner.name,
    selectedObjective,
    verdictSummary,
    reasons,
    graphVertexCount: nodeCount,
    graphEdgeCount: edgeCount,
  };
}

/**
 * Isolated educational graph demonstrating Bellman-Ford with negative edge weights
 * and optional negative-weight cycle detection. Never used in live Bengaluru routing.
 */
export function buildNegativeWeightDemoGraph(withCycle: boolean): {
  graph: Graph;
  startId: string;
  targetId: string;
} {
  const graph = new Graph();
  const demoNodes = [
    { id: 'demo_s', name: 'Source Hub (S)', lat: 12.976, lng: 77.572, type: 'landmark' as const },
    { id: 'demo_a', name: 'Node A (Incentive Rd)', lat: 12.982, lng: 77.590, type: 'junction' as const },
    { id: 'demo_b', name: 'Node B (Bypass)', lat: 12.968, lng: 77.592, type: 'junction' as const },
    { id: 'demo_c', name: 'Node C (Rebate Link)', lat: 12.980, lng: 77.612, type: 'junction' as const },
    { id: 'demo_t', name: 'Target Hub (T)', lat: 12.972, lng: 77.630, type: 'landmark' as const },
  ];
  for (const n of demoNodes) graph.addNode(n);

  const makeEdge = (from: string, to: string, name: string, customWeight: number) => ({
    from,
    to,
    name,
    distanceKm: Math.max(0.5, Math.abs(customWeight)),
    travelTimeMin: Math.max(2, Math.abs(customWeight) * 2),
    roadType: 'arterial' as const,
    speedLimitKmh: 40,
    turnPenalty: 0.1,
    isToll: false,
    tollFeeInr: 0,
    walkSuitability: 0.7,
    cycleSuitability: 0.7,
    preferencePenalty: 0,
    oneWay: true,
    customWeight,
  });

  graph.addEdge(makeEdge('demo_s', 'demo_a', 'S → A (+6)', 6), false);
  graph.addEdge(makeEdge('demo_s', 'demo_b', 'S → B (+7)', 7), false);
  graph.addEdge(makeEdge('demo_a', 'demo_c', 'A → C (+5)', 5), false);
  graph.addEdge(makeEdge('demo_b', 'demo_a', 'B → A (-3 rebate)', -3), false);
  graph.addEdge(makeEdge('demo_b', 'demo_c', 'B → C (+9)', 9), false);
  graph.addEdge(makeEdge('demo_c', 'demo_t', 'C → T (+2)', 2), false);

  if (withCycle) {
    // Creates negative cycle A -> C -> B -> A with total weight 5 - 4 - 3 = -2 < 0
    graph.addEdge(makeEdge('demo_c', 'demo_b', 'C → B (-4 negative loop)', -4), false);
  } else {
    // Acyclic negative edge: A -> T (+4) vs S->B->A->C->T = 7 + (-3) + 5 + 2 = 11
    graph.addEdge(makeEdge('demo_a', 'demo_t', 'A → T (+8)', 8), false);
  }

  return { graph, startId: 'demo_s', targetId: 'demo_t' };
}

export function runNegativeWeightBellmanFordDemo(
  withCycle: boolean,
  prefs: RoutePreferences
) {
  const { graph, startId, targetId } = buildNegativeWeightDemoGraph(withCycle);
  const result = runBellmanFord(graph, startId, targetId, prefs, {
    recordSteps: true,
    allowNegativeCustomWeight: true,
  });
  return {
    graph,
    startId,
    targetId,
    result,
  };
}
