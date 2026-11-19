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

  const buildFrontierDetails = () =>
    heap
      .toArray()
      .slice()
      .sort((a, b) => a.priority - b.priority)
      .slice(0, 8)
      .map(el => ({
        id: el.id,
        priority: Number(el.priority.toFixed(2)),
        g: Number(el.priority.toFixed(2)),
      }));

  if (options.recordSteps) {
    steps.push({
      stepNumber: ++stepCounter,
      type: 'select',
      currentNodeId: startNodeId,
      tentativeDistance: 0,
      explanation: `Initialized Dijkstra's algorithm. Source node "${graph.getNode(startNodeId)?.name || startNodeId}" distance set to 0. Added to Binary Min-Heap.`,
      visitedNodes: [],
      frontierNodes: [startNodeId],
      frontierDetails: buildFrontierDetails(),
      tentativeDistances: { [startNodeId]: 0 },
      parentMap: {},
      heapOperations: heap.stats.insertCount,
      dataStructureLabel: 'Binary Min-Heap (ordered by known cost g(n))',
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
        explanation: `Node "${uNode?.name || u}" selected because it has the lowest known accumulated cost (${currentDist.toFixed(2)}) in the Min-Heap.`,
        visitedNodes: Array.from(visited),
        frontierNodes: heap.toArray().map(h => h.id),
        frontierDetails: buildFrontierDetails(),
        tentativeDistances: Object.fromEntries(distances),
        parentMap: Object.fromEntries(
          Array.from(parents.entries()).filter(([_, p]) => p !== null) as [string, string][]
        ),
        heapOperations:
          heap.stats.insertCount + heap.stats.extractCount + heap.stats.decreaseKeyCount,
        dataStructureLabel: 'Binary Min-Heap (ordered by known cost g(n))',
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
          frontierDetails: [],
          tentativeDistances: Object.fromEntries(distances),
          parentMap: Object.fromEntries(
            Array.from(parents.entries()).filter(([_, p]) => p !== null) as [string, string][]
          ),
          heapOperations:
            heap.stats.insertCount + heap.stats.extractCount + heap.stats.decreaseKeyCount,
          dataStructureLabel: 'Binary Min-Heap (ordered by known cost g(n))',
        });
      }
      break;
    }

    // Relax all outgoing edges
    for (const edge of graph.getNeighbors(u)) {
      edgesExplored++;
      const v = edge.to;
      if (visited.has(v)) continue;

      const penaltyMultiplier =
        options.edgePenalties?.get(`${u}--${v}`) ||
        options.edgePenalties?.get(`${v}--${u}`) ||
        1.0;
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
            frontierDetails: buildFrontierDetails(),
            tentativeDistances: Object.fromEntries(distances),
            parentMap: Object.fromEntries(
              Array.from(parents.entries()).filter(([_, p]) => p !== null) as [string, string][]
            ),
            heapOperations:
              heap.stats.insertCount + heap.stats.extractCount + heap.stats.decreaseKeyCount,
            dataStructureLabel: 'Binary Min-Heap (ordered by known cost g(n))',
          });
        }
      }
    }
  }

  // Reconstruct path safely
  const pathNodeIds: string[] = [];
  if (found && (distances.get(targetNodeId) ?? Infinity) < Infinity) {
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

  const executionTimeMs = performance.now() - startTime;

  return {
    pathNodeIds,
    totalCost: found ? (distances.get(targetNodeId) ?? Infinity) : Infinity,
    distances,
    parents,
    visitedOrder,
    metrics: {
      nodesVisited: visited.size,
      edgesExplored,
      heapOperations:
        heap.stats.insertCount + heap.stats.extractCount + heap.stats.decreaseKeyCount,
      executionTimeMs: Number(executionTimeMs.toFixed(3)),
    },
    steps: options.recordSteps ? steps : undefined,
  };
}
