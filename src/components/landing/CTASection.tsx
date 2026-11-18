import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { AppRoutePath } from '../../utils/router.ts';

interface CTASectionProps {
  isAuthenticated: boolean;
  onNavigate: (path: AppRoutePath) => void;
}

export const CTASection: React.FC<CTASectionProps> = ({ isAuthenticated, onNavigate }) => {
  return (
    <section className="py-20 lg:py-24 bg-gradient-to-br from-[#07111F] via-[#0B1B34] to-[#0F2747] text-white border-t border-white/10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white text-balance">
          Your City. Your Choices. Your Route.
        </h2>
        <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-xl mx-auto leading-relaxed">
          Start exploring Bengaluru with navigation that understands your preferences.
        </p>

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/register')}
            className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm sm:text-base font-semibold shadow-xl shadow-blue-600/30 transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <span>Get Started with PathWise</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
