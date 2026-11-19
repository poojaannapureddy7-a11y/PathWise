import { Graph } from './Graph.ts';
import { MinHeap } from './MinHeap.ts';
import { calculateAdmissibleHeuristic, calculateEdgeCost } from './costFunction.ts';
import { RoutePreferences, VisualizerStep } from '../utils/types.ts';

export interface GreedyBFSResult {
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

export function runGreedyBFS(
  graph: Graph,
  startNodeId: string,
  targetNodeId: string,
  prefs: RoutePreferences,
  options: {
    recordSteps?: boolean;
    edgePenalties?: Map<string, number>;
  } = {}
): GreedyBFSResult {
  const startTime = performance.now();
  const openSet = new MinHeap<{ g: number; h: number }>();
  const gScore = new Map<string, number>();
  const parents = new Map<string, string | null>();
  const closedSet = new Set<string>();
  const steps: VisualizerStep[] = [];

  let edgesExplored = 0;
  let stepCounter = 0;

  for (const node of graph.getAllNodes()) {
    gScore.set(node.id, Infinity);
    parents.set(node.id, null);
  }

  const h0 = calculateAdmissibleHeuristic(startNodeId, targetNodeId, graph, prefs);
  gScore.set(startNodeId, 0);
  openSet.insert({ id: startNodeId, priority: h0, data: { g: 0, h: h0 } });

  const buildFrontierDetails = () =>
    openSet
      .toArray()
      .slice()
      .sort((a, b) => a.priority - b.priority)
      .slice(0, 8)
      .map(el => ({
        id: el.id,
        priority: Number(el.priority.toFixed(2)),
        g: el.data ? Number(el.data.g.toFixed(2)) : undefined,
        h: Number(el.priority.toFixed(2)),
      }));

  if (options.recordSteps) {
    steps.push({
      stepNumber: ++stepCounter,
      type: 'select',
      currentNodeId: startNodeId,
      tentativeDistance: 0,
      heuristic: h0,
      explanation: `Initialized Greedy Best-First Search. Priority depends strictly on heuristic h(n)=${h0.toFixed(2)} toward destination (ignores accumulated path cost g(n)).`,
      visitedNodes: [],
      frontierNodes: [startNodeId],
      frontierDetails: buildFrontierDetails(),
      tentativeDistances: { [startNodeId]: 0 },
      parentMap: {},
      heapOperations: openSet.stats.insertCount,
      dataStructureLabel: 'Binary Min-Heap (ordered purely by h(n))',
    });
  }

  let found = false;

  while (!openSet.isEmpty()) {
    const minElem = openSet.extractMin();
    if (!minElem) break;

    const u = minElem.id;
    if (closedSet.has(u)) continue;
    closedSet.add(u);

    const currentG = gScore.get(u) ?? 0;
    const uNode = graph.getNode(u);

    if (options.recordSteps) {
      steps.push({
        stepNumber: ++stepCounter,
        type: 'select',
        currentNodeId: u,
        tentativeDistance: currentG,
        heuristic: minElem.priority,
        explanation: `Selecting "${uNode?.name || u}" with the lowest heuristic estimate h(n)=${minElem.priority.toFixed(2)} (accumulated g=${currentG.toFixed(2)}).`,
        visitedNodes: Array.from(closedSet),
        frontierNodes: openSet.toArray().map(h => h.id),
        frontierDetails: buildFrontierDetails(),
        tentativeDistances: Object.fromEntries(gScore),
        parentMap: Object.fromEntries(
          Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]
        ),
        heapOperations:
          openSet.stats.insertCount +
          openSet.stats.extractCount +
          openSet.stats.decreaseKeyCount,
        dataStructureLabel: 'Binary Min-Heap (ordered purely by h(n))',
      });
    }

    if (u === targetNodeId) {
      found = true;
      if (options.recordSteps) {
        steps.push({
          stepNumber: ++stepCounter,
          type: 'destination_reached',
          currentNodeId: u,
          tentativeDistance: currentG,
          heuristic: 0,
          explanation: `Greedy BFS reached "${uNode?.name || u}" (total cost=${currentG.toFixed(2)}). Note: Greedy BFS does not guarantee an optimal route.`,
          visitedNodes: Array.from(closedSet),
          frontierNodes: [],
          frontierDetails: [],
          tentativeDistances: Object.fromEntries(gScore),
          parentMap: Object.fromEntries(
            Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]
          ),
          heapOperations: openSet.stats.insertCount + openSet.stats.extractCount,
          dataStructureLabel: 'Binary Min-Heap (ordered purely by h(n))',
        });
      }
      break;
    }

    for (const edge of graph.getNeighbors(u)) {
      edgesExplored++;
      const v = edge.to;
      if (closedSet.has(v) || openSet.has(v)) continue;

      const penaltyMultiplier =
        options.edgePenalties?.get(`${u}--${v}`) ||
        options.edgePenalties?.get(`${v}--${u}`) ||
        1.0;
      const { totalCost: edgeCost } = calculateEdgeCost(edge, prefs, penaltyMultiplier);
      const tentativeG = currentG + edgeCost;

      parents.set(v, u);
      gScore.set(v, tentativeG);
      const h = calculateAdmissibleHeuristic(v, targetNodeId, graph, prefs);
      openSet.insert({ id: v, priority: h, data: { g: tentativeG, h } });

      if (options.recordSteps) {
        const vNode = graph.getNode(v);
        steps.push({
          stepNumber: ++stepCounter,
          type: 'relax',
          currentNodeId: u,
          neighborNodeId: v,
          edgeWeight: edgeCost,
          tentativeDistance: tentativeG,
          heuristic: h,
          explanation: `Queued neighbor "${vNode?.name || v}" with greedy priority h=${h.toFixed(2)} (path cost g=${tentativeG.toFixed(2)}).`,
          visitedNodes: Array.from(closedSet),
          frontierNodes: openSet.toArray().map(item => item.id),
          frontierDetails: buildFrontierDetails(),
          tentativeDistances: Object.fromEntries(gScore),
          parentMap: Object.fromEntries(
            Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]
          ),
          heapOperations:
            openSet.stats.insertCount +
            openSet.stats.extractCount +
            openSet.stats.decreaseKeyCount,
          dataStructureLabel: 'Binary Min-Heap (ordered purely by h(n))',
        });
      }
    }
  }

  const pathNodeIds: string[] = [];
  if (found) {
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
    totalCost: found ? (gScore.get(targetNodeId) ?? Infinity) : Infinity,
    metrics: {
      nodesVisited: closedSet.size,
      edgesExplored,
      heapOperations:
        openSet.stats.insertCount +
        openSet.stats.extractCount +
        openSet.stats.decreaseKeyCount,
      executionTimeMs: Number(executionTimeMs.toFixed(3)),
    },
    steps: options.recordSteps ? steps : undefined,
  };
}
