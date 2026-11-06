export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface Place {
  id: string;
  name: string;
  category: 'landmark' | 'metro' | 'park' | 'food' | 'college' | 'shopping' | 'hospital' | 'tech_park' | 'transit' | 'hotel';
  categoryLabel: string;
  address: string;
  lat: number;
  lng: number;
  description?: string;
  rating?: number;
  isPopular?: boolean;
}

export type TravelMode = 'driving' | 'cycling' | 'walking' | 'transit';

export type PreferenceProfile =
  | 'fastest'
  | 'shortest'
  | 'balanced'
  | 'walking'
  | 'cycling'
  | 'avoid_tolls'
  | 'fewer_turns'
  | 'custom';

export interface RoutePreferences {
  profile: PreferenceProfile;
  distanceWeight: number; // 0 to 1
  timeWeight: number; // 0 to 1
  turnWeight: number; // 0 to 1
  preferenceWeight: number; // 0 to 1
  avoidTolls: boolean;
  avoidHighways: boolean;
  preferParks: boolean;
  preferCyclePaths: boolean;
  preferPedestrian: boolean;
  travelMode: TravelMode;
}

export interface GraphNode {
  id: string;
  name: string;
  lat: number;
  lng: number;
  type?: 'intersection' | 'landmark' | 'junction' | 'toll_plaza' | 'transit_hub';
  elevation?: number;
}

export interface GraphEdge {
  from: string;
  to: string;
  name: string;
  distanceKm: number;
  travelTimeMin: number;
  roadType: 'highway' | 'arterial' | 'collector' | 'local' | 'scenic_park' | 'pedestrian';
  speedLimitKmh: number;
  turnPenalty: number; // 0 to 1
  isToll: boolean;
  tollFeeInr: number;
  walkSuitability: number; // 0 to 1
  cycleSuitability: number; // 0 to 1
  preferencePenalty: number; // 0 to 1
  coordinates?: [number, number][]; // [lng, lat]
}

export interface TurnInstruction {
  instruction: string;
  streetName: string;
  distanceKm: number;
  durationMin: number;
  type: 'straight' | 'turn_left' | 'turn_right' | 'slight_left' | 'slight_right' | 'u_turn' | 'arrive';
  lat: number;
  lng: number;
}

export interface RouteResult {
  id: string;
  title: string;
  tagline: string;
  pathNodeIds: string[];
  coordinates: [number, number][]; // [lng, lat] for MapLibre GeoJSON
  totalDistanceKm: number;
  totalDurationMin: number;
  turnCount: number;
  intersectionCount: number;
  hasTolls: boolean;
  tollFeeTotal: number;
  algorithmUsed: 'Dijkstra' | 'A* Search';
  preferenceMatchScore: number; // 0 to 100%
  cost: number;
  instructions: TurnInstruction[];
  costBreakdown: {
    distanceCost: number;
    timeCost: number;
    turnCost: number;
    preferenceCost: number;
  };
}

export interface VisualizerStep {
  stepNumber: number;
  type: 'select' | 'relax' | 'update_distance' | 'destination_reached' | 'done';
  currentNodeId: string;
  neighborNodeId?: string;
  edgeWeight?: number;
  tentativeDistance: number;
  heuristic?: number;
  explanation: string;
  visitedNodes: string[];
  frontierNodes: string[];
  tentativeDistances: Record<string, number>;
  parentMap: Record<string, string>;
  heapOperations: number;
}

export interface SavedRoute {
  id: string;
  name: string;
  source: Place;
  destination: Place;
  preferences: RoutePreferences;
  distanceKm: number;
  durationMin: number;
  savedAt: string;
}
