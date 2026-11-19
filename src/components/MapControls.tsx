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
  Sun,
  Moon,
  Satellite,
  Eye,
  EyeOff,
  Focus,
  Loader2,
} from 'lucide-react';
import { MapStyleMode } from '../utils/types.ts';

interface MapControlsProps {
  is3D: boolean;
  onToggle3D: () => void;
  showTraffic: boolean;
  onToggleTraffic: () => void;
  mapStyle: MapStyleMode;
  onChangeMapStyle: (style: MapStyleMode) => void;
  showMarkers: boolean;
  onToggleShowMarkers: () => void;
  hasRoute?: boolean;
  onFitRoute?: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetNorth: () => void;
  onResetCamera: () => void;
  onLocateMe: () => void;
  isLocating?: boolean;
  bearing: number;
}

export const MapControls: React.FC<MapControlsProps> = ({
  is3D,
  onToggle3D,
  showTraffic,
  onToggleTraffic,
  mapStyle,
  onChangeMapStyle,
  showMarkers,
  onToggleShowMarkers,
  hasRoute = false,
  onFitRoute,
  onZoomIn,
  onZoomOut,
  onResetNorth,
  onResetCamera,
  onLocateMe,
  isLocating = false,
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

  const isLight = mapStyle === 'light';
  const panelClass = isLight ? 'glass-panel-light text-slate-800' : 'glass-panel text-slate-200';
  const btnIdle = isLight
    ? 'text-slate-700 hover:text-slate-950 hover:bg-slate-200/70'
    : 'text-slate-300 hover:text-white hover:bg-white/5';
  const dividerClass = isLight ? 'bg-slate-300/80' : 'bg-white/10';

  const styleOptions: { id: MapStyleMode; label: string; icon: React.ReactNode }[] = [
    { id: 'light', label: 'Light', icon: <Sun className="w-3.5 h-3.5" /> },
    { id: 'dark', label: 'Dark', icon: <Moon className="w-3.5 h-3.5" /> },
    { id: 'satellite', label: 'Sat', icon: <Satellite className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="absolute right-4 top-20 z-30 flex flex-col gap-2 pointer-events-auto">
      {/* Map Style Switcher: Light / Dark / Satellite */}
      <div className={`${panelClass} rounded-xl p-1 flex flex-col gap-1 shadow-xl`}>
        {styleOptions.map(opt => {
          const active = mapStyle === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeMapStyle(opt.id)}
              title={`Switch to ${opt.label} map style`}
              aria-label={`Switch to ${opt.label} map style`}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                active
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25'
                  : btnIdle
              }`}
            >
              {opt.icon}
              <span className="uppercase">{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Primary View & Layer Toggles */}
      <div className={`${panelClass} rounded-xl p-1 flex flex-col gap-1 shadow-xl`}>
        <button
          type="button"
          onClick={onToggle3D}
          title={is3D ? 'Switch to 2D Top-Down View' : 'Switch to 3D Perspective & Buildings'}
          aria-label="Toggle 2D or 3D perspective"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
            is3D
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25'
              : btnIdle
          }`}
        >
          {is3D ? (
            <Box className="w-3.5 h-3.5 text-white" />
          ) : (
            <Layers className={`w-3.5 h-3.5 ${isLight ? 'text-blue-600' : 'text-cyan-400'}`} />
          )}
          <span>{is3D ? '3D' : '2D'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleTraffic}
          title={showTraffic ? 'Hide Traffic Flow & Incidents' : 'Show Traffic Flow & Incidents'}
          aria-label="Toggle traffic overlay"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
            showTraffic
              ? isLight
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
              : `${btnIdle} border border-transparent`
          }`}
        >
          <Activity
            className={`w-3.5 h-3.5 ${
              showTraffic ? (isLight ? 'text-white' : 'text-emerald-400') : ''
            }`}
          />
          <span>TRAFFIC</span>
        </button>

        <button
          type="button"
          onClick={onToggleShowMarkers}
          title={showMarkers ? 'Hide Route & Place Markers' : 'Show Route & Place Markers'}
          aria-label="Toggle route markers"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
            showMarkers ? btnIdle : isLight ? 'bg-slate-200 text-slate-600' : 'bg-white/10 text-slate-400'
          }`}
        >
          {showMarkers ? (
            <Eye className={`w-3.5 h-3.5 ${isLight ? 'text-blue-600' : 'text-cyan-400'}`} />
          ) : (
            <EyeOff className="w-3.5 h-3.5" />
          )}
          <span>PINS</span>
        </button>
      </div>

      {/* Camera Orientation & Fit-to-Route */}
      <div className={`${panelClass} rounded-xl p-1 flex flex-col shadow-xl`}>
        {onFitRoute && (
          <>
            <button
              type="button"
              onClick={onFitRoute}
              disabled={!hasRoute}
              title={hasRoute ? 'Fit Active Route to Screen' : 'Calculate a route to fit bounds'}
              aria-label="Fit route to viewport"
              className={`p-2 rounded-lg transition-colors flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed ${btnIdle}`}
            >
              <Focus className={`w-4 h-4 ${isLight ? 'text-blue-600' : 'text-cyan-400'}`} />
            </button>
            <div className={`h-px ${dividerClass} mx-1`} />
          </>
        )}

        <button
          type="button"
          onClick={onResetNorth}
          title="Reset Camera North"
          aria-label="Reset camera north"
          className={`p-2 rounded-lg transition-colors flex items-center justify-center ${btnIdle}`}
        >
          <div
            style={{ transform: `rotate(${-bearing}deg)` }}
            className="transition-transform duration-300 ease-out flex items-center justify-center"
          >
            <Compass className={`w-4 h-4 ${isLight ? 'text-blue-600' : 'text-cyan-400'}`} />
          </div>
        </button>

        <button
          type="button"
          onClick={onResetCamera}
          title="Reset View to Central Bengaluru"
          aria-label="Reset map view"
          className={`p-2 rounded-lg transition-colors text-[10px] font-mono font-bold tracking-wider text-center ${btnIdle}`}
        >
          BLR
        </button>
      </div>

      {/* Zoom Controls */}
      <div className={`${panelClass} rounded-xl p-1 flex flex-col shadow-xl`}>
        <button
          type="button"
          onClick={onZoomIn}
          title="Zoom In"
          aria-label="Zoom in"
          className={`p-2 rounded-lg transition-colors flex items-center justify-center ${btnIdle}`}
        >
          <Plus className="w-4 h-4" />
        </button>
        <div className={`h-px ${dividerClass} mx-1`} />
        <button
          type="button"
          onClick={onZoomOut}
          title="Zoom Out"
          aria-label="Zoom out"
          className={`p-2 rounded-lg transition-colors flex items-center justify-center ${btnIdle}`}
        >
          <Minus className="w-4 h-4" />
        </button>
      </div>

      {/* GPS Locate Me & Fullscreen */}
      <div className={`${panelClass} rounded-xl p-1 flex flex-col shadow-xl`}>
        <button
          type="button"
          onClick={onLocateMe}
          disabled={isLocating}
          title="Locate Me (Center map on real browser GPS)"
          aria-label="Locate me"
          className={`p-2 rounded-lg transition-colors flex items-center justify-center ${btnIdle}`}
        >
          {isLocating ? (
            <Loader2 className={`w-4 h-4 animate-spin ${isLight ? 'text-blue-600' : 'text-cyan-400'}`} />
          ) : (
            <Navigation className={`w-4 h-4 ${isLight ? 'text-blue-600' : 'text-cyan-400'}`} />
          )}
        </button>
        <div className={`h-px ${dividerClass} mx-1`} />
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Map'}
          aria-label="Toggle fullscreen"
          className={`p-2 rounded-lg transition-colors flex items-center justify-center ${btnIdle}`}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
