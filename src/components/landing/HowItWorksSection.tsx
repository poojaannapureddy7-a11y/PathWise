import React from 'react';
import { MapPin, Sliders, Cpu, Navigation2 } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    title: 'Enter Your Destination',
    description:
      'Select your starting location and destination across Bengaluru using search suggestions or direct map picking.',
    icon: MapPin,
  },
  {
    step: '02',
    title: 'Choose Your Preferences',
    description:
      'Select what matters most: minimum distance, minimum travel time, less traffic, toll avoidance, or walking and cycling priority.',
    icon: Sliders,
  },
  {
    step: '03',
    title: 'Compare Smart Routes',
    description:
      'The graph engine evaluates the Bengaluru road network using pathfinding algorithms and returns alternative corridors.',
    icon: Cpu,
  },
  {
    step: '04',
    title: 'Start Your Journey',
    description:
      'Review turn-by-turn directions, distance, duration, and traffic indicators, then proceed with your preferred path.',
    icon: Navigation2,
  },
];

export const HowItWorksSection: React.FC = () => {
  return (
    <section id="how-it-works" className="py-20 lg:py-24 bg-white text-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold text-[#2563EB] tracking-wide">How PathWise Works</p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 text-balance">
            From Destination to Personalized Route in Four Steps.
          </h2>
        </div>

        <div className="relative mt-14">
          {/* Desktop Connecting Line */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-8 left-12 right-12 h-px bg-slate-200"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 relative">
            {STEPS.map(item => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="group relative flex flex-col bg-white lg:bg-transparent rounded-2xl p-6 lg:p-0 border border-slate-200 lg:border-0 transition-transform duration-200 hover:-translate-y-1"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-16 rounded-full bg-[#07111F] text-white flex items-center justify-center border-4 border-white shadow-md shrink-0 relative z-10 group-hover:bg-[#2563EB] transition-colors">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-mono font-bold text-[#2563EB] tabular-nums">
                      Step {item.step}
                    </span>
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-slate-900 tracking-tight">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
