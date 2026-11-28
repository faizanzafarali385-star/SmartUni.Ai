import type { StyleSpecification } from 'maplibre-gl';
import { BusStopLocation, CampusPOI, RouteGeometry } from './transportMap.types';

// Campus Central Landmark
export const CAMPUS_CENTER: [number, number] = [77.4126, 23.2599]; // [lng, lat]

export const CAMPUS_POIS: CampusPOI[] = [
  {
    id: 'poi-main-campus',
    name: 'SmartUni Central Campus',
    type: 'campus',
    coordinates: [77.4126, 23.2599],
    description: 'Main Administrative, Academic & Transit Central Quadrangle',
    icon: '🎓',
    isMain: true,
  },
  {
    id: 'poi-gate-1',
    name: 'University Main Gate 1',
    type: 'gate',
    coordinates: [77.4110, 23.2585],
    description: 'Primary transit terminal & security checkpoint',
    icon: '🚪',
    isMain: false,
  },
  {
    id: 'poi-hostel-b',
    name: 'Aryabhatta Hostel (Block B)',
    type: 'hostel',
    coordinates: [77.4135, 23.2590],
    description: 'Student hostel residences & dining hall 2',
    icon: '🏠',
    isMain: false,
  },
  {
    id: 'poi-sports',
    name: 'University Sports Complex (Gate 3)',
    type: 'sports',
    coordinates: [77.4145, 23.2615],
    description: 'South campus entry & athletic grounds',
    icon: '⚽',
    isMain: false,
  },
];

// Route 4 ("North Campus Express") waypoint geometry
export const ROUTE_4_GEOMETRY: RouteGeometry = {
  id: 'route-4',
  routeNumber: 'Route 4',
  routeName: 'North Campus Express (Airport Road -> Campus Gate 1)',
  color: '#6366f1', // Indigo
  activeColor: '#4f46e5',
  coordinates: [
    [77.3550, 23.2980], // Airport Road Depot
    [77.3620, 23.2965],
    [77.3710, 23.2940],
    [77.3820, 23.2910], // Karond Chouraha
    [77.3870, 23.2845], // Live bus vicinity
    [77.3910, 23.2795],
    [77.3980, 23.2750], // Gandhi Nagar Square
    [77.4040, 23.2680],
    [77.4080, 23.2620],
    [77.4110, 23.2585], // University Main Gate
    [77.4135, 23.2590], // Hostel Block Quadrangle
  ],
  stops: [
    {
      name: 'Airport Road Depot',
      time: '07:45 AM',
      passed: true,
      coordinates: [77.3550, 23.2980],
    },
    {
      name: 'Karond Chouraha',
      time: '08:05 AM',
      passed: true,
      coordinates: [77.3820, 23.2910],
    },
    {
      name: 'Gandhi Nagar Square',
      time: '08:22 AM',
      passed: true,
      coordinates: [77.3980, 23.2750],
    },
    {
      name: 'University Main Gate',
      time: '08:30 AM',
      passed: false,
      coordinates: [77.4110, 23.2585],
    },
    {
      name: 'Hostel Block Quadrangle',
      time: '08:35 AM',
      passed: false,
      coordinates: [77.4135, 23.2590],
    },
  ],
};

// Route 2 ("South City Metro Link") waypoint geometry
export const ROUTE_2_GEOMETRY: RouteGeometry = {
  id: 'route-2',
  routeNumber: 'Route 2',
  routeName: 'South City Metro Link (MP Nagar -> Campus Gate 3)',
  color: '#10b981', // Emerald
  activeColor: '#059669',
  coordinates: [
    [77.4340, 23.2330], // MP Nagar Zone 1
    [77.4330, 23.2355],
    [77.4320, 23.2380], // Board Office Square
    [77.4290, 23.2425],
    [77.4250, 23.2480], // Link Road Stop 2
    [77.4210, 23.2530],
    [77.4170, 23.2580],
    [77.4145, 23.2615], // University Sports Complex
  ],
  stops: [
    {
      name: 'MP Nagar Zone 1',
      time: '07:40 AM',
      passed: true,
      coordinates: [77.4340, 23.2330],
    },
    {
      name: 'Board Office Square',
      time: '07:55 AM',
      passed: true,
      coordinates: [77.4320, 23.2380],
    },
    {
      name: 'Link Road Stop 2',
      time: '08:15 AM',
      passed: false,
      coordinates: [77.4250, 23.2480],
    },
    {
      name: 'University Sports Complex',
      time: '08:35 AM',
      passed: false,
      coordinates: [77.4145, 23.2615],
    },
  ],
};

export const ALL_ROUTE_GEOMETRIES: Record<string, RouteGeometry> = {
  'route-4': ROUTE_4_GEOMETRY,
  'route-2': ROUTE_2_GEOMETRY,
};

/**
 * Validates coordinate pair [lng, lat] or { lat, lng }
 */
export function isValidCoordinates(coord: any): boolean {
  if (!coord) return false;
  if (Array.isArray(coord) && coord.length >= 2) {
    const [lng, lat] = coord;
    return (
      typeof lng === 'number' &&
      typeof lat === 'number' &&
      !isNaN(lng) &&
      !isNaN(lat) &&
      lng >= -180 &&
      lng <= 180 &&
      lat >= -90 &&
      lat <= 90
    );
  }
  if (typeof coord === 'object' && coord.lat !== undefined && coord.lng !== undefined) {
    const { lat, lng } = coord;
    return (
      typeof lng === 'number' &&
      typeof lat === 'number' &&
      !isNaN(lng) &&
      !isNaN(lat) &&
      lng >= -180 &&
      lng <= 180 &&
      lat >= -90 &&
      lat <= 90
    );
  }
  return false;
}

/**
 * Normalizes input coordinate to [lng, lat]
 */
export function normalizeCoordinates(
  coord: { lat: number; lng: number } | [number, number]
): [number, number] {
  if (Array.isArray(coord)) {
    return [coord[0], coord[1]];
  }
  return [coord.lng, coord.lat];
}

export type MapStyleType = 'dark' | 'streets' | 'satellite';

/**
 * Builds reliable, zero-watermark MapLibre styles.
 * Uses public OpenStreetMap and ESRI tiles requiring zero API keys or authentication.
 */
export function getMapLibreStyle(styleType: MapStyleType | boolean = 'dark'): StyleSpecification {
  const mode: MapStyleType =
    typeof styleType === 'boolean' ? (styleType ? 'dark' : 'streets') : styleType;

  if (mode === 'streets') {
    return {
      version: 8,
      name: 'SmartUni Streets',
      sources: {
        'osm-tiles': {
          type: 'raster',
          tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
          tileSize: 256,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        },
      },
      layers: [
        {
          id: 'base-background',
          type: 'background',
          paint: {
            'background-color': '#f8fafc',
          },
        },
        {
          id: 'tiles-layer',
          type: 'raster',
          source: 'osm-tiles',
          minzoom: 0,
          maxzoom: 19,
        },
      ],
    };
  }

  if (mode === 'satellite') {
    return {
      version: 8,
      name: 'SmartUni Satellite',
      sources: {
        'sat-tiles': {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          attribution: '&copy; Esri, Maxar, Earthstar Geographics',
        },
        'sat-labels': {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          attribution: '',
        },
      },
      layers: [
        {
          id: 'base-background',
          type: 'background',
          paint: {
            'background-color': '#050811',
          },
        },
        {
          id: 'sat-tiles-layer',
          type: 'raster',
          source: 'sat-tiles',
          minzoom: 0,
          maxzoom: 19,
        },
        {
          id: 'sat-labels-layer',
          type: 'raster',
          source: 'sat-labels',
          minzoom: 0,
          maxzoom: 19,
        },
      ],
    };
  }

  // Default: Dark Gray Canvas (high contrast, zero watermarks, matching SmartUni dark theme)
  return {
    version: 8,
    name: 'SmartUni Dark Canvas',
    sources: {
      'dark-base-tiles': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        attribution: '&copy; Esri &copy; OpenStreetMap contributors',
      },
      'dark-reference-tiles': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        attribution: '',
      },
    },
    layers: [
      {
        id: 'base-background',
        type: 'background',
        paint: {
          'background-color': '#0b0f19',
        },
      },
      {
        id: 'dark-base-layer',
        type: 'raster',
        source: 'dark-base-tiles',
        minzoom: 0,
        maxzoom: 19,
      },
      {
        id: 'dark-ref-layer',
        type: 'raster',
        source: 'dark-reference-tiles',
        minzoom: 0,
        maxzoom: 19,
      },
    ],
  };
}
