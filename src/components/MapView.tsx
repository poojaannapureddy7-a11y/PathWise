import React, { useEffect, useState, useRef, useMemo } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  ColorScheme,
  useMap,
  useMapsLibrary,
  MapMouseEvent,
} from '@vis.gl/react-google-maps';
import { RefreshCw, Layers } from 'lucide-react';
import { Place, RouteResult, GeoPoint, TravelMode } from '../utils/types.ts';
import { MapControls } from './MapControls.tsx';
import { PlaceCard } from './PlaceCard.tsx';
import { reverseGeocode } from '../services/geocodingService.ts';
import { getBengaluruTrafficSummary } from '../services/trafficService.ts';
import { BENGALURU_NODES, BENGALURU_EDGES } from '../data/sampleRoadNetwork.ts';
import { BENGALURU_TRANSIT_EDGES } from '../data/bengaluruTransitNetwork.ts';

// Central Bengaluru coordinates (LatLngLiteral)
const BENGALURU_CENTER: google.maps.LatLngLiteral = { lat: 12.9716, lng: 77.5946 };

const TRAFFIC_COLORS = {
  GREEN: '#22C55E', // Clear / Normal flow
  YELLOW: '#FACC15', // Moderate / Slow flow
  RED: '#EF4444', // Heavy / Traffic jam
};

export interface LiveRouteTrafficStats {
  greenPct: number;
  yellowPct: number;
  redPct: number;
  liveDurationMin?: number;
  liveDelayMin?: number;
  sourceLabel: 'Google Live Traffic' | 'IST Corridor Telemetry';
}

interface MapViewProps {
  source: Place | null;
  destination: Place | null;
  onSourceChange: (place: Place | null) => void;
  onDestinationChange: (place: Place | null) => void;
  routes: RouteResult[];
  selectedRouteIndex: number;
  pickMode: 'none' | 'source' | 'destination';
  onSetPickMode: (mode: 'none' | 'source' | 'destination') => void;
  explorePlaces?: Place[];
  onSelectExplorePlace?: (place: Place) => void;
  onNavigateToPlace?: (place: Place) => void;
  showTraffic?: boolean;
  onToggleTraffic?: () => void;
  travelMode?: TravelMode;
  onTrafficRefresh?: () => void;
  useGoogleMaps?: boolean;
  isFavouritePlace?: (place: Place) => boolean;
  onToggleFavouritePlace?: (place: Place) => void;
}

const NODE_LOOKUP: Record<string, { lat: number; lng: number }> = Object.fromEntries(
  BENGALURU_NODES.map(n => [n.id, { lat: n.lat, lng: n.lng }])
);

const MapInstanceBridge: React.FC<{
  onMapReady: (map: google.maps.Map | null) => void;
}> = ({ onMapReady }) => {
  const map = useMap();
  useEffect(() => {
    onMapReady(map);
  }, [map, onMapReady]);
  return null;
};

const TrafficLayerOverlay: React.FC<{ enabled: boolean; refreshTick: number }> = ({
  enabled,
  refreshTick,
}) => {
  const map = useMap();

  useEffect(() => {
    if (!map || typeof google === 'undefined' || !google.maps?.TrafficLayer) return;

    const trafficLayer = new google.maps.TrafficLayer({ autoRefresh: true });
    if (enabled) {
      trafficLayer.setMap(map);
    }

    return () => {
      trafficLayer.setMap(null);
    };
  }, [map, enabled, refreshTick]);

  return null;
};

function computeFallbackStats(route: RouteResult): LiveRouteTrafficStats {
  const segs = route.trafficSegments || [];
  if (segs.length === 0) {
    return {
      greenPct: 100,
      yellowPct: 0,
      redPct: 0,
      sourceLabel: 'IST Corridor Telemetry',
    };
  }
  let g = 0;
  let y = 0;
  let r = 0;
  for (const s of segs) {
    if (s.severity === 'heavy' || s.severity === 'severe') r++;
    else if (s.severity === 'moderate') y++;
    else g++;
  }
  const total = Math.max(1, g + y + r);
  const greenPct = Math.round((g / total) * 100);
  const yellowPct = Math.round((y / total) * 100);
  const redPct = Math.max(0, 100 - greenPct - yellowPct);
  return {
    greenPct,
    yellowPct,
    redPct,
    liveDurationMin: route.totalDurationMin,
    liveDelayMin: route.trafficDelayMin,
    sourceLabel: 'IST Corridor Telemetry',
  };
}

function toLatLngLiteral(pt: any): google.maps.LatLngLiteral {
  const lat = typeof pt.lat === 'function' ? pt.lat() : pt.lat;
  const lng = typeof pt.lng === 'function' ? pt.lng() : pt.lng;
  return { lat, lng };
}

const RoutePolylinesOverlay: React.FC<{
  source: Place | null;
  destination: Place | null;
  routes: RouteResult[];
  selectedRouteIndex: number;
  is3D: boolean;
  showTraffic: boolean;
  travelMode: TravelMode;
  refreshTick: number;
  onLiveTrafficStats: (stats: LiveRouteTrafficStats | null) => void;
}> = ({
  source,
  destination,
  routes,
  selectedRouteIndex,
  is3D,
  showTraffic,
  travelMode,
  refreshTick,
  onLiveTrafficStats,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const activeLinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    if (!map || typeof google === 'undefined' || !google.maps?.Polyline) return;

    let cancelled = false;

    const clearAll = () => {
      activeLinesRef.current.forEach(line => line.setMap(null));
      activeLinesRef.current = [];
    };

    clearAll();

    // 1. Alternative Routes (dashed slate)
    routes.forEach((r, idx) => {
      if (idx !== selectedRouteIndex && r.coordinates.length > 1) {
        const path = r.coordinates.map(([lng, lat]) => ({ lat, lng }));
        const altLine = new google.maps.Polyline({
          path,
          geodesic: true,
          strokeColor: '#64748B',
          strokeOpacity: 0,
          strokeWeight: 4,
          icons: [
            {
              icon: {
                path: 'M 0,-1 0,1',
                strokeOpacity: 0.7,
                strokeColor: '#94A3B8',
                scale: 3,
              },
              offset: '0',
              repeat: '14px',
            },
          ],
          zIndex: 10,
          map,
        });
        activeLinesRef.current.push(altLine);
      }
    });

    const selectedRoute = routes[selectedRouteIndex];
    if (!selectedRoute || selectedRoute.coordinates.length < 2) {
      onLiveTrafficStats(null);
      return () => {
        cancelled = true;
        clearAll();
      };
    }

    const basePath = selectedRoute.coordinates.map(([lng, lat]) => ({ lat, lng }));

    const drawFallbackSelectedRoute = () => {
      const created: google.maps.Polyline[] = [];
      if (
        (showTraffic || travelMode === 'transit') &&
        selectedRoute.trafficSegments &&
        selectedRoute.trafficSegments.length > 0
      ) {
        created.push(
          new google.maps.Polyline({
            path: basePath,
            geodesic: true,
            strokeColor: '#020617',
            strokeOpacity: 0.92,
            strokeWeight: 9,
            zIndex: 20,
            map,
          })
        );

        for (const seg of selectedRoute.trafficSegments) {
          if (seg.coordinates.length < 2) continue;
          created.push(
            new google.maps.Polyline({
              path: seg.coordinates.map(([lng, lat]) => ({ lat, lng })),
              geodesic: true,
              strokeColor: seg.colorHex,
              strokeOpacity: 0.98,
              strokeWeight: 5,
              zIndex: 22,
              map,
            })
          );
        }
        onLiveTrafficStats(computeFallbackStats(selectedRoute));
      } else {
        created.push(
          new google.maps.Polyline({
            path: basePath,
            geodesic: true,
            strokeColor: '#0284c7',
            strokeOpacity: 0.35,
            strokeWeight: 12,
            zIndex: 20,
            map,
          }),
          new google.maps.Polyline({
            path: basePath,
            geodesic: true,
            strokeColor: '#0369a1',
            strokeOpacity: 0.85,
            strokeWeight: 7,
            zIndex: 21,
            map,
          }),
          new google.maps.Polyline({
            path: basePath,
            geodesic: true,
            strokeColor: '#22d3ee',
            strokeOpacity: 1.0,
            strokeWeight: 4,
            zIndex: 22,
            map,
          })
        );
        onLiveTrafficStats(null);
      }
      return created;
    };

    const fallbackLines = drawFallbackSelectedRoute();
    activeLinesRef.current.push(...fallbackLines);

    const bounds = new google.maps.LatLngBounds();
    basePath.forEach(pt => bounds.extend(pt));
    map.fitBounds(bounds, { top: 80, bottom: 80, left: 450, right: 90 });
    map.setTilt(is3D ? 45 : 0);

    // 2. Upgrade to Google Maps Real-Time Street-Snapped Traffic Polylines (for Driving)
    if (
      showTraffic &&
      travelMode === 'driving' &&
      source &&
      destination &&
      routesLib &&
      typeof routesLib.Route?.computeRoutes === 'function'
    ) {
      const graphNodesOnly = selectedRoute.pathNodeIds
        .map(id => NODE_LOOKUP[id])
        .filter((pt): pt is { lat: number; lng: number } => Boolean(pt));

      const sampledIntermediates: google.maps.routes.Waypoint[] = [];
      if (graphNodesOnly.length > 0) {
        const maxVia = 6;
        const step = Math.max(1, Math.ceil(graphNodesOnly.length / maxVia));
        for (let i = 0; i < graphNodesOnly.length && sampledIntermediates.length < maxVia; i += step) {
          sampledIntermediates.push({
            location: graphNodesOnly[i],
            via: true,
          });
        }
      }

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: { lat: source.lat, lng: source.lng },
        destination: { lat: destination.lat, lng: destination.lng },
        intermediates: sampledIntermediates,
        travelMode: routesLib.TravelMode.DRIVING,
        routingPreference: 'TRAFFIC_AWARE_OPTIMAL',
        extraComputations: ['TRAFFIC_ON_POLYLINE'],
        fields: ['path', 'speedPaths', 'durationMillis', 'staticDurationMillis', 'distanceMeters'],
        internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
      };

      routesLib.Route.computeRoutes(request)
        .then(response => {
          if (cancelled) return;
          const liveRoute = response.routes?.[0];
          const speedPaths = liveRoute?.speedPaths;
          if (!liveRoute || !speedPaths || speedPaths.length === 0) return;

          fallbackLines.forEach(line => line.setMap(null));
          activeLinesRef.current = activeLinesRef.current.filter(l => !fallbackLines.includes(l));

          const fullPath = (liveRoute.path || []).map(toLatLngLiteral);
          const liveCreated: google.maps.Polyline[] = [];

          if (fullPath.length > 1) {
            liveCreated.push(
              new google.maps.Polyline({
                path: fullPath,
                geodesic: true,
                strokeColor: '#020617',
                strokeOpacity: 0.94,
                strokeWeight: 9,
                zIndex: 20,
                map,
              })
            );
          }

          let normalPts = 0;
          let slowPts = 0;
          let jamPts = 0;

          for (const sp of speedPaths) {
            if (!sp.path || sp.path.length < 2) continue;
            const segPath = sp.path.map(toLatLngLiteral);
            let strokeColor = TRAFFIC_COLORS.GREEN;
            if (sp.speed === 'TRAFFIC_JAM') {
              strokeColor = TRAFFIC_COLORS.RED;
              jamPts += segPath.length;
            } else if (sp.speed === 'SLOW') {
              strokeColor = TRAFFIC_COLORS.YELLOW;
              slowPts += segPath.length;
            } else {
              normalPts += segPath.length;
            }

            liveCreated.push(
              new google.maps.Polyline({
                path: segPath,
                geodesic: true,
                strokeColor,
                strokeOpacity: 1.0,
                strokeWeight: 5.5,
                zIndex: 23,
                map,
              })
            );
          }

          activeLinesRef.current.push(...liveCreated);

          const totalPts = Math.max(1, normalPts + slowPts + jamPts);
          const greenPct = Math.round((normalPts / totalPts) * 100);
          const yellowPct = Math.round((slowPts / totalPts) * 100);
          const redPct = Math.max(0, 100 - greenPct - yellowPct);

          const durMs = liveRoute.durationMillis ?? 0;
          const staticMs = liveRoute.staticDurationMillis ?? durMs;
          const liveDurationMin = durMs > 0 ? Number((durMs / 60000).toFixed(0)) : undefined;
          const liveDelayMin =
            durMs > staticMs ? Number(((durMs - staticMs) / 60000).toFixed(0)) : 0;

          onLiveTrafficStats({
            greenPct,
            yellowPct,
            redPct,
            liveDurationMin,
            liveDelayMin,
            sourceLabel: 'Google Live Traffic',
          });
        })
        .catch(err => {
          const msg = String(err || '');
          if (
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('OVER_QUERY_LIMIT') ||
            msg.includes('QuotaExceeded')
          ) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
        });
    }

    return () => {
      cancelled = true;
      clearAll();
    };
  }, [
    map,
    routesLib,
    source,
    destination,
    routes,
    selectedRouteIndex,
    is3D,
    showTraffic,
    travelMode,
    refreshTick,
    onLiveTrafficStats,
  ]);

  return null;
};

const getCategoryBadgeStyle = (cat: string): { bg: string; border: string; hex: string } => {
  switch (cat) {
    case 'food':
      return { bg: 'bg-amber-500 text-slate-950', border: 'border-amber-300', hex: '#f59e0b' };
    case 'park':
      return { bg: 'bg-emerald-500 text-slate-950', border: 'border-emerald-300', hex: '#10b981' };
    case 'college':
      return { bg: 'bg-purple-500 text-white', border: 'border-purple-300', hex: '#a855f7' };
    case 'metro':
      return { bg: 'bg-cyan-500 text-slate-950', border: 'border-cyan-300', hex: '#06b6d4' };
    case 'shopping':
      return { bg: 'bg-pink-500 text-white', border: 'border-pink-300', hex: '#ec4899' };
    case 'hospital':
      return { bg: 'bg-red-500 text-white', border: 'border-red-300', hex: '#ef4444' };
    default:
      return { bg: 'bg-blue-600 text-white', border: 'border-blue-400', hex: '#2563eb' };
  }
};

// Interactive Vector Bengaluru Map rendered seamlessly when Google Maps JS API key is not configured
const SVG_BOUNDS = {
  minLat: 12.825,
  maxLat: 13.215,
  minLng: 77.505,
  maxLng: 77.775,
  width: 1200,
  height: 900,
};

function projectToSvg(lat: number, lng: number): { x: number; y: number } {
  const xNorm = (lng - SVG_BOUNDS.minLng) / (SVG_BOUNDS.maxLng - SVG_BOUNDS.minLng);
  const yNorm = (SVG_BOUNDS.maxLat - lat) / (SVG_BOUNDS.maxLat - SVG_BOUNDS.minLat);
  return {
    x: 80 + xNorm * (SVG_BOUNDS.width - 160),
    y: 70 + yNorm * (SVG_BOUNDS.height - 140),
  };
}

function unprojectFromSvg(x: number, y: number): GeoPoint {
  const xNorm = (x - 80) / (SVG_BOUNDS.width - 160);
  const yNorm = (y - 70) / (SVG_BOUNDS.height - 140);
  const lng = SVG_BOUNDS.minLng + xNorm * (SVG_BOUNDS.maxLng - SVG_BOUNDS.minLng);
  const lat = SVG_BOUNDS.maxLat - yNorm * (SVG_BOUNDS.maxLat - SVG_BOUNDS.minLat);
  return {
    lat: Number(Math.max(12.8, Math.min(13.25, lat)).toFixed(5)),
    lng: Number(Math.max(77.48, Math.min(77.8, lng)).toFixed(5)),
  };
}

interface InteractiveVectorBengaluruMapProps {
  source: Place | null;
  destination: Place | null;
  onSourceChange: (place: Place | null) => void;
  onDestinationChange: (place: Place | null) => void;
  routes: RouteResult[];
  selectedRouteIndex: number;
  pickMode: 'none' | 'source' | 'destination';
  onSetPickMode: (mode: 'none' | 'source' | 'destination') => void;
  explorePlaces: Place[];
  showTraffic: boolean;
  travelMode: TravelMode;
  is3D: boolean;
  zoomScale: number;
  panOffset: { x: number; y: number };
  onPanOffsetChange: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  onSelectPlacePin: (place: Place) => void;
  onTempPoint: (pt: GeoPoint | null) => void;
  tempClickPoint: GeoPoint | null;
  onLiveStatsUpdate: (stats: LiveRouteTrafficStats | null) => void;
}

const InteractiveVectorBengaluruMap: React.FC<InteractiveVectorBengaluruMapProps> = ({
  source,
  destination,
  onSourceChange,
  onDestinationChange,
  routes,
  selectedRouteIndex,
  pickMode,
  onSetPickMode,
  explorePlaces,
  showTraffic,
  travelMode,
  is3D,
  zoomScale,
  panOffset,
  onPanOffsetChange,
  onSelectPlacePin,
  onTempPoint,
  tempClickPoint,
  onLiveStatsUpdate,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(
    null
  );

  const selectedRoute = routes[selectedRouteIndex];

  useEffect(() => {
    if (selectedRoute && showTraffic) {
      onLiveStatsUpdate(computeFallbackStats(selectedRoute));
    } else {
      onLiveStatsUpdate(null);
    }
  }, [selectedRoute, showTraffic, onLiveStatsUpdate]);

  const baseEdges = useMemo(
    () => (travelMode === 'transit' ? BENGALURU_TRANSIT_EDGES : BENGALURU_EDGES),
    [travelMode]
  );

  const handleSvgClick = async (e: React.MouseEvent<SVGSVGElement>) => {
    if (draggingRef.current?.moved) return;
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const vbX = ((e.clientX - rect.left) / rect.width) * SVG_BOUNDS.width;
    const vbY = ((e.clientY - rect.top) / rect.height) * SVG_BOUNDS.height;

    const coords = unprojectFromSvg(vbX, vbY);
    if (pickMode === 'source') {
      const place = await reverseGeocode(coords);
      onSourceChange(place);
      onSetPickMode('none');
      onTempPoint(null);
      return;
    }
    if (pickMode === 'destination') {
      const place = await reverseGeocode(coords);
      onDestinationChange(place);
      onSetPickMode('none');
      onTempPoint(null);
      return;
    }

    const clickedPlace = await reverseGeocode(coords);
    onTempPoint(coords);
    onSelectPlacePin(clickedPlace);
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#060f1d] select-none cursor-grab active:cursor-grabbing"
      onMouseDown={e => {
        draggingRef.current = {
          startX: e.clientX,
          startY: e.clientY,
          origX: panOffset.x,
          origY: panOffset.y,
          moved: false,
        };
      }}
      onMouseMove={e => {
        if (!draggingRef.current) return;
        const dx = e.clientX - draggingRef.current.startX;
        const dy = e.clientY - draggingRef.current.startY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
          draggingRef.current.moved = true;
        }
        onPanOffsetChange({
          x: draggingRef.current.origX + dx,
          y: draggingRef.current.origY + dy,
        });
      }}
      onMouseUp={() => {
        window.setTimeout(() => {
          draggingRef.current = null;
        }, 20);
      }}
      onMouseLeave={() => {
        draggingRef.current = null;
      }}
    >
      {/* Subtle 3D Vector Blueprint Header Tag */}
      <div className="absolute left-1/2 -translate-x-1/2 bottom-4 z-20 pointer-events-none">
        <div className="glass-panel rounded-full px-3.5 py-1 text-[10px] font-mono text-cyan-300 border border-cyan-500/30 flex items-center gap-2 shadow-lg">
          <Layers className="w-3 h-3 text-cyan-400" />
          <span>Interactive Bengaluru Spatial Graph Vector Map (Click anywhere to pick or inspect)</span>
        </div>
      </div>

      <div
        className="w-full h-full flex items-center justify-center transition-transform duration-300 ease-out"
        style={{
          transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomScale}) ${
            is3D ? 'perspective(1100px) rotateX(26deg) rotateZ(-4deg)' : ''
          }`,
        }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_BOUNDS.width} ${SVG_BOUNDS.height}`}
          onClick={handleSvgClick}
          className="w-full h-full max-w-none"
        >
          <defs>
            <radialGradient id="blrBgGlow" cx="50%" cy="48%" r="55%">
              <stop offset="0%" stopColor="#0e2444" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#050b16" stopOpacity="1" />
            </radialGradient>
            <pattern id="blrGrid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" strokeWidth="0.7" strokeOpacity="0.45" />
            </pattern>
          </defs>

          <rect width={SVG_BOUNDS.width} height={SVG_BOUNDS.height} fill="url(#blrBgGlow)" />
          <rect width={SVG_BOUNDS.width} height={SVG_BOUNDS.height} fill="url(#blrGrid)" />

          {/* Symbolic Bengaluru Parks & Lakes */}
          {[
            { name: 'Cubbon Park', lat: 12.9764, lng: 77.5929, r: 28, color: '#065f46' },
            { name: 'Lalbagh Garden', lat: 12.9507, lng: 77.5848, r: 24, color: '#065f46' },
            { name: 'Ulsoor Lake', lat: 12.9817, lng: 77.6194, r: 19, color: '#0c4a6e' },
            { name: 'Bellandur Lake', lat: 12.936, lng: 77.668, r: 30, color: '#0c4a6e' },
            { name: 'Sankey Tank', lat: 13.0085, lng: 77.5736, r: 15, color: '#0c4a6e' },
          ].map(zone => {
            const p = projectToSvg(zone.lat, zone.lng);
            return (
              <g key={zone.name}>
                <circle cx={p.x} cy={p.y} r={zone.r} fill={zone.color} fillOpacity={0.35} stroke={zone.color} strokeOpacity={0.7} />
              </g>
            );
          })}

          {/* Road / Transit Base Network Edges */}
          {baseEdges.map((edge, i) => {
            const u = NODE_LOOKUP[edge.from];
            const v = NODE_LOOKUP[edge.to];
            if (!u || !v) return null;
            const pu = projectToSvg(u.lat, u.lng);
            const pv = projectToSvg(v.lat, v.lng);
            return (
              <line
                key={`bg-${edge.from}-${edge.to}-${i}`}
                x1={pu.x}
                y1={pu.y}
                x2={pv.x}
                y2={pv.y}
                stroke={edge.transitInfo ? edge.transitInfo.lineColor : '#1e3a5f'}
                strokeOpacity={edge.transitInfo ? 0.35 : 0.65}
                strokeWidth={edge.roadType === 'highway' ? 2.5 : 1.5}
              />
            );
          })}

          {/* Bengaluru Graph Junctions */}
          {BENGALURU_NODES.map(node => {
            const p = projectToSvg(node.lat, node.lng);
            return (
              <g
                key={node.id}
                onClick={e => {
                  e.stopPropagation();
                  const placeObj: Place = {
                    id: node.id,
                    name: node.name,
                    category: node.type === 'transit_hub' ? 'metro' : 'landmark',
                    categoryLabel: node.type === 'transit_hub' ? 'Transit Hub' : 'Bengaluru Junction',
                    address: `${node.name}, Bengaluru`,
                    lat: node.lat,
                    lng: node.lng,
                  };
                  if (pickMode === 'source') {
                    onSourceChange(placeObj);
                    onSetPickMode('none');
                  } else if (pickMode === 'destination') {
                    onDestinationChange(placeObj);
                    onSetPickMode('none');
                  } else {
                    onSelectPlacePin(placeObj);
                  }
                }}
                className="cursor-pointer"
              >
                <circle cx={p.x} cy={p.y} r={3.5} fill="#38bdf8" fillOpacity={0.65} />
                <text
                  x={p.x}
                  y={p.y - 7}
                  fill="#94a3b8"
                  fontSize="8.5"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  textAnchor="middle"
                >
                  {node.name.split(' ')[0]}
                </text>
              </g>
            );
          })}

          {/* Alternative Routes (Dashed Slate) */}
          {routes.map((r, idx) => {
            if (idx === selectedRouteIndex || r.coordinates.length < 2) return null;
            const pts = r.coordinates
              .map(([lng, lat]) => {
                const p = projectToSvg(lat, lng);
                return `${p.x},${p.y}`;
              })
              .join(' ');
            return (
              <polyline
                key={r.id}
                points={pts}
                fill="none"
                stroke="#94a3b8"
                strokeWidth={3.5}
                strokeDasharray="8 6"
                strokeOpacity={0.65}
              />
            );
          })}

          {/* Active Selected Route */}
          {selectedRoute && selectedRoute.coordinates.length >= 2 && (
            <>
              <polyline
                points={selectedRoute.coordinates
                  .map(([lng, lat]) => {
                    const p = projectToSvg(lat, lng);
                    return `${p.x},${p.y}`;
                  })
                  .join(' ')}
                fill="none"
                stroke="#020617"
                strokeWidth={9}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {(showTraffic || travelMode === 'transit') &&
              selectedRoute.trafficSegments &&
              selectedRoute.trafficSegments.length > 0 ? (
                selectedRoute.trafficSegments.map((seg, idx) => {
                  if (seg.coordinates.length < 2) return null;
                  const pts = seg.coordinates
                    .map(([lng, lat]) => {
                      const p = projectToSvg(lat, lng);
                      return `${p.x},${p.y}`;
                    })
                    .join(' ');
                  return (
                    <polyline
                      key={`seg-${idx}`}
                      points={pts}
                      fill="none"
                      stroke={seg.colorHex}
                      strokeWidth={5.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                })
              ) : (
                <polyline
                  points={selectedRoute.coordinates
                    .map(([lng, lat]) => {
                      const p = projectToSvg(lat, lng);
                      return `${p.x},${p.y}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth={5.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </>
          )}

          {/* Explore Places Markers */}
          {explorePlaces.map(place => {
            const p = projectToSvg(place.lat, place.lng);
            const badge = getCategoryBadgeStyle(place.category);
            return (
              <g
                key={place.id}
                onClick={e => {
                  e.stopPropagation();
                  onSelectPlacePin(place);
                }}
                className="cursor-pointer"
              >
                <circle cx={p.x} cy={p.y} r={7} fill={badge.hex} stroke="#ffffff" strokeWidth={1.8} />
                <title>{place.name}</title>
              </g>
            );
          })}

          {/* Temp Click Pin */}
          {tempClickPoint && (() => {
            const p = projectToSvg(tempClickPoint.lat, tempClickPoint.lng);
            return <circle cx={p.x} cy={p.y} r={7} fill="#22d3ee" stroke="#ffffff" strokeWidth={2} />;
          })()}

          {/* Source Marker */}
          {source && (() => {
            const p = projectToSvg(source.lat, source.lng);
            return (
              <g>
                <rect
                  x={p.x - 54}
                  y={p.y - 34}
                  width={108}
                  height={20}
                  rx={5}
                  fill="#020617"
                  stroke="#22d3ee"
                  strokeWidth={1.2}
                />
                <text
                  x={p.x}
                  y={p.y - 21}
                  fill="#67e8f9"
                  fontSize="9.5"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  Start: {source.name.slice(0, 14)}
                </text>
                <circle cx={p.x} cy={p.y} r={9} fill="#06b6d4" stroke="#ffffff" strokeWidth={2.5} />
                <circle cx={p.x} cy={p.y} r={3.5} fill="#020617" />
              </g>
            );
          })()}

          {/* Destination Marker */}
          {destination && (() => {
            const p = projectToSvg(destination.lat, destination.lng);
            return (
              <g>
                <rect
                  x={p.x - 54}
                  y={p.y - 34}
                  width={108}
                  height={20}
                  rx={5}
                  fill="#020617"
                  stroke="#10b981"
                  strokeWidth={1.2}
                />
                <text
                  x={p.x}
                  y={p.y - 21}
                  fill="#6ee7b7"
                  fontSize="9.5"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  Dest: {destination.name.slice(0, 14)}
                </text>
                <circle cx={p.x} cy={p.y} r={9} fill="#10b981" stroke="#ffffff" strokeWidth={2.5} />
                <rect x={p.x - 3} y={p.y - 3} width={6} height={6} fill="#020617" />
              </g>
            );
          })()}
        </svg>
      </div>
    </div>
  );
};

export const MapView: React.FC<MapViewProps> = ({
  source,
  destination,
  onSourceChange,
  onDestinationChange,
  routes,
  selectedRouteIndex,
  pickMode,
  onSetPickMode,
  explorePlaces = [],
  onNavigateToPlace,
  showTraffic: controlledTraffic,
  onToggleTraffic,
  travelMode = 'driving',
  onTrafficRefresh,
  useGoogleMaps = false,
  isFavouritePlace,
  onToggleFavouritePlace,
}) => {
  const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);
  const [internalTraffic, setInternalTraffic] = useState(true);
  const showTraffic = controlledTraffic !== undefined ? controlledTraffic : internalTraffic;

  const [is3D, setIs3D] = useState(true);
  const [bearing, setBearing] = useState(-12);
  const [vectorZoom, setVectorZoom] = useState(1.08);
  const [vectorPan, setVectorPan] = useState({ x: 60, y: 0 });
  const [activePlace, setActivePlace] = useState<Place | null>(null);
  const [tempClickPoint, setTempClickPoint] = useState<GeoPoint | null>(null);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [liveRouteStats, setLiveRouteStats] = useState<LiveRouteTrafficStats | null>(null);

  useEffect(() => {
    if (!showTraffic) return;
    const timer = setInterval(() => {
      setRefreshTick(t => t + 1);
      onTrafficRefresh?.();
    }, 60000);
    return () => clearInterval(timer);
  }, [showTraffic, onTrafficRefresh]);

  const trafficSummary = getBengaluruTrafficSummary();

  const handleManualTrafficRefresh = () => {
    setRefreshTick(t => t + 1);
    onTrafficRefresh?.();
  };

  const handleToggleTraffic = () => {
    if (onToggleTraffic) {
      onToggleTraffic();
    } else {
      setInternalTraffic(prev => !prev);
    }
  };

  const handleMapClick = async (ev: MapMouseEvent) => {
    const latLng = ev.detail?.latLng;
    if (!latLng) return;
    const { lat, lng } = latLng;

    if (pickMode === 'source') {
      const place = await reverseGeocode({ lat, lng });
      onSourceChange(place);
      onSetPickMode('none');
      setTempClickPoint(null);
      return;
    }

    if (pickMode === 'destination') {
      const place = await reverseGeocode({ lat, lng });
      onDestinationChange(place);
      onSetPickMode('none');
      setTempClickPoint(null);
      return;
    }

    const clickedPlace = await reverseGeocode({ lat, lng });
    setTempClickPoint({ lat, lng });
    setActivePlace(clickedPlace);
  };

  const handleToggle3D = () => {
    const nextState = !is3D;
    setIs3D(nextState);
    if (mapInstance) {
      mapInstance.setTilt(nextState ? 45 : 0);
      mapInstance.setHeading(nextState ? -12 : 0);
    }
  };

  const handleZoomIn = () => {
    if (useGoogleMaps && mapInstance) {
      const current = mapInstance.getZoom() ?? 13;
      mapInstance.setZoom(Math.min(20, current + 1));
    } else {
      setVectorZoom(z => Math.min(2.6, Number((z + 0.2).toFixed(2))));
    }
  };

  const handleZoomOut = () => {
    if (useGoogleMaps && mapInstance) {
      const current = mapInstance.getZoom() ?? 13;
      mapInstance.setZoom(Math.max(5, current - 1));
    } else {
      setVectorZoom(z => Math.max(0.7, Number((z - 0.2).toFixed(2))));
    }
  };

  const handleResetNorth = () => {
    setBearing(0);
    mapInstance?.setHeading(0);
  };

  const handleResetCamera = () => {
    if (useGoogleMaps && mapInstance) {
      mapInstance.panTo(BENGALURU_CENTER);
      mapInstance.setZoom(13);
      mapInstance.setTilt(is3D ? 45 : 0);
      mapInstance.setHeading(is3D ? -12 : 0);
    } else {
      setVectorZoom(1.08);
      setVectorPan({ x: 60, y: 0 });
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGeoNotice('Geolocation is unavailable in this browser.');
      setTimeout(() => setGeoNotice(null), 3500);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async pos => {
        const { latitude, longitude } = pos.coords;
        if (mapInstance) {
          mapInstance.panTo({ lat: latitude, lng: longitude });
          mapInstance.setZoom(15);
          mapInstance.setTilt(is3D ? 45 : 0);
        }

        if (!source) {
          const userPlace = await reverseGeocode({ lat: latitude, lng: longitude });
          onSourceChange({
            ...userPlace,
            name: 'My Current Location',
          });
        }
      },
      () => {
        setGeoNotice('Location permission denied or unavailable.');
        setTimeout(() => setGeoNotice(null), 3500);
      },
      { enableHighAccuracy: true }
    );
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#07111F]">
      {useGoogleMaps ? (
        <GoogleMap
          className="w-full h-full"
          defaultCenter={BENGALURU_CENTER}
          defaultZoom={13}
          defaultTilt={45}
          defaultHeading={-12}
          mapId="DEMO_MAP_ID"
          colorScheme={ColorScheme.DARK}
          gestureHandling="greedy"
          disableDefaultUI={true}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          onHeadingChanged={ev => setBearing(ev.detail.heading)}
          onTiltChanged={ev => setIs3D(ev.detail.tilt > 15)}
          onClick={handleMapClick}
        >
          <MapInstanceBridge onMapReady={setMapInstance} />
          <TrafficLayerOverlay enabled={showTraffic} refreshTick={refreshTick} />
          <RoutePolylinesOverlay
            source={source}
            destination={destination}
            routes={routes}
            selectedRouteIndex={selectedRouteIndex}
            is3D={is3D}
            showTraffic={showTraffic}
            travelMode={travelMode}
            refreshTick={refreshTick}
            onLiveTrafficStats={setLiveRouteStats}
          />

          {/* Source Draggable Marker */}
          {source && (
            <AdvancedMarker
              position={{ lat: source.lat, lng: source.lng }}
              draggable={true}
              zIndex={50}
              onDragEnd={async e => {
                if (!e.latLng) return;
                const updated = await reverseGeocode({
                  lat: e.latLng.lat(),
                  lng: e.latLng.lng(),
                });
                onSourceChange(updated);
              }}
            >
              <div className="cursor-grab active:cursor-grabbing flex flex-col items-center">
                <div className="px-2 py-0.5 rounded-md bg-slate-950/90 border border-cyan-400 text-[10px] font-bold text-cyan-300 shadow-xl whitespace-nowrap mb-1">
                  Start: {source.name.slice(0, 18)}
                </div>
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-cyan-600 to-cyan-400 flex items-center justify-center text-slate-950 font-extrabold shadow-lg shadow-cyan-500/50 border-2 border-white">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-950" />
                </div>
              </div>
            </AdvancedMarker>
          )}

          {/* Destination Draggable Marker */}
          {destination && (
            <AdvancedMarker
              position={{ lat: destination.lat, lng: destination.lng }}
              draggable={true}
              zIndex={51}
              onDragEnd={async e => {
                if (!e.latLng) return;
                const updated = await reverseGeocode({
                  lat: e.latLng.lat(),
                  lng: e.latLng.lng(),
                });
                onDestinationChange(updated);
              }}
            >
              <div className="cursor-grab active:cursor-grabbing flex flex-col items-center">
                <div className="px-2 py-0.5 rounded-md bg-slate-950/90 border border-emerald-400 text-[10px] font-bold text-emerald-300 shadow-xl whitespace-nowrap mb-1">
                  Dest: {destination.name.slice(0, 18)}
                </div>
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-emerald-600 to-emerald-400 flex items-center justify-center text-slate-950 font-extrabold shadow-lg shadow-emerald-500/50 border-2 border-white">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-950" />
                </div>
              </div>
            </AdvancedMarker>
          )}

          {/* Explore Places Markers */}
          {explorePlaces.map(place => {
            const badge = getCategoryBadgeStyle(place.category);
            return (
              <AdvancedMarker
                key={place.id}
                position={{ lat: place.lat, lng: place.lng }}
                onClick={() => {
                  setActivePlace(place);
                  if (mapInstance) {
                    mapInstance.panTo({ lat: place.lat, lng: place.lng });
                    mapInstance.setZoom(15);
                  }
                }}
              >
                <div
                  title={place.name}
                  className={`w-6 h-6 rounded-full ${badge.bg} ${badge.border} border flex items-center justify-center font-bold text-[10px] shadow-lg cursor-pointer transition-transform hover:scale-125`}
                >
                  •
                </div>
              </AdvancedMarker>
            );
          })}

          {/* Temporary Map Click Pin */}
          {tempClickPoint && (
            <AdvancedMarker position={tempClickPoint}>
              <div className="w-4 h-4 rounded-full bg-cyan-400 ring-4 ring-cyan-400/40 border border-white shadow-lg" />
            </AdvancedMarker>
          )}
        </GoogleMap>
      ) : (
        <InteractiveVectorBengaluruMap
          source={source}
          destination={destination}
          onSourceChange={onSourceChange}
          onDestinationChange={onDestinationChange}
          routes={routes}
          selectedRouteIndex={selectedRouteIndex}
          pickMode={pickMode}
          onSetPickMode={onSetPickMode}
          explorePlaces={explorePlaces}
          showTraffic={showTraffic}
          travelMode={travelMode}
          is3D={is3D}
          zoomScale={vectorZoom}
          panOffset={vectorPan}
          onPanOffsetChange={setVectorPan}
          onSelectPlacePin={place => setActivePlace(place)}
          onTempPoint={setTempClickPoint}
          tempClickPoint={tempClickPoint}
          onLiveStatsUpdate={setLiveRouteStats}
        />
      )}

      {/* Bengaluru Real-Time Traffic Legend Overlay */}
      {showTraffic && (
        <div className="absolute right-20 top-4 z-20 glass-panel rounded-xl px-3.5 py-2 text-[10px] text-slate-200 flex flex-wrap items-center gap-3 pointer-events-auto shadow-xl border border-white/10">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold text-white">Live Traffic</span>
            <span className="font-mono text-cyan-300 text-[9px] px-1.5 py-0.5 rounded bg-slate-900/70 border border-white/10">
              {trafficSummary.istTimeLabel} · {trafficSummary.periodLabel}
            </span>
          </div>

          <div className="flex items-center gap-2.5 font-mono">
            <span className="flex items-center gap-1 text-emerald-300">
              <span className="w-3 h-1.5 rounded-full bg-[#22C55E]" />
              Green {liveRouteStats ? `${liveRouteStats.greenPct}%` : `${trafficSummary.greenCorridors}`}
            </span>
            <span className="flex items-center gap-1 text-yellow-300">
              <span className="w-3 h-1.5 rounded-full bg-[#FACC15]" />
              Yellow {liveRouteStats ? `${liveRouteStats.yellowPct}%` : `${trafficSummary.yellowCorridors}`}
            </span>
            <span className="flex items-center gap-1 text-red-300">
              <span className="w-3 h-1.5 rounded-full bg-[#EF4444]" />
              Red {liveRouteStats ? `${liveRouteStats.redPct}%` : `${trafficSummary.redCorridors}`}
            </span>
          </div>

          {liveRouteStats?.sourceLabel === 'Google Live Traffic' &&
            liveRouteStats.liveDurationMin !== undefined && (
              <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">
                Live ETA: {liveRouteStats.liveDurationMin}m
                {(liveRouteStats.liveDelayMin || 0) > 0
                  ? ` (+${liveRouteStats.liveDelayMin}m)`
                  : ' (Clear)'}
              </span>
            )}

          <button
            type="button"
            onClick={handleManualTrafficRefresh}
            title="Refresh real-time Bengaluru traffic now"
            className="p-1 rounded-lg bg-slate-900/70 hover:bg-slate-800 border border-white/10 text-cyan-300 hover:text-white transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Geolocation Notice */}
      {geoNotice && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 glass-panel px-4 py-2 rounded-xl text-xs text-amber-300 border border-amber-500/40 shadow-xl">
          {geoNotice}
        </div>
      )}

      {/* Floating Map Controls */}
      <MapControls
        is3D={is3D}
        onToggle3D={handleToggle3D}
        showTraffic={showTraffic}
        onToggleTraffic={handleToggleTraffic}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetNorth={handleResetNorth}
        onResetCamera={handleResetCamera}
        onLocateMe={handleLocateMe}
        bearing={bearing}
      />

      {/* Floating Place Card when a location is clicked */}
      {activePlace && (
        <div className="absolute right-4 bottom-6 z-30 pointer-events-auto">
          <PlaceCard
            place={activePlace}
            onClose={() => {
              setActivePlace(null);
              setTempClickPoint(null);
            }}
            onSetAsSource={p => {
              onSourceChange(p);
              setActivePlace(null);
              setTempClickPoint(null);
            }}
            onSetAsDestination={p => {
              onDestinationChange(p);
              setActivePlace(null);
              setTempClickPoint(null);
            }}
            onNavigateHere={p => {
              onDestinationChange(p);
              setActivePlace(null);
              setTempClickPoint(null);
              if (onNavigateToPlace) onNavigateToPlace(p);
            }}
            isFavourite={isFavouritePlace ? isFavouritePlace(activePlace) : false}
            onToggleFavourite={onToggleFavouritePlace}
          />
        </div>
      )}
    </div>
  );
};
