import React from 'react';
import {
  BookOpen,
  Code2,
  Cpu,
  GitBranch,
  Layers,
  MapPin,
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
          Real-world 3D urban mobility platform powered by custom Graph Algorithms & Multi-Criteria Optimization.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Problem Statement Card */}
        <div className="glass-panel rounded-2xl p-5 flex flex-col gap-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-cyan-400" />
            <span>Problem Statement</span>
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Conventional commercial navigation engines predominantly prioritize standard shortest-time or rigid route metrics. However, in dense urban corridors like Bengaluru, travelers have diverse subjective constraints: avoiding aggressive elevated tollways, minimizing frequent high-stress turns, prioritizing green shaded pedestrian avenues through Cubbon Park, or favoring bicycle-friendly paths.
          </p>
        </div>

        {/* Objective Card */}
        <div className="glass-panel rounded-2xl p-5 flex flex-col gap-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-400" />
            <span>Project Objective</span>
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            To architect and implement an interactive, full-stack navigation platform combining authentic 3D spatial vector maps with manually implemented graph algorithms in TypeScript. The system dynamically computes multi-criteria Pareto-optimal routes customized to user weight vectors ($w_D, w_T, w_R, w_P$) and generates genuine topological alternatives without relying on proprietary third-party routing APIs.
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
            Where weights satisfy <span className="font-mono text-cyan-200">w<sub>D</sub> + w<sub>T</sub> + w<sub>R</sub> + w<sub>P</sub> = 1.0</span>. Normalization guarantees that distance (km), duration (min), turn angles, and toll fees map into commensurate non-negative domains, preserving monotonic shortest-path guarantees.
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-900/50 border border-white/5">
            <div className="font-semibold text-cyan-300">w<sub>D</sub>: Distance</div>
            <div className="text-[11px] text-slate-400 mt-1">Normalizes spatial length (km) using Haversine great-circle geodesics.</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/50 border border-white/5">
            <div className="font-semibold text-blue-300">w<sub>T</sub>: Travel Time</div>
            <div className="text-[11px] text-slate-400 mt-1">Calibrated against realistic urban Bengaluru arterial and expressway speeds.</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/50 border border-white/5">
            <div className="font-semibold text-indigo-300">w<sub>R</sub>: Turn Penalty</div>
            <div className="text-[11px] text-slate-400 mt-1">Penalizes intersection turns derived from bearing azimuth shifts.</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/50 border border-white/5">
            <div className="font-semibold text-emerald-300">w<sub>P</sub>: Preference</div>
            <div className="text-[11px] text-slate-400 mt-1">Encodes tolls avoidance, park suitability, and pedestrian safety.</div>
          </div>
        </div>
      </div>

      {/* Data Structures & Algorithms Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Data Structures */}
        <div className="glass-panel rounded-2xl p-5 flex flex-col gap-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-400" />
            <span>Data Structures Implemented</span>
          </h2>
          <ul className="space-y-2 text-xs text-slate-300">
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">Adjacency List Graph</span>
              <span className="text-[11px] text-slate-400">Stores road vertices and directed weighted edges with full geographical and topological attributes.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">Custom Min Binary Heap</span>
              <span className="text-[11px] text-slate-400">Provides O(log N) insert, O(log N) extractMin, and O(log N) decreaseKey via a hash-based position map.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">Parent Pointers Map</span>
              <span className="text-[11px] text-slate-400">Tracks predecessor back-pointers for linear-time optimal path reconstruction.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">Spatial Hash & Haversine Distance</span>
              <span className="text-[11px] text-slate-400">Computes nearest road vertex snapping for arbitrary user GPS coordinates in Bengaluru.</span>
            </li>
          </ul>
        </div>

        {/* Algorithms */}
        <div className="glass-panel rounded-2xl p-5 flex flex-col gap-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-cyan-400" />
            <span>Algorithms Implemented</span>
          </h2>
          <ul className="space-y-2 text-xs text-slate-300">
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">A* Search with Haversine Heuristic</span>
              <span className="text-[11px] text-slate-400">Uses an admissible straight-line distance heuristic to prune search space towards target destination.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">Dijkstra's Algorithm</span>
              <span className="text-[11px] text-slate-400">Guarantees global minimal cost path using priority queue edge relaxation.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">Penalty-Based Alternative Route Generation</span>
              <span className="text-[11px] text-slate-400">Penalizes primary corridor edges to discover structurally diverse secondary alternatives.</span>
            </li>
            <li className="p-2.5 rounded-lg bg-slate-900/40 border border-white/5">
              <span className="font-bold text-white block">Bearing-Based Turn Classification</span>
              <span className="text-[11px] text-slate-400">Calculates forward azimuth changes to emit turn-by-turn guidance and quantify junction complexity.</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
