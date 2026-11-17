import { Graph } from './Graph.ts';
import { MinHeap } from './MinHeap.ts';
import { calculateEdgeCost } from './costFunction.ts';
import { calculateHeuristic } from './AStar.ts';
import { RoutePreferences, VisualizerStep } from '../utils/types.ts';

export interface BidirectionalAStarResult {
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

export function runBidirectionalAStar(
  graph: Graph,
  startNodeId: string,
  targetNodeId: string,
  prefs: RoutePreferences,
  options: {
    recordSteps?: boolean;
    edgePenalties?: Map<string, number>;
  } = {}
): BidirectionalAStarResult {
  const startTime = performance.now();
  const forwardHeap = new MinHeap<string>();
  const backwardHeap = new MinHeap<string>();

  const gF = new Map<string, number>();
  const gB = new Map<string, number>();
  const parentF = new Map<string, string | null>();
  const parentB = new Map<string, string | null>();
  const closedF = new Set<string>();
  const closedB = new Set<string>();
  const steps: VisualizerStep[] = [];

  let edgesExplored = 0;
  let stepCounter = 0;

  if (startNodeId === targetNodeId) {
    return {
      pathNodeIds: [startNodeId],
      totalCost: 0,
      metrics: {
        nodesVisited: 1,
        edgesExplored: 0,
        heapOperations: 0,
        executionTimeMs: Number((performance.now() - startTime).toFixed(2)),
      },
      steps: options.recordSteps ? [] : undefined,
    };
  }

  for (const node of graph.getAllNodes()) {
    gF.set(node.id, Infinity);
    gB.set(node.id, Infinity);
    parentF.set(node.id, null);
    parentB.set(node.id, null);
  }

  const hF0 = calculateHeuristic(startNodeId, targetNodeId, graph, prefs);
  const hB0 = calculateHeuristic(targetNodeId, startNodeId, graph, prefs);
  gF.set(startNodeId, 0);
  gB.set(targetNodeId, 0);
  forwardHeap.insert({ id: startNodeId, priority: hF0 });
  backwardHeap.insert({ id: targetNodeId, priority: hB0 });

  const combinedHeapOps = () =>
    forwardHeap.stats.insertCount +
    forwardHeap.stats.extractCount +
    forwardHeap.stats.decreaseKeyCount +
    backwardHeap.stats.insertCount +
    backwardHeap.stats.extractCount +
    backwardHeap.stats.decreaseKeyCount;

  const combinedVisited = () => {
    const merged = new Set<string>(closedF);
    for (const id of closedB) merged.add(id);
    return Array.from(merged);
  };

  const combinedFrontier = () => [
    ...forwardHeap.toArray().map(h => h.id),
    ...backwardHeap.toArray().map(h => h.id),
  ];

  const mergedDistances = (): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const [id, distF] of gF.entries()) {
      const distB = gB.get(id) ?? Infinity;
      out[id] = Math.min(distF, distB);
    }
    return out;
  };

  if (options.recordSteps) {
    steps.push({
      stepNumber: ++stepCounter,
      type: 'select',
      currentNodeId: startNodeId,
      tentativeDistance: 0,
      heuristic: hF0,
      explanation: `Initialized Bidirectional A*: forward frontier at "${graph.getNode(startNodeId)?.name || startNodeId}" and backward frontier at "${graph.getNode(targetNodeId)?.name || targetNodeId}".`,
      visitedNodes: [],
      frontierNodes: [startNodeId, targetNodeId],
      tentativeDistances: mergedDistances(),
      parentMap: {},
      heapOperations: combinedHeapOps(),
    });
  }

  let mu = Infinity;
  let meetingNode: string | null = null;
  let expandForwardTurn = true;

  while (!forwardHeap.isEmpty() && !backwardHeap.isEmpty()) {
    const topF = forwardHeap.peek()?.priority ?? Infinity;
    const topB = backwardHeap.peek()?.priority ?? Infinity;

    if (topF >= mu || topB >= mu) {
      break;
    }

    if (expandForwardTurn) {
      const minElem = forwardHeap.extractMin();
      if (!minElem) break;
      const u = minElem.id;
      if (!closedF.has(u)) {
        closedF.add(u);
        const currentGF = gF.get(u) ?? Infinity;
        const uNode = graph.getNode(u);

        if (options.recordSteps) {
          steps.push({
            stepNumber: ++stepCounter,
            type: 'select',
            currentNodeId: u,
            tentativeDistance: currentGF,
            heuristic: calculateHeuristic(u, targetNodeId, graph, prefs),
            explanation: `[Forward] Expanded "${uNode?.name || u}" (gF=${currentGF.toFixed(2)}, fF=${minElem.priority.toFixed(2)}). Best meeting cost μ=${mu === Infinity ? '∞' : mu.toFixed(2)}.`,
            visitedNodes: combinedVisited(),
            frontierNodes: combinedFrontier(),
            tentativeDistances: mergedDistances(),
            parentMap: Object.fromEntries(Array.from(parentF.entries()).filter(([, p]) => p !== null) as [string, string][]),
            heapOperations: combinedHeapOps(),
          });
        }

        if (closedB.has(u)) {
          const total = currentGF + (gB.get(u) ?? Infinity);
          if (total < mu) {
            mu = total;
            meetingNode = u;
          }
        }

        for (const edge of graph.getNeighbors(u)) {
          edgesExplored++;
          const v = edge.to;
          if (closedF.has(v)) continue;

          const penaltyMultiplier =
            options.edgePenalties?.get(`${u}--${v}`) ||
            options.edgePenalties?.get(`${v}--${u}`) ||
            1.0;
          const { totalCost: edgeCost } = calculateEdgeCost(edge, prefs, penaltyMultiplier);
          const tentativeG = currentGF + edgeCost;
          const oldG = gF.get(v) ?? Infinity;

          if (tentativeG < oldG) {
            gF.set(v, tentativeG);
            parentF.set(v, u);
            const h = calculateHeuristic(v, targetNodeId, graph, prefs);
            const f = tentativeG + h;

            if (forwardHeap.has(v)) {
              forwardHeap.decreaseKey(v, f);
            } else {
              forwardHeap.insert({ id: v, priority: f });
            }

            const backG = gB.get(v) ?? Infinity;
            if (backG !== Infinity && tentativeG + backG < mu) {
              mu = tentativeG + backG;
              meetingNode = v;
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
                explanation: `[Forward] Relaxed (${uNode?.name || u} → ${vNode?.name || v}) gF=${tentativeG.toFixed(2)}, fF=${f.toFixed(2)}.`,
                visitedNodes: combinedVisited(),
                frontierNodes: combinedFrontier(),
                tentativeDistances: mergedDistances(),
                parentMap: Object.fromEntries(Array.from(parentF.entries()).filter(([, p]) => p !== null) as [string, string][]),
                heapOperations: combinedHeapOps(),
              });
            }
          }
        }
      }
    } else {
      const minElem = backwardHeap.extractMin();
      if (!minElem) break;
      const u = minElem.id;
      if (!closedB.has(u)) {
        closedB.add(u);
        const currentGB = gB.get(u) ?? Infinity;
        const uNode = graph.getNode(u);

        if (options.recordSteps) {
          steps.push({
            stepNumber: ++stepCounter,
            type: 'select',
            currentNodeId: u,
            tentativeDistance: currentGB,
            heuristic: calculateHeuristic(u, startNodeId, graph, prefs),
            explanation: `[Backward] Expanded "${uNode?.name || u}" (gB=${currentGB.toFixed(2)}, fB=${minElem.priority.toFixed(2)}). Best meeting cost μ=${mu === Infinity ? '∞' : mu.toFixed(2)}.`,
            visitedNodes: combinedVisited(),
            frontierNodes: combinedFrontier(),
            tentativeDistances: mergedDistances(),
            parentMap: Object.fromEntries(Array.from(parentF.entries()).filter(([, p]) => p !== null) as [string, string][]),
            heapOperations: combinedHeapOps(),
          });
        }

        if (closedF.has(u)) {
          const total = (gF.get(u) ?? Infinity) + currentGB;
          if (total < mu) {
            mu = total;
            meetingNode = u;
          }
        }

        for (const edge of graph.getNeighbors(u)) {
          edgesExplored++;
          const v = edge.to;
          if (closedB.has(v)) continue;

          // Use forward direction cost when available on undirected/bidirectional roads for consistent path cost
          const forwardEdge = graph.getEdge(v, u) || edge;
          const penaltyMultiplier =
            options.edgePenalties?.get(`${v}--${u}`) ||
            options.edgePenalties?.get(`${u}--${v}`) ||
            1.0;
          const { totalCost: edgeCost } = calculateEdgeCost(forwardEdge, prefs, penaltyMultiplier);
          const tentativeG = currentGB + edgeCost;
          const oldG = gB.get(v) ?? Infinity;

          if (tentativeG < oldG) {
            gB.set(v, tentativeG);
            parentB.set(v, u);
            const h = calculateHeuristic(v, startNodeId, graph, prefs);
            const f = tentativeG + h;

            if (backwardHeap.has(v)) {
              backwardHeap.decreaseKey(v, f);
            } else {
              backwardHeap.insert({ id: v, priority: f });
            }

            const fwdG = gF.get(v) ?? Infinity;
            if (fwdG !== Infinity && fwdG + tentativeG < mu) {
              mu = fwdG + tentativeG;
              meetingNode = v;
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
                explanation: `[Backward] Relaxed (${vNode?.name || v} ← ${uNode?.name || u}) gB=${tentativeG.toFixed(2)}, fB=${f.toFixed(2)}.`,
                visitedNodes: combinedVisited(),
                frontierNodes: combinedFrontier(),
                tentativeDistances: mergedDistances(),
                parentMap: Object.fromEntries(Array.from(parentF.entries()).filter(([, p]) => p !== null) as [string, string][]),
                heapOperations: combinedHeapOps(),
              });
            }
          }
        }
      }
    }

    expandForwardTurn = !expandForwardTurn;
  }

  // Reconstruct stitched path around meetingNode
  const pathNodeIds: string[] = [];
  if (meetingNode && mu < Infinity) {
    const forwardPart: string[] = [];
    let curr: string | null = meetingNode;
    while (curr !== null) {
      forwardPart.unshift(curr);
      if (curr === startNodeId) break;
      curr = parentF.get(curr) || null;
    }

    const backwardPart: string[] = [];
    let backCurr: string | null = parentB.get(meetingNode) || null;
    while (backCurr !== null) {
      backwardPart.push(backCurr);
      if (backCurr === targetNodeId) break;
      backCurr = parentB.get(backCurr) || null;
    }

    pathNodeIds.push(...forwardPart, ...backwardPart);

    if (options.recordSteps) {
      const mNode = graph.getNode(meetingNode);
      steps.push({
        stepNumber: ++stepCounter,
        type: 'destination_reached',
        currentNodeId: meetingNode,
        tentativeDistance: mu,
        explanation: `Bidirectional A* frontiers met at "${mNode?.name || meetingNode}"! Stitched optimal path with total cost ${mu.toFixed(2)}.`,
        visitedNodes: combinedVisited(),
        frontierNodes: [],
        tentativeDistances: mergedDistances(),
        parentMap: Object.fromEntries(Array.from(parentF.entries()).filter(([, p]) => p !== null) as [string, string][]),
        heapOperations: combinedHeapOps(),
      });
    }
  }

  const executionTimeMs = performance.now() - startTime;

  return {
    pathNodeIds,
    totalCost: mu,
    metrics: {
      nodesVisited: combinedVisited().length,
      edgesExplored,
      heapOperations: combinedHeapOps(),
      executionTimeMs: Number(executionTimeMs.toFixed(2)),
    },
    steps: options.recordSteps ? steps : undefined,
  };
}
