import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  RotateCcw,
  Cpu,
  Activity,
  CheckCircle2,
  BarChart3,
  Trophy,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import { BENGALURU_NODES, BENGALURU_EDGES } from '../data/sampleRoadNetwork.ts';
import { Graph } from '../algorithms/Graph.ts';
import {
  buildNegativeWeightDemoGraph,
  compareTwoAlgorithms,
  runAlgorithm,
} from '../algorithms/algorithmBenchmark.ts';
import { getDefaultPreferences } from '../algorithms/costFunction.ts';
import {
  ALGORITHM_CATALOG,
  AlgorithmComparisonReport,
  GraphEdge,
  RoutingAlgorithmId,
  VisualizerStep,
} from '../utils/types.ts';

interface VisNode {
  id: string;
  name: string;
  x: number;
  y: number;
  type: string;
}

type DatasetPreset = 'bengaluru' | 'disconnected' | 'negative_cycle';

const BENGALURU_VIS_NODES: VisNode[] = [
  { id: 'node_majestic_interchange', name: 'Majestic Terminus', x: 80, y: 150, type: 'transit_hub' },
  { id: 'node_anand_rao_circle', name: 'Anand Rao Circle', x: 220, y: 90, type: 'junction' },
  { id: 'node_vidhana_soudha', name: 'Vidhana Soudha', x: 380, y: 80, type: 'landmark' },
  { id: 'node_high_court', name: 'High Court', x: 520, y: 110, type: 'junction' },
  { id: 'node_chinnaswamy', name: 'Chinnaswamy', x: 680, y: 120, type: 'junction' },
  { id: 'node_mg_road_metro', name: 'MG Road Metro', x: 830, y: 160, type: 'transit_hub' },
  { id: 'node_hudson_circle', name: 'Hudson Circle', x: 300, y: 270, type: 'junction' },
  { id: 'node_cubbon_park_inside', name: 'Cubbon Promenade', x: 480, y: 230, type: 'landmark' },
  { id: 'node_kasturba_cross', name: 'Kasturba Cross', x: 490, y: 350, type: 'intersection' },
  { id: 'node_ub_city', name: 'UB City', x: 640, y: 320, type: 'junction' },
  { id: 'node_brigade_road_jn', name: 'Brigade Road', x: 810, y: 280, type: 'intersection' },
  { id: 'node_residency_road', name: 'Residency Road', x: 700, y: 440, type: 'intersection' },
  { id: 'node_lalbagh_north', name: 'Lalbagh North Gate', x: 350, y: 460, type: 'junction' },
  { id: 'node_trinity_circle', name: 'Trinity Circle', x: 940, y: 270, type: 'junction' },
];

const NEGATIVE_DEMO_VIS_NODES: VisNode[] = [
  { id: 'demo_s', name: 'Source Hub (S)', x: 110, y: 260, type: 'landmark' },
  { id: 'demo_a', name: 'Node A (+6)', x: 360, y: 120, type: 'junction' },
  { id: 'demo_b', name: 'Node B (+7)', x: 360, y: 390, type: 'junction' },
  { id: 'demo_c', name: 'Node C (Rebate)', x: 660, y: 260, type: 'junction' },
  { id: 'demo_t', name: 'Target Hub (T)', x: 910, y: 260, type: 'landmark' },
];

const ALL_ALGO_IDS: RoutingAlgorithmId[] = [
  'dijkstra',
  'a_star',
  'bellman_ford',
  'greedy_bfs',
  'bfs',
  'dfs',
];

const EXISTING_CORE_STRUCTURES = [
  {
    name: 'Weighted Adjacency List Graph',
    file: 'src/algorithms/Graph.ts',
    role: 'Models Bengaluru intersections, landmarks, and transit hubs as vertices and weighted directed edges with travel-mode filtering.',
    operations: 'addNode O(1) · addEdge O(1) · getNeighbors O(1)',
    complexity: 'Space: O(V + E)',
  },
  {
    name: 'Binary Min-Heap Priority Queue',
    file: 'src/algorithms/MinHeap.ts',
    role: 'Maintains frontier priority order using a binary heap backed by an internal vertex-to-index Map for O(log V) decreaseKey.',
    operations: 'insert O(log V) · extractMin O(log V) · decreaseKey O(log V)',
    complexity: 'Space: O(V)',
  },
  {
    name: 'Predecessor / Parent Hash Map',
    file: 'src/algorithms/PathReconstruction.ts',
    role: 'Records parent back-pointers during relaxation and traversal so the final node & coordinate sequence is reconstructed without storing paths at every vertex.',
    operations: 'set O(1) · get O(1) · backtrack O(|path|)',
    complexity: 'Space: O(V)',
  },
];

const NEW_DATA_STRUCTURES = [
  {
    name: 'LIFO Stack (Iterative Traversal)',
    why: 'Enables iterative Depth-First Search over deep road corridors without JavaScript recursion call-stack overflow.',
    whereUsed: 'src/algorithms/DFS.ts',
    operations: 'push O(1) · pop O(1) · peek O(1)',
    complexity: 'Time: O(V + E) · Space: O(V)',
    algorithms: 'DFS (Reachability & Topology)',
  },
  {
    name: 'Head-Indexed Lazy-Compacting FIFO Queue',
    why: 'Replaces naive Array.shift() O(n) removals with a head pointer + lazy slice compaction to guarantee true level-order O(V + E) BFS scaling.',
    whereUsed: 'src/algorithms/Queue.ts & BFS.ts',
    operations: 'enqueue O(1) · dequeue O(1) amortized · size O(1)',
    complexity: 'Time: O(V + E) · Space: O(V)',
    algorithms: 'BFS (Minimum Edge Hops)',
  },
  {
    name: 'Visited / Closed Hash Set',
    why: 'Prevents redundant vertex re-expansion and infinite cycles across cyclic urban road intersections.',
    whereUsed: 'DFS.ts, BFS.ts, Dijkstra.ts, AStar.ts',
    operations: 'add O(1) · has O(1) · size O(1)',
    complexity: 'Time: O(1) expected · Space: O(V)',
    algorithms: 'Dijkstra, A*, Greedy BFS, BFS, DFS',
  },
  {
    name: 'Heap Position & Tentative Score Hash Maps',
    why: 'Maps node IDs to heap array indices and tentative g(n)/f(n)/dist values in constant expected time instead of O(V) linear scans.',
    whereUsed: 'MinHeap.ts, AStar.ts, BellmanFord.ts',
    operations: 'get/set O(1) expected · decreaseKey lookup O(1)',
    complexity: 'Time: O(1) · Space: O(V)',
    algorithms: 'Dijkstra, A*, Bellman-Ford, Greedy BFS',
  },
  {
    name: 'Dynamic Path & GeoJSON Coordinate Buffers',
    why: 'Collects reconstructed vertex sequences, edge-hop turn segments, and [lng, lat] GeoJSON polylines for MapLibre & TomTom rendering.',
    whereUsed: 'PathReconstruction.ts & tomtomService.ts',
    operations: 'unshift/reverse O(P) · iterate segments O(P)',
    complexity: 'Time: O(P) · Space: O(P + C)',
    algorithms: 'All 6 Algorithms + TomTom Route Polyline',
  },
];

function buildDatasetGraph(
  preset: DatasetPreset,
  negWithCycle: boolean
): {
  graph: Graph;
  visNodes: VisNode[];
  renderEdges: GraphEdge[];
  defaultStart: string;
  defaultTarget: string;
} {
  if (preset === 'negative_cycle') {
    const { graph, startId, targetId } = buildNegativeWeightDemoGraph(negWithCycle);
    const renderEdges: GraphEdge[] = [];
    for (const n of graph.getAllNodes()) {
      for (const e of graph.getNeighbors(n.id)) renderEdges.push(e);
    }
    return {
      graph,
      visNodes: NEGATIVE_DEMO_VIS_NODES,
      renderEdges,
      defaultStart: startId,
      defaultTarget: targetId,
    };
  }

  const graph = new Graph();
  const nodeIds = new Set(BENGALURU_VIS_NODES.map(n => n.id));
  for (const vn of BENGALURU_VIS_NODES) {
    const orig = BENGALURU_NODES.find(n => n.id === vn.id);
    if (orig) graph.addNode(orig);
  }

  const eastCluster = new Set(['node_mg_road_metro', 'node_brigade_road_jn', 'node_trinity_circle']);
  const renderEdges: GraphEdge[] = [];

  for (const edge of BENGALURU_EDGES) {
    if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) continue;
    if (preset === 'disconnected') {
      const fromEast = eastCluster.has(edge.from);
      const toEast = eastCluster.has(edge.to);
      if (fromEast !== toEast) continue; // Partition graph cleanly into 2 components
    }
    graph.addEdge(edge, true);
    renderEdges.push(edge);
  }

  return {
    graph,
    visNodes: BENGALURU_VIS_NODES,
    renderEdges,
    defaultStart: 'node_majestic_interchange',
    defaultTarget: 'node_trinity_circle',
  };
}

export const DSAVisualizer: React.FC = () => {
  const [preset, setPreset] = useState<DatasetPreset>('bengaluru');
  const [negWithCycle, setNegWithCycle] = useState(true);
  const [algorithm, setAlgorithm] = useState<RoutingAlgorithmId>('a_star');
  const [compareAlgoB, setCompareAlgoB] = useState<RoutingAlgorithmId>('dijkstra');
  const [objective, setObjective] =
    useState<AlgorithmComparisonReport['selectedObjective']>('weighted_cost');

  const dataset = useMemo(
    () => buildDatasetGraph(preset, negWithCycle),
    [preset, negWithCycle]
  );

  const [startNodeId, setStartNodeId] = useState(dataset.defaultStart);
  const [targetNodeId, setTargetNodeId] = useState(dataset.defaultTarget);
  const [steps, setSteps] = useState<VisualizerStep[]>([]);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(750);
  const [finalPath, setFinalPath] = useState<string[]>([]);
  const [hasNegativeCycle, setHasNegativeCycle] = useState(false);
  const [executionMetrics, setExecutionMetrics] = useState<{
    nodesVisited: number;
    edgesExplored: number;
    heapOperations: number;
    executionTimeMs: number;
  } | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prefs = useMemo(() => getDefaultPreferences('balanced', 'driving'), []);

  useEffect(() => {
    setStartNodeId(dataset.defaultStart);
    setTargetNodeId(dataset.defaultTarget);
    if (preset === 'negative_cycle') {
      setAlgorithm('bellman_ford');
    }
  }, [preset, dataset.defaultStart, dataset.defaultTarget]);

  const isSameNode = startNodeId === targetNodeId;

  useEffect(() => {
    const validIds = new Set(dataset.visNodes.map(n => n.id));
    const sId = validIds.has(startNodeId) ? startNodeId : dataset.defaultStart;
    const tId = validIds.has(targetNodeId) ? targetNodeId : dataset.defaultTarget;

    if (sId === tId) {
      setSteps([]);
      setFinalPath([]);
      setHasNegativeCycle(false);
      setExecutionMetrics(null);
      setCurrentStepIdx(0);
      setIsPlaying(false);
      return;
    }

    const res = runAlgorithm(dataset.graph, algorithm, sId, tId, prefs, {
      recordSteps: true,
      allowNegativeCustomWeight: preset === 'negative_cycle',
    });
    setSteps(res.steps || []);
    setFinalPath(res.pathNodeIds);
    setHasNegativeCycle(Boolean(res.hasNegativeCycle));
    setExecutionMetrics(res.metrics);
    setCurrentStepIdx(0);
    setIsPlaying(false);
  }, [dataset, algorithm, startNodeId, targetNodeId, prefs, preset]);

  const comparisonReport = useMemo(() => {
    const validIds = new Set(dataset.visNodes.map(n => n.id));
    const sId = validIds.has(startNodeId) ? startNodeId : dataset.defaultStart;
    const tId = validIds.has(targetNodeId) ? targetNodeId : dataset.defaultTarget;
    if (sId === tId) return null;
    return compareTwoAlgorithms(
      dataset.graph,
      algorithm,
      compareAlgoB,
      sId,
      tId,
      prefs,
      objective
    );
  }, [dataset, algorithm, compareAlgoB, startNodeId, targetNodeId, prefs, objective]);

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setCurrentStepIdx(prev => {
          if (prev >= steps.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, playbackSpeed);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, steps.length, playbackSpeed]);

  const currentStep = steps[currentStepIdx] || null;
  const visitedSet = new Set(currentStep?.visitedNodes || []);
  const frontierSet = new Set(currentStep?.frontierNodes || []);
  const isDone = currentStepIdx === steps.length - 1 && steps.length > 0;
  const pathSet = new Set(isDone && !hasNegativeCycle ? finalPath : []);

  const activeAlgoInfo = ALGORITHM_CATALOG[algorithm];
  const nodeMap = useMemo(
    () => new Map(dataset.visNodes.map(n => [n.id, n])),
    [dataset.visNodes]
  );

  return (
    <div className="w-full h-full p-6 pl-20 overflow-y-auto bg-[#07111F] text-slate-100 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/20 text-cyan-300 border border-blue-500/30">
              Interactive 6-Algorithm DSA Trace Lab
            </span>
            <span className="text-xs text-slate-400">
              Step {currentStepIdx + 1} of {steps.length || 1}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
            See How the Algorithms Think
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Step through Dijkstra, A*, Bellman-Ford, Greedy BFS, BFS, and DFS with live Min-Heap / Queue / Stack / Parent Map inspection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Dataset Presets */}
          <div className="flex items-center p-1 bg-slate-900 rounded-xl border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setPreset('bengaluru')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold ${
                preset === 'bengaluru' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Bengaluru Subgraph
            </button>
            <button
              type="button"
              onClick={() => setPreset('disconnected')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold ${
                preset === 'disconnected' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Disconnected Graph
            </button>
            <button
              type="button"
              onClick={() => setPreset('negative_cycle')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold ${
                preset === 'negative_cycle' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Negative Weights (BF)
            </button>
          </div>

          {preset === 'negative_cycle' && (
            <button
              type="button"
              onClick={() => setNegWithCycle(c => !c)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                negWithCycle
                  ? 'bg-red-950/60 border-red-500/50 text-red-200'
                  : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
              }`}
            >
              {negWithCycle ? 'Mode: With Negative Cycle' : 'Mode: Acyclic Negative Edge'}
            </button>
          )}
        </div>
      </div>

      {/* Algorithm Tabs & Source/Target Selectors */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center p-1 bg-slate-900 rounded-xl border border-white/10 gap-1">
          {ALL_ALGO_IDS.map(id => {
            const info = ALGORITHM_CATALOG[id];
            const disabled = preset === 'negative_cycle' && id !== 'bellman_ford';
            return (
              <button
                key={id}
                type="button"
                disabled={disabled}
                onClick={() => setAlgorithm(id)}
                title={
                  disabled
                    ? 'Only Bellman-Ford supports negative edge weights safely'
                    : info.name
                }
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  algorithm === id
                    ? 'bg-blue-600 text-white shadow'
                    : disabled
                    ? 'text-slate-600 cursor-not-allowed'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {info.shortName}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <select
            value={startNodeId}
            onChange={e => setStartNodeId(e.target.value)}
            className="bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-400"
          >
            {dataset.visNodes.map(n => (
              <option key={n.id} value={n.id}>
                Start: {n.name}
              </option>
            ))}
          </select>

          <span className="text-slate-500">→</span>

          <select
            value={targetNodeId}
            onChange={e => setTargetNodeId(e.target.value)}
            className="bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-400"
          >
            {dataset.visNodes.map(n => (
              <option key={n.id} value={n.id}>
                Dest: {n.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Canvas + Synchronized Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 glass-panel rounded-2xl p-4 flex flex-col relative overflow-hidden min-h-[480px]">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 mb-2 px-2">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-cyan-400 border border-white" />
              <span>Current Node</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-blue-600 border border-blue-400" />
              <span>Visited (Closed)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-400 border border-amber-300" />
              <span>
                Frontier (
                {algorithm === 'bfs'
                  ? 'Queue'
                  : algorithm === 'dfs'
                  ? 'Stack'
                  : algorithm === 'bellman_ford'
                  ? 'Updated'
                  : 'Min-Heap'}
                )
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-400 border border-emerald-300" />
              <span>Final Path</span>
            </div>
          </div>

          <div className="w-full flex-1 relative flex items-center justify-center bg-slate-950/70 rounded-xl border border-white/5 p-2">
            <svg viewBox="0 0 1020 520" className="w-full h-full max-h-[500px]">
              {dataset.renderEdges.map((edge, idx) => {
                const u = nodeMap.get(edge.from);
                const v = nodeMap.get(edge.to);
                if (!u || !v) return null;

                const isPathEdge =
                  isDone &&
                  !hasNegativeCycle &&
                  finalPath.some((nodeId, i) => {
                    if (i >= finalPath.length - 1) return false;
                    const nextId = finalPath[i + 1];
                    return (
                      (nodeId === edge.from && nextId === edge.to) ||
                      (nodeId === edge.to && nextId === edge.from)
                    );
                  });

                const isCurrentlyRelaxed =
                  currentStep?.currentNodeId === edge.from &&
                  currentStep?.neighborNodeId === edge.to;

                const labelText =
                  preset === 'negative_cycle' && typeof edge.customWeight === 'number'
                    ? `${edge.customWeight > 0 ? '+' : ''}${edge.customWeight}`
                    : algorithm === 'bfs'
                    ? '1 hop'
                    : `${edge.distanceKm}k`;

                return (
                  <g key={`${edge.from}--${edge.to}-${idx}`}>
                    <line
                      x1={u.x}
                      y1={u.y}
                      x2={v.x}
                      y2={v.y}
                      stroke={
                        isPathEdge
                          ? '#22d3ee'
                          : isCurrentlyRelaxed
                          ? '#f59e0b'
                          : (edge.customWeight ?? 1) < 0
                          ? '#f59e0b'
                          : '#1e293b'
                      }
                      strokeWidth={isPathEdge ? 4 : isCurrentlyRelaxed ? 3 : 1.75}
                      strokeDasharray={isCurrentlyRelaxed ? '4 2' : undefined}
                      strokeOpacity={isPathEdge ? 1 : 0.85}
                    />
                    <rect
                      x={(u.x + v.x) / 2 - 18}
                      y={(u.y + v.y) / 2 - 9}
                      width={36}
                      height={18}
                      rx={4}
                      fill="#0b1424"
                      stroke={isPathEdge ? '#22d3ee' : '#334155'}
                      strokeWidth={1}
                    />
                    <text
                      x={(u.x + v.x) / 2}
                      y={(u.y + v.y) / 2 + 3}
                      fill={
                        isPathEdge
                          ? '#22d3ee'
                          : (edge.customWeight ?? 1) < 0
                          ? '#fbbf24'
                          : '#94a3b8'
                      }
                      fontSize="9"
                      fontFamily="JetBrains Mono"
                      textAnchor="middle"
                    >
                      {labelText}
                    </text>
                  </g>
                );
              })}

              {dataset.visNodes.map(node => {
                const isStart = node.id === startNodeId;
                const isTarget = node.id === targetNodeId;
                const isCurrent = currentStep?.currentNodeId === node.id;
                const isVisited = visitedSet.has(node.id);
                const isFrontier = frontierSet.has(node.id);
                const isInFinalPath = pathSet.has(node.id);

                let fillColor = '#0f172a';
                let strokeColor = '#334155';
                let radius = 18;

                if (isInFinalPath) {
                  fillColor = '#065f46';
                  strokeColor = '#10b981';
                  radius = 21;
                } else if (isCurrent) {
                  fillColor = '#0891b2';
                  strokeColor = '#22d3ee';
                  radius = 22;
                } else if (isVisited) {
                  fillColor = '#1e3a8a';
                  strokeColor = '#3b82f6';
                } else if (isFrontier) {
                  fillColor = '#78350f';
                  strokeColor = '#f59e0b';
                }

                if (isStart) strokeColor = '#06b6d4';
                if (isTarget) strokeColor = '#10b981';

                const dist = currentStep?.tentativeDistances[node.id];

                return (
                  <g key={node.id}>
                    {isCurrent && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={radius + 8}
                        fill="none"
                        stroke="#22d3ee"
                        strokeWidth={2}
                        opacity={0.6}
                      />
                    )}
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={radius}
                      fill={fillColor}
                      stroke={strokeColor}
                      strokeWidth={isStart || isTarget || isCurrent || isInFinalPath ? 3 : 1.5}
                    />
                    <text
                      x={node.x}
                      y={node.y + 4}
                      fill="#ffffff"
                      fontSize="10"
                      fontFamily="JetBrains Mono"
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      {dist !== undefined && dist !== Infinity
                        ? algorithm === 'bfs' || algorithm === 'dfs'
                          ? `${dist}`
                          : dist.toFixed(1)
                        : '∞'}
                    </text>
                    <text
                      x={node.x}
                      y={node.y + radius + 14}
                      fill={isInFinalPath ? '#22d3ee' : '#cbd5e1'}
                      fontSize="11"
                      fontWeight="600"
                      textAnchor="middle"
                    >
                      {node.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Playback Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 mt-4 pt-3 border-t border-white/5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentStepIdx(0);
                }}
                title="Reset"
                className="p-2 rounded-lg bg-slate-900 border border-white/10 hover:bg-slate-800 text-slate-300"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentStepIdx(p => Math.max(0, p - 1));
                }}
                disabled={currentStepIdx === 0}
                title="Previous Step"
                className="p-2 rounded-lg bg-slate-900 border border-white/10 hover:bg-slate-800 text-slate-300 disabled:opacity-40"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying(p => !p)}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-cyan-500/25"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'Pause' : 'Play Trace'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentStepIdx(p => Math.min(Math.max(0, steps.length - 1), p + 1));
                }}
                disabled={currentStepIdx >= steps.length - 1}
                title="Next Step"
                className="p-2 rounded-lg bg-slate-900 border border-white/10 hover:bg-slate-800 text-slate-300 disabled:opacity-40"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Speed:</span>
              <input
                type="range"
                min={200}
                max={1500}
                step={100}
                value={1700 - playbackSpeed}
                onChange={e => setPlaybackSpeed(1700 - parseInt(e.target.value, 10))}
                className="w-24 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>
          </div>
        </div>

        {/* Synchronized Inspector Column */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Decision Log */}
          <div className="glass-panel rounded-2xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-cyan-400 uppercase tracking-wider">
              <Activity className="w-4 h-4" />
              <span>Algorithm Decision Log</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/80 border border-white/10 min-h-[100px] text-xs leading-relaxed text-slate-200 font-mono">
              {currentStep ? (
                <>
                  <div className="text-cyan-300 font-semibold mb-1">
                    [{currentStep.type.toUpperCase()}] Step #{currentStep.stepNumber}
                  </div>
                  <div>{currentStep.explanation}</div>
                </>
              ) : (
                <span className="text-slate-500">Preparing execution trace...</span>
              )}
            </div>
          </div>

          {/* Synchronized Frontier Data Structure State */}
          <div className="glass-panel rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-amber-400" />
                <span>Live Data Structure State</span>
              </h3>
              <span className="text-[10px] font-mono text-cyan-300">
                {currentStep?.dataStructureLabel || activeAlgoInfo.mainApproach}
              </span>
            </div>

            {currentStep?.frontierDetails && currentStep.frontierDetails.length > 0 ? (
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {currentStep.frontierDetails.map((item, idx) => (
                  <div
                    key={`${item.id}-${idx}`}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900/75 border border-white/10 flex items-center justify-between text-[11px] font-mono"
                  >
                    <span className="text-white truncate">
                      {idx === 0 && algorithm === 'bfs' ? '[FRONT] ' : ''}
                      {nodeMap.get(item.id)?.name || item.id}
                    </span>
                    <span className="text-amber-300 shrink-0 ml-2">
                      {algorithm === 'a_star'
                        ? `f=${item.priority} (g=${item.g ?? 0}+h=${item.h ?? 0})`
                        : algorithm === 'bfs' || algorithm === 'dfs'
                        ? `depth=${item.priority}`
                        : algorithm === 'greedy_bfs'
                        ? `h=${item.priority}`
                        : `key=${item.priority}`}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-2.5 rounded-lg bg-slate-900/50 border border-white/5 text-[11px] text-slate-400">
                Frontier is currently empty.
              </div>
            )}

            {/* Parent Map Snapshot */}
            <div className="pt-2 border-t border-white/5">
              <div className="text-[10px] font-mono uppercase text-slate-400 mb-1">
                Parent Map ({Object.keys(currentStep?.parentMap || {}).length} pointers)
              </div>
              <div className="max-h-24 overflow-y-auto space-y-1 text-[10px] font-mono text-slate-300">
                {Object.entries(currentStep?.parentMap || {})
                  .slice(0, 6)
                  .map(([child, parent]) => (
                    <div key={child} className="truncate">
                      <span className="text-cyan-300">{nodeMap.get(child)?.name || child}</span>
                      <span className="text-slate-500"> ← </span>
                      <span>{nodeMap.get(parent)?.name || parent}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* Telemetry */}
          <div className="glass-panel rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-blue-400" />
              {activeAlgoInfo.name} Telemetry
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-white/5">
                <span className="text-[10px] text-slate-400 block">Nodes Visited</span>
                <span className="text-base font-bold text-white font-mono tabular-nums">
                  {currentStep?.visitedNodes.length || 0}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-white/5">
                <span className="text-[10px] text-slate-400 block">
                  {algorithm === 'bfs' ? 'Queue Ops' : algorithm === 'dfs' ? 'Stack Ops' : 'Heap Ops'}
                </span>
                <span className="text-base font-bold text-cyan-400 font-mono tabular-nums">
                  {currentStep?.heapOperations || 0}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-white/5">
                <span className="text-[10px] text-slate-400 block">Edges Explored</span>
                <span className="text-base font-bold text-slate-200 font-mono tabular-nums">
                  {executionMetrics?.edgesExplored || 0}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-white/5">
                <span className="text-[10px] text-slate-400 block">Runtime</span>
                <span className="text-base font-bold text-emerald-400 font-mono tabular-nums">
                  {executionMetrics?.executionTimeMs ?? 0} ms
                </span>
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-blue-950/30 border border-blue-500/20 text-[11px] text-slate-300 space-y-1">
              <div>
                Time: <span className="font-mono text-cyan-300">{activeAlgoInfo.timeComplexity}</span>
              </div>
              <div>
                Optimality: <span className="text-emerald-300">{activeAlgoInfo.optimalityLabel}</span>
              </div>
            </div>
          </div>

          {isDone && (
            <div
              className={`glass-panel rounded-2xl p-4 border ${
                hasNegativeCycle
                  ? 'border-red-500/40'
                  : finalPath.length >= 2
                  ? 'border-emerald-500/30'
                  : 'border-amber-500/35'
              }`}
            >
              {hasNegativeCycle ? (
                <div className="text-xs text-red-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>
                    Negative-weight cycle detected! Bellman-Ford terminated safely without emitting an invalid infinite loop path.
                  </span>
                </div>
              ) : finalPath.length >= 2 ? (
                <>
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 mb-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Reconstructed Path ({finalPath.length - 1} segments)</span>
                  </div>
                  <div className="text-xs text-slate-300 font-mono leading-relaxed mt-1">
                    {finalPath.map((id, idx) => (
                      <span key={id}>
                        <span className="text-cyan-300 font-semibold">
                          {nodeMap.get(id)?.name || id}
                        </span>
                        {idx < finalPath.length - 1 && (
                          <span className="text-slate-500 mx-1">→</span>
                        )}
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-xs text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    No reachable path exists between these two vertices (disconnected component).
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Head-to-Head Comparator */}
      <div className="glass-panel rounded-2xl p-5 border border-cyan-500/25 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
              <BarChart3 className="w-4 h-4" />
              <span>Head-to-Head Complexity Comparison</span>
            </div>
            <h2 className="text-base font-bold text-white mt-0.5">
              Compare {ALGORITHM_CATALOG[algorithm].name} vs.{' '}
              {ALGORITHM_CATALOG[compareAlgoB].name}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={objective}
              onChange={e =>
                setObjective(e.target.value as AlgorithmComparisonReport['selectedObjective'])
              }
              className="bg-slate-900 border border-white/15 rounded-lg px-3 py-1.5 text-cyan-200 text-xs font-semibold focus:outline-none"
            >
              <option value="weighted_cost">Objective: Weighted Cost</option>
              <option value="heuristic_guided">Objective: Heuristic Efficiency</option>
              <option value="unweighted_min_edges">Objective: Min Segments (BFS)</option>
            </select>

            <select
              value={compareAlgoB}
              onChange={e => setCompareAlgoB(e.target.value as RoutingAlgorithmId)}
              className="bg-slate-900 border border-white/15 rounded-lg px-3 py-1.5 text-white text-xs font-semibold focus:outline-none focus:border-cyan-400"
            >
              {ALL_ALGO_IDS.map(id => (
                <option key={id} value={id}>
                  vs {ALGORITHM_CATALOG[id].name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isSameNode || !comparisonReport ? (
          <div className="p-4 rounded-xl bg-red-950/45 border border-red-500/40 text-xs text-red-200">
            Starting point and destination are the same. Please select a different destination.
          </div>
        ) : (
          <>
            <div className="p-3.5 rounded-xl bg-emerald-950/35 border border-emerald-400/35 flex flex-col gap-1">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                <Trophy className="w-4 h-4" />
                <span>Best Algorithm for This Subgraph: {comparisonReport.winnerName}</span>
              </div>
              <p className="text-xs text-slate-200">{comparisonReport.verdictSummary}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[comparisonReport.algoA, comparisonReport.algoB].map((item, idx) => (
                <div
                  key={`${item.algorithmId}-${idx}`}
                  className={`p-4 rounded-xl border ${
                    item.algorithmId === comparisonReport.winnerId
                      ? 'bg-slate-900/80 border-emerald-400/45'
                      : 'bg-slate-900/45 border-white/10'
                  } grid grid-cols-2 gap-3 text-xs`}
                >
                  <div className="col-span-2 flex items-center justify-between border-b border-white/5 pb-2">
                    <span className="font-bold text-white">
                      {idx === 0 ? 'Active: ' : 'Baseline: '}
                      {item.name}
                    </span>
                    <span className="font-mono text-[11px] text-cyan-300">{item.timeComplexity}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Nodes Visited</span>
                    <span className="font-mono font-bold text-white">{item.nodesVisited}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Edges Explored</span>
                    <span className="font-mono font-bold text-white">{item.edgesExplored}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Segments</span>
                    <span className="font-mono font-bold text-cyan-400">{item.edgeHops}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Runtime / Cost</span>
                    <span className="font-mono font-bold text-emerald-400">
                      {item.executionTimeMs} ms · {item.found ? item.totalCost : '∞'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Existing Core Data Structures */}
      <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
            Foundation Layer
          </span>
          <h2 className="text-base font-bold text-white mt-0.5">
            Existing Core Data Structures
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Baseline graph representation, priority heap, and predecessor back-pointer structures
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {EXISTING_CORE_STRUCTURES.map(ds => (
            <div
              key={ds.name}
              className="p-3.5 rounded-xl bg-slate-900/55 border border-white/10 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">{ds.name}</span>
                <span className="text-[10px] font-mono text-cyan-300 truncate">{ds.file}</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">{ds.role}</p>
              <div className="pt-2 border-t border-white/5 text-[10px] font-mono text-slate-300 space-y-0.5">
                <div className="text-cyan-300">{ds.operations}</div>
                <div className="text-slate-400">{ds.complexity}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dedicated Section: New Data Structures Introduced */}
      <div className="glass-panel rounded-2xl p-5 border border-cyan-500/30 space-y-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
            Algorithm &amp; Runtime Extensions
          </span>
          <h2 className="text-base font-bold text-white mt-0.5">
            New Data Structures Introduced
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Specialized frontier, hash-indexing, and geometry buffer structures powering all 6 pathfinding algorithms and live map rendering
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {NEW_DATA_STRUCTURES.map(ds => (
            <div
              key={ds.name}
              className="p-4 rounded-xl bg-slate-900/65 border border-cyan-500/20 space-y-2 flex flex-col justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-white">{ds.name}</span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-400/30 shrink-0">
                    {ds.algorithms.split('(')[0].trim()}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-blue-300 truncate">{ds.whereUsed}</div>
                <p className="text-[11px] text-slate-300 leading-relaxed">{ds.why}</p>
              </div>

              <div className="pt-2 border-t border-white/5 text-[10px] font-mono space-y-0.5 tabular-nums">
                <div className="text-emerald-300">{ds.operations}</div>
                <div className="text-cyan-300">{ds.complexity}</div>
                <div className="text-slate-400 font-sans">Used by: {ds.algorithms}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Clearly Separated Persistent Storage Indexing Layer */}
        <div className="p-4 rounded-xl bg-slate-950/75 border border-amber-500/30 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              Persistent Storage Indexing Layer (Not an In-Memory Graph DSA)
            </h3>
            <span className="text-[10px] font-mono text-slate-400">
              server/auth.ts · server.ts (/api/saved-routes)
            </span>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            For account-scoped Saved Routes persistence (separate from in-memory shortest-path DSAs), the backend maintains a{' '}
            <code className="font-mono text-cyan-300">
              savedRoutesByUserIndex: Map&lt;string, SavedRouteRecord[]&gt;
            </code>{' '}
            secondary hash index over persisted relational{' '}
            <code className="font-mono text-cyan-300">saved_routes</code> records (indexed by{' '}
            <code className="font-mono text-slate-200">user_id</code> &amp;{' '}
            <code className="font-mono text-slate-200">id</code>). This enables{' '}
            <span className="font-mono text-emerald-300">O(1)</span> expected user-route lookup and duplicate corridor detection across server restarts.
          </p>
        </div>
      </div>
    </div>
  );
};
