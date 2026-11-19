import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  Trophy,
  Play,
  Layers,
  Info,
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  Cpu,
} from 'lucide-react';
import {
  ALGORITHM_CATALOG,
  AlgorithmBenchmark,
  AlgorithmComparisonReport,
  Place,
  PreferenceProfile,
  RoutingAlgorithmId,
  TravelMode,
} from '../utils/types.ts';
import { BENGALURU_PLACES } from '../data/bengaluruPlaces.ts';
import { getDefaultPreferences } from '../algorithms/costFunction.ts';
import { compareAlgorithmsForRoute } from '../services/roadNetworkService.ts';
import { runNegativeWeightBellmanFordDemo } from '../algorithms/algorithmBenchmark.ts';

import { areLocationsIdentical, SAME_LOCATION_ERROR } from '../utils/geoUtils.ts';

const ALL_ALGO_IDS: RoutingAlgorithmId[] = [
  'dijkstra',
  'a_star',
  'bellman_ford',
  'greedy_bfs',
  'bfs',
  'dfs',
];

const OBJECTIVE_OPTIONS: {
  id: AlgorithmComparisonReport['selectedObjective'];
  label: string;
}[] = [
  { id: 'weighted_cost', label: 'Optimal Weighted Preference Cost' },
  { id: 'heuristic_guided', label: 'Heuristic-Guided Exploration Efficiency' },
  { id: 'shortest_distance', label: 'Shortest Physical Distance' },
  { id: 'unweighted_min_edges', label: 'Unweighted Minimum Road Segments (Edge Count)' },
  { id: 'greedy_exploration', label: 'Fastest Greedy Node Exploration' },
  { id: 'negative_weights', label: 'Negative Edge Weights & Cycle Safety' },
];

const METRIC_TOOLTIPS: { term: string; explanation: string }[] = [
  {
    term: 'Optimal route',
    explanation:
      'A path whose total cost cannot be improved under the graph weights (weighted cost for Dijkstra/A*/Bellman-Ford; fewest edges for unweighted BFS).',
  },
  {
    term: 'Heuristic',
    explanation:
      'An estimate h(n) of remaining cost to destination. A* combines g(n)+h(n) with an admissible heuristic to stay optimal; Greedy BFS uses h(n) alone.',
  },
  {
    term: 'Weighted graph',
    explanation:
      'Edges carry real-valued traversal costs combining distance, traffic delay, turn penalty, and preference penalties. Unweighted BFS ignores these weights.',
  },
  {
    term: 'Nodes visited',
    explanation:
      'Count of vertices popped/settled during search. Lower visited counts usually mean tighter heuristic pruning on weighted graphs.',
  },
  {
    term: 'Execution time',
    explanation:
      'Average JS runtime (ms) across 20 runs on the snapped Bengaluru graph; fluctuates with browser JIT and hardware.',
  },
];

interface AlgorithmArenaProps {
  initialSource?: Place | null;
  initialDestination?: Place | null;
  onApplyToPlanner?: (opts: {
    source: Place;
    destination: Place;
    algorithm: RoutingAlgorithmId;
    travelMode: TravelMode;
  }) => void;
}

export const AlgorithmArena: React.FC<AlgorithmArenaProps> = ({
  initialSource,
  initialDestination,
  onApplyToPlanner,
}) => {
  const selectablePlaces = useMemo(() => BENGALURU_PLACES.slice(0, 20), []);
  const [sourceId, setSourceId] = useState(
    initialSource?.id && selectablePlaces.some(p => p.id === initialSource.id)
      ? initialSource.id
      : 'vidhana-soudha'
  );
  const [destId, setDestId] = useState(
    initialDestination?.id && selectablePlaces.some(p => p.id === initialDestination.id)
      ? initialDestination.id
      : 'electronic-city'
  );
  const [travelMode, setTravelMode] = useState<TravelMode>('driving');
  const [profile, setProfile] = useState<PreferenceProfile>('balanced');
  const [selectedAlgo, setSelectedAlgo] = useState<RoutingAlgorithmId>('a_star');
  const [highlightedMode, setHighlightedMode] = useState<'all' | 'single'>('all');
  const [objective, setObjective] =
    useState<AlgorithmComparisonReport['selectedObjective']>('weighted_cost');
  const [chartMetric, setChartMetric] = useState<'executionTimeMs' | 'nodesVisited'>(
    'nodesVisited'
  );
  const [runCounter, setRunCounter] = useState(0);
  const [activeTooltip, setActiveTooltip] = useState<string | null>(null);
  const [negDemoWithCycle, setNegDemoWithCycle] = useState(false);

  const source = useMemo(
    () => selectablePlaces.find(p => p.id === sourceId) || selectablePlaces[0],
    [selectablePlaces, sourceId]
  );
  const destination = useMemo(
    () => selectablePlaces.find(p => p.id === destId) || selectablePlaces[1],
    [selectablePlaces, destId]
  );

  const prefs = useMemo(() => getDefaultPreferences(profile, travelMode), [profile, travelMode]);

  const isSameLocation = useMemo(
    () => areLocationsIdentical(source, destination),
    [source, destination]
  );

  const report = useMemo(() => {
    void runCounter;
    if (isSameLocation) return null;
    try {
      return compareAlgorithmsForRoute(
        source,
        destination,
        prefs,
        selectedAlgo,
        'dijkstra',
        objective
      );
    } catch {
      return null;
    }
  }, [source, destination, isSameLocation, prefs, selectedAlgo, objective, runCounter]);

  const negDemo = useMemo(
    () => runNegativeWeightBellmanFordDemo(negDemoWithCycle, prefs),
    [negDemoWithCycle, prefs]
  );

  const negEdges = useMemo(() => {
    const list: { from: string; to: string; name: string; weight: number }[] = [];
    for (const node of negDemo.graph.getAllNodes()) {
      for (const e of negDemo.graph.getNeighbors(node.id)) {
        list.push({
          from: node.name,
          to: negDemo.graph.getNode(e.to)?.name || e.to,
          name: e.name,
          weight: e.customWeight ?? e.distanceKm,
        });
      }
    }
    return list;
  }, [negDemo]);

  const maxChartVal = useMemo(() => {
    if (!report) return 1;
    return Math.max(
      chartMetric === 'executionTimeMs' ? 0.01 : 1,
      ...report.allBenchmarks.map(b => b[chartMetric])
    );
  }, [report, chartMetric]);

  return (
    <div className="w-full h-full p-6 pl-20 overflow-y-auto bg-[#07111F] text-slate-100 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/20 text-cyan-300 border border-blue-500/30">
              6-Algorithm Pathfinding Benchmark
            </span>
            {report && (
              <span className="text-xs text-slate-400 font-mono">
                |V| = {report.graphVertexCount} · |E| = {report.graphEdgeCount}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
            Algorithm Arena – Compare How PathWise Finds Your Route
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Run any individual algorithm or benchmark Dijkstra, A*, Bellman-Ford, Greedy BFS, BFS, and DFS side-by-side on Bengaluru corridors.
          </p>
        </div>

        {onApplyToPlanner && report && !isSameLocation && (
          <button
            type="button"
            onClick={() =>
              onApplyToPlanner({
                source,
                destination,
                algorithm: report.winnerId,
                travelMode,
              })
            }
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold self-start lg:self-auto"
          >
            Apply {ALGORITHM_CATALOG[report.winnerId].shortName} on Map
          </button>
        )}
      </div>

      {/* Controls Bar */}
      <div className="glass-panel rounded-2xl p-5 border border-cyan-500/20 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">Origin</label>
            <select
              value={sourceId}
              onChange={e => setSourceId(e.target.value)}
              className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
            >
              {selectablePlaces.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">
              Destination
            </label>
            <select
              value={destId}
              onChange={e => setDestId(e.target.value)}
              className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
            >
              {selectablePlaces.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">
              Travel Mode
            </label>
            <select
              value={travelMode}
              onChange={e => {
                const mode = e.target.value as TravelMode;
                setTravelMode(mode);
                if (mode === 'walking') setProfile('walking');
                else if (mode === 'cycling') setProfile('cycling');
                else if (mode === 'transit') setProfile('transit');
                else setProfile('balanced');
              }}
              className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="driving">Driving (Traffic & Tolls)</option>
              <option value="walking">Walking (4.5 km/h)</option>
              <option value="cycling">Cycling (15 km/h)</option>
              <option value="transit">Public Transport (Simulated Metro/BMTC)</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">
              Preference Profile
            </label>
            <select
              value={profile}
              onChange={e => setProfile(e.target.value as PreferenceProfile)}
              className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="balanced">Balanced</option>
              <option value="fastest">Fastest</option>
              <option value="shortest">Shortest Distance</option>
              <option value="less_traffic">Less Traffic</option>
              <option value="avoid_tolls">Avoid Tolls</option>
              <option value="fewer_turns">Fewer Turns</option>
              <option value="walking">Pedestrian Priority</option>
              <option value="cycling">Cycle Friendly</option>
              <option value="transit">Transit Priority</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-white/10">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <select
              value={selectedAlgo}
              onChange={e => setSelectedAlgo(e.target.value as RoutingAlgorithmId)}
              className="bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-white font-semibold focus:outline-none focus:border-cyan-400"
            >
              {ALL_ALGO_IDS.map(id => (
                <option key={id} value={id}>
                  {ALGORITHM_CATALOG[id].name}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={isSameLocation}
              onClick={() => {
                setHighlightedMode('single');
                setRunCounter(c => c + 1);
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-cyan-200 font-semibold flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Run Selected Algorithm</span>
            </button>

            <button
              type="button"
              disabled={isSameLocation}
              onClick={() => {
                setHighlightedMode('all');
                setRunCounter(c => c + 1);
              }}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold flex items-center gap-1.5 shadow-md shadow-cyan-500/20 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Compare All 6 Algorithms</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Objective:</span>
            <select
              value={objective}
              onChange={e =>
                setObjective(e.target.value as AlgorithmComparisonReport['selectedObjective'])
              }
              className="bg-slate-900 border border-cyan-500/30 rounded-xl px-3 py-2 text-cyan-200 font-semibold focus:outline-none"
            >
              {OBJECTIVE_OPTIONS.map(o => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {isSameLocation || !report ? (
        <div className="p-6 rounded-2xl bg-red-950/45 border border-red-500/40 text-sm text-red-200 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          <span>{SAME_LOCATION_ERROR}</span>
        </div>
      ) : (
        <>
          {/* Which Algorithm Performed Best? */}
          <div className="p-4 rounded-2xl bg-emerald-950/35 border border-emerald-400/35 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                <Trophy className="w-4 h-4 text-emerald-400" />
                <span>Which Algorithm Performed Best? — {report.winnerName}</span>
              </div>
              <span className="text-[11px] font-mono text-emerald-300/90 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30">
                Objective: {OBJECTIVE_OPTIONS.find(o => o.id === objective)?.label}
              </span>
            </div>
            <p className="text-xs text-slate-200">{report.verdictSummary}</p>
            <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-5">
              {report.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>

          {/* 6 Algorithm Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {report.allBenchmarks.map((b: AlgorithmBenchmark) => {
          const isWinner = b.algorithmId === report.winnerId;
          const isSingleSelected =
            highlightedMode === 'single' && b.algorithmId === selectedAlgo;
          return (
            <div
              key={b.algorithmId}
              className={`rounded-2xl p-4 border flex flex-col justify-between gap-3 transition-all ${
                isSingleSelected
                  ? 'bg-blue-950/60 border-cyan-400 ring-1 ring-cyan-400/40'
                  : isWinner
                  ? 'bg-emerald-950/25 border-emerald-400/60'
                  : 'glass-panel border-white/10'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-white">{b.shortName}</span>
                  {isWinner ? (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      Best Match
                    </span>
                  ) : b.objectiveType === 'unweighted' ? (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                      Unweighted
                    </span>
                  ) : !b.optimalGuarantee ? (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30">
                      Non-Optimal
                    </span>
                  ) : null}
                </div>

                <div className="text-[11px] text-cyan-300 font-mono">{b.timeComplexity}</div>
                <div className="text-[11px] text-slate-400">{b.mainApproach}</div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-950/60 rounded-xl p-2.5 border border-white/5 font-mono tabular-nums">
                <div>
                  <span className="text-[10px] text-slate-500 font-sans block">Visited</span>
                  <span className="text-white font-bold">{b.nodesVisited}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-sans block">Segments</span>
                  <span className="text-cyan-300 font-bold">{b.edgeHops}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-sans block">Runtime</span>
                  <span className="text-emerald-300 font-bold">{b.executionTimeMs}ms</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-sans block">
                    {b.objectiveType === 'unweighted' ? 'Path Cost*' : 'Cost'}
                  </span>
                  <span className="text-white font-bold">
                    {b.found ? b.totalCost : '∞'}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 leading-snug">{b.summaryNote}</p>
            </div>
          );
        })}
      </div>

      {/* Comparison Table + Info Tooltips */}
      <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            <span>Comprehensive 6-Algorithm Comparison Table</span>
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            {METRIC_TOOLTIPS.map(tip => (
              <button
                key={tip.term}
                type="button"
                onClick={() =>
                  setActiveTooltip(prev => (prev === tip.term ? null : tip.term))
                }
                className={`px-2 py-1 rounded-lg text-[10px] font-medium border flex items-center gap-1 transition-colors ${
                  activeTooltip === tip.term
                    ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                    : 'bg-slate-900/70 border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <Info className="w-3 h-3" />
                <span>{tip.term}</span>
              </button>
            ))}
          </div>
        </div>

        {activeTooltip && (
          <div className="p-3 rounded-xl bg-blue-950/40 border border-cyan-400/30 text-xs text-slate-200 flex items-start gap-2">
            <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-cyan-300">{activeTooltip}: </span>
              {METRIC_TOOLTIPS.find(t => t.term === activeTooltip)?.explanation}
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-[11px] text-slate-400 uppercase font-mono">
                <th className="py-2.5 pr-3">Algorithm</th>
                <th className="py-2.5 pr-3">Main Approach</th>
                <th className="py-2.5 pr-3">Optimality</th>
                <th className="py-2.5 pr-3">Time Complexity</th>
                <th className="py-2.5 pr-3">Nodes Visited</th>
                <th className="py-2.5 pr-3">Edges Explored</th>
                <th className="py-2.5 pr-3">Segments</th>
                <th className="py-2.5 pr-3">Runtime</th>
                <th className="py-2.5">Route Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {report.allBenchmarks.map(b => (
                <tr
                  key={b.algorithmId}
                  className={
                    b.algorithmId === report.winnerId ? 'bg-emerald-500/5' : 'hover:bg-white/[0.02]'
                  }
                >
                  <td className="py-2.5 pr-3 font-bold text-white whitespace-nowrap">
                    {b.name}
                  </td>
                  <td className="py-2.5 pr-3 text-slate-300">{b.mainApproach}</td>
                  <td className="py-2.5 pr-3 text-slate-300">{b.optimalityLabel}</td>
                  <td className="py-2.5 pr-3 font-mono text-cyan-300 whitespace-nowrap">
                    {b.timeComplexity}
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-white">
                    {b.nodesVisited}
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-300">
                    {b.edgesExplored}
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-cyan-200">
                    {b.edgeHops}
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-emerald-300">
                    {b.executionTimeMs} ms
                  </td>
                  <td className="py-2.5 font-mono tabular-nums font-semibold text-white">
                    {b.found ? b.totalCost : 'No path'}
                    {b.objectiveType === 'unweighted' && b.found ? ' (unweighted*)' : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-[11px] text-slate-400">
          *Note: BFS (minimum edges) and DFS (stack reachability) are unweighted traversals and do not minimize weighted travel cost; their path weighted costs are computed afterward strictly for reference.
        </p>
      </div>

      {/* Chart Switcher: Nodes Explored vs Execution Time */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-cyan-400" />
              <span>Performance Chart</span>
            </h2>
            <div className="flex items-center p-1 bg-slate-900 rounded-xl border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setChartMetric('nodesVisited')}
                className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                  chartMetric === 'nodesVisited'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Nodes Explored
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('executionTimeMs')}
                className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                  chartMetric === 'executionTimeMs'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Execution Time (ms)
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {report.allBenchmarks.map(b => {
              const val = b[chartMetric];
              const pct = Math.max(4, Math.round((val / maxChartVal) * 100));
              return (
                <div key={b.algorithmId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200">{b.name}</span>
                    <span className="font-mono text-cyan-300 tabular-nums">
                      {chartMetric === 'executionTimeMs' ? `${val} ms` : `${val} nodes`}
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-900 rounded-full overflow-hidden border border-white/5">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        b.algorithmId === report.winnerId
                          ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                          : 'bg-gradient-to-r from-blue-600 to-cyan-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed pt-2 border-t border-white/5">
            Benchmark disclaimer: Millisecond timings are averaged across repeated browser executions on a {report.graphVertexCount}-node Bengaluru road network and fluctuate with JS engine JIT warmup, tab load, and hardware. Evaluate asymptotic complexity and nodes explored alongside runtime.
          </p>
        </div>

        {/* Bellman-Ford Negative Weights & Cycle Detection Demo */}
        <div className="glass-panel rounded-2xl p-5 border border-amber-500/25 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-amber-400" />
                <span>Bellman-Ford Negative Weights & Cycle Detection Demo</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Isolated academic graph demonstrating why Bellman-Ford handles negative edge weights safely
              </p>
            </div>

            <div className="flex items-center p-1 bg-slate-900 rounded-xl border border-white/10 text-xs shrink-0">
              <button
                type="button"
                onClick={() => setNegDemoWithCycle(false)}
                className={`px-2.5 py-1 rounded-lg font-semibold ${
                  !negDemoWithCycle ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Negative Edge (No Cycle)
              </button>
              <button
                type="button"
                onClick={() => setNegDemoWithCycle(true)}
                className={`px-2.5 py-1 rounded-lg font-semibold ${
                  negDemoWithCycle ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Negative Cycle
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] font-mono">
            {negEdges.map((edge, idx) => (
              <div
                key={idx}
                className={`p-2 rounded-lg border ${
                  edge.weight < 0
                    ? 'bg-amber-950/40 border-amber-400/40 text-amber-200'
                    : 'bg-slate-900/60 border-white/5 text-slate-300'
                }`}
              >
                {edge.name}
              </div>
            ))}
          </div>

          {negDemo.result.hasNegativeCycle ? (
            <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-500/40 text-xs text-red-200 space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-red-300">
                <AlertTriangle className="w-4 h-4" />
                <span>Negative-Weight Cycle Detected on |V|-th Verification Pass</span>
              </div>
              <p>
                Cycle vertices involved:{' '}
                <span className="font-mono text-white">
                  {negDemo.result.negativeCycleNodes
                    .map(id => negDemo.graph.getNode(id)?.name || id)
                    .join(' ↔ ')}
                </span>
                . Shortest-path cost diverges toward −∞, so Bellman-Ford aborts safely.
              </p>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/35 text-xs text-emerald-200 space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                <span>Converged Safely with Negative Edge Weight (−3 Rebate Link)</span>
              </div>
              <p>
                Optimal path:{' '}
                <span className="font-mono text-white">
                  {negDemo.result.pathNodeIds
                    .map(id => negDemo.graph.getNode(id)?.name || id)
                    .join(' → ')}
                </span>{' '}
                (Net cost: <span className="font-mono font-bold">{negDemo.result.totalCost}</span>,{' '}
                {negDemo.result.metrics.passesExecuted} passes). Dijkstra cannot run reliably here because greedy popping locks nodes before negative edges relax them.
              </p>
            </div>
          )}
        </div>
      </div>
        </>
      )}
    </div>
  );
};
