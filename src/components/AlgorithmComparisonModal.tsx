import React from 'react';
import {
  X,
  Trophy,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Zap,
  ExternalLink,
} from 'lucide-react';
import {
  ALGORITHM_CATALOG,
  AlgorithmComparisonReport,
  Place,
  RoutingAlgorithmId,
} from '../utils/types.ts';

interface AlgorithmComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  source: Place | null;
  destination: Place | null;
  algoA: RoutingAlgorithmId;
  algoB: RoutingAlgorithmId;
  onChangeAlgoA: (id: RoutingAlgorithmId) => void;
  onChangeAlgoB: (id: RoutingAlgorithmId) => void;
  selectedObjective: AlgorithmComparisonReport['selectedObjective'];
  onChangeObjective: (obj: AlgorithmComparisonReport['selectedObjective']) => void;
  report: AlgorithmComparisonReport | null;
  onApplyWinner: (id: RoutingAlgorithmId) => void;
  onOpenArena?: () => void;
}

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
  { id: 'weighted_cost', label: 'Balanced / Optimal Weighted Route Cost' },
  { id: 'heuristic_guided', label: 'Heuristic-Guided Efficiency (Fewer Nodes)' },
  { id: 'shortest_distance', label: 'Shortest Physical Distance' },
  { id: 'unweighted_min_edges', label: 'Unweighted Minimum Road Segments (Edge Count)' },
  { id: 'greedy_exploration', label: 'Fast Greedy Discovery' },
  { id: 'negative_weights', label: 'Negative Edge Weights / Cycle Safety' },
];

export const AlgorithmComparisonModal: React.FC<AlgorithmComparisonModalProps> = ({
  isOpen,
  onClose,
  source,
  destination,
  algoA,
  algoB,
  onChangeAlgoA,
  onChangeAlgoB,
  selectedObjective,
  onChangeObjective,
  report,
  onApplyWinner,
  onOpenArena,
}) => {
  if (!isOpen) return null;

  const maxNodes = report
    ? Math.max(1, report.algoA.nodesVisited, report.algoB.nodesVisited)
    : 1;
  const maxEdges = report
    ? Math.max(1, report.algoA.edgesExplored, report.algoB.edgesExplored)
    : 1;
  const maxTime = report
    ? Math.max(0.01, report.algoA.executionTimeMs, report.algoB.executionTimeMs)
    : 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4">
      <div className="glass-panel w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-cyan-500/30 shadow-2xl p-6 text-slate-100 space-y-5">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
              <BarChart3 className="w-4 h-4" />
              <span>6-Algorithm Complexity & Runtime Analyzer</span>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight mt-1">
              Compare Routing Algorithms
            </h2>
            {source && destination && (
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                <span className="text-slate-200 font-medium">{source.name}</span>
                <ArrowRight className="w-3 h-3 text-cyan-400" />
                <span className="text-slate-200 font-medium">{destination.name}</span>
                {report && (
                  <span className="font-mono text-[10px] text-slate-500 ml-2">
                    (|V|={report.graphVertexCount}, |E|={report.graphEdgeCount})
                  </span>
                )}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onOpenArena && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenArena();
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-600/25 hover:bg-blue-600/40 border border-cyan-400/40 text-xs font-semibold text-cyan-200 flex items-center gap-1.5"
              >
                <span>Open Algorithm Arena</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-900/70 hover:bg-slate-800 border border-white/10 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Objective Selector */}
        <div className="p-3 rounded-xl bg-slate-900/60 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-300">Evaluation Objective:</span>
          <select
            value={selectedObjective}
            onChange={e =>
              onChangeObjective(
                e.target.value as AlgorithmComparisonReport['selectedObjective']
              )
            }
            className="bg-slate-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs font-semibold text-cyan-300 focus:outline-none focus:border-cyan-400"
          >
            {OBJECTIVE_OPTIONS.map(opt => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-cyan-500/30">
            <label className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 block mb-1.5">
              Algorithm A
            </label>
            <select
              value={algoA}
              onChange={e => onChangeAlgoA(e.target.value as RoutingAlgorithmId)}
              className="w-full bg-slate-950 border border-white/15 rounded-lg px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-cyan-400"
            >
              {ALL_ALGO_IDS.map(id => (
                <option key={id} value={id}>
                  {ALGORITHM_CATALOG[id].name} — {ALGORITHM_CATALOG[id].timeComplexity}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
              {ALGORITHM_CATALOG[algoA].summary}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-blue-500/30">
            <label className="text-[11px] font-mono uppercase tracking-wider text-blue-400 block mb-1.5">
              Algorithm B
            </label>
            <select
              value={algoB}
              onChange={e => onChangeAlgoB(e.target.value as RoutingAlgorithmId)}
              className="w-full bg-slate-950 border border-white/15 rounded-lg px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-blue-400"
            >
              {ALL_ALGO_IDS.map(id => (
                <option key={id} value={id}>
                  {ALGORITHM_CATALOG[id].name} — {ALGORITHM_CATALOG[id].timeComplexity}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
              {ALGORITHM_CATALOG[algoB].summary}
            </p>
          </div>
        </div>

        {!report ? (
          <div className="p-6 rounded-xl bg-slate-900/50 border border-white/10 text-center text-xs text-slate-400">
            Select both a Start Location and Destination on the map to benchmark algorithms.
          </div>
        ) : (
          <>
            <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950/60 via-cyan-950/40 to-blue-950/50 border border-emerald-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                  <Trophy className="w-4 h-4" />
                  <span>Best Algorithm for Objective: {report.winnerName}</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{report.verdictSummary}</p>
                <ul className="space-y-1 pt-1">
                  {report.reasons.map((reason, idx) => (
                    <li key={idx} className="text-[11px] text-slate-300 flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  onApplyWinner(report.winnerId);
                  onClose();
                }}
                className="shrink-0 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors flex items-center gap-1.5 shadow-lg shadow-emerald-500/20"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Use {ALGORITHM_CATALOG[report.winnerId].shortName}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { label: 'Algorithm A', data: report.algoA, accent: 'cyan' },
                { label: 'Algorithm B', data: report.algoB, accent: 'blue' },
              ].map(({ label, data, accent }) => {
                const isWinner = data.algorithmId === report.winnerId;
                return (
                  <div
                    key={label}
                    className={`p-4 rounded-xl border ${
                      isWinner
                        ? 'bg-slate-900/80 border-emerald-400/50'
                        : 'bg-slate-900/50 border-white/10'
                    } space-y-3`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono uppercase text-slate-400">
                          {label} · {data.mainApproach}
                        </span>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <span>{data.name}</span>
                          {isWinner && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              WINNER
                            </span>
                          )}
                        </h3>
                      </div>
                      {data.optimalGuarantee ? (
                        <span className="text-[10px] font-mono text-emerald-300 flex items-center gap-1 shrink-0">
                          <CheckCircle2 className="w-3 h-3" /> {data.optimalityLabel}
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-amber-300 flex items-center gap-1 shrink-0">
                          <AlertTriangle className="w-3 h-3" /> {data.optimalityLabel}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-950/60 p-2.5 rounded-lg border border-white/5">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Time Complexity</span>
                        <span className="font-mono font-semibold text-cyan-300">
                          {data.timeComplexity}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Space Complexity</span>
                        <span className="font-mono font-semibold text-slate-200">
                          {data.spaceComplexity}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-400">Nodes Visited</span>
                          <span className="font-mono font-bold text-white tabular-nums">
                            {data.nodesVisited} vertices
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              accent === 'cyan' ? 'bg-cyan-400' : 'bg-blue-500'
                            }`}
                            style={{
                              width: `${Math.max(8, (data.nodesVisited / maxNodes) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-400">Edges Explored</span>
                          <span className="font-mono font-bold text-white tabular-nums">
                            {data.edgesExplored} edges
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              accent === 'cyan' ? 'bg-cyan-500/80' : 'bg-blue-400/80'
                            }`}
                            style={{
                              width: `${Math.max(8, (data.edgesExplored / maxEdges) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-400">Measured Execution Time</span>
                          <span className="font-mono font-bold text-emerald-400 tabular-nums">
                            {data.executionTimeMs} ms
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-400"
                            style={{
                              width: `${Math.max(6, (data.executionTimeMs / maxTime) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span>Segments: {data.edgeHops}</span>
                      <span>Cost: {data.found ? data.totalCost : 'N/A'}</span>
                      <span>{data.distanceKm} km</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-slate-900/50 border border-white/10 overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-950/60 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                  <Cpu className="w-4 h-4 text-cyan-400" />
                  <span>All 6 Algorithms — Live Bengaluru Graph Benchmark</span>
                </div>
                <span className="text-[10px] font-mono text-slate-400">
                  Click any row to assign to B
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[10px] font-mono uppercase text-slate-400 bg-slate-950/40 border-b border-white/5">
                    <tr>
                      <th className="py-2.5 px-3">Algorithm</th>
                      <th className="py-2.5 px-3">Main Approach</th>
                      <th className="py-2.5 px-3">Optimality</th>
                      <th className="py-2.5 px-3">Time Complexity</th>
                      <th className="py-2.5 px-3 text-right">Visited</th>
                      <th className="py-2.5 px-3 text-right">Edges</th>
                      <th className="py-2.5 px-3 text-right">Hops</th>
                      <th className="py-2.5 px-3 text-right">Runtime</th>
                      <th className="py-2.5 px-3 text-right">Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {report.allBenchmarks.map(row => {
                      const isA = row.algorithmId === algoA;
                      const isB = row.algorithmId === algoB;
                      return (
                        <tr
                          key={row.algorithmId}
                          onClick={() => {
                            if (!isA) onChangeAlgoB(row.algorithmId);
                          }}
                          className={`cursor-pointer transition-colors ${
                            isA || isB
                              ? 'bg-blue-950/40 hover:bg-blue-950/60'
                              : 'hover:bg-white/5'
                          }`}
                        >
                          <td className="py-2.5 px-3 font-semibold text-white">
                            <div className="flex items-center gap-1.5">
                              <span>{row.shortName}</span>
                              {isA && (
                                <span className="text-[9px] font-mono px-1 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                                  A
                                </span>
                              )}
                              {isB && (
                                <span className="text-[9px] font-mono px-1 rounded bg-blue-500/20 text-blue-300 border border-blue-500/40">
                                  B
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-slate-300 text-[11px]">
                            {row.mainApproach}
                          </td>
                          <td className="py-2.5 px-3 text-[11px]">
                            <span
                              className={
                                row.optimalGuarantee ? 'text-emerald-300' : 'text-amber-300'
                              }
                            >
                              {row.optimalityLabel}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-cyan-300 text-[11px]">
                            {row.timeComplexity}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {row.nodesVisited}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {row.edgesExplored}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {row.edgeHops}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-emerald-400 tabular-nums">
                            {row.executionTimeMs} ms
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {row.found ? row.totalCost : '∞'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
