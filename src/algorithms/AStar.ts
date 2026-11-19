import { Graph } from './Graph.ts';
import { MinHeap } from './MinHeap.ts';
import { calculateAdmissibleHeuristic, calculateEdgeCost } from './costFunction.ts';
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
  const openSet = new MinHeap<{ g: number; h: number }>();
  const gScores = new Map<string, number>();
  const fScores = new Map<string, number>();
  const parents = new Map<string, string | null>();
  const closedSet = new Set<string>();
  const visitedOrder: string[] = [];
  const steps: VisualizerStep[] = [];

  let edgesExplored = 0;
  let stepCounter = 0;

  for (const node of graph.getAllNodes()) {
    gScores.set(node.id, Infinity);
    fScores.set(node.id, Infinity);
    parents.set(node.id, null);
  }

  const h0 = calculateAdmissibleHeuristic(startNodeId, targetNodeId, graph, prefs);
  gScores.set(startNodeId, 0);
  fScores.set(startNodeId, h0);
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
        h: el.data ? Number(el.data.h.toFixed(2)) : undefined,
      }));

  if (options.recordSteps) {
    steps.push({
      stepNumber: ++stepCounter,
      type: 'select',
      currentNodeId: startNodeId,
      tentativeDistance: 0,
      heuristic: h0,
      fScore: h0,
      explanation: `Initialized A* Search. Source "${graph.getNode(startNodeId)?.name || startNodeId}" has g=0, h=${h0.toFixed(2)}, f=g+h=${h0.toFixed(2)}. Added to Min-Heap.`,
      visitedNodes: [],
      frontierNodes: [startNodeId],
      frontierDetails: buildFrontierDetails(),
      tentativeDistances: { [startNodeId]: 0 },
      parentMap: {},
      heapOperations: openSet.stats.insertCount,
      dataStructureLabel: 'Binary Min-Heap (ordered by f(n) = g(n) + h(n))',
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

    const currentG = gScores.get(u) ?? Infinity;
    const currentH = calculateAdmissibleHeuristic(u, targetNodeId, graph, prefs);
    const currentF = fScores.get(u) ?? currentG + currentH;
    const uNode = graph.getNode(u);

    if (options.recordSteps) {
      steps.push({
        stepNumber: ++stepCounter,
        type: 'select',
        currentNodeId: u,
        tentativeDistance: currentG,
        heuristic: currentH,
        fScore: currentF,
        explanation: `Node "${uNode?.name || u}" selected because its estimated total cost f(n) = g(${currentG.toFixed(2)}) + h(${currentH.toFixed(2)}) = ${currentF.toFixed(2)} is the lowest in the Min-Heap.`,
        visitedNodes: Array.from(closedSet),
        frontierNodes: openSet.toArray().map(item => item.id),
        frontierDetails: buildFrontierDetails(),
        tentativeDistances: Object.fromEntries(gScores),
        parentMap: Object.fromEntries(
          Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]
        ),
        heapOperations:
          openSet.stats.insertCount +
          openSet.stats.extractCount +
          openSet.stats.decreaseKeyCount,
        dataStructureLabel: 'Binary Min-Heap (ordered by f(n) = g(n) + h(n))',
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
          fScore: currentG,
          explanation: `Destination "${uNode?.name || u}" popped from Min-Heap! Because h(n) is admissible, g=${currentG.toFixed(2)} is guaranteed optimal.`,
          visitedNodes: Array.from(closedSet),
          frontierNodes: [],
          frontierDetails: [],
          tentativeDistances: Object.fromEntries(gScores),
          parentMap: Object.fromEntries(
            Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]
          ),
          heapOperations:
            openSet.stats.insertCount +
            openSet.stats.extractCount +
            openSet.stats.decreaseKeyCount,
          dataStructureLabel: 'Binary Min-Heap (ordered by f(n) = g(n) + h(n))',
        });
      }
      break;
    }

    for (const edge of graph.getNeighbors(u)) {
      edgesExplored++;
      const v = edge.to;
      if (closedSet.has(v)) continue;

      const penaltyMultiplier =
        options.edgePenalties?.get(`${u}--${v}`) ||
        options.edgePenalties?.get(`${v}--${u}`) ||
        1.0;

      const { totalCost: edgeCost } = calculateEdgeCost(edge, prefs, penaltyMultiplier);
      const tentativeG = currentG + edgeCost;
      const oldG = gScores.get(v) ?? Infinity;

      if (tentativeG < oldG - 1e-9) {
        const hV = calculateAdmissibleHeuristic(v, targetNodeId, graph, prefs);
        const fV = tentativeG + hV;
        gScores.set(v, tentativeG);
        fScores.set(v, fV);
        parents.set(v, u);

        if (openSet.has(v)) {
          openSet.decreaseKey(v, fV);
        } else {
          openSet.insert({ id: v, priority: fV, data: { g: tentativeG, h: hV } });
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
            heuristic: hV,
            fScore: fV,
            explanation: `Relaxed (${uNode?.name || u} → ${vNode?.name || v}): g=${tentativeG.toFixed(2)}, h=${hV.toFixed(2)}, f=${fV.toFixed(2)} (was ${oldG === Infinity ? '∞' : oldG.toFixed(2)}).`,
            visitedNodes: Array.from(closedSet),
            frontierNodes: openSet.toArray().map(item => item.id),
            frontierDetails: buildFrontierDetails(),
            tentativeDistances: Object.fromEntries(gScores),
            parentMap: Object.fromEntries(
              Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]
            ),
            heapOperations:
              openSet.stats.insertCount +
              openSet.stats.extractCount +
              openSet.stats.decreaseKeyCount,
            dataStructureLabel: 'Binary Min-Heap (ordered by f(n) = g(n) + h(n))',
          });
        }
      }
    }
  }

  const pathNodeIds: string[] = [];
  if (found && (gScores.get(targetNodeId) ?? Infinity) < Infinity) {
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
    totalCost: found ? (gScores.get(targetNodeId) ?? Infinity) : Infinity,
    gScores,
    fScores,
    parents,
    visitedOrder,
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
