import { Graph } from './Graph.ts';
import { MinHeap } from './MinHeap.ts';
import { calculateEdgeCost } from './costFunction.ts';
import { haversineDistanceKm } from '../utils/geoUtils.ts';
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

function calculateStraightLineHeuristic(
  nodeId: string,
  targetNodeId: string,
  graph: Graph,
  prefs: RoutePreferences
): number {
  const node = graph.getNode(nodeId);
  const target = graph.getNode(targetNodeId);
  if (!node || !target) return 0;

  const straightLineKm = haversineDistanceKm(
    { lat: node.lat, lng: node.lng },
    { lat: target.lat, lng: target.lng }
  );

  return straightLineKm * Math.max(0.1, prefs.distanceWeight);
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
  const openSet = new MinHeap<string>();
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

  const h0 = calculateStraightLineHeuristic(startNodeId, targetNodeId, graph, prefs);
  gScore.set(startNodeId, 0);
  openSet.insert({ id: startNodeId, priority: h0 });

  if (options.recordSteps) {
    steps.push({
      stepNumber: ++stepCounter,
      type: 'select',
      currentNodeId: startNodeId,
      tentativeDistance: 0,
      heuristic: h0,
      explanation: `Initialized Greedy Best-First Search. Priority depends strictly on heuristic h(n)=${h0.toFixed(2)} toward destination.`,
      visitedNodes: [],
      frontierNodes: [startNodeId],
      tentativeDistances: { [startNodeId]: 0 },
      parentMap: {},
      heapOperations: openSet.stats.insertCount,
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
        explanation: `Selected "${uNode?.name || u}" purely by lowest heuristic h(n)=${minElem.priority.toFixed(2)} (accumulated g=${currentG.toFixed(2)}).`,
        visitedNodes: Array.from(closedSet),
        frontierNodes: openSet.toArray().map(h => h.id),
        tentativeDistances: Object.fromEntries(gScore),
        parentMap: Object.fromEntries(Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]),
        heapOperations: openSet.stats.insertCount + openSet.stats.extractCount + openSet.stats.decreaseKeyCount,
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
          explanation: `Greedy BFS reached "${uNode?.name || u}" quickly (cost=${currentG.toFixed(2)}). Note: optimality is not guaranteed.`,
          visitedNodes: Array.from(closedSet),
          frontierNodes: [],
          tentativeDistances: Object.fromEntries(gScore),
          parentMap: Object.fromEntries(Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]),
          heapOperations: openSet.stats.insertCount + openSet.stats.extractCount,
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
      const h = calculateStraightLineHeuristic(v, targetNodeId, graph, prefs);
      openSet.insert({ id: v, priority: h });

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
          tentativeDistances: Object.fromEntries(gScore),
          parentMap: Object.fromEntries(Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]),
          heapOperations: openSet.stats.insertCount + openSet.stats.extractCount + openSet.stats.decreaseKeyCount,
        });
      }
    }
  }

  const pathNodeIds: string[] = [];
  if (found) {
    let curr: string | null = targetNodeId;
    while (curr !== null) {
      pathNodeIds.unshift(curr);
      if (curr === startNodeId) break;
      curr = parents.get(curr) || null;
    }
  }

  const executionTimeMs = performance.now() - startTime;

  return {
    pathNodeIds,
    totalCost: found ? (gScore.get(targetNodeId) ?? Infinity) : Infinity,
    metrics: {
      nodesVisited: closedSet.size,
      edgesExplored,
      heapOperations: openSet.stats.insertCount + openSet.stats.extractCount + openSet.stats.decreaseKeyCount,
      executionTimeMs: Number(executionTimeMs.toFixed(2)),
    },
    steps: options.recordSteps ? steps : undefined,
  };
}
