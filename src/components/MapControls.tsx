import React from 'react';
import {
  Plus,
  Minus,
  Compass,
  Box,
  Layers,
  Maximize2,
  Minimize2,
  Navigation,
  Activity,
} from 'lucide-react';

interface MapControlsProps {
  is3D: boolean;
  onToggle3D: () => void;
  showTraffic: boolean;
  onToggleTraffic: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetNorth: () => void;
  onResetCamera: () => void;
  onLocateMe: () => void;
  bearing: number;
}

export const MapControls: React.FC<MapControlsProps> = ({
  is3D,
  onToggle3D,
  showTraffic,
  onToggleTraffic,
  onZoomIn,
  onZoomOut,
  onResetNorth,
  onResetCamera,
  onLocateMe,
  bearing,
}) => {
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(() => {});
    } else if (document.exitFullscreen) {
      document
        .exitFullscreen()
        .then(() => setIsFullscreen(false))
        .catch(() => {});
    }
  };

  return (
    <div className="absolute right-4 top-20 z-30 flex flex-col gap-2 pointer-events-auto">
      {/* 2D / 3D Toggle */}
      <div className="glass-panel rounded-xl p-1 flex flex-col gap-1 shadow-xl">
        <button
          onClick={onToggle3D}
          title={is3D ? 'Switch to 2D Top-Down View' : 'Switch to 3D Perspective View'}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
            is3D
              ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-500/25'
              : 'text-slate-300 hover:text-white hover:bg-white/5'
          }`}
        >
          {is3D ? <Box className="w-4 h-4 text-white" /> : <Layers className="w-4 h-4 text-cyan-400" />}
          <span>{is3D ? '3D VIEW' : '2D VIEW'}</span>
        </button>

        {/* Live Bengaluru Traffic Layer Toggle */}
        <button
          onClick={onToggleTraffic}
          title={showTraffic ? 'Hide Live Bengaluru Traffic' : 'Show Live Bengaluru Traffic'}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
            showTraffic
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 shadow-md shadow-emerald-500/15'
              : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
          }`}
        >
          <Activity className={`w-4 h-4 ${showTraffic ? 'text-emerald-400' : 'text-slate-400'}`} />
          <span>TRAFFIC</span>
        </button>
      </div>

      {/* Compass / Reset North */}
      <div className="glass-panel rounded-xl p-1 flex flex-col shadow-xl">
        <button
          onClick={onResetNorth}
          title="Reset Camera North"
          className="p-2.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-white/5 transition-colors flex items-center justify-center relative"
        >
          <div
            style={{ transform: `rotate(${-bearing}deg)` }}
            className="transition-transform duration-300 ease-out flex items-center justify-center"
          >
            <Compass className="w-5 h-5 text-cyan-400" />
          </div>
          <span className="sr-only">Reset North</span>
        </button>

        <button
          onClick={onResetCamera}
          title="Reset Camera to Central Bengaluru"
          className="p-2.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-white/5 transition-colors text-[10px] font-mono font-bold tracking-wider text-center"
        >
          BLR
        </button>
      </div>

      {/* Zoom Controls */}
      <div className="glass-panel rounded-xl p-1 flex flex-col shadow-xl">
        <button
          onClick={onZoomIn}
          title="Zoom In"
          className="p-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 transition-colors flex items-center justify-center"
        >
          <Plus className="w-4 h-4" />
        </button>
        <div className="h-px bg-white/10 mx-1" />
        <button
          onClick={onZoomOut}
          title="Zoom Out"
          className="p-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 transition-colors flex items-center justify-center"
        >
          <Minus className="w-4 h-4" />
        </button>
      </div>

      {/* GPS Locate & Fullscreen */}
      <div className="glass-panel rounded-xl p-1 flex flex-col shadow-xl">
        <button
          onClick={onLocateMe}
          title="Center on My Location (Requires Permission)"
          className="p-2.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-white/5 transition-colors flex items-center justify-center"
        >
          <Navigation className="w-4 h-4" />
        </button>
        <div className="h-px bg-white/10 mx-1" />
        <button
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Map'}
          className="p-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 transition-colors flex items-center justify-center"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
