import { Graph } from './Graph.ts';
import { MinHeap } from './MinHeap.ts';
import { calculateEdgeCost } from './costFunction.ts';
import { RoutePreferences, VisualizerStep } from '../utils/types.ts';

export interface DijkstraResult {
  pathNodeIds: string[];
  totalCost: number;
  distances: Map<string, number>;
  parents: Map<string, string | null>;
  visitedOrder: string[];
  metrics: {
    nodesVisited: number;
    edgesExplored: number;
    heapOperations: number;
    executionTimeMs: number;
  };
  steps?: VisualizerStep[];
}

export function runDijkstra(
  graph: Graph,
  startNodeId: string,
  targetNodeId: string,
  prefs: RoutePreferences,
  options: {
    recordSteps?: boolean;
    edgePenalties?: Map<string, number>; // edgeKey -> penalty multiplier
  } = {}
): DijkstraResult {
  const startTime = performance.now();
  const heap = new MinHeap<string>();
  const distances = new Map<string, number>();
  const parents = new Map<string, string | null>();
  const visited = new Set<string>();
  const visitedOrder: string[] = [];
  const steps: VisualizerStep[] = [];

  let edgesExplored = 0;
  let stepCounter = 0;

  // Initialize all nodes to infinity
  for (const node of graph.getAllNodes()) {
    distances.set(node.id, Infinity);
    parents.set(node.id, null);
  }

  // Start node
  distances.set(startNodeId, 0);
  heap.insert({ id: startNodeId, priority: 0 });

  if (options.recordSteps) {
    steps.push({
      stepNumber: ++stepCounter,
      type: 'select',
      currentNodeId: startNodeId,
      tentativeDistance: 0,
      explanation: `Initialized Dijkstra's algorithm. Source node "${graph.getNode(startNodeId)?.name || startNodeId}" distance set to 0. Added to Min Heap.`,
      visitedNodes: [],
      frontierNodes: [startNodeId],
      tentativeDistances: { [startNodeId]: 0 },
      parentMap: {},
      heapOperations: heap.stats.insertCount,
    });
  }

  let found = false;

  while (!heap.isEmpty()) {
    const minElem = heap.extractMin();
    if (!minElem) break;

    const u = minElem.id;
    const currentDist = minElem.priority;

    if (visited.has(u)) continue;
    visited.add(u);
    visitedOrder.push(u);

    const uNode = graph.getNode(u);

    if (options.recordSteps) {
      steps.push({
        stepNumber: ++stepCounter,
        type: 'select',
        currentNodeId: u,
        tentativeDistance: currentDist,
        explanation: `Extracted node "${uNode?.name || u}" from Min Heap with smallest tentative cost (${currentDist.toFixed(2)}).`,
        visitedNodes: Array.from(visited),
        frontierNodes: heap.toArray().map(h => h.id),
        tentativeDistances: Object.fromEntries(distances),
        parentMap: Object.fromEntries(Array.from(parents.entries()).filter(([_, p]) => p !== null) as [string, string][]),
        heapOperations: heap.stats.insertCount + heap.stats.extractCount + heap.stats.decreaseKeyCount,
      });
    }

    if (u === targetNodeId) {
      found = true;
      if (options.recordSteps) {
        steps.push({
          stepNumber: ++stepCounter,
          type: 'destination_reached',
          currentNodeId: u,
          tentativeDistance: currentDist,
          explanation: `Target destination "${uNode?.name || u}" reached! Optimal path found with total cost ${currentDist.toFixed(2)}.`,
          visitedNodes: Array.from(visited),
          frontierNodes: [],
          tentativeDistances: Object.fromEntries(distances),
          parentMap: Object.fromEntries(Array.from(parents.entries()).filter(([_, p]) => p !== null) as [string, string][]),
          heapOperations: heap.stats.insertCount + heap.stats.extractCount,
        });
      }
      break;
    }

    // Relax all outgoing edges
    for (const edge of graph.getNeighbors(u)) {
      edgesExplored++;
      const v = edge.to;
      if (visited.has(v)) continue;

      const penaltyMultiplier = options.edgePenalties?.get(`${u}--${v}`) || options.edgePenalties?.get(`${v}--${u}`) || 1.0;
      const { totalCost: edgeCost } = calculateEdgeCost(edge, prefs, penaltyMultiplier);
      const newDist = currentDist + edgeCost;
      const oldDist = distances.get(v) ?? Infinity;

      if (newDist < oldDist) {
        distances.set(v, newDist);
        parents.set(v, u);

        if (heap.has(v)) {
          heap.decreaseKey(v, newDist);
        } else {
          heap.insert({ id: v, priority: newDist });
        }

        if (options.recordSteps) {
          const vNode = graph.getNode(v);
          steps.push({
            stepNumber: ++stepCounter,
            type: 'relax',
            currentNodeId: u,
            neighborNodeId: v,
            edgeWeight: edgeCost,
            tentativeDistance: newDist,
            explanation: `Relaxed edge (${uNode?.name || u} → ${vNode?.name || v}). Tentative cost improved from ${oldDist === Infinity ? '∞' : oldDist.toFixed(2)} to ${newDist.toFixed(2)}.`,
            visitedNodes: Array.from(visited),
            frontierNodes: heap.toArray().map(h => h.id),
            tentativeDistances: Object.fromEntries(distances),
            parentMap: Object.fromEntries(Array.from(parents.entries()).filter(([_, p]) => p !== null) as [string, string][]),
            heapOperations: heap.stats.insertCount + heap.stats.extractCount + heap.stats.decreaseKeyCount,
          });
        }
      }
    }
  }

  // Reconstruct path
  const pathNodeIds: string[] = [];
  if (found || distances.get(targetNodeId) !== Infinity) {
    let curr: string | null = targetNodeId;
    while (curr !== null) {
      pathNodeIds.unshift(curr);
      curr = parents.get(curr) || null;
      if (curr === startNodeId) {
        pathNodeIds.unshift(startNodeId);
        break;
      }
    }
  }

  const executionTimeMs = performance.now() - startTime;

  return {
    pathNodeIds,
    totalCost: distances.get(targetNodeId) || Infinity,
    distances,
    parents,
    visitedOrder,
    metrics: {
      nodesVisited: visited.size,
      edgesExplored,
      heapOperations: heap.stats.insertCount + heap.stats.extractCount + heap.stats.decreaseKeyCount,
      executionTimeMs: Number(executionTimeMs.toFixed(2)),
    },
    steps: options.recordSteps ? steps : undefined,
  };
}
