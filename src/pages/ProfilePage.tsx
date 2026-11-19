import React, { useState } from 'react';
import {
  UserCog,
  Mail,
  Calendar,
  Heart,
  Bookmark,
  Clock,
  LogOut,
  CheckCircle2,
  BarChart3,
  GitGraph,
} from 'lucide-react';
import type { AuthUser } from '../context/AuthContext.tsx';
import type { AppRoutePath } from '../utils/router.ts';
import { ALGORITHM_CATALOG, RoutingAlgorithmId, TravelMode } from '../utils/types.ts';

interface ProfilePageProps {
  user: AuthUser;
  favouritesCount: number;
  savedRoutesCount: number;
  recentDestinationsCount: number;
  defaultTravelMode: TravelMode;
  defaultAlgorithm: RoutingAlgorithmId;
  onChangeDefaultTravelMode: (mode: TravelMode) => void;
  onChangeDefaultAlgorithm: (algo: RoutingAlgorithmId) => void;
  onNavigate: (path: AppRoutePath) => void;
  onLogout: () => Promise<void> | void;
}

const ALL_ALGOS: RoutingAlgorithmId[] = [
  'dijkstra',
  'a_star',
  'bellman_ford',
  'greedy_bfs',
  'bfs',
  'dfs',
];

export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  favouritesCount,
  savedRoutesCount,
  recentDestinationsCount,
  defaultTravelMode,
  defaultAlgorithm,
  onChangeDefaultTravelMode,
  onChangeDefaultAlgorithm,
  onNavigate,
  onLogout,
}) => {
  const [savedFeedback, setSavedFeedback] = useState(false);

  const handleModeChange = (mode: TravelMode) => {
    onChangeDefaultTravelMode(mode);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  const handleAlgoChange = (algo: RoutingAlgorithmId) => {
    onChangeDefaultAlgorithm(algo);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  return (
    <div className="w-full h-full p-6 pl-20 overflow-y-auto bg-[#07111F] text-slate-100 flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/20 text-cyan-300 border border-blue-500/30">
            Account & Navigation Settings
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1 flex items-center gap-2">
            <UserCog className="w-5 h-5 text-cyan-400" />
            <span>Profile & Settings</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage your PathWise account profile, default routing preferences, and private saved summary.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onLogout()}
          className="px-4 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 text-red-200 text-xs font-semibold flex items-center gap-2 self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Account Profile Card */}
        <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white text-base font-bold">
              {user.fullName
                .split(/\s+/)
                .slice(0, 2)
                .map(s => s[0]?.toUpperCase() || '')
                .join('') || 'PW'}
            </div>
            <div>
              <h2 className="text-base font-bold text-white">{user.fullName}</h2>
              <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                <Mail className="w-3.5 h-3.5 text-cyan-400" />
                <span>{user.email}</span>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/60 border border-white/5 text-xs text-slate-300 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <span>
              Member since {new Date(user.createdAt).toLocaleDateString()}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('/favourites')}
              className="p-3 rounded-xl bg-slate-900/60 hover:bg-slate-900 border border-white/10 text-left transition-colors"
            >
              <Heart className="w-4 h-4 text-rose-400 mb-1" />
              <div className="text-lg font-bold font-mono text-white">{favouritesCount}</div>
              <div className="text-[11px] text-slate-400">Favourites</div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/saved')}
              className="p-3 rounded-xl bg-slate-900/60 hover:bg-slate-900 border border-white/10 text-left transition-colors"
            >
              <Bookmark className="w-4 h-4 text-cyan-400 mb-1" />
              <div className="text-lg font-bold font-mono text-white">{savedRoutesCount}</div>
              <div className="text-[11px] text-slate-400">Saved Routes</div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="p-3 rounded-xl bg-slate-900/60 hover:bg-slate-900 border border-white/10 text-left transition-colors"
            >
              <Clock className="w-4 h-4 text-emerald-400 mb-1" />
              <div className="text-lg font-bold font-mono text-white">
                {recentDestinationsCount}
              </div>
              <div className="text-[11px] text-slate-400">Recent Stops</div>
            </button>
          </div>
        </div>

        {/* Default Routing Preferences Card */}
        <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Default Route Planner Preferences</h2>
            {savedFeedback && (
              <span className="text-xs text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Updated
              </span>
            )}
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="text-slate-400 font-medium block mb-1.5">
                Default Travel Mode
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['driving', 'walking', 'cycling', 'transit'] as TravelMode[]).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleModeChange(mode)}
                    className={`py-2 px-2.5 rounded-xl border font-semibold capitalize transition-colors ${
                      defaultTravelMode === mode
                        ? 'bg-blue-600/25 border-cyan-400/70 text-cyan-200'
                        : 'bg-slate-900/60 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-slate-400 font-medium block mb-1.5">
                Preferred Pathfinding Algorithm
              </label>
              <select
                value={defaultAlgorithm}
                onChange={e => handleAlgoChange(e.target.value as RoutingAlgorithmId)}
                className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
              >
                {ALL_ALGOS.map(id => (
                  <option key={id} value={id}>
                    {ALGORITHM_CATALOG[id].name} ({ALGORITHM_CATALOG[id].timeComplexity})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => onNavigate('/compare')}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs text-cyan-300 font-semibold flex items-center gap-1.5"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Open Algorithm Arena</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/visualizer')}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs text-slate-200 font-semibold flex items-center gap-1.5"
            >
              <GitGraph className="w-3.5 h-3.5 text-blue-400" />
              <span>Open DSA Visualizer</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
