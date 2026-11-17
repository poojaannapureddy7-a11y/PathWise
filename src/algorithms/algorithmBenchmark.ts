import { Graph } from './Graph.ts';
import { runAStar } from './AStar.ts';
import { runDijkstra } from './Dijkstra.ts';
import { runBidirectionalAStar } from './BidirectionalAStar.ts';
import { runBellmanFord } from './BellmanFord.ts';
import { runGreedyBFS } from './GreedyBFS.ts';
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
  } = {}
): UnifiedAlgorithmResult {
  switch (algorithmId) {
    case 'dijkstra': {
      const res = runDijkstra(graph, startNodeId, targetNodeId, prefs, options);
      return {
        pathNodeIds: res.pathNodeIds,
        totalCost: res.totalCost,
        metrics: res.metrics,
        steps: res.steps,
      };
    }
    case 'bidirectional_astar': {
      const res = runBidirectionalAStar(graph, startNodeId, targetNodeId, prefs, options);
      return {
        pathNodeIds: res.pathNodeIds,
        totalCost: res.totalCost,
        metrics: res.metrics,
        steps: res.steps,
      };
    }
    case 'bellman_ford': {
      const res = runBellmanFord(graph, startNodeId, targetNodeId, prefs, options);
      return {
        pathNodeIds: res.pathNodeIds,
        totalCost: res.totalCost,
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
        metrics: res.metrics,
        steps: res.steps,
      };
    }
    case 'astar':
    default: {
      const res = runAStar(graph, startNodeId, targetNodeId, prefs, options);
      return {
        pathNodeIds: res.pathNodeIds,
        totalCost: res.totalCost,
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
  iterations: number = 12
): AlgorithmBenchmark {
  const info = ALGORITHM_CATALOG[algorithmId];
  const t0 = performance.now();
  let lastRes = runAlgorithm(graph, algorithmId, startNodeId, targetNodeId, prefs);
  for (let i = 1; i < iterations; i++) {
    lastRes = runAlgorithm(graph, algorithmId, startNodeId, targetNodeId, prefs);
  }
  const avgTimeMs = (performance.now() - t0) / iterations;

  const found = lastRes.pathNodeIds.length >= 2 && lastRes.totalCost < Infinity;
  const reconstructed = found
    ? reconstructRoute(graph, lastRes.pathNodeIds, prefs, algorithmId)
    : null;

  return {
    algorithmId,
    name: info.name,
    shortName: info.shortName,
    timeComplexity: info.timeComplexity,
    spaceComplexity: info.spaceComplexity,
    optimalGuarantee: info.optimal,
    nodesVisited: lastRes.metrics.nodesVisited,
    edgesExplored: lastRes.metrics.edgesExplored,
    heapOperations: lastRes.metrics.heapOperations,
    executionTimeMs: Number(avgTimeMs.toFixed(3)),
    totalCost: found ? Number(lastRes.totalCost.toFixed(2)) : Infinity,
    distanceKm: reconstructed ? reconstructed.totalDistanceKm : 0,
    durationMin: reconstructed ? reconstructed.totalDurationMin : 0,
    pathLength: lastRes.pathNodeIds.length,
    found,
  };
}

export function benchmarkAllAlgorithms(
  graph: Graph,
  startNodeId: string,
  targetNodeId: string,
  prefs: RoutePreferences
): AlgorithmBenchmark[] {
  const ids: RoutingAlgorithmId[] = [
    'astar',
    'bidirectional_astar',
    'dijkstra',
    'bellman_ford',
    'greedy_bfs',
  ];
  return ids.map(id => benchmarkSingleAlgorithm(graph, id, startNodeId, targetNodeId, prefs));
}

function scoreAlgorithmForWinner(b: AlgorithmBenchmark, optimalCost: number): number {
  if (!b.found) return -10000;
  let score = 0;
  // Optimal path correctness matters most
  if (b.optimalGuarantee || Math.abs(b.totalCost - optimalCost) <= 0.05) {
    score += 100;
  } else {
    const costPenalty = Math.max(0, b.totalCost - optimalCost) * 15;
    score += Math.max(0, 60 - costPenalty);
  }
  // Reward visiting fewer nodes & exploring fewer edges
  score -= b.nodesVisited * 0.9;
  score -= b.edgesExplored * 0.25;
  score -= b.executionTimeMs * 8;
  return score;
}

export function compareTwoAlgorithms(
  graph: Graph,
  algoAId: RoutingAlgorithmId,
  algoBId: RoutingAlgorithmId,
  startNodeId: string,
  targetNodeId: string,
  prefs: RoutePreferences
): AlgorithmComparisonReport {
  const allBenchmarks = benchmarkAllAlgorithms(graph, startNodeId, targetNodeId, prefs);
  const algoA = allBenchmarks.find(b => b.algorithmId === algoAId) || allBenchmarks[0];
  const algoB = allBenchmarks.find(b => b.algorithmId === algoBId) || allBenchmarks[1];

  const optimalCandidates = allBenchmarks.filter(b => b.found && b.optimalGuarantee);
  const optimalCost =
    optimalCandidates.length > 0
      ? Math.min(...optimalCandidates.map(b => b.totalCost))
      : Math.min(algoA.totalCost, algoB.totalCost);

  const scoreA = scoreAlgorithmForWinner(algoA, optimalCost);
  const scoreB = scoreAlgorithmForWinner(algoB, optimalCost);

  const winner = scoreA >= scoreB ? algoA : algoB;
  const runnerUp = winner.algorithmId === algoA.algorithmId ? algoB : algoA;

  const reasons: string[] = [];
  const { nodeCount, edgeCount } = graph.size();

  if (winner.algorithmId === runnerUp.algorithmId) {
    reasons.push(`Both selections point to ${winner.name} (${winner.timeComplexity}).`);
  } else {
    if (winner.nodesVisited < runnerUp.nodesVisited) {
      const reductionPct = Math.round(
        ((runnerUp.nodesVisited - winner.nodesVisited) / Math.max(1, runnerUp.nodesVisited)) * 100
      );
      reasons.push(
        `${winner.shortName} expanded ${winner.nodesVisited} vertices vs ${runnerUp.nodesVisited} for ${runnerUp.shortName} (${reductionPct}% less search space).`
      );
    }

    if (winner.edgesExplored < runnerUp.edgesExplored) {
      reasons.push(
        `Evaluated ${winner.edgesExplored} edges compared to ${runnerUp.edgesExplored} edges in ${runnerUp.shortName}.`
      );
    }

    if (winner.optimalGuarantee && !runnerUp.optimalGuarantee) {
      reasons.push(
        `${winner.shortName} mathematically guarantees minimal route cost (${winner.totalCost}), whereas ${runnerUp.shortName} can take a suboptimal path (${runnerUp.totalCost}).`
      );
    } else if (
      winner.algorithmId === 'bellman_ford' ||
      runnerUp.algorithmId === 'bellman_ford'
    ) {
      reasons.push(
        `Asymptotic scaling: ${winner.shortName} runs in ${winner.timeComplexity}, avoiding Bellman-Ford's O(V·E) = O(${nodeCount}·${edgeCount}) full-graph relaxation passes.`
      );
    } else {
      reasons.push(
        `${winner.shortName} has theoretical complexity ${winner.timeComplexity} vs ${runnerUp.shortName}'s ${runnerUp.timeComplexity}.`
      );
    }

    if (winner.executionTimeMs <= runnerUp.executionTimeMs) {
      reasons.push(
        `Measured runtime averaged ${winner.executionTimeMs} ms vs ${runnerUp.executionTimeMs} ms across the Bengaluru road graph.`
      );
    }
  }

  const verdictSummary =
    winner.algorithmId === runnerUp.algorithmId
      ? `${winner.name} is selected for both slots. Choose two distinct algorithms to benchmark head-to-head.`
      : `${winner.name} is better suited for this Bengaluru corridor: it achieves ${
          winner.optimalGuarantee ? 'guaranteed optimal cost' : 'fast heuristic traversal'
        } in ${winner.executionTimeMs} ms while inspecting ${winner.nodesVisited} nodes (${winner.timeComplexity}).`;

  return {
    algoA,
    algoB,
    allBenchmarks,
    winnerId: winner.algorithmId,
    winnerName: winner.name,
    verdictSummary,
    reasons,
    graphVertexCount: nodeCount,
    graphEdgeCount: edgeCount,
  };
}
