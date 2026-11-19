import React from 'react';
import {
  SlidersHorizontal,
  Split,
  Activity,
  Clock,
  Footprints,
  Network,
} from 'lucide-react';

const FEATURES = [
  {
    title: 'Preference-Based Routing',
    points: [
      'Let users tune distance, travel time, turn complexity, and route preference weights.',
      'Generate alternative route recommendations aligned with personal priorities.',
    ],
    icon: SlidersHorizontal,
    accent: 'text-[#2563EB] bg-blue-50 border-blue-100',
  },
  {
    title: 'Multiple Route Alternatives',
    points: [
      'Display distinct topological paths between your source and destination.',
      'Inspect corridor-by-corridor trade-offs before choosing your path.',
    ],
    icon: Split,
    accent: 'text-[#2563EB] bg-blue-50 border-blue-100',
  },
  {
    title: 'Traffic-Aware Navigation',
    points: [
      'Integrates TomTom live traffic flow, incidents, and route telemetry when configured.',
      'Clearly distinguishes live API traffic data from local IST corridor estimates.',
    ],
    icon: Activity,
    accent: 'text-emerald-600 bg-emerald-50 border-emerald-100',
  },
  {
    title: 'Distance & Time Comparison',
    points: [
      'Compare estimated distance, duration, traffic delay, and toll status per corridor.',
      'Clear cost breakdown across every candidate path.',
    ],
    icon: Clock,
    accent: 'text-[#2563EB] bg-blue-50 border-blue-100',
  },
  {
    title: 'Mobility-Friendly Navigation',
    points: [
      'Supports driving, cycling, walking, and transit travel modes.',
      'Weights pedestrian walkways, shaded parks, and bicycle-suitable corridors.',
    ],
    icon: Footprints,
    accent: 'text-emerald-600 bg-emerald-50 border-emerald-100',
  },
  {
    title: 'Smart Pathfinding Algorithms',
    points: [
      "Powered by graph-based pathfinding including Dijkstra's Algorithm, Bellman-Ford, and Greedy Best-First Search.",
      'Includes an interactive visualizer and algorithm runtime comparator.',
    ],
    icon: Network,
    accent: 'text-[#2563EB] bg-blue-50 border-blue-100',
  },
];

export const FeaturesSection: React.FC = () => {
  return (
    <section id="features" className="py-20 lg:py-24 bg-[#F8FAFC] text-slate-900 border-y border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold text-[#2563EB] tracking-wide">Core Capabilities</p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 text-balance">
            Built for Flexible, Transparent Urban Routing.
          </h2>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            Every feature in PathWise connects multi-criteria user preferences directly to our
            Bengaluru road graph and pathfinding engine.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map(feature => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-2xl bg-white border border-slate-200 p-7 transition-all duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg hover:shadow-slate-900/5 flex flex-col"
              >
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center ${feature.accent}`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <h3 className="mt-5 text-lg font-bold text-slate-900 tracking-tight">
                  {feature.title}
                </h3>

                <ul className="mt-3 space-y-2 text-sm text-slate-600 leading-relaxed">
                  {feature.points.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
