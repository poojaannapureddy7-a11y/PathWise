import { Graph } from './Graph.ts';
import { MinHeap } from './MinHeap.ts';
import { calculateEdgeCost } from './costFunction.ts';
import { haversineDistanceKm } from '../utils/geoUtils.ts';
import { RoutePreferences, VisualizerStep } from '../utils/types.ts';

export interface AStarResult {
  pathNodeIds: string[];
  totalCost: number;
  gScores: Map<string, number>;
  fScores: Map<string, number>;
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

/**
 * Admissible heuristic:
 * Calculates minimum possible remaining cost using straight-line Haversine distance.
 * Scaled so it never overestimates (admissible & consistent).
 */
export function calculateHeuristic(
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

  // Scaled strictly to be <= actual cost:
  // Distance weight * (straight line distance / 1.0)
  // Since real road distance >= straightLineKm and time/turn penalties are >= 0, this never overestimates.
  return straightLineKm * Math.max(0.1, prefs.distanceWeight);
}

export function runAStar(
  graph: Graph,
  startNodeId: string,
  targetNodeId: string,
  prefs: RoutePreferences,
  options: {
    recordSteps?: boolean;
    edgePenalties?: Map<string, number>;
  } = {}
): AStarResult {
  const startTime = performance.now();
  const openSet = new MinHeap<string>();
  const gScore = new Map<string, number>();
  const fScore = new Map<string, number>();
  const parents = new Map<string, string | null>();
  const closedSet = new Set<string>();
  const visitedOrder: string[] = [];
  const steps: VisualizerStep[] = [];

  let edgesExplored = 0;
  let stepCounter = 0;

  for (const node of graph.getAllNodes()) {
    gScore.set(node.id, Infinity);
    fScore.set(node.id, Infinity);
    parents.set(node.id, null);
  }

  const initialH = calculateHeuristic(startNodeId, targetNodeId, graph, prefs);
  gScore.set(startNodeId, 0);
  fScore.set(startNodeId, initialH);
  openSet.insert({ id: startNodeId, priority: initialH });

  if (options.recordSteps) {
    steps.push({
      stepNumber: ++stepCounter,
      type: 'select',
      currentNodeId: startNodeId,
      tentativeDistance: 0,
      heuristic: initialH,
      explanation: `Initialized A* Search. Source node "${graph.getNode(startNodeId)?.name || startNodeId}" g=0, h=${initialH.toFixed(2)}, f=g+h=${initialH.toFixed(2)}.`,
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
    visitedOrder.push(u);

    const currentG = gScore.get(u) || 0;
    const currentF = fScore.get(u) || 0;
    const currentH = currentF - currentG;
    const uNode = graph.getNode(u);

    if (options.recordSteps) {
      steps.push({
        stepNumber: ++stepCounter,
        type: 'select',
        currentNodeId: u,
        tentativeDistance: currentG,
        heuristic: currentH,
        explanation: `Selected node "${uNode?.name || u}" with lowest f(n) = ${currentF.toFixed(2)} (g=${currentG.toFixed(2)}, h=${currentH.toFixed(2)}).`,
        visitedNodes: Array.from(closedSet),
        frontierNodes: openSet.toArray().map(h => h.id),
        tentativeDistances: Object.fromEntries(gScore),
        parentMap: Object.fromEntries(Array.from(parents.entries()).filter(([_, p]) => p !== null) as [string, string][]),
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
          explanation: `A* Search reached destination "${uNode?.name || u}". Optimal path determined with total cost ${currentG.toFixed(2)}.`,
          visitedNodes: Array.from(closedSet),
          frontierNodes: [],
          tentativeDistances: Object.fromEntries(gScore),
          parentMap: Object.fromEntries(Array.from(parents.entries()).filter(([_, p]) => p !== null) as [string, string][]),
          heapOperations: openSet.stats.insertCount + openSet.stats.extractCount,
        });
      }
      break;
    }

    for (const edge of graph.getNeighbors(u)) {
      edgesExplored++;
      const v = edge.to;
      if (closedSet.has(v)) continue;

      const penaltyMultiplier = options.edgePenalties?.get(`${u}--${v}`) || options.edgePenalties?.get(`${v}--${u}`) || 1.0;
      const { totalCost: edgeCost } = calculateEdgeCost(edge, prefs, penaltyMultiplier);
      const tentativeG = currentG + edgeCost;
      const oldG = gScore.get(v) ?? Infinity;

      if (tentativeG < oldG) {
        parents.set(v, u);
        gScore.set(v, tentativeG);
        const h = calculateHeuristic(v, targetNodeId, graph, prefs);
        const newF = tentativeG + h;
        fScore.set(v, newF);

        if (openSet.has(v)) {
          openSet.decreaseKey(v, newF);
        } else {
          openSet.insert({ id: v, priority: newF });
        }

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
            explanation: `A* evaluated edge (${uNode?.name || u} → ${vNode?.name || v}). Updated g=${tentativeG.toFixed(2)}, h=${h.toFixed(2)}, total f=${newF.toFixed(2)}.`,
            visitedNodes: Array.from(closedSet),
            frontierNodes: openSet.toArray().map(h => h.id),
            tentativeDistances: Object.fromEntries(gScore),
            parentMap: Object.fromEntries(Array.from(parents.entries()).filter(([_, p]) => p !== null) as [string, string][]),
            heapOperations: openSet.stats.insertCount + openSet.stats.extractCount + openSet.stats.decreaseKeyCount,
          });
        }
      }
    }
  }

  // Reconstruct path
  const pathNodeIds: string[] = [];
  if (found || gScore.get(targetNodeId) !== Infinity) {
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
    totalCost: gScore.get(targetNodeId) || Infinity,
    gScores: gScore,
    fScores: fScore,
    parents,
    visitedOrder,
    metrics: {
      nodesVisited: closedSet.size,
      edgesExplored,
      heapOperations: openSet.stats.insertCount + openSet.stats.extractCount + openSet.stats.decreaseKeyCount,
      executionTimeMs: Number(executionTimeMs.toFixed(2)),
    },
    steps: options.recordSteps ? steps : undefined,
  };
}
