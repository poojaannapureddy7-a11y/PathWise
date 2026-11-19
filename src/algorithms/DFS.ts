import { Graph } from './Graph.ts';
import { VisualizerStep } from '../utils/types.ts';

export interface DFSResult {
  pathNodeIds: string[];
  totalHops: number;
  depths: Map<string, number>;
  parents: Map<string, string | null>;
  visitedOrder: string[];
  metrics: {
    nodesVisited: number;
    edgesExplored: number;
    stackOperations: number;
    executionTimeMs: number;
  };
  steps?: VisualizerStep[];
}

/**
 * Iterative Depth-First Search (DFS) over unweighted graph edges using a LIFO Stack.
 * Explores deep along branches before backtracking. Guarantees finding a path if
 * reachable, but does NOT guarantee shortest distance, minimum time, or fewest edges.
 */
export function runDFS(
  graph: Graph,
  startNodeId: string,
  targetNodeId: string,
  options: {
    recordSteps?: boolean;
  } = {}
): DFSResult {
  const startTime = performance.now();
  const stack: string[] = [];
  const visited = new Set<string>();
  const depths = new Map<string, number>();
  const parents = new Map<string, string | null>();
  const visitedOrder: string[] = [];
  const steps: VisualizerStep[] = [];

  let edgesExplored = 0;
  let stackOperations = 0;
  let stepCounter = 0;

  for (const node of graph.getAllNodes()) {
    depths.set(node.id, Infinity);
    parents.set(node.id, null);
  }

  depths.set(startNodeId, 0);
  stack.push(startNodeId);
  stackOperations++;

  const buildStackDetails = () =>
    stack
      .slice(-8)
      .reverse()
      .map(id => ({
        id,
        priority: depths.get(id) ?? 0,
      }));

  if (options.recordSteps) {
    steps.push({
      stepNumber: ++stepCounter,
      type: 'select',
      currentNodeId: startNodeId,
      tentativeDistance: 0,
      explanation: `Initialized DFS (unweighted depth-first traversal). Pushed source "${graph.getNode(startNodeId)?.name || startNodeId}" onto LIFO Stack.`,
      visitedNodes: [],
      frontierNodes: [...stack],
      frontierDetails: buildStackDetails(),
      tentativeDistances: { [startNodeId]: 0 },
      parentMap: {},
      heapOperations: stackOperations,
      dataStructureLabel: 'LIFO Stack (Depth-First Traversal)',
    });
  }

  let found = false;

  while (stack.length > 0) {
    const u = stack.pop()!;
    stackOperations++;

    if (visited.has(u)) continue;
    visited.add(u);
    visitedOrder.push(u);

    const currentDepth = depths.get(u) ?? 0;
    const uNode = graph.getNode(u);

    if (options.recordSteps) {
      steps.push({
        stepNumber: ++stepCounter,
        type: 'select',
        currentNodeId: u,
        tentativeDistance: currentDepth,
        explanation: `Popped "${uNode?.name || u}" from top of LIFO Stack (depth = ${currentDepth} segments).`,
        visitedNodes: Array.from(visited),
        frontierNodes: [...stack],
        frontierDetails: buildStackDetails(),
        tentativeDistances: Object.fromEntries(depths),
        parentMap: Object.fromEntries(
          Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]
        ),
        heapOperations: stackOperations,
        dataStructureLabel: 'LIFO Stack (Depth-First Traversal)',
      });
    }

    if (u === targetNodeId) {
      found = true;
      if (options.recordSteps) {
        steps.push({
          stepNumber: ++stepCounter,
          type: 'destination_reached',
          currentNodeId: u,
          tentativeDistance: currentDepth,
          explanation: `Destination "${uNode?.name || u}" reached via DFS after traversing ${currentDepth} segments (unweighted; not guaranteed shortest).`,
          visitedNodes: Array.from(visited),
          frontierNodes: [],
          frontierDetails: [],
          tentativeDistances: Object.fromEntries(depths),
          parentMap: Object.fromEntries(
            Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]
          ),
          heapOperations: stackOperations,
          dataStructureLabel: 'LIFO Stack (Depth-First Traversal)',
        });
      }
      break;
    }

    const neighbors = graph.getNeighbors(u);
    for (let i = neighbors.length - 1; i >= 0; i--) {
      const edge = neighbors[i];
      edgesExplored++;
      const v = edge.to;
      if (visited.has(v)) continue;

      if (parents.get(v) === null && v !== startNodeId) {
        parents.set(v, u);
        depths.set(v, currentDepth + 1);
      }
      stack.push(v);
      stackOperations++;

      if (options.recordSteps) {
        const vNode = graph.getNode(v);
        steps.push({
          stepNumber: ++stepCounter,
          type: 'relax',
          currentNodeId: u,
          neighborNodeId: v,
          edgeWeight: 1,
          tentativeDistance: depths.get(v) ?? currentDepth + 1,
          explanation: `Pushed unvisited neighbor "${vNode?.name || v}" onto LIFO Stack from "${uNode?.name || u}".`,
          visitedNodes: Array.from(visited),
          frontierNodes: [...stack],
          frontierDetails: buildStackDetails(),
          tentativeDistances: Object.fromEntries(depths),
          parentMap: Object.fromEntries(
            Array.from(parents.entries()).filter(([, p]) => p !== null) as [string, string][]
          ),
          heapOperations: stackOperations,
          dataStructureLabel: 'LIFO Stack (Depth-First Traversal)',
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

  const totalHops = pathNodeIds.length >= 2 ? pathNodeIds.length - 1 : Infinity;
  const executionTimeMs = performance.now() - startTime;

  return {
    pathNodeIds,
    totalHops,
    depths,
    parents,
    visitedOrder,
    metrics: {
      nodesVisited: visitedOrder.length,
      edgesExplored,
      stackOperations,
      executionTimeMs: Number(executionTimeMs.toFixed(3)),
    },
    steps: options.recordSteps ? steps : undefined,
  };
}
