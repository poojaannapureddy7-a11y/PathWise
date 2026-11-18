import React from 'react';
import { Sliders, GitCompare, MapPin } from 'lucide-react';

const ABOUT_CARDS = [
  {
    number: '01',
    title: 'Personalized Navigation',
    description:
      'Choose routes according to your individual travel priorities, whether minimizing turns, prioritizing parks, or reducing congestion.',
    icon: Sliders,
  },
  {
    number: '02',
    title: 'Smart Route Comparison',
    description:
      'Compare alternative routes side by side using distance, estimated travel time, turn count, tolls, and traffic conditions.',
    icon: GitCompare,
  },
  {
    number: '03',
    title: 'Bengaluru-Focused Mobility',
    description:
      "Explore routes designed around Bengaluru's distinct road network, tech corridors, metro hubs, and urban travel conditions.",
    icon: MapPin,
  },
];

export const AboutSection: React.FC = () => {
  return (
    <section id="about" className="py-20 lg:py-24 bg-white text-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold text-[#2563EB] tracking-wide">About PathWise</p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 text-balance">
            More Than Just Getting From Point A to Point B.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Traditional navigation systems often prioritize a single definition of the best route.
            PathWise introduces a more personalized approach by allowing users to choose what
            matters most during their journey.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          {ABOUT_CARDS.map(card => {
            const Icon = card.icon;
            return (
              <div
                key={card.number}
                className="group rounded-2xl bg-[#F8FAFC] border border-slate-200 p-7 transition-all duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg hover:shadow-slate-900/5"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 text-[#2563EB] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-mono font-semibold text-slate-400 tabular-nums">
                    {card.number}
                  </span>
                </div>

                <h3 className="mt-6 text-lg font-bold text-slate-900 tracking-tight">
                  {card.title}
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{card.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
