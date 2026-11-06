import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { Place, RouteResult, GeoPoint } from '../utils/types.ts';
import { MapControls } from './MapControls.tsx';
import { PlaceCard } from './PlaceCard.tsx';
import { reverseGeocode } from '../services/geocodingService.ts';

// Central Bengaluru coordinates
const BENGALURU_CENTER: [number, number] = [77.5946, 12.9716]; // [lng, lat]
const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/dark';
const FALLBACK_STYLE_URL = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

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
}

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
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);

  const [is3D, setIs3D] = useState(true);
  const [bearing, setBearing] = useState(0);
  const [activePlace, setActivePlace] = useState<Place | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Markers refs
  const sourceMarkerRef = useRef<maplibregl.Marker | null>(null);
  const destMarkerRef = useRef<maplibregl.Marker | null>(null);
  const exploreMarkersRef = useRef<maplibregl.Marker[]>([]);
  const tempClickMarkerRef = useRef<maplibregl.Marker | null>(null);

  // Initialize MapLibre
  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    try {
      const instance = new maplibregl.Map({
        container: mapContainer.current,
        style: MAP_STYLE_URL,
        center: BENGALURU_CENTER,
        zoom: 13,
        pitch: 52,
        bearing: -12,
        attributionControl: false,
      });

      instance.on('load', () => {
        setMapLoaded(true);

        // Add 3D Extruded Buildings Layer if vector source is openmaptiles
        if (instance.getSource('openmaptiles')) {
          try {
            if (!instance.getLayer('3d-buildings')) {
              instance.addLayer({
                id: '3d-buildings',
                source: 'openmaptiles',
                'source-layer': 'building',
                type: 'fill-extrusion',
                minzoom: 14,
                paint: {
                  'fill-extrusion-color': '#111e33',
                  'fill-extrusion-height': [
                    'interpolate',
                    ['linear'],
                    ['zoom'],
                    14,
                    0,
                    15.05,
                    ['coalesce', ['get', 'render_height'], 14]
                  ],
                  'fill-extrusion-min-height': [
                    'interpolate',
                    ['linear'],
                    ['zoom'],
                    14,
                    0,
                    15.05,
                    ['coalesce', ['get', 'render_min_height'], 0]
                  ],
                  'fill-extrusion-opacity': 0.85,
                } as any,
              });
            }
          } catch (e) {
            console.warn('3D building layer setup notice:', e);
          }
        }
      });

      instance.on('rotate', () => {
        setBearing(instance.getBearing());
      });

      instance.on('pitch', () => {
        setIs3D(instance.getPitch() > 25);
      });

      // Handle map clicks
      instance.on('click', async (e) => {
        const { lng, lat } = e.lngLat;

        // If in pick mode, set source or destination directly
        if (pickMode === 'source') {
          const place = await reverseGeocode({ lat, lng });
          onSourceChange(place);
          onSetPickMode('none');
          return;
        }

        if (pickMode === 'destination') {
          const place = await reverseGeocode({ lat, lng });
          onDestinationChange(place);
          onSetPickMode('none');
          return;
        }

        // Otherwise display a temporary click marker and place card
        const clickedPlace = await reverseGeocode({ lat, lng });
        setActivePlace(clickedPlace);

        if (tempClickMarkerRef.current) {
          tempClickMarkerRef.current.remove();
        }

        const el = document.createElement('div');
        el.className = 'w-4 h-4 rounded-full bg-cyan-400 ring-4 ring-cyan-400/40 animate-ping';
        tempClickMarkerRef.current = new maplibregl.Marker({ element: el })
          .setLngLat([lng, lat])
          .addTo(instance);
      });

      map.current = instance;
    } catch (err) {
      console.error('Failed to initialize map:', err);
    }

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, []);

  // Toggle 2D / 3D
  const handleToggle3D = () => {
    if (!map.current) return;
    const nextState = !is3D;
    setIs3D(nextState);

    map.current.easeTo({
      pitch: nextState ? 55 : 0,
      bearing: nextState ? -15 : 0,
      duration: 1000,
    });
  };

  const handleZoomIn = () => map.current?.zoomIn();
  const handleZoomOut = () => map.current?.zoomOut();
  const handleResetNorth = () => {
    map.current?.easeTo({ bearing: 0, duration: 600 });
  };
  const handleResetCamera = () => {
    map.current?.flyTo({
      center: BENGALURU_CENTER,
      zoom: 13,
      pitch: is3D ? 52 : 0,
      bearing: is3D ? -12 : 0,
      duration: 1500,
    });
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        map.current?.flyTo({
          center: [longitude, latitude],
          zoom: 15,
          pitch: 50,
          duration: 1500,
        });

        // Set as source if empty
        if (!source) {
          const userPlace = await reverseGeocode({ lat: latitude, lng: longitude });
          onSourceChange({
            ...userPlace,
            name: 'My Current Location',
          });
        }
      },
      (err) => {
        console.warn('Geolocation error:', err);
      },
      { enableHighAccuracy: true }
    );
  };

  // Sync Source Marker (Draggable)
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    if (sourceMarkerRef.current) {
      sourceMarkerRef.current.remove();
      sourceMarkerRef.current = null;
    }

    if (source) {
      const el = document.createElement('div');
      el.className = 'cursor-grab active:cursor-grabbing flex flex-col items-center group';
      el.innerHTML = `
        <div class="px-2 py-0.5 rounded-md bg-slate-950/90 border border-cyan-400 text-[10px] font-bold text-cyan-300 shadow-xl whitespace-nowrap mb-1">
          Start: ${source.name.slice(0, 18)}
        </div>
        <div class="relative flex items-center justify-center">
          <div class="w-7 h-7 rounded-full bg-cyan-500/20 ring-4 ring-cyan-400/40 animate-ping absolute"></div>
          <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-600 to-cyan-400 flex items-center justify-center text-slate-950 font-extrabold shadow-lg shadow-cyan-500/50 border-2 border-white">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="4"/></svg>
          </div>
        </div>
      `;

      const marker = new maplibregl.Marker({ element: el, draggable: true })
        .setLngLat([source.lng, source.lat])
        .addTo(map.current);

      marker.on('dragend', async () => {
        const lngLat = marker.getLngLat();
        const updated = await reverseGeocode({ lat: lngLat.lat, lng: lngLat.lng });
        onSourceChange(updated);
      });

      sourceMarkerRef.current = marker;
    }
  }, [source, mapLoaded]);

  // Sync Destination Marker (Draggable)
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    if (destMarkerRef.current) {
      destMarkerRef.current.remove();
      destMarkerRef.current = null;
    }

    if (destination) {
      const el = document.createElement('div');
      el.className = 'cursor-grab active:cursor-grabbing flex flex-col items-center group';
      el.innerHTML = `
        <div class="px-2 py-0.5 rounded-md bg-slate-950/90 border border-emerald-400 text-[10px] font-bold text-emerald-300 shadow-xl whitespace-nowrap mb-1">
          Dest: ${destination.name.slice(0, 18)}
        </div>
        <div class="relative flex items-center justify-center">
          <div class="w-7 h-7 rounded-full bg-emerald-500/20 ring-4 ring-emerald-400/40 animate-ping absolute"></div>
          <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-600 to-emerald-400 flex items-center justify-center text-slate-950 font-extrabold shadow-lg shadow-emerald-500/50 border-2 border-white">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
          </div>
        </div>
      `;

      const marker = new maplibregl.Marker({ element: el, draggable: true })
        .setLngLat([destination.lng, destination.lat])
        .addTo(map.current);

      marker.on('dragend', async () => {
        const lngLat = marker.getLngLat();
        const updated = await reverseGeocode({ lat: lngLat.lat, lng: lngLat.lng });
        onDestinationChange(updated);
      });

      destMarkerRef.current = marker;
    }
  }, [destination, mapLoaded]);

  // Render Route Polylines
  useEffect(() => {
    if (!map.current || !mapLoaded) return;
    const m = map.current;

    // Remove existing route layers
    const layerIds = [
      'alt-routes-line',
      'primary-route-casing',
      'primary-route-glow',
      'primary-route-line',
    ];
    for (const lid of layerIds) {
      if (m.getLayer(lid)) m.removeLayer(lid);
    }
    const sourceIds = ['primary-route-src', 'alt-routes-src'];
    for (const sid of sourceIds) {
      if (m.getSource(sid)) m.removeSource(sid);
    }

    if (routes.length === 0) return;

    // 1. Alternative Routes GeoJSON
    const altFeatures: any[] = [];
    routes.forEach((r, idx) => {
      if (idx !== selectedRouteIndex && r.coordinates.length > 1) {
        altFeatures.push({
          type: 'Feature',
          properties: { id: r.id, title: r.title },
          geometry: {
            type: 'LineString',
            coordinates: r.coordinates,
          },
        });
      }
    });

    if (altFeatures.length > 0) {
      m.addSource('alt-routes-src', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: altFeatures,
        },
      });

      m.addLayer({
        id: 'alt-routes-line',
        type: 'line',
        source: 'alt-routes-src',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#64748B',
          'line-width': 4,
          'line-opacity': 0.65,
          'line-dasharray': [2, 1],
        },
      });
    }

    // 2. Primary Selected Route GeoJSON
    const selectedRoute = routes[selectedRouteIndex];
    if (selectedRoute && selectedRoute.coordinates.length > 1) {
      m.addSource('primary-route-src', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: selectedRoute.coordinates,
          },
        },
      });

      // Outer Glow
      m.addLayer({
        id: 'primary-route-glow',
        type: 'line',
        source: 'primary-route-src',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#0284c7',
          'line-width': 12,
          'line-opacity': 0.35,
          'line-blur': 6,
        },
      });

      // Casing / border
      m.addLayer({
        id: 'primary-route-casing',
        type: 'line',
        source: 'primary-route-src',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#0369a1',
          'line-width': 7,
          'line-opacity': 0.8,
        },
      });

      // Sharp Core Neon Line
      m.addLayer({
        id: 'primary-route-line',
        type: 'line',
        source: 'primary-route-src',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#22d3ee',
          'line-width': 4.5,
          'line-opacity': 1.0,
        },
      });

      // Fit map camera to route bounds
      const bounds = new maplibregl.LngLatBounds();
      selectedRoute.coordinates.forEach(coord => bounds.extend(coord));
      m.fitBounds(bounds, {
        padding: { top: 90, bottom: 90, left: 450, right: 90 },
        duration: 1200,
        pitch: is3D ? 48 : 0,
        maxZoom: 16,
      });
    }
  }, [routes, selectedRouteIndex, mapLoaded, is3D]);

  // Render Explore Place Markers
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Clear old explore markers
    exploreMarkersRef.current.forEach(mk => mk.remove());
    exploreMarkersRef.current = [];

    explorePlaces.forEach(place => {
      const el = document.createElement('div');
      el.className = 'cursor-pointer group transition-transform hover:scale-125';

      const getCategoryColor = (cat: string) => {
        switch (cat) {
          case 'food': return 'bg-amber-500 text-slate-950 border-amber-300';
          case 'park': return 'bg-emerald-500 text-slate-950 border-emerald-300';
          case 'college': return 'bg-purple-500 text-white border-purple-300';
          case 'metro': return 'bg-cyan-500 text-slate-950 border-cyan-300';
          case 'shopping': return 'bg-pink-500 text-white border-pink-300';
          case 'hospital': return 'bg-red-500 text-white border-red-300';
          default: return 'bg-blue-600 text-white border-blue-400';
        }
      };

      el.innerHTML = `
        <div class="w-6 h-6 rounded-full ${getCategoryColor(place.category)} flex items-center justify-center font-bold text-[10px] shadow-lg border">
          •
        </div>
      `;

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        setActivePlace(place);
        map.current?.flyTo({
          center: [place.lng, place.lat],
          zoom: 15,
          pitch: 50,
          duration: 900,
        });
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([place.lng, place.lat])
        .addTo(map.current!);

      exploreMarkersRef.current.push(marker);
    });
  }, [explorePlaces, mapLoaded]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* MapLibre DOM Target */}
      <div ref={mapContainer} className="w-full h-full" />

      {/* Floating Map Controls */}
      <MapControls
        is3D={is3D}
        onToggle3D={handleToggle3D}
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
              if (tempClickMarkerRef.current) {
                tempClickMarkerRef.current.remove();
                tempClickMarkerRef.current = null;
              }
            }}
            onSetAsSource={(p) => {
              onSourceChange(p);
              setActivePlace(null);
            }}
            onSetAsDestination={(p) => {
              onDestinationChange(p);
              setActivePlace(null);
            }}
            onNavigateHere={(p) => {
              onDestinationChange(p);
              setActivePlace(null);
              if (onNavigateToPlace) onNavigateToPlace(p);
            }}
          />
        </div>
      )}
    </div>
  );
};
