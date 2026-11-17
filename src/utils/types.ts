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

export type RoutingAlgorithmId =
  | 'astar'
  | 'dijkstra'
  | 'bidirectional_astar'
  | 'bellman_ford'
  | 'greedy_bfs';

export interface AlgorithmInfo {
  id: RoutingAlgorithmId;
  name: string;
  shortName: string;
  timeComplexity: string;
  spaceComplexity: string;
  optimal: boolean;
  usesHeuristic: boolean;
  category: string;
  summary: string;
}

export const ALGORITHM_CATALOG: Record<RoutingAlgorithmId, AlgorithmInfo> = {
  astar: {
    id: 'astar',
    name: 'A* Search',
    shortName: 'A*',
    timeComplexity: 'O((V + E) log V) / O(b^d)',
    spaceComplexity: 'O(V)',
    optimal: true,
    usesHeuristic: true,
    category: 'Informed Heuristic Search',
    summary: 'Uses admissible Haversine distance heuristic h(n) to prune search toward destination while guaranteeing optimal cost.',
  },
  dijkstra: {
    id: 'dijkstra',
    name: "Dijkstra's Algorithm",
    shortName: 'Dijkstra',
    timeComplexity: 'O((V + E) log V)',
    spaceComplexity: 'O(V)',
    optimal: true,
    usesHeuristic: false,
    category: 'Uniform-Cost Greedy Search',
    summary: 'Expands lowest cumulative cost vertices radially from source using custom Binary Min-Heap; guaranteed optimal.',
  },
  bidirectional_astar: {
    id: 'bidirectional_astar',
    name: 'Bidirectional A*',
    shortName: 'Bi-A*',
    timeComplexity: 'O(b^(d/2))',
    spaceComplexity: 'O(V)',
    optimal: true,
    usesHeuristic: true,
    category: 'Meet-in-the-Middle Heuristic',
    summary: 'Searches simultaneously from origin and destination, drastically cutting explored vertices on large urban graphs.',
  },
  bellman_ford: {
    id: 'bellman_ford',
    name: 'Bellman-Ford',
    shortName: 'Bellman-Ford',
    timeComplexity: 'O(V · E)',
    spaceComplexity: 'O(V)',
    optimal: true,
    usesHeuristic: false,
    category: 'Dynamic Programming Relaxation',
    summary: 'Relaxes every edge up to |V|-1 passes without a priority queue; handles negative edge bonuses safely.',
  },
  greedy_bfs: {
    id: 'greedy_bfs',
    name: 'Greedy Best-First',
    shortName: 'Greedy BFS',
    timeComplexity: 'O((V + E) log V)',
    spaceComplexity: 'O(V)',
    optimal: false,
    usesHeuristic: true,
    category: 'Pure Heuristic Search',
    summary: 'Expands nodes closest to destination by h(n) alone. Minimal node visits, but does not guarantee lowest-cost path.',
  },
};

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
  trafficAware?: boolean;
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
  coordinates: [number, number][]; // [lng, lat]
  totalDistanceKm: number;
  totalDurationMin: number;
  trafficDelayMin?: number;
  turnCount: number;
  intersectionCount: number;
  hasTolls: boolean;
  tollFeeTotal: number;
  algorithmUsed: string;
  algorithmId: RoutingAlgorithmId;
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

export interface AlgorithmBenchmark {
  algorithmId: RoutingAlgorithmId;
  name: string;
  shortName: string;
  timeComplexity: string;
  spaceComplexity: string;
  optimalGuarantee: boolean;
  nodesVisited: number;
  edgesExplored: number;
  heapOperations: number;
  executionTimeMs: number;
  totalCost: number;
  distanceKm: number;
  durationMin: number;
  pathLength: number;
  found: boolean;
}

export interface AlgorithmComparisonReport {
  algoA: AlgorithmBenchmark;
  algoB: AlgorithmBenchmark;
  allBenchmarks: AlgorithmBenchmark[];
  winnerId: RoutingAlgorithmId;
  winnerName: string;
  verdictSummary: string;
  reasons: string[];
  graphVertexCount: number;
  graphEdgeCount: number;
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
