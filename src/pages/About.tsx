import React from 'react';
import {
  BookOpen,
  GitBranch,
  Layers,
  Sparkles,
  Zap,
} from 'lucide-react';

export const About: React.FC = () => {
  return (
    <div className="w-full h-full p-6 pl-20 overflow-y-auto bg-[#07111F] text-slate-100 flex flex-col gap-6">
      {/* Header */}
      <div className="pb-4 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/20 text-cyan-300 border border-blue-500/30">
            Academic Project & System Architecture
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
          PathWise — Public Preference-Based Navigation System
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Bengaluru multi-criteria urban mobility platform powered by 6 Graph Algorithms & 7 Core Data Structures.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-5 flex flex-col gap-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-cyan-400" />
            <span>Problem Statement</span>
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Conventional commercial navigation engines predominantly prioritize standard shortest-time or rigid route metrics. However, in dense urban corridors like Bengaluru, travelers have diverse subjective constraints: avoiding tollways, minimizing stressful turns, walking through Cubbon Park, cycling safe corridors, or riding simulated Namma Metro & BMTC lines.
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5 flex flex-col gap-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-400" />
            <span>Project Objective</span>
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            To architect and implement an interactive full-stack navigation platform combining spatial map visualization with 6 real graph pathfinding algorithms implemented from scratch in TypeScript. The system optimizes normalized preference weight vectors (w_D, w_T, w_R, w_P), compares algorithm efficiency, and lets registered users maintain private Favourite Places.
          </p>
        </div>
      </div>

      {/* Mathematical Cost Model Card */}
      <div className="glass-panel rounded-2xl p-5 flex flex-col gap-4">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Zap className="w-4 h-4 text-cyan-400" />
          <span>Multi-Criteria Cost Optimization Formulation</span>
        </h2>

        <div className="p-4 rounded-xl bg-slate-950/80 border border-cyan-500/20 font-mono text-xs text-cyan-300 space-y-2">
          <div className="text-slate-400 font-sans text-xs">Edge Cost Formula:</div>
          <div className="text-sm font-bold tracking-wide">
            Cost(e) = w<sub>D</sub> × Distance<sub>norm</sub>(e) + w<sub>T</sub> × TravelTime<sub>norm</sub>(e) + w<sub>R</sub> × TurnPenalty(e) + w<sub>P</sub> × PreferencePenalty(e)
          </div>
          <div className="text-[11px] text-slate-400 font-sans leading-relaxed pt-1">
            Where weights normalize cleanly so <span className="font-mono text-cyan-200">w<sub>D</sub> + w<sub>T</sub> + w<sub>R</sub> + w<sub>P</sub> = 1.0</span>. Normalization keeps distance, duration, turn friction, and toll/park/traffic penalties in commensurate non-negative units, preserving A* heuristic admissibility and Dijkstra optimality.
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-900/50 border border-white/5">
            <div className="font-semibold text-cyan-300">w<sub>D</sub>: Distance</div>
            <div className="text-[11px] text-slate-400 mt-1">Normalizes spatial length (km) using Haversine great-circle geodesics.</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/50 border border-white/5">
            <div className="font-semibold text-blue-300">w<sub>T</sub>: Travel Time</div>
            <div className="text-[11px] text-slate-400 mt-1">Calibrated by travel mode speed, traffic multipliers, and transit wait times.</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/50 border border-white/5">
            <div className="font-semibold text-indigo-300">w<sub>R</sub>: Turn Penalty</div>
            <div className="text-[11px] text-slate-400 mt-1">Penalizes complex intersection turns derived from bearing azimuth shifts.</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/50 border border-white/5">
            <div className="font-semibold text-emerald-300">w<sub>P</sub>: Preference</div>
            <div className="text-[11px] text-slate-400 mt-1">Encodes toll avoidance, highway avoidance, scenic parks, bike lanes, and traffic.</div>
          </div>
        </div>
      </div>

      {/* Data Structures & Algorithms Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-5 flex flex-col gap-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-400" />
            <span>Data Structures Powering PathWise (7 Core Structures)</span>
          </h2>
          <ul className="space-y-2 text-xs text-slate-300">
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">1. Graph</span>
              <span className="text-[11px] text-slate-400">Encapsulates vertices, directed/undirected road & simulated transit corridors, and mode filtering.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">2. Adjacency List</span>
              <span className="text-[11px] text-slate-400">O(V + E) neighbor storage per vertex for fast outgoing edge traversal.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">3. Binary Min-Heap</span>
              <span className="text-[11px] text-slate-400">O(log V) insert, extractMin, and decreaseKey via index tracking for Dijkstra, A*, and Greedy BFS.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">4. FIFO Queue</span>
              <span className="text-[11px] text-slate-400">O(1) amortized enqueue/dequeue structure powering level-order unweighted BFS.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">5. LIFO Stack</span>
              <span className="text-[11px] text-slate-400">O(1) push/pop stack structure driving iterative Depth-First Search (DFS) branch exploration.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">6. Hash Map</span>
              <span className="text-[11px] text-slate-400">Constant-time lookup for tentative costs, visited state, node metadata, and heap indices.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">7. Parent Mapping</span>
              <span className="text-[11px] text-slate-400">Stores predecessor back-pointers for linear-time path reconstruction and turn-by-turn steps.</span>
            </li>
          </ul>
        </div>

        <div className="glass-panel rounded-2xl p-5 flex flex-col gap-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-cyan-400" />
            <span>6 Pathfinding Algorithms Implemented</span>
          </h2>
          <ul className="space-y-2 text-xs text-slate-300">
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">1. Dijkstra's Algorithm — O((V + E) log V)</span>
              <span className="text-[11px] text-slate-400">Guaranteed optimal lowest-cost path for non-negative weighted graphs via Binary Min-Heap.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">2. A* Search — Depends on heuristic</span>
              <span className="text-[11px] text-slate-400">Minimizes f(n) = g(n) + h(n) with an admissible compatible heuristic, cutting explored nodes while preserving optimality.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">3. Bellman-Ford — O(V · E)</span>
              <span className="text-[11px] text-slate-400">Dynamic programming edge relaxation across |V|-1 passes plus a |V|-th pass for negative-weight cycle detection.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">4. Greedy Best-First Search — O((V + E) log V)</span>
              <span className="text-[11px] text-slate-400">Pure heuristic search ordered by h(n) alone; fast target-oriented traversal without optimality guarantee.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">5. Breadth-First Search (BFS) — O(V + E)</span>
              <span className="text-[11px] text-slate-400">FIFO Queue level-by-level traversal finding the minimum number of graph edges/road segments in an unweighted graph.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">6. Depth-First Search (DFS) — O(V + E)</span>
              <span className="text-[11px] text-slate-400">LIFO Stack deep branch exploration for unweighted graph reachability and traversal contrast against BFS and weighted optimizers.</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
