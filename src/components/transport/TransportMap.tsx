import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import './TransportMap.css';

import {
  Bus,
  MapPin,
  Navigation,
  Maximize2,
  AlertCircle,
} from 'lucide-react';
import { TransportMapProps, BusStopLocation } from './transportMap.types';
import {
  CAMPUS_CENTER,
  CAMPUS_POIS,
  ALL_ROUTE_GEOMETRIES,
  isValidCoordinates,
  normalizeCoordinates,
  getMapLibreStyle,
  MapStyleType,
} from './transportMap.utils';
import { BusRoute } from '../../types';

export const TransportMap: React.FC<TransportMapProps> = ({
  routes,
  selectedRouteId,
  onSelectRoute,
  className = '',
  height = '480px',
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);
  const busMarkersRef = useRef<Record<string, maplibregl.Marker>>({});
  const stopMarkersRef = useRef<maplibregl.Marker[]>([]);
  const campusMarkersRef = useRef<maplibregl.Marker[]>([]);
  const activePopupRef = useRef<maplibregl.Popup | null>(null);

  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [currentStyle, setCurrentStyle] = useState<MapStyleType>('streets');
  const [, setSelectedBusData] = useState<BusRoute | null>(null);

  // Check if system/document is currently in dark mode
  const isDarkMode = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

  // Find currently active bus from props
  const activeBus = routes.find((r) => r.id === selectedRouteId) || routes[0];

  /**
   * Helper to build custom HTML popup for a bus
   */
  const createBusPopupContent = useCallback((bus: BusRoute) => {
    const isRoute4 = bus.id === 'route-4';
    const badgeBg = isRoute4
      ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300'
      : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300';

    return `
      <div class="p-4 space-y-3 font-sans text-xs">
        <div class="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
          <div>
            <span class="text-[10px] uppercase font-bold tracking-wider text-slate-400">SmartTransit Live</span>
            <h4 class="font-bold text-sm text-slate-900 dark:text-white">${bus.routeNumber}</h4>
          </div>
          <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold ${badgeBg}">
            ${bus.vehicleNumber}
          </span>
        </div>

        <p class="text-slate-600 dark:text-slate-300 text-xs font-medium">${bus.routeName}</p>

        <div class="grid grid-cols-2 gap-2 text-[11px]">
          <div class="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <span class="text-slate-400 text-[10px] block">Current Speed</span>
            <span class="font-bold font-mono text-slate-800 dark:text-slate-200">${bus.speedKmH} km/h</span>
          </div>
          <div class="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <span class="text-slate-400 text-[10px] block">Seats Occupied</span>
            <span class="font-bold font-mono text-slate-800 dark:text-slate-200">${bus.occupiedSeats} / ${bus.capacity}</span>
          </div>
        </div>

        <div class="p-2 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60">
          <div class="flex items-center justify-between text-[11px]">
            <span class="text-slate-500 dark:text-slate-400">Campus Arrival:</span>
            <span class="font-extrabold font-mono text-indigo-700 dark:text-indigo-300">~${bus.etaMinutes} MINS</span>
          </div>
          <span class="text-[10px] text-slate-400 mt-1 block truncate">Next: ${bus.nextStop}</span>
        </div>

        <div class="pt-1 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
          <span>Driver: <strong class="text-slate-700 dark:text-slate-200">${bus.driverName}</strong></span>
          <span class="font-mono text-[10px]">${bus.driverPhone}</span>
        </div>
      </div>
    `;
  }, []);

  /**
   * Helper to build custom HTML popup for a bus stop
   */
  const createStopPopupContent = useCallback((stop: BusStopLocation, routeNumber: string) => {
    return `
      <div class="p-3.5 space-y-2 font-sans text-xs">
        <div class="flex items-center justify-between gap-3">
          <span class="px-2 py-0.5 rounded text-[10px] font-bold ${
            stop.passed
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
              : 'bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300'
          }">
            ${stop.passed ? '✓ PASSED' : '⏱ UPCOMING'}
          </span>
          <span class="font-mono text-slate-400 text-[11px]">${stop.time}</span>
        </div>
        <h4 class="font-bold text-slate-900 dark:text-white text-xs">${stop.name}</h4>
        <p class="text-[11px] text-slate-500 dark:text-slate-400">Serving ${routeNumber} corridor</p>
      </div>
    `;
  }, []);

  /**
   * Add/Re-add Route GeoJSON lines to map with bold outline casing
   */
  const setupRouteGeoJsonLayers = useCallback((map: maplibregl.Map) => {
    Object.values(ALL_ROUTE_GEOMETRIES).forEach((geo) => {
      const sourceId = `source-${geo.id}`;
      const layerCasingId = `casing-${geo.id}`;
      const layerLineId = `line-${geo.id}`;
      const layerGlowId = `glow-${geo.id}`;

      if (!map.getSource(sourceId)) {
        map.addSource(sourceId, {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {
              id: geo.id,
              routeNumber: geo.routeNumber,
            },
            geometry: {
              type: 'LineString',
              coordinates: geo.coordinates,
            },
          },
        });
      }

      // 1. Ambient Glow Layer
      if (!map.getLayer(layerGlowId)) {
        map.addLayer({
          id: layerGlowId,
          type: 'line',
          source: sourceId,
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: {
            'line-color': geo.activeColor,
            'line-width': 14,
            'line-opacity': geo.id === selectedRouteId ? 0.45 : 0.08,
            'line-blur': 5,
          },
        });
      }

      // 2. High-contrast Casing Layer (Ensures line is always distinct on streets or dark tiles)
      if (!map.getLayer(layerCasingId)) {
        map.addLayer({
          id: layerCasingId,
          type: 'line',
          source: sourceId,
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: {
            'line-color': '#ffffff',
            'line-width': geo.id === selectedRouteId ? 9 : 5.5,
            'line-opacity': geo.id === selectedRouteId ? 0.95 : 0.6,
          },
        });
      }

      // 3. Core Colored Route Line
      if (!map.getLayer(layerLineId)) {
        map.addLayer({
          id: layerLineId,
          type: 'line',
          source: sourceId,
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: {
            'line-color': geo.color,
            'line-width': geo.id === selectedRouteId ? 5.5 : 3.2,
            'line-opacity': geo.id === selectedRouteId ? 1.0 : 0.65,
          },
        });

        // Click route line to select
        map.on('click', layerLineId, () => {
          if (onSelectRoute) {
            onSelectRoute(geo.id);
          }
        });

        map.on('mouseenter', layerLineId, () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', layerLineId, () => {
          map.getCanvas().style.cursor = '';
        });
      }
    });
  }, [selectedRouteId, onSelectRoute]);

  /**
   * Fit camera viewport to cover entire selected route
   */
  const handleFitRoute = useCallback((routeId = selectedRouteId) => {
    const geo = ALL_ROUTE_GEOMETRIES[routeId];
    if (geo && geo.coordinates.length > 0 && mapInstanceRef.current) {
      const bounds = new maplibregl.LngLatBounds();
      geo.coordinates.forEach((c) => bounds.extend(c));
      mapInstanceRef.current.fitBounds(bounds, { padding: 50, duration: 800 });
    }
  }, [selectedRouteId]);

  /**
   * Initialize MapLibre GL map instance
   */
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    try {
      const map = new maplibregl.Map({
        container: mapContainerRef.current,
        style: getMapLibreStyle(currentStyle),
        center: CAMPUS_CENTER,
        zoom: 12.8,
        minZoom: 9,
        maxZoom: 18,
        pitch: 20,
        bearing: 0,
        attributionControl: false,
      });

      // Move navigation controls to bottom-right to prevent ANY button collision at top
      map.addControl(
        new maplibregl.NavigationControl({
          visualizePitch: true,
          showZoom: true,
          showCompass: true,
        }),
        'bottom-right'
      );

      // Attribution control in bottom-right
      map.addControl(
        new maplibregl.AttributionControl({
          compact: true,
        }),
        'bottom-right'
      );

      map.on('load', () => {
        setMapLoaded(true);

        // Add Route Layers
        setupRouteGeoJsonLayers(map);

        // Add Campus Landmark Markers (De-cluttered: 1 main badge + clean sub-pins)
        CAMPUS_POIS.forEach((poi) => {
          const el = document.createElement('div');

          if (poi.isMain) {
            // Main Campus prominent badge
            el.className = 'smartuni-campus-pin';
            el.innerHTML = `
              <div class="smartuni-campus-badge">
                <span>🎓</span>
                <span>SmartUni Main Campus</span>
              </div>
              <div class="smartuni-campus-beacon"></div>
            `;
          } else {
            // Sub-POIs: Compact non-overlapping icon pins
            el.className = 'smartuni-sub-poi-pin';
            el.title = poi.name;
            el.innerHTML = `
              <span>${poi.icon || '📍'}</span>
              <div class="poi-hover-label">${poi.name}</div>
            `;
          }

          const popup = new maplibregl.Popup({ offset: [0, -22], closeButton: true }).setHTML(`
            <div class="p-3 font-sans space-y-1">
              <span class="text-[10px] uppercase font-bold text-indigo-600 dark:text-indigo-400">Campus Landmark</span>
              <h4 class="font-bold text-slate-900 dark:text-white text-xs">${poi.name}</h4>
              <p class="text-[11px] text-slate-500 dark:text-slate-400">${poi.description}</p>
            </div>
          `);

          const marker = new maplibregl.Marker({ element: el })
            .setLngLat(poi.coordinates)
            .setPopup(popup)
            .addTo(map);

          campusMarkersRef.current.push(marker);
        });

        // Add Bus Stop Markers
        Object.values(ALL_ROUTE_GEOMETRIES).forEach((geo) => {
          geo.stops.forEach((stop) => {
            const stopEl = document.createElement('div');
            stopEl.className = `smartuni-stop-marker-dot ${
              stop.passed ? 'smartuni-stop-passed' : 'smartuni-stop-upcoming'
            }`;

            const popup = new maplibregl.Popup({ offset: [0, -10], closeButton: true }).setHTML(
              createStopPopupContent(stop, geo.routeNumber)
            );

            const stopMarker = new maplibregl.Marker({ element: stopEl })
              .setLngLat(stop.coordinates)
              .setPopup(popup)
              .addTo(map);

            stopMarkersRef.current.push(stopMarker);
          });
        });

        // Initial camera frame to the selected route
        const initialGeo = ALL_ROUTE_GEOMETRIES[selectedRouteId];
        if (initialGeo && initialGeo.coordinates.length > 0) {
          const bounds = new maplibregl.LngLatBounds();
          initialGeo.coordinates.forEach((c) => bounds.extend(c));
          map.fitBounds(bounds, { padding: 50, duration: 600 });
        }
      });

      map.on('error', (e: any) => {
        console.warn('[SmartUni Transport MapLibre warn]', e);
      });

      mapInstanceRef.current = map;
    } catch (err: any) {
      console.error('[SmartUni Transport MapLibre init error]', err);
      setMapError(err?.message || 'Failed to initialize MapLibre GL engine');
    }

    return () => {
      if (activePopupRef.current) {
        activePopupRef.current.remove();
        activePopupRef.current = null;
      }
      Object.values(busMarkersRef.current).forEach((m) => m.remove());
      busMarkersRef.current = {};
      stopMarkersRef.current.forEach((m) => m.remove());
      stopMarkersRef.current = [];
      campusMarkersRef.current.forEach((m) => m.remove());
      campusMarkersRef.current = [];

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [createStopPopupContent, setupRouteGeoJsonLayers]);

  /**
   * Switch basemap style without watermarks
   */
  const handleStyleChange = (newStyle: MapStyleType) => {
    setCurrentStyle(newStyle);
    const map = mapInstanceRef.current;
    if (map) {
      map.setStyle(getMapLibreStyle(newStyle));
      map.once('style.load', () => {
        setupRouteGeoJsonLayers(map);
      });
    }
  };

  /**
   * Synchronize Bus Markers with live/simulated telemetry from props
   */
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapLoaded) return;

    routes.forEach((bus) => {
      const coords = normalizeCoordinates(bus.coordinates);
      if (!isValidCoordinates(coords)) return;

      const isRoute4 = bus.id === 'route-4';

      if (busMarkersRef.current[bus.id]) {
        const marker = busMarkersRef.current[bus.id];
        marker.setLngLat(coords);

        const popup = marker.getPopup();
        if (popup && popup.isOpen()) {
          popup.setHTML(createBusPopupContent(bus));
        }
      } else {
        const el = document.createElement('div');
        el.className = 'smartuni-bus-marker-wrapper';
        el.innerHTML = `
          <div class="smartuni-bus-marker-card ${
            isRoute4 ? 'smartuni-bus-marker-indigo' : 'smartuni-bus-marker-emerald'
          }">
            <div class="smartuni-bus-marker-pulse"></div>
            <span>🚌 ${bus.routeNumber}</span>
          </div>
        `;

        const popup = new maplibregl.Popup({ offset: [0, -18], closeButton: true }).setHTML(
          createBusPopupContent(bus)
        );

        el.addEventListener('click', () => {
          setSelectedBusData(bus);
          if (onSelectRoute) {
            onSelectRoute(bus.id);
          }
        });

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat(coords)
          .setPopup(popup)
          .addTo(map);

        busMarkersRef.current[bus.id] = marker;
      }
    });
  }, [routes, mapLoaded, selectedRouteId, createBusPopupContent, onSelectRoute]);

  /**
   * Update Route Line styles when selectedRouteId changes
   */
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapLoaded) return;

    Object.values(ALL_ROUTE_GEOMETRIES).forEach((geo) => {
      const layerCasingId = `casing-${geo.id}`;
      const layerLineId = `line-${geo.id}`;
      const layerGlowId = `glow-${geo.id}`;
      const isSelected = geo.id === selectedRouteId;

      if (map.getLayer(layerCasingId)) {
        map.setPaintProperty(layerCasingId, 'line-width', isSelected ? 9 : 5.5);
        map.setPaintProperty(layerCasingId, 'line-opacity', isSelected ? 0.95 : 0.6);
      }
      if (map.getLayer(layerLineId)) {
        map.setPaintProperty(layerLineId, 'line-width', isSelected ? 5.5 : 3.2);
        map.setPaintProperty(layerLineId, 'line-opacity', isSelected ? 1.0 : 0.65);
      }
      if (map.getLayer(layerGlowId)) {
        map.setPaintProperty(layerGlowId, 'line-opacity', isSelected ? 0.45 : 0.08);
      }
    });

    // Auto-fit to newly selected route
    handleFitRoute(selectedRouteId);
  }, [selectedRouteId, mapLoaded, handleFitRoute]);

  /**
   * Recenter view to Campus
   */
  const handleRecenterCampus = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo({
        center: CAMPUS_CENTER,
        zoom: 13.8,
        duration: 900,
      });
    }
  };

  /**
   * Recenter view to Active Bus
   */
  const handleFocusActiveBus = () => {
    if (mapInstanceRef.current && activeBus) {
      const coords = normalizeCoordinates(activeBus.coordinates);
      if (isValidCoordinates(coords)) {
        mapInstanceRef.current.flyTo({
          center: coords,
          zoom: 14.5,
          duration: 900,
        });
      }
    }
  };

  return (
    <div className={`smartuni-transport-map flex flex-col ${className}`} style={{ height }}>
      {/* Top Floating Control Bar - Fully Responsive on Desktop & Mobile */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pointer-events-none">
        {/* Left: Active Route Selector & Radar Status */}
        <div className="flex items-center justify-between sm:justify-start gap-2 pointer-events-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-800/90 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="hidden xs:inline">Live Transit Radar</span>
            <span className="xs:hidden">Radar</span>
          </div>

          <span className="text-slate-300 dark:text-slate-700">|</span>

          {/* Quick Route Switch Buttons */}
          <div className="flex items-center gap-1 shrink-0">
            {routes.map((r) => (
              <button
                key={r.id}
                onClick={() => onSelectRoute && onSelectRoute(r.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  selectedRouteId === r.id
                    ? r.id === 'route-4'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {r.routeNumber}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Map Style Switcher & Action Controls */}
        <div className="flex items-center justify-between sm:justify-end gap-1.5 pointer-events-auto overflow-x-auto no-scrollbar py-0.5">
          {/* Basemap Style Switcher */}
          <div className="flex items-center gap-0.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-1 rounded-xl border border-slate-200/90 dark:border-slate-800/90 shadow-sm shrink-0">
            {(['streets', 'dark', 'satellite'] as MapStyleType[]).map((st) => (
              <button
                key={st}
                onClick={() => handleStyleChange(st)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold capitalize transition-all ${
                  currentStyle === st
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Camera Action Buttons (Fit Route, Track Bus, Campus) */}
          <div className="flex items-center gap-1 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-1 rounded-xl border border-slate-200/90 dark:border-slate-800/90 shadow-sm shrink-0">
            <button
              onClick={() => handleFitRoute()}
              title="Fit entire active route in view"
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5 text-indigo-500" />
              <span className="hidden md:inline">Fit Route</span>
            </button>

            <button
              onClick={handleFocusActiveBus}
              title="Focus Active Bus Location"
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Navigation className="w-3.5 h-3.5 text-emerald-500" />
              <span className="hidden md:inline">Track Bus</span>
            </button>

            <button
              onClick={handleRecenterCampus}
              title="Recenter Map to SmartUni Campus"
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-purple-500" />
              <span className="hidden md:inline">Campus</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main MapLibre Canvas Container */}
      <div ref={mapContainerRef} className="smartuni-map-canvas flex-1" />

      {/* Bottom Floating Legend & Telemetry Pill */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
        {/* Legend */}
        <div className="pointer-events-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-800/90 shadow-sm flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-1 rounded-full bg-indigo-600"></span>
            <span className="font-semibold text-slate-900 dark:text-white">Route 4</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-1 rounded-full bg-emerald-600"></span>
            <span className="font-semibold text-slate-900 dark:text-white">Route 2</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Passed</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            <span>Upcoming</span>
          </div>
        </div>

        {/* Telemetry Status Note */}
        <div className="pointer-events-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-2.5 py-1 rounded-xl border border-slate-200/90 dark:border-slate-800/90 shadow-sm flex items-center gap-1.5 text-[10px] font-mono text-slate-500 dark:text-slate-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
          <span className="hidden sm:inline">LIVE CAMPUS TRANSIT RADAR</span>
          <span className="sm:hidden">LIVE GPS RADAR</span>
        </div>
      </div>

      {/* Error fallback if WebGL is unavailable */}
      {mapError && (
        <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center text-white space-y-3 z-30">
          <AlertCircle className="w-8 h-8 text-amber-400" />
          <h4 className="font-bold text-sm">Interactive Map Fallback</h4>
          <p className="text-xs text-slate-300 max-w-sm">
            {mapError}. Vehicle tracking is still accessible via the telemetry panel below.
          </p>
        </div>
      )}
    </div>
  );
};
