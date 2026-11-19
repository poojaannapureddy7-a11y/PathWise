import React, { useEffect, useState, useRef, useCallback } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import * as maplibregl from 'maplibre-gl';
import type { Feature, FeatureCollection, LineString } from 'geojson';
import {
  TomTomMap,
  TrafficFlowModule,
  TrafficIncidentsModule,
  mapStyleLayerIDs,
  type StandardStyleID,
} from '@tomtom-org/maps-sdk/map';
import { RefreshCw, AlertTriangle, Activity, ShieldAlert } from 'lucide-react';
import {
  GeoPoint,
  MapStyleMode,
  Place,
  ProviderRouteMetrics,
  RouteResult,
  TravelMode,
} from '../utils/types.ts';
import { areLocationsIdentical } from '../utils/geoUtils.ts';
import {
  BENGALURU_COORDS,
  calculateTomTomRoutes,
  ensureTomTomConfigured,
  getTomTomApiKey,
  hasTomTomApiKey,
  type TomTomCalculatedRoutesResult,
} from '../services/tomtomService.ts';
import { reverseGeocode } from '../services/geocodingService.ts';
import { MapControls } from './MapControls.tsx';
import { PlaceCard } from './PlaceCard.tsx';

interface MapViewProps {
  source: Place | null;
  destination: Place | null;
  onSourceChange: (place: Place | null) => void;
  onDestinationChange: (place: Place | null) => void;
  routes: RouteResult[];
  selectedRouteIndex: number;
  onSelectRouteIndex?: (idx: number) => void;
  pickMode: 'none' | 'source' | 'destination';
  onSetPickMode: (mode: 'none' | 'source' | 'destination') => void;
  explorePlaces?: Place[];
  onNavigateToPlace?: (place: Place) => void;
  showTraffic?: boolean;
  onToggleTraffic?: () => void;
  travelMode?: TravelMode;
  onTrafficRefresh?: () => void;
  isFavouritePlace?: (place: Place) => boolean;
  onToggleFavouritePlace?: (place: Place) => void;
  mapStyle?: MapStyleMode;
  onChangeMapStyle?: (style: MapStyleMode) => void;
  currentLocation?: GeoPoint | null;
  isLocating?: boolean;
  onLocateMe?: () => void;
  showMarkers?: boolean;
  onToggleShowMarkers?: () => void;
  fitRouteTrigger?: number;
  onProviderRouteMetrics?: (metrics: ProviderRouteMetrics | null) => void;
  isExploreMode?: boolean;
}

type TrafficRuntimeStatus = 'loading' | 'live' | 'hidden' | 'missing_key' | 'error';

const ROUTE_ALT_SOURCE_ID = 'pathwise-alt-routes-src';
const ROUTE_ALT_LAYER_ID = 'pathwise-alt-routes-line';
const ROUTE_ALT_HIT_LAYER_ID = 'pathwise-alt-routes-hit';
const ROUTE_ACTIVE_SOURCE_ID = 'pathwise-active-route-src';
const ROUTE_ACTIVE_CASING_LAYER_ID = 'pathwise-active-route-casing';
const ROUTE_ACTIVE_LINE_LAYER_ID = 'pathwise-active-route-line';
const ROUTE_ARROWS_LAYER_ID = 'pathwise-active-route-arrows';
const ARROW_ICON_ID = 'pathwise-direction-arrow';

function getTomTomStyleId(mode: MapStyleMode): StandardStyleID {
  if (mode === 'light') return 'streetLightDriving';
  if (mode === 'satellite') return 'streetSatellite';
  return 'streetDarkDriving';
}

function buildFallbackMapLibreStyle(mode: MapStyleMode): maplibregl.StyleSpecification {
  if (mode === 'satellite') {
    return {
      version: 8,
      sources: {
        esriSatellite: {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          attribution: '© Esri, Maxar, Earthstar Geographics',
          maxzoom: 19,
        },
        cartoLabels: {
          type: 'raster',
          tiles: [
            'https://basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}@2x.png',
          ],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors © CARTO',
          maxzoom: 19,
        },
      },
      layers: [
        { id: 'esri-satellite-base', type: 'raster', source: 'esriSatellite' },
        { id: 'carto-satellite-labels', type: 'raster', source: 'cartoLabels' },
      ],
    };
  }

  const tileUrl =
    mode === 'light'
      ? 'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png'
      : 'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png';

  return {
    version: 8,
    sources: {
      cartoBasemap: {
        type: 'raster',
        tiles: [tileUrl],
        tileSize: 256,
        attribution: '© OpenStreetMap contributors © CARTO',
        maxzoom: 19,
      },
    },
    layers: [{ id: 'carto-basemap-layer', type: 'raster', source: 'cartoBasemap' }],
  };
}

function createDirectionArrowImage(): ImageData {
  const size = 24;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, 5);
    ctx.lineTo(19, 12);
    ctx.lineTo(6, 19);
    ctx.lineTo(10, 12);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
  return ctx
    ? ctx.getImageData(0, 0, size, size)
    : new ImageData(size, size);
}

function getCategoryColorHex(cat: string): string {
  switch (cat) {
    case 'food':
      return '#f59e0b';
    case 'park':
      return '#10b981';
    case 'college':
      return '#a855f7';
    case 'metro':
      return '#06b6d4';
    case 'shopping':
      return '#ec4899';
    case 'hospital':
      return '#ef4444';
    default:
      return '#2563eb';
  }
}

export const MapView: React.FC<MapViewProps> = ({
  source,
  destination,
  onSourceChange,
  onDestinationChange,
  routes,
  selectedRouteIndex,
  onSelectRouteIndex,
  pickMode,
  onSetPickMode,
  explorePlaces = [],
  onNavigateToPlace,
  showTraffic: controlledShowTraffic,
  onToggleTraffic: controlledOnToggleTraffic,
  travelMode = 'driving',
  onTrafficRefresh,
  isFavouritePlace,
  onToggleFavouritePlace,
  mapStyle: controlledMapStyle,
  onChangeMapStyle: controlledOnChangeMapStyle,
  currentLocation: controlledCurrentLocation,
  isLocating: controlledIsLocating,
  onLocateMe: controlledOnLocateMe,
  showMarkers: controlledShowMarkers,
  onToggleShowMarkers: controlledOnToggleShowMarkers,
  fitRouteTrigger = 0,
  onProviderRouteMetrics,
  isExploreMode = false,
}) => {
  const [internalShowTraffic, setInternalShowTraffic] = useState(true);
  const [internalMapStyle, setInternalMapStyle] = useState<MapStyleMode>('dark');
  const [internalShowMarkers, setInternalShowMarkers] = useState(true);
  const [internalCurrentLocation, setInternalCurrentLocation] = useState<GeoPoint | null>(null);
  const [internalLocating, setInternalLocating] = useState(false);

  const showTraffic = controlledShowTraffic ?? internalShowTraffic;
  const mapStyle = controlledMapStyle ?? internalMapStyle;
  const showMarkers = controlledShowMarkers ?? internalShowMarkers;
  const currentLocation =
    controlledCurrentLocation !== undefined ? controlledCurrentLocation : internalCurrentLocation;
  const isLocating = controlledIsLocating ?? internalLocating;

  const [is3D, setIs3D] = useState(true);
  const [bearing, setBearing] = useState(-14);
  const [activePlace, setActivePlace] = useState<Place | null>(null);
  const [tempClickPoint, setTempClickPoint] = useState<GeoPoint | null>(null);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [tomtomFailed, setTomtomFailed] = useState(false);
  const [tomtomErrorReason, setTomtomErrorReason] = useState<string | null>(null);
  const [mapInitError, setMapInitError] = useState<string | null>(null);
  const [trafficStatus, setTrafficStatus] = useState<TrafficRuntimeStatus>(
    hasTomTomApiKey() ? 'loading' : 'missing_key'
  );
  const [tomtomRouteResult, setTomtomRouteResult] =
    useState<TomTomCalculatedRoutesResult | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const tomtomMapRef = useRef<TomTomMap | null>(null);
  const mapLibreRef = useRef<maplibregl.Map | null>(null);
  const flowModuleRef = useRef<TrafficFlowModule | null>(null);
  const incidentsModuleRef = useRef<TrafficIncidentsModule | null>(null);
  const isTomTomActiveRef = useRef<boolean>(false);
  const prevMapStyleRef = useRef<MapStyleMode>(mapStyle);

  // Refs to keep event listeners fresh without re-creating the map
  const pickModeRef = useRef(pickMode);
  pickModeRef.current = pickMode;
  const onSourceChangeRef = useRef(onSourceChange);
  onSourceChangeRef.current = onSourceChange;
  const onDestinationChangeRef = useRef(onDestinationChange);
  onDestinationChangeRef.current = onDestinationChange;
  const onSetPickModeRef = useRef(onSetPickMode);
  onSetPickModeRef.current = onSetPickMode;
  const onSelectRouteIndexRef = useRef(onSelectRouteIndex);
  onSelectRouteIndexRef.current = onSelectRouteIndex;

  const markersRef = useRef<{
    start?: maplibregl.Marker;
    dest?: maplibregl.Marker;
    gps?: maplibregl.Marker;
    temp?: maplibregl.Marker;
    explore: maplibregl.Marker[];
  }>({ explore: [] });

  const usingTomTom = hasTomTomApiKey() && !tomtomFailed;

  const handleChangeMapStyle = (next: MapStyleMode) => {
    if (controlledOnChangeMapStyle) controlledOnChangeMapStyle(next);
    else setInternalMapStyle(next);
  };

  const handleToggleTraffic = () => {
    if (controlledOnToggleTraffic) controlledOnToggleTraffic();
    else setInternalShowTraffic(prev => !prev);
  };

  const handleToggleShowMarkers = () => {
    if (controlledOnToggleShowMarkers) controlledOnToggleShowMarkers();
    else setInternalShowMarkers(prev => !prev);
  };

  // Helper to apply 3D building visibility & camera pitch cleanly
  const sync3DModeOnMap = useCallback(
    (mlMap: maplibregl.Map, enable3D: boolean) => {
      try {
        if (mlMap.getLayer(mapStyleLayerIDs.lowest3D)) {
          mlMap.setLayoutProperty(
            mapStyleLayerIDs.lowest3D,
            'visibility',
            enable3D ? 'visible' : 'none'
          );
        }
      } catch {
        // Layer not present in satellite or fallback style
      }
      mlMap.easeTo({
        pitch: enable3D ? 48 : 0,
        bearing: enable3D ? -14 : 0,
        duration: 500,
      });
    },
    []
  );

  // Helper to add or update custom GeoJSON route + directional arrow layers on MapLibre
  const syncRouteLayersOnMap = useCallback(
    (mlMap: maplibregl.Map) => {
      if (!mlMap || !mlMap.isStyleLoaded()) return;

      if (!mlMap.hasImage(ARROW_ICON_ID)) {
        try {
          mlMap.addImage(ARROW_ICON_ID, createDirectionArrowImage(), { pixelRatio: 2 });
        } catch {
          // Ignore duplicate image registration race
        }
      }

      const emptyFc: FeatureCollection = { type: 'FeatureCollection', features: [] };

      const altFeatures: Feature<LineString>[] = [];
      let activeCoords: [number, number][] = [];

      if (!areLocationsIdentical(source, destination)) {
        // Alternative DSA routes
        routes.forEach((r, idx) => {
          if (idx !== selectedRouteIndex && r.coordinates.length >= 2) {
            altFeatures.push({
              type: 'Feature',
              properties: { routeIndex: idx, title: r.title },
              geometry: { type: 'LineString', coordinates: r.coordinates },
            });
          }
        });

        // TomTom alternative routes (when driving and primary selected)
        if (
          tomtomRouteResult &&
          selectedRouteIndex === 0 &&
          travelMode !== 'transit' &&
          tomtomRouteResult.routes.features.length > 1
        ) {
          tomtomRouteResult.routes.features.slice(1).forEach((feat, i) => {
            if (feat.geometry?.coordinates && feat.geometry.coordinates.length >= 2) {
              altFeatures.push({
                type: 'Feature',
                properties: { routeIndex: 0, tomtomAlt: i + 1 },
                geometry: {
                  type: 'LineString',
                  coordinates: feat.geometry.coordinates as [number, number][],
                },
              });
            }
          });
        }

        const selectedGraphRoute = routes[selectedRouteIndex];
        if (
          tomtomRouteResult &&
          selectedRouteIndex === 0 &&
          travelMode === 'driving' &&
          tomtomRouteResult.coordinates.length >= 2
        ) {
          activeCoords = tomtomRouteResult.coordinates;
        } else if (selectedGraphRoute && selectedGraphRoute.coordinates.length >= 2) {
          activeCoords = selectedGraphRoute.coordinates;
        } else if (tomtomRouteResult && tomtomRouteResult.coordinates.length >= 2) {
          activeCoords = tomtomRouteResult.coordinates;
        }
      }

      const altFc: FeatureCollection = {
        type: 'FeatureCollection',
        features: altFeatures,
      };
      const activeFc: FeatureCollection =
        activeCoords.length >= 2
          ? {
              type: 'FeatureCollection',
              features: [
                {
                  type: 'Feature',
                  properties: {},
                  geometry: { type: 'LineString', coordinates: activeCoords },
                },
              ],
            }
          : emptyFc;

      const beforeAnchor = mlMap.getLayer(mapStyleLayerIDs.lowestLabel)
        ? mapStyleLayerIDs.lowestLabel
        : undefined;

      // 1. Alternative routes source & layers
      const altSrc = mlMap.getSource(ROUTE_ALT_SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
      if (altSrc) {
        altSrc.setData(altFc);
      } else {
        mlMap.addSource(ROUTE_ALT_SOURCE_ID, { type: 'geojson', data: altFc });
        mlMap.addLayer(
          {
            id: ROUTE_ALT_LAYER_ID,
            type: 'line',
            source: ROUTE_ALT_SOURCE_ID,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': mapStyle === 'light' ? '#475569' : '#94a3b8',
              'line-width': 4,
              'line-opacity': 0.72,
              'line-dasharray': [2.2, 1.8],
            },
          },
          beforeAnchor
        );
        mlMap.addLayer(
          {
            id: ROUTE_ALT_HIT_LAYER_ID,
            type: 'line',
            source: ROUTE_ALT_SOURCE_ID,
            paint: { 'line-color': '#000000', 'line-width': 16, 'line-opacity': 0 },
          },
          beforeAnchor
        );
      }

      // 2. Active route source & layers
      const activeSrc = mlMap.getSource(ROUTE_ACTIVE_SOURCE_ID) as
        | maplibregl.GeoJSONSource
        | undefined;
      if (activeSrc) {
        activeSrc.setData(activeFc);
      } else {
        mlMap.addSource(ROUTE_ACTIVE_SOURCE_ID, { type: 'geojson', data: activeFc });
        mlMap.addLayer(
          {
            id: ROUTE_ACTIVE_CASING_LAYER_ID,
            type: 'line',
            source: ROUTE_ACTIVE_SOURCE_ID,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': '#020617',
              'line-width': 10,
              'line-opacity': 0.85,
            },
          },
          beforeAnchor
        );
        mlMap.addLayer(
          {
            id: ROUTE_ACTIVE_LINE_LAYER_ID,
            type: 'line',
            source: ROUTE_ACTIVE_SOURCE_ID,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': travelMode === 'transit' ? '#a855f7' : '#06b6d4',
              'line-width': 6,
              'line-opacity': 0.96,
            },
          },
          beforeAnchor
        );
        mlMap.addLayer(
          {
            id: ROUTE_ARROWS_LAYER_ID,
            type: 'symbol',
            source: ROUTE_ACTIVE_SOURCE_ID,
            layout: {
              'symbol-placement': 'line',
              'symbol-spacing': 75,
              'icon-image': ARROW_ICON_ID,
              'icon-size': 0.72,
              'icon-allow-overlap': true,
              'icon-ignore-placement': true,
            },
          },
          beforeAnchor
        );
      }
    },
    [source, destination, routes, selectedRouteIndex, tomtomRouteResult, travelMode, mapStyle]
  );

  const syncRouteLayersRef = useRef(syncRouteLayersOnMap);
  syncRouteLayersRef.current = syncRouteLayersOnMap;

  // Initialize Map Engine (TomTom Maps SDK v1 when API key configured, else real MapLibre OSM/Esri)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    flowModuleRef.current = null;
    incidentsModuleRef.current = null;

    const attachCommonMapListeners = (mlMap: maplibregl.Map) => {
      mlMap.on('rotate', () => {
        setBearing(Math.round(mlMap.getBearing()));
      });
      mlMap.on('pitch', () => {
        setIs3D(mlMap.getPitch() > 15);
      });

      mlMap.on('mouseenter', ROUTE_ALT_HIT_LAYER_ID, () => {
        mlMap.getCanvas().style.cursor = 'pointer';
      });
      mlMap.on('mouseleave', ROUTE_ALT_HIT_LAYER_ID, () => {
        mlMap.getCanvas().style.cursor = pickModeRef.current !== 'none' ? 'crosshair' : '';
      });

      mlMap.on('click', async (e: maplibregl.MapMouseEvent) => {
        // Check if user clicked an alternative route line first
        if (mlMap.getLayer(ROUTE_ALT_HIT_LAYER_ID)) {
          const hit = mlMap.queryRenderedFeatures(e.point, {
            layers: [ROUTE_ALT_HIT_LAYER_ID],
          });
          if (hit.length > 0 && typeof hit[0].properties?.routeIndex === 'number') {
            onSelectRouteIndexRef.current?.(hit[0].properties.routeIndex);
            return;
          }
        }

        const lat = Number(e.lngLat.lat.toFixed(6));
        const lng = Number(e.lngLat.lng.toFixed(6));
        const mode = pickModeRef.current;

        if (mode === 'source') {
          const place = await reverseGeocode({ lat, lng });
          onSourceChangeRef.current(place);
          onSetPickModeRef.current('none');
          setTempClickPoint(null);
          return;
        }
        if (mode === 'destination') {
          const place = await reverseGeocode({ lat, lng });
          onDestinationChangeRef.current(place);
          onSetPickModeRef.current('none');
          setTempClickPoint(null);
          return;
        }

        const clickedPlace = await reverseGeocode({ lat, lng });
        setTempClickPoint({ lat, lng });
        setActivePlace(clickedPlace);
      });
    };

    setMapInitError(null);

    if (usingTomTom) {
      const apiKey = ensureTomTomConfigured() || getTomTomApiKey();
      setTrafficStatus(showTraffic ? 'loading' : 'hidden');
      isTomTomActiveRef.current = true;

      let ttMap: TomTomMap;
      try {
        ttMap = new TomTomMap({
          apiKey,
          language: 'en-GB',
          geopoliticalView: 'IN',
          style: getTomTomStyleId(mapStyle),
          attribution: {
            position: 'bottom-right',
            padding: { horizontal: 12, vertical: 8 },
          },
          mapLibre: {
            container,
            center: BENGALURU_COORDS,
            zoom: 11.8,
            pitch: is3D ? 48 : 0,
            bearing: -14,
            minZoom: 4,
            maxZoom: 19,
          },
        });
      } catch (err: any) {
        isTomTomActiveRef.current = false;
        setTomtomErrorReason(err?.message || 'Unable to initialize TomTom WebGL map canvas.');
        setTomtomFailed(true);
        setTrafficStatus('error');
        return;
      }

      tomtomMapRef.current = ttMap;
      const mlMap = ttMap.mapLibreMap;
      mapLibreRef.current = mlMap;

      attachCommonMapListeners(mlMap);

      const unsubFail = ttMap._onStyleLoadFailure(err => {
        if (disposed) return;
        setTomtomErrorReason(err?.message || 'Failed to authenticate TomTom Maps style/tiles.');
        setTomtomFailed(true);
        setTrafficStatus('error');
      });

      mlMap.on('error', ev => {
        if (disposed) return;
        const msg = String((ev as any)?.error?.message || '');
        const status = (ev as any)?.error?.status;
        if (
          status === 401 ||
          status === 403 ||
          msg.includes('401') ||
          msg.includes('403') ||
          msg.toLowerCase().includes('unauthorized')
        ) {
          setTomtomErrorReason('TomTom API key was rejected (401/403). Verify VITE_TOMTOM_API_KEY.');
          setTomtomFailed(true);
          setTrafficStatus('error');
        }
      });

      const initTomTomLayers = async () => {
        if (disposed) return;
        try {
          const [flowMod, incMod] = await Promise.all([
            TrafficFlowModule.get(ttMap, { visible: showTraffic }),
            TrafficIncidentsModule.get(ttMap, {
              visible: showTraffic,
              icons: { visible: showTraffic },
            }),
          ]);
          if (disposed) return;
          flowModuleRef.current = flowMod;
          incidentsModuleRef.current = incMod;
          setTrafficStatus(showTraffic ? 'live' : 'hidden');
          sync3DModeOnMap(mlMap, is3D);
          syncRouteLayersRef.current(mlMap);
        } catch (err: any) {
          if (disposed) return;
          setTomtomErrorReason(err?.message || 'TomTom Traffic module failed to initialize.');
          setTrafficStatus('error');
          syncRouteLayersRef.current(mlMap);
        }
      };

      if (ttMap.mapReady) {
        void initTomTomLayers();
      } else {
        mlMap.once('load', () => {
          void initTomTomLayers();
        });
      }

      return () => {
        disposed = true;
        unsubFail();
        try {
          mlMap.remove();
        } catch {
          // Ignore unmount cleanup
        }
        tomtomMapRef.current = null;
        mapLibreRef.current = null;
        flowModuleRef.current = null;
        incidentsModuleRef.current = null;
      };
    }

    // Fallback: Real MapLibre GL JS Bengaluru geography (OSM/Carto/Esri) when TomTom key is unset/invalid
    isTomTomActiveRef.current = false;
    setTrafficStatus(tomtomFailed ? 'error' : 'missing_key');

    let mlMap: maplibregl.Map;
    try {
      mlMap = new maplibregl.Map({
        container,
        style: buildFallbackMapLibreStyle(mapStyle),
        center: BENGALURU_COORDS,
        zoom: 11.8,
        pitch: is3D ? 48 : 0,
        bearing: -14,
        minZoom: 4,
        maxZoom: 19,
        attributionControl: { compact: true },
      });
    } catch (err: any) {
      setMapInitError(
        err?.message || 'Interactive WebGL map could not initialize in this browser context.'
      );
      return;
    }

    mapLibreRef.current = mlMap;
    attachCommonMapListeners(mlMap);

    mlMap.on('load', () => {
      if (disposed) return;
      syncRouteLayersRef.current(mlMap);
    });

    mlMap.on('style.load', () => {
      if (disposed) return;
      syncRouteLayersRef.current(mlMap);
    });

    return () => {
      disposed = true;
      try {
        mlMap.remove();
      } catch {
        // Ignore cleanup errors
      }
      mapLibreRef.current = null;
    };
  }, [usingTomTom]);

  // Update pick cursor visually
  useEffect(() => {
    const mlMap = mapLibreRef.current;
    if (!mlMap) return;
    try {
      const canvas = mlMap.getCanvas();
      if (canvas) {
        canvas.style.cursor = pickMode !== 'none' ? 'crosshair' : '';
      }
    } catch {
      // Ignore if map canvas unavailable
    }
  }, [pickMode]);

  // Switch map style (Light / Dark / Satellite) dynamically when user changes style
  useEffect(() => {
    if (prevMapStyleRef.current === mapStyle) return;
    prevMapStyleRef.current = mapStyle;

    const ttMap = tomtomMapRef.current;
    const mlMap = mapLibreRef.current;
    if (!mlMap) return;

    if (isTomTomActiveRef.current && ttMap) {
      ttMap
        .setStyle(getTomTomStyleId(mapStyle))
        .then(() => {
          sync3DModeOnMap(mlMap, is3D);
          syncRouteLayersRef.current(mlMap);
        })
        .catch(() => {
          setTomtomErrorReason('Failed to load selected TomTom map style.');
          setTrafficStatus('error');
        });
    } else {
      mlMap.setStyle(buildFallbackMapLibreStyle(mapStyle));
      mlMap.once('style.load', () => {
        syncRouteLayersRef.current(mlMap);
      });
    }
  }, [mapStyle, sync3DModeOnMap, is3D]);

  // Sync Traffic Flow + Incidents visibility
  useEffect(() => {
    if (!usingTomTom) {
      setTrafficStatus(tomtomFailed ? 'error' : 'missing_key');
      return;
    }
    const flow = flowModuleRef.current;
    const inc = incidentsModuleRef.current;
    if (flow) {
      try {
        flow.setVisible(showTraffic);
      } catch {
        // ignore if style transitioning
      }
    }
    if (inc) {
      try {
        inc.setVisible(showTraffic);
        inc.setIconsVisible(showTraffic);
      } catch {
        // ignore
      }
    }
    if (flow || inc) {
      setTrafficStatus(showTraffic ? 'live' : 'hidden');
    }
  }, [showTraffic, usingTomTom, tomtomFailed]);

  // Auto-refresh live traffic & TomTom routing every 90s when traffic is active
  useEffect(() => {
    if (!usingTomTom || !showTraffic) return;
    const timer = window.setInterval(() => {
      setRefreshTick(t => t + 1);
      onTrafficRefresh?.();
    }, 90000);
    return () => window.clearInterval(timer);
  }, [usingTomTom, showTraffic, onTrafficRefresh]);

  // Calculate real road routes via TomTom Routing API when configured and endpoints are distinct
  useEffect(() => {
    let cancelled = false;

    if (!source || !destination || areLocationsIdentical(source, destination)) {
      setTomtomRouteResult(null);
      onProviderRouteMetrics?.(null);
      return;
    }

    if (!usingTomTom) {
      setTomtomRouteResult(null);
      onProviderRouteMetrics?.(null);
      return;
    }

    // For transit mode, local simulated Metro/BMTC graph handles transit details
    if (travelMode === 'transit') {
      setTomtomRouteResult(null);
      onProviderRouteMetrics?.(null);
      return;
    }

    calculateTomTomRoutes({
      source,
      destination,
      preferences: {
        profile: 'balanced',
        distanceWeight: 0.3,
        timeWeight: 0.45,
        turnWeight: 0.1,
        preferenceWeight: 0.15,
        avoidTolls: false,
        avoidHighways: false,
        preferParks: false,
        preferCyclePaths: false,
        preferPedestrian: false,
        travelMode,
        trafficAware: showTraffic,
      },
    })
      .then(res => {
        if (cancelled) return;
        if (!res) {
          setTomtomRouteResult(null);
          onProviderRouteMetrics?.(null);
          return;
        }
        setTomtomRouteResult(res);
        onProviderRouteMetrics?.({
          distanceKm: res.distanceKm,
          durationMin: res.durationMin,
          freeFlowDurationMin: res.freeFlowDurationMin,
          trafficDelayMin: res.trafficDelayMin,
          sourceLabel: 'TomTom Routing API',
          travelMode,
          alternativesCount: Math.max(0, (res.routes.features?.length || 1) - 1),
          routeCoordinates: res.coordinates,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setTomtomRouteResult(null);
        onProviderRouteMetrics?.(null);
      });

    return () => {
      cancelled = true;
    };
  }, [source, destination, travelMode, showTraffic, refreshTick, usingTomTom, onProviderRouteMetrics]);

  // Sync GeoJSON route layers whenever route data updates
  useEffect(() => {
    const mlMap = mapLibreRef.current;
    if (!mlMap || !mlMap.isStyleLoaded()) return;
    syncRouteLayersOnMap(mlMap);
  }, [syncRouteLayersOnMap]);

  // Fit map bounds cleanly around active route or endpoints
  const fitCurrentRoute = useCallback(() => {
    const mlMap = mapLibreRef.current;
    if (!mlMap) return;

    const selectedGraph = routes[selectedRouteIndex];
    const coords: [number, number][] =
      tomtomRouteResult && selectedRouteIndex === 0 && tomtomRouteResult.coordinates.length >= 2
        ? tomtomRouteResult.coordinates
        : selectedGraph && selectedGraph.coordinates.length >= 2
        ? selectedGraph.coordinates
        : source && destination
        ? [
            [source.lng, source.lat],
            [destination.lng, destination.lat],
          ]
        : [];

    if (coords.length < 2) return;

    const bounds = new maplibregl.LngLatBounds(coords[0], coords[0]);
    for (const pt of coords) {
      bounds.extend(pt);
    }
    const leftPad = isExploreMode || window.innerWidth < 768 ? 48 : 440;
    mlMap.fitBounds(bounds, {
      padding: { top: 85, bottom: 85, left: leftPad, right: 90 },
      maxZoom: 15.5,
      duration: 750,
    });
  }, [routes, selectedRouteIndex, tomtomRouteResult, source, destination, isExploreMode]);

  useEffect(() => {
    if (areLocationsIdentical(source, destination)) return;
    fitCurrentRoute();
  }, [fitRouteTrigger, routes, selectedRouteIndex, tomtomRouteResult, fitCurrentRoute, source, destination]);

  // Sync interactive MapLibre markers (Start, Destination, User GPS, Explore Places, Temp Click)
  useEffect(() => {
    const mlMap = mapLibreRef.current;
    if (!mlMap) return;

    // Clear old markers
    markersRef.current.start?.remove();
    markersRef.current.dest?.remove();
    markersRef.current.gps?.remove();
    markersRef.current.temp?.remove();
    markersRef.current.explore.forEach(m => m.remove());
    markersRef.current = { explore: [] };

    if (!showMarkers) return;

    // 1. User GPS Location Marker
    if (currentLocation) {
      const el = document.createElement('div');
      el.className = 'flex flex-col items-center pointer-events-none';
      el.innerHTML = `
        <div class="relative flex items-center justify-center">
          <span class="absolute w-8 h-8 rounded-full bg-blue-500/35 animate-ping"></span>
          <span class="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-lg"></span>
        </div>
        <div class="mt-1 px-1.5 py-0.5 rounded bg-blue-700/95 border border-blue-300 text-[9px] font-bold text-white shadow whitespace-nowrap">
          Your Location
        </div>
      `;
      markersRef.current.gps = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([currentLocation.lng, currentLocation.lat])
        .addTo(mlMap);
    }

    // 2. Start Marker (Draggable)
    if (source) {
      const el = document.createElement('div');
      el.className = 'cursor-grab active:cursor-grabbing flex flex-col items-center';
      const label = document.createElement('div');
      label.className =
        'px-2 py-0.5 rounded-md bg-slate-950/95 border border-cyan-400 text-[10px] font-bold text-cyan-300 shadow-xl whitespace-nowrap mb-1';
      label.textContent = `Start: ${source.name.slice(0, 18)}`;
      const pin = document.createElement('div');
      pin.className =
        'w-7 h-7 rounded-full bg-cyan-500 flex items-center justify-center shadow-lg shadow-cyan-500/50 border-2 border-white';
      pin.innerHTML = '<span class="w-2.5 h-2.5 rounded-full bg-slate-950"></span>';
      el.appendChild(label);
      el.appendChild(pin);

      const startMarker = new maplibregl.Marker({
        element: el,
        anchor: 'bottom',
        draggable: true,
      })
        .setLngLat([source.lng, source.lat])
        .addTo(mlMap);

      startMarker.on('dragend', async () => {
        const ll = startMarker.getLngLat();
        const updated = await reverseGeocode({ lat: ll.lat, lng: ll.lng });
        onSourceChangeRef.current(updated);
      });
      markersRef.current.start = startMarker;
    }

    // 3. Destination Marker (Draggable)
    if (destination) {
      const el = document.createElement('div');
      el.className = 'cursor-grab active:cursor-grabbing flex flex-col items-center';
      const label = document.createElement('div');
      label.className =
        'px-2 py-0.5 rounded-md bg-slate-950/95 border border-emerald-400 text-[10px] font-bold text-emerald-300 shadow-xl whitespace-nowrap mb-1';
      label.textContent = `Dest: ${destination.name.slice(0, 18)}`;
      const pin = document.createElement('div');
      pin.className =
        'w-7 h-7 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/50 border-2 border-white';
      pin.innerHTML = '<span class="w-2.5 h-2.5 rounded-sm bg-slate-950"></span>';
      el.appendChild(label);
      el.appendChild(pin);

      const destMarker = new maplibregl.Marker({
        element: el,
        anchor: 'bottom',
        draggable: true,
      })
        .setLngLat([destination.lng, destination.lat])
        .addTo(mlMap);

      destMarker.on('dragend', async () => {
        const ll = destMarker.getLngLat();
        const updated = await reverseGeocode({ lat: ll.lat, lng: ll.lng });
        onDestinationChangeRef.current(updated);
      });
      markersRef.current.dest = destMarker;
    }

    // 4. Explore Places Pins
    explorePlaces.forEach(place => {
      const el = document.createElement('button');
      el.type = 'button';
      el.title = place.name;
      el.style.backgroundColor = getCategoryColorHex(place.category);
      el.className =
        'w-5 h-5 rounded-full border-2 border-white shadow-md hover:scale-125 transition-transform cursor-pointer';
      el.addEventListener('click', ev => {
        ev.stopPropagation();
        setActivePlace(place);
        mlMap.flyTo({ center: [place.lng, place.lat], zoom: Math.max(mlMap.getZoom(), 14.5) });
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([place.lng, place.lat])
        .addTo(mlMap);
      markersRef.current.explore.push(marker);
    });

    // 5. Temp Click Marker
    if (tempClickPoint) {
      const el = document.createElement('div');
      el.className =
        'w-4 h-4 rounded-full bg-cyan-400 ring-4 ring-cyan-400/40 border border-white shadow-lg';
      markersRef.current.temp = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([tempClickPoint.lng, tempClickPoint.lat])
        .addTo(mlMap);
    }
  }, [showMarkers, source, destination, currentLocation, explorePlaces, tempClickPoint, usingTomTom]);

  // Center map smoothly when GPS coordinates update
  useEffect(() => {
    const mlMap = mapLibreRef.current;
    if (!mlMap || !currentLocation) return;
    mlMap.flyTo({
      center: [currentLocation.lng, currentLocation.lat],
      zoom: Math.max(mlMap.getZoom(), 14.5),
      pitch: is3D ? 48 : 0,
      duration: 850,
    });
  }, [currentLocation, is3D]);

  const handleToggle3D = () => {
    const next = !is3D;
    setIs3D(next);
    if (mapLibreRef.current) {
      sync3DModeOnMap(mapLibreRef.current, next);
    }
  };

  const handleZoomIn = () => {
    mapLibreRef.current?.zoomIn({ duration: 280 });
  };

  const handleZoomOut = () => {
    mapLibreRef.current?.zoomOut({ duration: 280 });
  };

  const handleResetNorth = () => {
    setBearing(0);
    mapLibreRef.current?.easeTo({ bearing: 0, duration: 400 });
  };

  const handleResetCamera = () => {
    setBearing(-14);
    mapLibreRef.current?.flyTo({
      center: BENGALURU_COORDS,
      zoom: 11.8,
      pitch: is3D ? 48 : 0,
      bearing: is3D ? -14 : 0,
      duration: 800,
    });
  };

  const handleLocateMe = () => {
    if (controlledOnLocateMe) {
      controlledOnLocateMe();
      return;
    }
    if (!navigator.geolocation) {
      setGeoNotice('Geolocation is not supported in this browser.');
      window.setTimeout(() => setGeoNotice(null), 4000);
      return;
    }
    setInternalLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setInternalLocating(false);
        setInternalCurrentLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      err => {
        setInternalLocating(false);
        setGeoNotice(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Enable browser location access.'
            : 'Unable to determine your current location.'
        );
        window.setTimeout(() => setGeoNotice(null), 4500);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  };

  const handleManualTrafficRefresh = () => {
    setRefreshTick(t => t + 1);
    onTrafficRefresh?.();
    if (usingTomTom && tomtomMapRef.current) {
      // Force reload traffic vector layers seamlessly
      const ttMap = tomtomMapRef.current;
      TrafficFlowModule.get(ttMap, { visible: showTraffic }).catch(() => {});
      TrafficIncidentsModule.get(ttMap, {
        visible: showTraffic,
        icons: { visible: showTraffic },
      }).catch(() => {});
    }
  };

  const isLight = mapStyle === 'light';
  const hasRouteOrEndpoints = Boolean(
    routes[selectedRouteIndex] ||
      tomtomRouteResult ||
      (source && destination && !areLocationsIdentical(source, destination))
  );

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${
        isLight ? 'bg-[#eef3f8]' : 'bg-[#07111F]'
      }`}
    >
      {/* Real Geographical Map Container (TomTom Maps SDK / MapLibre GL JS) */}
      <div ref={containerRef} className="w-full h-full" />

      {mapInitError && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-6 pointer-events-none">
          <div className="pointer-events-auto glass-panel rounded-2xl p-5 max-w-md border border-amber-500/40 text-center space-y-2 shadow-2xl">
            <AlertTriangle className="w-6 h-6 text-amber-400 mx-auto" />
            <div className="text-sm font-bold text-white">Map Renderer Unavailable</div>
            <p className="text-xs text-slate-300">{mapInitError}</p>
          </div>
        </div>
      )}

      {/* Explicit TomTom API Key / Traffic Status & Legend Overlay */}
      <div className="absolute right-4 top-4 z-20 flex flex-col items-end gap-2 pointer-events-none">
        {trafficStatus === 'missing_key' && (
          <div
            role="status"
            className={`pointer-events-auto rounded-xl px-3.5 py-2 text-[11px] flex items-center gap-2 shadow-xl max-w-md border ${
              isLight
                ? 'glass-panel-light border-amber-400/70 text-amber-900'
                : 'glass-panel border-amber-500/40 text-amber-200'
            }`}
          >
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Live TomTom Traffic Flow &amp; Incidents unavailable — add{' '}
              <code className="font-mono font-bold">VITE_TOMTOM_API_KEY</code> in{' '}
              <code className="font-mono">.env</code>. Showing real Bengaluru OSM map.
            </span>
          </div>
        )}

        {trafficStatus === 'error' && (
          <div
            role="alert"
            className="pointer-events-auto glass-panel rounded-xl px-3.5 py-2 text-[11px] flex items-center gap-2 shadow-xl max-w-md border border-red-500/45 text-red-200"
          >
            <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
            <span>
              {tomtomErrorReason ||
                'TomTom Maps / Traffic service unavailable. Check VITE_TOMTOM_API_KEY.'}
            </span>
          </div>
        )}

        {showTraffic && (
          <div
            className={`pointer-events-auto rounded-xl px-3.5 py-2 text-[10px] flex flex-wrap items-center gap-2.5 shadow-xl ${
              isLight
                ? 'glass-panel-light text-slate-800'
                : 'glass-panel text-slate-200 border border-white/10'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <Activity
                className={`w-3.5 h-3.5 ${
                  trafficStatus === 'live'
                    ? 'text-emerald-400'
                    : trafficStatus === 'loading'
                    ? 'text-cyan-400 animate-pulse'
                    : 'text-amber-400'
                }`}
              />
              <span className={`font-semibold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {trafficStatus === 'live'
                  ? 'TomTom Live Traffic'
                  : trafficStatus === 'loading'
                  ? 'Loading Traffic...'
                  : 'Traffic Legend (Key Required)'}
              </span>
            </div>

            <div className="flex items-center gap-2 font-mono text-[10px]">
              <span className="flex items-center gap-1" title="Free flow">
                <span className="w-2.5 h-1.5 rounded-full bg-[#22C55E]" />
                Free
              </span>
              <span className="flex items-center gap-1" title="Moderate traffic">
                <span className="w-2.5 h-1.5 rounded-full bg-[#FACC15]" />
                Mod
              </span>
              <span className="flex items-center gap-1" title="Slow traffic">
                <span className="w-2.5 h-1.5 rounded-full bg-[#F97316]" />
                Slow
              </span>
              <span className="flex items-center gap-1" title="Heavy congestion">
                <span className="w-2.5 h-1.5 rounded-full bg-[#EF4444]" />
                Heavy
              </span>
              <span className="flex items-center gap-1" title="Severe jam / Incident">
                <span className="w-2.5 h-1.5 rounded-full bg-[#991B1B]" />
                Severe
              </span>
            </div>

            <button
              type="button"
              onClick={handleManualTrafficRefresh}
              title="Refresh live traffic & route telemetry"
              className={`p-1 rounded-lg border transition-colors ${
                isLight
                  ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700'
                  : 'bg-slate-900/70 hover:bg-slate-800 border-white/10 text-cyan-300 hover:text-white'
              }`}
            >
              <RefreshCw className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Geolocation Notice */}
      {geoNotice && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 glass-panel px-4 py-2 rounded-xl text-xs text-amber-300 border border-amber-500/40 shadow-xl pointer-events-auto">
          {geoNotice}
        </div>
      )}

      {/* Floating Map Controls */}
      <MapControls
        is3D={is3D}
        onToggle3D={handleToggle3D}
        showTraffic={showTraffic}
        onToggleTraffic={handleToggleTraffic}
        mapStyle={mapStyle}
        onChangeMapStyle={handleChangeMapStyle}
        showMarkers={showMarkers}
        onToggleShowMarkers={handleToggleShowMarkers}
        hasRoute={hasRouteOrEndpoints}
        onFitRoute={fitCurrentRoute}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetNorth={handleResetNorth}
        onResetCamera={handleResetCamera}
        onLocateMe={handleLocateMe}
        isLocating={isLocating}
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
