import React, { useEffect, useState } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  ColorScheme,
  useMap,
  MapMouseEvent,
} from '@vis.gl/react-google-maps';
import { Place, RouteResult, GeoPoint } from '../utils/types.ts';
import { MapControls } from './MapControls.tsx';
import { PlaceCard } from './PlaceCard.tsx';
import { reverseGeocode } from '../services/geocodingService.ts';
import { getBengaluruTrafficSummary } from '../services/trafficService.ts';

// Central Bengaluru coordinates (LatLngLiteral)
const BENGALURU_CENTER: google.maps.LatLngLiteral = { lat: 12.9716, lng: 77.5946 };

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
}

const MapInstanceBridge: React.FC<{
  onMapReady: (map: google.maps.Map | null) => void;
}> = ({ onMapReady }) => {
  const map = useMap();
  useEffect(() => {
    onMapReady(map);
  }, [map, onMapReady]);
  return null;
};

const TrafficLayerOverlay: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || typeof google === 'undefined' || !google.maps?.TrafficLayer) return;

    const trafficLayer = new google.maps.TrafficLayer();
    if (enabled) {
      trafficLayer.setMap(map);
    }

    return () => {
      trafficLayer.setMap(null);
    };
  }, [map, enabled]);

  return null;
};

const RoutePolylinesOverlay: React.FC<{
  routes: RouteResult[];
  selectedRouteIndex: number;
  is3D: boolean;
}> = ({ routes, selectedRouteIndex, is3D }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || typeof google === 'undefined' || !google.maps?.Polyline) return;

    const createdPolylines: google.maps.Polyline[] = [];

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
                strokeOpacity: 0.75,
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
        createdPolylines.push(altLine);
      }
    });

    // 2. Active Selected Route (glow + casing + neon cyan core)
    const selectedRoute = routes[selectedRouteIndex];
    if (selectedRoute && selectedRoute.coordinates.length > 1) {
      const path = selectedRoute.coordinates.map(([lng, lat]) => ({ lat, lng }));

      const glowLine = new google.maps.Polyline({
        path,
        geodesic: true,
        strokeColor: '#0284c7',
        strokeOpacity: 0.35,
        strokeWeight: 12,
        zIndex: 20,
        map,
      });

      const casingLine = new google.maps.Polyline({
        path,
        geodesic: true,
        strokeColor: '#0369a1',
        strokeOpacity: 0.85,
        strokeWeight: 7,
        zIndex: 21,
        map,
      });

      const coreLine = new google.maps.Polyline({
        path,
        geodesic: true,
        strokeColor: '#22d3ee',
        strokeOpacity: 1.0,
        strokeWeight: 4,
        zIndex: 22,
        map,
      });

      createdPolylines.push(glowLine, casingLine, coreLine);

      const bounds = new google.maps.LatLngBounds();
      path.forEach(pt => bounds.extend(pt));
      map.fitBounds(bounds, { top: 80, bottom: 80, left: 450, right: 90 });
      map.setTilt(is3D ? 45 : 0);
    }

    return () => {
      createdPolylines.forEach(line => line.setMap(null));
    };
  }, [map, routes, selectedRouteIndex, is3D]);

  return null;
};

const getCategoryBadgeStyle = (cat: string): { bg: string; border: string } => {
  switch (cat) {
    case 'food':
      return { bg: 'bg-amber-500 text-slate-950', border: 'border-amber-300' };
    case 'park':
      return { bg: 'bg-emerald-500 text-slate-950', border: 'border-emerald-300' };
    case 'college':
      return { bg: 'bg-purple-500 text-white', border: 'border-purple-300' };
    case 'metro':
      return { bg: 'bg-cyan-500 text-slate-950', border: 'border-cyan-300' };
    case 'shopping':
      return { bg: 'bg-pink-500 text-white', border: 'border-pink-300' };
    case 'hospital':
      return { bg: 'bg-red-500 text-white', border: 'border-red-300' };
    default:
      return { bg: 'bg-blue-600 text-white', border: 'border-blue-400' };
  }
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
}) => {
  const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);
  const [internalTraffic, setInternalTraffic] = useState(true);
  const showTraffic = controlledTraffic !== undefined ? controlledTraffic : internalTraffic;

  const [is3D, setIs3D] = useState(true);
  const [bearing, setBearing] = useState(-12);
  const [activePlace, setActivePlace] = useState<Place | null>(null);
  const [tempClickPoint, setTempClickPoint] = useState<GeoPoint | null>(null);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);

  const trafficSummary = getBengaluruTrafficSummary();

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
    if (!mapInstance) return;
    const current = mapInstance.getZoom() ?? 13;
    mapInstance.setZoom(Math.min(20, current + 1));
  };

  const handleZoomOut = () => {
    if (!mapInstance) return;
    const current = mapInstance.getZoom() ?? 13;
    mapInstance.setZoom(Math.max(5, current - 1));
  };

  const handleResetNorth = () => {
    setBearing(0);
    mapInstance?.setHeading(0);
  };

  const handleResetCamera = () => {
    if (!mapInstance) return;
    mapInstance.panTo(BENGALURU_CENTER);
    mapInstance.setZoom(13);
    mapInstance.setTilt(is3D ? 45 : 0);
    mapInstance.setHeading(is3D ? -12 : 0);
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
        <TrafficLayerOverlay enabled={showTraffic} />
        <RoutePolylinesOverlay
          routes={routes}
          selectedRouteIndex={selectedRouteIndex}
          is3D={is3D}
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

      {/* Bengaluru Live Traffic Legend Overlay (top right left of controls) */}
      {showTraffic && (
        <div className="absolute right-20 top-4 z-20 glass-panel rounded-xl px-3 py-2 text-[10px] text-slate-300 flex items-center gap-3 pointer-events-auto shadow-lg border border-white/10">
          <span className="font-semibold text-white">Bengaluru Traffic</span>
          <div className="flex items-center gap-2 font-mono">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-1 rounded-full bg-emerald-400" /> Fast
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-1 rounded-full bg-amber-400" /> Slow
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-1 rounded-full bg-red-500" /> Heavy ({trafficSummary.heavyCorridors} zones)
            </span>
          </div>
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
          />
        </div>
      )}
    </div>
  );
};
