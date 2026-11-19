import { Graph } from './Graph.ts';
import { Queue } from './Queue.ts';
import { VisualizerStep } from '../utils/types.ts';

export interface BFSResult {
  pathNodeIds: string[];
  totalHops: number;
  distances: Map<string, number>;
  parents: Map<string, string | null>;
  visitedOrder: string[];
  metrics: {
    nodesVisited: number;
    edgesExplored: number;
    heapOperations: number;
    queueOperations: number;
    executionTimeMs: number;
  };
  steps?: VisualizerStep[];
}

/**
 * Breadth-First Search (BFS) over unweighted graph edges using a FIFO Queue.
 * Guarantees the path with the minimum number of road segments (edges),
 * independent of physical distance, travel time, or traffic weights.
 */
export function runBFS(
  graph: Graph,
  startNodeId: string,
  targetNodeId: string,
  options: {
    recordSteps?: boolean;
  } = {}
): BFSResult {
  const startTime = performance.now();
  const queue = new Queue<string>();
  const visited = new Set<string>();
  const hopDistances = new Map<string, number>();
  const parents = new Map<string, string | null>();
  const visitedOrder: string[] = [];
  const steps: VisualizerStep[] = [];

  let edgesExplored = 0;
  let stepCounter = 0;

  for (const node of graph.getAllNodes()) {
    hopDistances.set(node.id, Infinity);
    parents.set(node.id, null);
  }

  visited.add(startNodeId);
  hopDistances.set(startNodeId, 0);
  queue.enqueue(startNodeId);

  const buildQueueDetails = () =>
    queue
      .toArray()
      .slice(0, 8)
      .map(id => ({
        id,
        priority: hopDistances.get(id) ?? 0,
      }));

  if (options.recordSteps) {
    steps.push({
      stepNumber: ++stepCounter,
      type: 'select',
      currentNodeId: startNodeId,
      tentativeDistance: 0,
      explanation: `Initialized BFS (unweighted minimum-edge search). Enqueued source "${graph.getNode(startNodeId)?.name || startNodeId}" at level 0 into FIFO Queue.`,
      visitedNodes: [startNodeId],
      frontierNodes: [startNodeId],
      frontierDetails: buildQueueDetails(),
      tentativeDistances: { [startNodeId]: 0 },
      parentMap: {},
      heapOperations: queue.stats.enqueueCount + queue.stats.dequeueCount,
      dataStructureLabel: 'FIFO Queue (Unweighted Level-by-Level)',
    });
  }

  let found = false;

  while (!queue.isEmpty()) {
    const u = queue.dequeue();
    if (!u) break;

    visitedOrder.push(u);
    const currentHops = hopDistances.get(u) ?? 0;
    const uNode = graph.getNode(u);

    if (options.recordSteps) {
      steps.push({
        stepNumber: ++stepCounter,
        type: 'select',
        currentNodeId: u,
        tentativeDistance: currentHops,
        explanation: `Exploring "${uNode?.name || u}" next in FIFO queue order (depth = ${currentHops} road segments).`,
        visitedNodes: Array.from(visited),
        frontierNodes: queue.toArray(),
        frontierDetails: buildQueueDetails(),
        tentativeDistances: Object.fromEntries(hopDistances),
        parentMap: Object.fromEntries(
          Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]
        ),
        heapOperations: queue.stats.enqueueCount + queue.stats.dequeueCount,
        dataStructureLabel: 'FIFO Queue (Unweighted Level-by-Level)',
      });
    }

    if (u === targetNodeId) {
      found = true;
      if (options.recordSteps) {
        steps.push({
          stepNumber: ++stepCounter,
          type: 'destination_reached',
          currentNodeId: u,
          tentativeDistance: currentHops,
          explanation: `Destination "${uNode?.name || u}" reached! Minimum-edge BFS path uses ${currentHops} road segments (unweighted).`,
          visitedNodes: Array.from(visited),
          frontierNodes: [],
          frontierDetails: [],
          tentativeDistances: Object.fromEntries(hopDistances),
          parentMap: Object.fromEntries(
            Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]
          ),
          heapOperations: queue.stats.enqueueCount + queue.stats.dequeueCount,
          dataStructureLabel: 'FIFO Queue (Unweighted Level-by-Level)',
        });
      }
      break;
    }

    for (const edge of graph.getNeighbors(u)) {
      edgesExplored++;
      const v = edge.to;
      if (visited.has(v)) continue;

      visited.add(v);
      hopDistances.set(v, currentHops + 1);
      parents.set(v, u);
      queue.enqueue(v);

      if (options.recordSteps) {
        const vNode = graph.getNode(v);
        steps.push({
          stepNumber: ++stepCounter,
          type: 'relax',
          currentNodeId: u,
          neighborNodeId: v,
          edgeWeight: 1,
          tentativeDistance: currentHops + 1,
          explanation: `Discovered unvisited neighbor "${vNode?.name || v}" at level ${currentHops + 1}. Enqueued to FIFO Queue (1 unweighted edge from ${uNode?.name || u}).`,
          visitedNodes: Array.from(visited),
          frontierNodes: queue.toArray(),
          frontierDetails: buildQueueDetails(),
          tentativeDistances: Object.fromEntries(hopDistances),
          parentMap: Object.fromEntries(
            Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]
          ),
          heapOperations: queue.stats.enqueueCount + queue.stats.dequeueCount,
          dataStructureLabel: 'FIFO Queue (Unweighted Level-by-Level)',
        });
      }

      if (v === targetNodeId) {
        // Record discovery; we continue until dequeued or found directly — keeping standard level-by-level step clarity
      }
    }
  }

  const pathNodeIds: string[] = [];
  const totalHops = hopDistances.get(targetNodeId) ?? Infinity;
  if (found && totalHops < Infinity) {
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
  const queueOps = queue.stats.enqueueCount + queue.stats.dequeueCount;

  return {
    pathNodeIds,
    totalHops,
    distances: hopDistances,
    parents,
    visitedOrder,
    metrics: {
      nodesVisited: visitedOrder.length,
      edgesExplored,
      heapOperations: queueOps,
      queueOperations: queueOps,
      executionTimeMs: Number(executionTimeMs.toFixed(3)),
    },
    steps: options.recordSteps ? steps : undefined,
  };
}
