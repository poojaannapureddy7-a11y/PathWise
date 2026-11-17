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
} from 'lucide-react';
import { BENGALURU_NODES, BENGALURU_EDGES } from '../data/sampleRoadNetwork.ts';
import { Graph } from '../algorithms/Graph.ts';
import { runAlgorithm, compareTwoAlgorithms } from '../algorithms/algorithmBenchmark.ts';
import { getDefaultPreferences } from '../algorithms/costFunction.ts';
import {
  ALGORITHM_CATALOG,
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

const VIS_NODES: VisNode[] = [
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

const ALL_ALGO_IDS: RoutingAlgorithmId[] = [
  'astar',
  'dijkstra',
  'bidirectional_astar',
  'bellman_ford',
  'greedy_bfs',
];

function buildVisualizerSubgraph(): Graph {
  const graph = new Graph();
  const nodeIds = new Set(VIS_NODES.map(n => n.id));
  for (const vn of VIS_NODES) {
    const orig = BENGALURU_NODES.find(n => n.id === vn.id);
    if (orig) graph.addNode(orig);
  }
  for (const edge of BENGALURU_EDGES) {
    if (nodeIds.has(edge.from) && nodeIds.has(edge.to)) {
      graph.addEdge(edge, true);
    }
  }
  return graph;
}

export const DSAVisualizer: React.FC = () => {
  const [algorithm, setAlgorithm] = useState<RoutingAlgorithmId>('astar');
  const [compareAlgoB, setCompareAlgoB] = useState<RoutingAlgorithmId>('dijkstra');
  const [startNodeId, setStartNodeId] = useState('node_majestic_interchange');
  const [targetNodeId, setTargetNodeId] = useState('node_trinity_circle');
  const [steps, setSteps] = useState<VisualizerStep[]>([]);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(800);
  const [finalPath, setFinalPath] = useState<string[]>([]);
  const [executionMetrics, setExecutionMetrics] = useState<{
    nodesVisited: number;
    edgesExplored: number;
    heapOperations: number;
    executionTimeMs: number;
  } | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const subgraph = useMemo(() => buildVisualizerSubgraph(), []);
  const prefs = useMemo(() => getDefaultPreferences('balanced', 'driving'), []);

  const computeTrace = () => {
    const res = runAlgorithm(subgraph, algorithm, startNodeId, targetNodeId, prefs, {
      recordSteps: true,
    });
    setSteps(res.steps || []);
    setFinalPath(res.pathNodeIds);
    setExecutionMetrics(res.metrics);
    setCurrentStepIdx(0);
    setIsPlaying(false);
  };

  useEffect(() => {
    computeTrace();
  }, [algorithm, startNodeId, targetNodeId]);

  const comparisonReport = useMemo(() => {
    return compareTwoAlgorithms(
      subgraph,
      algorithm,
      compareAlgoB,
      startNodeId,
      targetNodeId,
      prefs
    );
  }, [subgraph, algorithm, compareAlgoB, startNodeId, targetNodeId, prefs]);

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

  const handleStepForward = () => {
    setIsPlaying(false);
    if (currentStepIdx < steps.length - 1) {
      setCurrentStepIdx(prev => prev + 1);
    }
  };

  const handleStepBackward = () => {
    setIsPlaying(false);
    if (currentStepIdx > 0) {
      setCurrentStepIdx(prev => prev - 1);
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentStepIdx(0);
  };

  const currentStep = steps[currentStepIdx] || null;
  const visitedSet = new Set(currentStep?.visitedNodes || []);
  const frontierSet = new Set(currentStep?.frontierNodes || []);
  const isDone = currentStepIdx === steps.length - 1 && steps.length > 0;
  const pathSet = new Set(isDone ? finalPath : []);

  const visNodeIds = new Set(VIS_NODES.map(n => n.id));
  const renderEdges = BENGALURU_EDGES.filter(
    e => visNodeIds.has(e.from) && visNodeIds.has(e.to)
  );

  const activeAlgoInfo = ALGORITHM_CATALOG[algorithm];

  return (
    <div className="w-full h-full p-6 pl-20 overflow-y-auto bg-[#07111F] text-slate-100 flex flex-col gap-6">
      {/* Top Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/20 text-cyan-300 border border-blue-500/30">
              Interactive DSA Trace & Complexity Lab
            </span>
            <span className="text-xs text-slate-400">
              Step {currentStepIdx + 1} of {steps.length || 1}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
            Graph Algorithm Visualizer & Time Complexity Comparator
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Step through 5 manual graph algorithms on the Bengaluru Central Subgraph and compare any pair head-to-head.
          </p>
        </div>

        {/* Algorithm & Target Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center p-1 bg-slate-900 rounded-xl border border-white/10 gap-1">
            {ALL_ALGO_IDS.map(id => {
              const info = ALGORITHM_CATALOG[id];
              return (
                <button
                  key={id}
                  onClick={() => setAlgorithm(id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    algorithm === id
                      ? 'bg-blue-600 text-white shadow'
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
              {VIS_NODES.map(n => (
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
              {VIS_NODES.map(n => (
                <option key={n.id} value={n.id}>
                  Dest: {n.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Grid: Graph Canvas + Control Console */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* SVG Graph Canvas (3 Cols) */}
        <div className="lg:col-span-3 glass-panel rounded-2xl p-4 flex flex-col relative overflow-hidden min-h-[480px]">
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
              <span>Frontier</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-400 border border-emerald-300" />
              <span>Final Path</span>
            </div>
          </div>

          <div className="w-full flex-1 relative flex items-center justify-center bg-slate-950/70 rounded-xl border border-white/5 p-2">
            <svg viewBox="0 0 1020 520" className="w-full h-full max-h-[500px]">
              {renderEdges.map(edge => {
                const u = VIS_NODES.find(n => n.id === edge.from);
                const v = VIS_NODES.find(n => n.id === edge.to);
                if (!u || !v) return null;

                const isPathEdge =
                  isDone &&
                  finalPath.some((nodeId, idx) => {
                    if (idx >= finalPath.length - 1) return false;
                    const nextId = finalPath[idx + 1];
                    return (
                      (nodeId === edge.from && nextId === edge.to) ||
                      (nodeId === edge.to && nextId === edge.from)
                    );
                  });

                const isCurrentlyRelaxed =
                  currentStep?.currentNodeId === edge.from &&
                  currentStep?.neighborNodeId === edge.to;

                return (
                  <g key={`${edge.from}--${edge.to}`}>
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
                          : '#1e293b'
                      }
                      strokeWidth={isPathEdge ? 4 : isCurrentlyRelaxed ? 3 : 1.5}
                      strokeDasharray={isCurrentlyRelaxed ? '4 2' : undefined}
                      strokeOpacity={isPathEdge ? 1 : 0.8}
                    />
                    <rect
                      x={(u.x + v.x) / 2 - 16}
                      y={(u.y + v.y) / 2 - 9}
                      width={32}
                      height={18}
                      rx={4}
                      fill="#0b1424"
                      stroke={isPathEdge ? '#22d3ee' : '#334155'}
                      strokeWidth={1}
                    />
                    <text
                      x={(u.x + v.x) / 2}
                      y={(u.y + v.y) / 2 + 3}
                      fill={isPathEdge ? '#22d3ee' : '#94a3b8'}
                      fontSize="9"
                      fontFamily="JetBrains Mono"
                      textAnchor="middle"
                    >
                      {edge.distanceKm}k
                    </text>
                  </g>
                );
              })}

              {VIS_NODES.map(node => {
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
                  <g key={node.id} className="cursor-pointer">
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
                      {dist !== undefined && dist !== Infinity ? dist.toFixed(1) : '∞'}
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

          <div className="flex flex-wrap items-center justify-between gap-4 mt-4 pt-3 border-t border-white/5">
            <div className="flex items-center gap-2">
              <button
                onClick={handleReset}
                title="Reset to initial state"
                className="p-2 rounded-lg bg-slate-900 border border-white/10 hover:bg-slate-800 text-slate-300"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                onClick={handleStepBackward}
                disabled={currentStepIdx === 0}
                title="Step Backward"
                className="p-2 rounded-lg bg-slate-900 border border-white/10 hover:bg-slate-800 text-slate-300 disabled:opacity-40"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-cyan-500/25"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'Pause' : 'Start Animation'}</span>
              </button>

              <button
                onClick={handleStepForward}
                disabled={currentStepIdx >= steps.length - 1}
                title="Step Forward"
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

        {/* Telemetry & Step Explanation Console */}
        <div className="flex flex-col gap-4">
          <div className="glass-panel rounded-2xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-cyan-400 uppercase tracking-wider">
              <Activity className="w-4 h-4" />
              <span>Algorithm Decision Log</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-white/10 min-h-[110px] text-xs leading-relaxed text-slate-200 font-mono">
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
                <span className="text-[10px] text-slate-400 block">Heap Operations</span>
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
                <span className="text-[10px] text-slate-400 block">Execution Time</span>
                <span className="text-base font-bold text-emerald-400 font-mono tabular-nums">
                  {executionMetrics?.executionTimeMs ?? 0} ms
                </span>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-blue-950/30 border border-blue-500/20 text-[11px] text-slate-300 leading-normal space-y-1">
              <div className="font-semibold text-cyan-400">Complexity Profile:</div>
              <div>
                Time: <span className="font-mono text-cyan-300">{activeAlgoInfo.timeComplexity}</span>
              </div>
              <div>
                Space: <span className="font-mono text-slate-200">{activeAlgoInfo.spaceComplexity}</span>
              </div>
              <div>
                Guarantee:{' '}
                <span className={activeAlgoInfo.optimal ? 'text-emerald-400' : 'text-amber-400'}>
                  {activeAlgoInfo.optimal ? 'Optimal Lowest Cost' : 'Fast Heuristic (Non-Optimal)'}
                </span>
              </div>
            </div>
          </div>

          {isDone && (
            <div className="glass-panel rounded-2xl p-4 border border-emerald-500/30">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 mb-1">
                <CheckCircle2 className="w-4 h-4" />
                <span>Reconstructed Path</span>
              </div>
              <div className="text-xs text-slate-300 font-mono leading-relaxed mt-1">
                {finalPath.map((id, idx) => {
                  const node = VIS_NODES.find(n => n.id === id);
                  return (
                    <span key={id}>
                      <span className="text-cyan-300 font-semibold">{node?.name || id}</span>
                      {idx < finalPath.length - 1 && (
                        <span className="text-slate-500 mx-1">→</span>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Head-to-Head Time Complexity Comparison Section */}
      <div className="glass-panel rounded-2xl p-5 border border-cyan-500/25 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
              <BarChart3 className="w-4 h-4" />
              <span>Head-to-Head Time Complexity Comparison</span>
            </div>
            <h2 className="text-base font-bold text-white mt-0.5">
              Compare {ALGORITHM_CATALOG[algorithm].name} vs.{' '}
              {ALGORITHM_CATALOG[compareAlgoB].name}
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Compare Against:</span>
            <select
              value={compareAlgoB}
              onChange={e => setCompareAlgoB(e.target.value as RoutingAlgorithmId)}
              className="bg-slate-900 border border-white/15 rounded-lg px-3 py-1.5 text-white text-xs font-semibold focus:outline-none focus:border-cyan-400"
            >
              {ALL_ALGO_IDS.map(id => (
                <option key={id} value={id}>
                  {ALGORITHM_CATALOG[id].name} ({ALGORITHM_CATALOG[id].timeComplexity})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-emerald-950/35 border border-emerald-400/35 flex flex-col gap-1.5">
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
                <span className="font-mono text-[11px] text-cyan-300">
                  {item.timeComplexity}
                </span>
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
                <span className="text-[10px] text-slate-400 block">Heap Operations</span>
                <span className="font-mono font-bold text-cyan-400">{item.heapOperations}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Avg Runtime / Cost</span>
                <span className="font-mono font-bold text-emerald-400">
                  {item.executionTimeMs} ms · {item.totalCost}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
