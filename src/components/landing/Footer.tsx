import React, { useState } from 'react';
import { X } from 'lucide-react';
import { PathWiseLogo } from './PathWiseLogo.tsx';
import type { AppRoutePath } from '../../utils/router.ts';

interface FooterProps {
  onNavigate: (path: AppRoutePath) => void;
}

type InfoModalTopic = 'contact' | 'privacy' | 'terms' | null;

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const [modalTopic, setModalTopic] = useState<InfoModalTopic>(null);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <footer className="bg-[#050C17] text-slate-300 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <PathWiseLogo onClick={() => scrollToSection('home')} />
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              PathWise is a preference-based Bengaluru navigation system built on multi-criteria
              graph routing and transparent route comparison.
            </p>
            <p className="text-xs text-slate-500">Your Journey. Your Preferences. Your Path.</p>
          </div>

          {/* Quick Navigation */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-bold text-white">Navigation</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('home')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('features')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Features
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('about')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('how-it-works')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('reviews')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Reviews
                </button>
              </li>
            </ul>
          </div>

          {/* Account & Policies */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-bold text-white">Account &amp; Information</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Login to PathWise
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/register')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Create Account
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setModalTopic('contact')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Contact
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setModalTopic('privacy')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setModalTopic('terms')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Terms and Conditions
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} PathWise. All rights reserved.</p>
          <p>Preference-Based Bengaluru Navigation System</p>
        </div>
      </div>

      {/* Info Modal for Contact / Privacy / Terms */}
      {modalTopic && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-[#0B172A] border border-white/15 p-6 text-slate-200 shadow-2xl">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/10">
              <h4 className="text-base font-bold text-white">
                {modalTopic === 'contact'
                  ? 'Contact PathWise'
                  : modalTopic === 'privacy'
                  ? 'Privacy Policy'
                  : 'Terms and Conditions'}
              </h4>
              <button
                type="button"
                onClick={() => setModalTopic(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 text-sm text-slate-300 leading-relaxed space-y-3">
              {modalTopic === 'contact' && (
                <>
                  <p>
                    PathWise is a preference-based navigation platform built for Bengaluru urban
                    corridors.
                  </p>
                  <p className="text-slate-400">
                    For project inquiries or technical feedback, reach out via the project team
                    repository or sign in to access the full interactive route planner and algorithm
                    visualizer.
                  </p>
                </>
              )}
              {modalTopic === 'privacy' && (
                <>
                  <p>
                    Your PathWise account stores only your full name, email address, securely hashed
                    password credentials, and your saved routes and places.
                  </p>
                  <p className="text-slate-400">
                    Passwords are never stored in plain text. Browser geolocation is accessed only
                    when you explicitly click the locate control inside the navigation dashboard.
                  </p>
                </>
              )}
              {modalTopic === 'terms' && (
                <>
                  <p>
                    PathWise provides preference-weighted route calculations and interactive graph
                    comparisons for Bengaluru urban mobility exploration.
                  </p>
                  <p className="text-slate-400">
                    Live map tiles, traffic flow, and routing overlays, when enabled, are powered
                    by the TomTom Maps SDK and OpenStreetMap data. Always follow local traffic
                    signage and road rules while traveling.
                  </p>
                </>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setModalTopic(null)}
                className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
