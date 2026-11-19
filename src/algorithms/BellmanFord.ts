import { Graph } from './Graph.ts';
import { calculateEdgeCost } from './costFunction.ts';
import { RoutePreferences, VisualizerStep } from '../utils/types.ts';

export interface BellmanFordResult {
  pathNodeIds: string[];
  totalCost: number;
  hasNegativeCycle: boolean;
  negativeCycleNodes: string[];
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
    allowNegativeCustomWeight?: boolean;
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
  let hasNegativeCycle = false;
  const negativeCycleNodes: string[] = [];

  if (options.recordSteps) {
    steps.push({
      stepNumber: ++stepCounter,
      type: 'select',
      currentNodeId: startNodeId,
      tentativeDistance: 0,
      explanation: `Initialized Bellman-Ford DP table for |V|=${nodes.length} vertices. Set dist[${graph.getNode(startNodeId)?.name || startNodeId}] = 0.`,
      visitedNodes: [startNodeId],
      frontierNodes: [],
      frontierDetails: [],
      tentativeDistances: { [startNodeId]: 0 },
      parentMap: {},
      heapOperations: 0,
      dataStructureLabel: 'Distance Array + Edge List (|V|-1 Passes)',
    });
  }

  const maxPasses = Math.max(0, nodes.length - 1);
  let lastPassUpdated = false;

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
        const { totalCost: edgeCost } = calculateEdgeCost(
          edge,
          prefs,
          penaltyMultiplier,
          Boolean(options.allowNegativeCustomWeight)
        );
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
              explanation: `[Pass ${pass}/${maxPasses}] Relaxing edge (${uNode.name} → ${vNode?.name || v}) to check whether a shorter path is available: ${oldDist === Infinity ? '∞' : oldDist.toFixed(2)} → ${newDist.toFixed(2)}.`,
              visitedNodes: Array.from(touchedNodes),
              frontierNodes: [v],
              frontierDetails: [{ id: v, priority: Number(newDist.toFixed(2)), g: Number(newDist.toFixed(2)) }],
              tentativeDistances: Object.fromEntries(distances),
              parentMap: Object.fromEntries(
                Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]
              ),
              heapOperations: 0,
              dataStructureLabel: 'Distance Array + Edge List (|V|-1 Passes)',
            });
          }
        }
      }
    }

    lastPassUpdated = updatedInPass;
    if (!updatedInPass) {
      break; // Early termination when no edges improved in this pass
    }
  }

  // |V|-th pass: detect negative-weight cycles reachable from source
  if (lastPassUpdated && nodes.length > 0) {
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
        const { totalCost: edgeCost } = calculateEdgeCost(
          edge,
          prefs,
          penaltyMultiplier,
          Boolean(options.allowNegativeCustomWeight)
        );
        const oldDist = distances.get(v) ?? Infinity;
        if (distU + edgeCost < oldDist - 1e-9) {
          hasNegativeCycle = true;
          if (!negativeCycleNodes.includes(u)) negativeCycleNodes.push(u);
          if (!negativeCycleNodes.includes(v)) negativeCycleNodes.push(v);
        }
      }
    }

    if (hasNegativeCycle && options.recordSteps) {
      steps.push({
        stepNumber: ++stepCounter,
        type: 'negative_cycle',
        currentNodeId: negativeCycleNodes[0] || startNodeId,
        tentativeDistance: distances.get(targetNodeId) ?? Infinity,
        explanation: `Negative-weight cycle detected on |V|-th verification pass! Edge distances continue decreasing indefinitely, so no finite shortest path exists.`,
        visitedNodes: Array.from(touchedNodes),
        frontierNodes: negativeCycleNodes,
        frontierDetails: negativeCycleNodes.map(id => ({ id, priority: distances.get(id) ?? 0 })),
        tentativeDistances: Object.fromEntries(distances),
        parentMap: Object.fromEntries(
          Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]
        ),
        heapOperations: 0,
        dataStructureLabel: 'Distance Array + Negative Cycle Check',
      });
    }
  }

  const pathNodeIds: string[] = [];
  const finalCost = hasNegativeCycle ? Infinity : (distances.get(targetNodeId) ?? Infinity);
  if (!hasNegativeCycle && finalCost < Infinity) {
    let curr: string | null = targetNodeId;
    const guard = new Set<string>();
    while (curr !== null && !guard.has(curr)) {
      guard.add(curr);
      pathNodeIds.unshift(curr);
      if (curr === startNodeId) break;
      curr = parents.get(curr) || null;
    }
    if (pathNodeIds[0] !== startNodeId) {
      pathNodeIds.length = 0;
    }
  }

  if (options.recordSteps && !hasNegativeCycle && finalCost < Infinity) {
    steps.push({
      stepNumber: ++stepCounter,
      type: 'destination_reached',
      currentNodeId: targetNodeId,
      tentativeDistance: finalCost,
      explanation: `Bellman-Ford converged after ${passesExecuted} edge-relaxation passes with no negative cycles! Optimal cost = ${finalCost.toFixed(2)}.`,
      visitedNodes: Array.from(touchedNodes),
      frontierNodes: [],
      frontierDetails: [],
      tentativeDistances: Object.fromEntries(distances),
      parentMap: Object.fromEntries(
        Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]
      ),
      heapOperations: 0,
      dataStructureLabel: 'Distance Array + Edge List (|V|-1 Passes)',
    });
  }

  const executionTimeMs = performance.now() - startTime;

  return {
    pathNodeIds,
    totalCost: finalCost,
    hasNegativeCycle,
    negativeCycleNodes,
    metrics: {
      nodesVisited: touchedNodes.size,
      edgesExplored,
      heapOperations: 0,
      passesExecuted,
      executionTimeMs: Number(executionTimeMs.toFixed(3)),
    },
    steps: options.recordSteps ? steps : undefined,
  };
}
