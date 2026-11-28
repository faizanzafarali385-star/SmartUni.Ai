import { BusRoute } from '../../types';

export interface BusStopLocation {
  name: string;
  time: string;
  passed: boolean;
  coordinates: [number, number]; // [lng, lat]
}

export interface RouteGeometry {
  id: string;
  routeNumber: string;
  routeName: string;
  color: string;
  activeColor: string;
  coordinates: [number, number][]; // [lng, lat][]
  stops: BusStopLocation[];
}

export interface CampusPOI {
  id: string;
  name: string;
  type: 'campus' | 'gate' | 'hostel' | 'sports';
  coordinates: [number, number]; // [lng, lat]
  description: string;
  icon?: string;
  isMain?: boolean;
}

export interface TransportMapProps {
  routes: BusRoute[];
  selectedRouteId: string;
  onSelectRoute?: (routeId: string) => void;
  className?: string;
  height?: string | number;
}
