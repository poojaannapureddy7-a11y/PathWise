import React from 'react';
import { Check, Minus } from 'lucide-react';

const COMPARISON_ROWS = [
  {
    dimension: 'Routing Objective',
    conventional: 'Single primary routing objective',
    pathwise: 'User-selected routing preferences',
  },
  {
    dimension: 'Route Suggestions',
    conventional: 'Standard route recommendations',
    pathwise: 'Personalized route alternatives',
  },
  {
    dimension: 'Travel Experience',
    conventional: 'General navigation experience',
    pathwise: 'Preference-focused experience',
  },
  {
    dimension: 'Priority Control',
    conventional: 'Limited user control over priorities',
    pathwise: 'Greater control over route selection',
  },
];

export const ComparisonSection: React.FC = () => {
  return (
    <section className="py-20 lg:py-24 bg-[#F8FAFC] text-slate-900 border-y border-slate-200/80">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#2563EB] tracking-wide">
            Why Choose PathWise?
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 text-balance">
            Designed Around Traveler Priorities, Not One-Size-Fits-All Paths.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
            A side-by-side look at how PathWise's preference-weighted architecture differs from a
            conventional single-metric routing approach.
          </p>
        </div>

        <div className="mt-10 rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 bg-[#07111F] text-white px-6 py-4 text-sm font-bold">
            <div className="md:col-span-4 text-slate-300 font-semibold">Approach Dimension</div>
            <div className="md:col-span-4 mt-1 md:mt-0 text-slate-300">Conventional Navigation</div>
            <div className="md:col-span-4 mt-1 md:mt-0 text-emerald-400">PathWise Approach</div>
          </div>

          <div className="divide-y divide-slate-200">
            {COMPARISON_ROWS.map(row => (
              <div
                key={row.dimension}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 px-6 py-5 items-center hover:bg-slate-50/70 transition-colors"
              >
                <div className="md:col-span-4 text-sm font-bold text-slate-900">
                  {row.dimension}
                </div>
                <div className="md:col-span-4 flex items-start gap-2.5 text-sm text-slate-600">
                  <Minus className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{row.conventional}</span>
                </div>
                <div className="md:col-span-4 flex items-start gap-2.5 text-sm font-semibold text-slate-900">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <span>{row.pathwise}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
