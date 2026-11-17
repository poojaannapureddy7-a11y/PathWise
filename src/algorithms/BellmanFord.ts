import { Graph } from './Graph.ts';
import { calculateEdgeCost } from './costFunction.ts';
import { RoutePreferences, VisualizerStep } from '../utils/types.ts';

export interface BellmanFordResult {
  pathNodeIds: string[];
  totalCost: number;
  metrics: {
    nodesVisited: number;
    edgesExplored: number;
    heapOperations: number;
    passesExecuted: number;
    executionTimeMs: number;
  };
  steps?: VisualizerStep[];
}

export function runBellmanFord(
  graph: Graph,
  startNodeId: string,
  targetNodeId: string,
  prefs: RoutePreferences,
  options: {
    recordSteps?: boolean;
    edgePenalties?: Map<string, number>;
  } = {}
): BellmanFordResult {
  const startTime = performance.now();
  const nodes = graph.getAllNodes();
  const distances = new Map<string, number>();
  const parents = new Map<string, string | null>();
  const touchedNodes = new Set<string>();
  const steps: VisualizerStep[] = [];

  for (const node of nodes) {
    distances.set(node.id, Infinity);
    parents.set(node.id, null);
  }

  distances.set(startNodeId, 0);
  touchedNodes.add(startNodeId);

  let edgesExplored = 0;
  let passesExecuted = 0;
  let stepCounter = 0;

  if (options.recordSteps) {
    steps.push({
      stepNumber: ++stepCounter,
      type: 'select',
      currentNodeId: startNodeId,
      tentativeDistance: 0,
      explanation: `Initialized Bellman-Ford DP table for |V|=${nodes.length} vertices. Set dist[${graph.getNode(startNodeId)?.name || startNodeId}] = 0.`,
      visitedNodes: [startNodeId],
      frontierNodes: [],
      tentativeDistances: { [startNodeId]: 0 },
      parentMap: {},
      heapOperations: 0,
    });
  }

  const maxPasses = Math.max(0, nodes.length - 1);

  for (let pass = 1; pass <= maxPasses; pass++) {
    passesExecuted = pass;
    let updatedInPass = false;

    for (const uNode of nodes) {
      const u = uNode.id;
      const distU = distances.get(u) ?? Infinity;
      if (distU === Infinity) continue;

      for (const edge of graph.getNeighbors(u)) {
        edgesExplored++;
        const v = edge.to;

        const penaltyMultiplier =
          options.edgePenalties?.get(`${u}--${v}`) ||
          options.edgePenalties?.get(`${v}--${u}`) ||
          1.0;
        const { totalCost: edgeCost } = calculateEdgeCost(edge, prefs, penaltyMultiplier);
        const newDist = distU + edgeCost;
        const oldDist = distances.get(v) ?? Infinity;

        if (newDist < oldDist - 1e-9) {
          distances.set(v, newDist);
          parents.set(v, u);
          touchedNodes.add(v);
          updatedInPass = true;

          if (options.recordSteps && steps.length < 180) {
            const vNode = graph.getNode(v);
            steps.push({
              stepNumber: ++stepCounter,
              type: 'relax',
              currentNodeId: u,
              neighborNodeId: v,
              edgeWeight: edgeCost,
              tentativeDistance: newDist,
              explanation: `[Pass ${pass}/${maxPasses}] Relaxed (${uNode.name} → ${vNode?.name || v}): ${oldDist === Infinity ? '∞' : oldDist.toFixed(2)} → ${newDist.toFixed(2)}.`,
              visitedNodes: Array.from(touchedNodes),
              frontierNodes: [v],
              tentativeDistances: Object.fromEntries(distances),
              parentMap: Object.fromEntries(Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]),
              heapOperations: 0,
            });
          }
        }
      }
    }

    if (!updatedInPass) {
      break; // Early termination when no edges improved in this pass
    }
  }

  const pathNodeIds: string[] = [];
  const finalCost = distances.get(targetNodeId) ?? Infinity;
  if (finalCost < Infinity) {
    let curr: string | null = targetNodeId;
    const guard = new Set<string>();
    while (curr !== null && !guard.has(curr)) {
      guard.add(curr);
      pathNodeIds.unshift(curr);
      if (curr === startNodeId) break;
      curr = parents.get(curr) || null;
    }
  }

  if (options.recordSteps && finalCost < Infinity) {
    steps.push({
      stepNumber: ++stepCounter,
      type: 'destination_reached',
      currentNodeId: targetNodeId,
      tentativeDistance: finalCost,
      explanation: `Bellman-Ford converged after ${passesExecuted} full edge-relaxation passes! Optimal cost = ${finalCost.toFixed(2)}.`,
      visitedNodes: Array.from(touchedNodes),
      frontierNodes: [],
      tentativeDistances: Object.fromEntries(distances),
      parentMap: Object.fromEntries(Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]),
      heapOperations: 0,
    });
  }

  const executionTimeMs = performance.now() - startTime;

  return {
    pathNodeIds,
    totalCost: finalCost,
    metrics: {
      nodesVisited: touchedNodes.size,
      edgesExplored,
      heapOperations: 0,
      passesExecuted,
      executionTimeMs: Number(executionTimeMs.toFixed(2)),
    },
    steps: options.recordSteps ? steps : undefined,
  };
}
