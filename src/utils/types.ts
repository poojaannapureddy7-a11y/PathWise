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
  | 'dijkstra'
  | 'bellman_ford'
  | 'greedy_bfs'
  | 'a_star'
  | 'bfs'
  | 'dfs';

export type FavouriteCategory =
  | 'Home'
  | 'College / University'
  | 'Workplace'
  | 'Frequently Visited'
  | 'Other';

export interface FavouritePlace {
  favourite_id: string;
  user_id: string;
  place_name: string;
  latitude: number;
  longitude: number;
  address: string;
  category: FavouriteCategory;
  created_at: string;
}

export interface AlgorithmInfo {
  id: RoutingAlgorithmId;
  name: string;
  shortName: string;
  mainApproach: string;
  optimalityLabel: string;
  timeComplexity: string;
  spaceComplexity: string;
  optimal: boolean;
  usesHeuristic: boolean;
  objectiveType: 'weighted' | 'unweighted';
  category: string;
  bestSuitedFor: string;
  summary: string;
}

export const ALGORITHM_CATALOG: Record<RoutingAlgorithmId, AlgorithmInfo> = {
  dijkstra: {
    id: 'dijkstra',
    name: "Dijkstra's Algorithm",
    shortName: 'Dijkstra',
    mainApproach: 'Weighted search',
    optimalityLabel: 'Yes, for non-negative weights',
    timeComplexity: 'O((V + E) log V)',
    spaceComplexity: 'O(V)',
    optimal: true,
    usesHeuristic: false,
    objectiveType: 'weighted',
    category: 'Uniform-Cost Greedy Search',
    bestSuitedFor: 'Weighted shortest-path & preference-cost routing',
    summary:
      'Explores vertices in increasing order of accumulated non-negative cost using a Binary Min-Heap; guaranteed optimal.',
  },
  bellman_ford: {
    id: 'bellman_ford',
    name: 'Bellman-Ford Algorithm',
    shortName: 'Bellman-Ford',
    mainApproach: 'Edge relaxation',
    optimalityLabel: 'Yes, if no negative cycle',
    timeComplexity: 'O(V · E)',
    spaceComplexity: 'O(V)',
    optimal: true,
    usesHeuristic: false,
    objectiveType: 'weighted',
    category: 'Dynamic Programming Relaxation',
    bestSuitedFor: 'Educational comparison & graphs with negative edge weights / cycle detection',
    summary:
      'Relaxes all edges up to |V|-1 passes without a priority queue and runs a |V|-th pass to detect negative-weight cycles.',
  },
  greedy_bfs: {
    id: 'greedy_bfs',
    name: 'Greedy Best-First Search',
    shortName: 'Greedy BFS',
    mainApproach: 'Heuristic-based',
    optimalityLabel: 'Not guaranteed',
    timeComplexity: 'O((V + E) log V)',
    spaceComplexity: 'O(V)',
    optimal: false,
    usesHeuristic: true,
    objectiveType: 'weighted',
    category: 'Pure Heuristic Search',
    bestSuitedFor: 'Demonstrating fast heuristic-guided exploration',
    summary:
      'Expands nodes that appear closest to destination using h(n) alone via Min-Heap. Fast exploration, but does not guarantee optimality.',
  },
  a_star: {
    id: 'a_star',
    name: 'A* Search Algorithm',
    shortName: 'A*',
    mainApproach: 'Cost + heuristic',
    optimalityLabel: 'Yes, with suitable heuristic',
    timeComplexity: 'Depends on heuristic',
    spaceComplexity: 'O(V)',
    optimal: true,
    usesHeuristic: true,
    objectiveType: 'weighted',
    category: 'Informed Best-First Search',
    bestSuitedFor: 'Heuristic-guided optimal navigation with fewer explored nodes',
    summary:
      'Minimizes f(n) = g(n) + h(n) using an admissible geographic heuristic in compatible cost units to prune away-facing nodes.',
  },
  bfs: {
    id: 'bfs',
    name: 'Breadth-First Search (BFS)',
    shortName: 'BFS',
    mainApproach: 'Level-by-level traversal',
    optimalityLabel: 'Minimum edges in unweighted graph',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    optimal: true,
    usesHeuristic: false,
    objectiveType: 'unweighted',
    category: 'Unweighted FIFO Traversal',
    bestSuitedFor: 'Unweighted minimum-edge (fewest road segments) routing',
    summary:
      'Uses a FIFO Queue to explore level by level, guaranteeing the fewest graph edges/road segments (ignores travel time & distance weights).',
  },
  dfs: {
    id: 'dfs',
    name: 'Depth-First Search (DFS)',
    shortName: 'DFS',
    mainApproach: 'Depth-first traversal',
    optimalityLabel: 'Not guaranteed (unweighted traversal)',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    optimal: false,
    usesHeuristic: false,
    objectiveType: 'unweighted',
    category: 'Unweighted LIFO Stack Traversal',
    bestSuitedFor: 'Reachability, topological connectivity & educational traversal comparison',
    summary:
      'Explores along a single branch as deep as possible using a LIFO Stack before backtracking. Finds a valid path if reachable, not shortest distance.',
  },
};

export type PreferenceProfile =
  | 'fastest'
  | 'shortest'
  | 'balanced'
  | 'less_traffic'
  | 'walking'
  | 'cycling'
  | 'avoid_tolls'
  | 'fewer_turns'
  | 'transit'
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
  preferLessTraffic?: boolean;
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

export interface TransitEdgeMetadata {
  lineType: 'metro' | 'bus' | 'walk_transfer';
  lineName: string;
  lineCode: string;
  lineColor: string;
  waitTimeMin: number;
  stopsCount: number;
  fareInr: number;
  intermediateStops?: string[];
}

export interface GraphEdge {
  from: string;
  to: string;
  name: string;
  distanceKm: number;
  travelTimeMin: number;
  roadType: 'highway' | 'arterial' | 'collector' | 'local' | 'scenic_park' | 'pedestrian' | 'transit_rail' | 'transit_bus';
  speedLimitKmh: number;
  turnPenalty: number; // 0 to 1
  isToll: boolean;
  tollFeeInr: number;
  walkSuitability: number; // 0 to 1
  cycleSuitability: number; // 0 to 1
  preferencePenalty: number; // 0 to 1
  coordinates?: [number, number][]; // [lng, lat]
  oneWay?: boolean;
  allowedModes?: TravelMode[];
  transitInfo?: TransitEdgeMetadata;
  customWeight?: number; // Used strictly in isolated negative-weight/cycle educational demos
}

export interface TurnInstruction {
  instruction: string;
  streetName: string;
  distanceKm: number;
  durationMin: number;
  type: 'straight' | 'turn_left' | 'turn_right' | 'slight_left' | 'slight_right' | 'u_turn' | 'arrive' | 'board_transit' | 'transfer_transit' | 'walk';
  lat: number;
  lng: number;
}

export interface RouteTrafficSegment {
  coordinates: [number, number][]; // [lng, lat]
  severity: 'low' | 'moderate' | 'heavy' | 'severe';
  colorHex: string;
  multiplier: number;
  streetName: string;
}

export interface TransitLeg {
  mode: 'walk' | 'metro' | 'bus';
  lineName: string;
  lineColor: string;
  fromStop: string;
  toStop: string;
  stopsCount: number;
  intermediateStops: string[];
  durationMin: number;
  waitTimeMin: number;
  distanceKm: number;
  fareInr: number;
}

export interface TransitDetails {
  isSimulated: boolean;
  networkLabel: string;
  startingStop: string;
  destinationStop: string;
  intermediateStops: string[];
  transfers: number;
  waitingTimeMin: number;
  walkingTimeMin: number;
  inVehicleTimeMin: number;
  estimatedFareInr: number;
  legs: TransitLeg[];
}

export interface RouteResult {
  id: string;
  title: string;
  tagline: string;
  pathNodeIds: string[];
  coordinates: [number, number][]; // [lng, lat]
  trafficSegments?: RouteTrafficSegment[];
  totalDistanceKm: number;
  totalDurationMin: number;
  trafficDelayMin?: number;
  trafficLevel?: 'low' | 'moderate' | 'heavy';
  turnCount: number;
  intersectionCount: number;
  edgeHops: number;
  isUnweighted?: boolean;
  hasTolls: boolean;
  tollFeeTotal: number;
  algorithmUsed: string;
  algorithmId: RoutingAlgorithmId;
  preferenceMatchScore: number; // 0 to 100%
  cost: number;
  recommendationReason: string;
  transitDetails?: TransitDetails;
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
  mainApproach: string;
  optimalityLabel: string;
  timeComplexity: string;
  spaceComplexity: string;
  optimalGuarantee: boolean;
  objectiveType: 'weighted' | 'unweighted';
  nodesVisited: number;
  edgesExplored: number;
  heapOperations: number;
  executionTimeMs: number;
  totalCost: number;
  distanceKm: number;
  durationMin: number;
  pathLength: number;
  edgeHops: number;
  found: boolean;
  negativeCycleDetected?: boolean;
  summaryNote: string;
}

export interface AlgorithmComparisonReport {
  algoA: AlgorithmBenchmark;
  algoB: AlgorithmBenchmark;
  allBenchmarks: AlgorithmBenchmark[];
  winnerId: RoutingAlgorithmId;
  winnerName: string;
  selectedObjective: 'weighted_cost' | 'shortest_distance' | 'heuristic_guided' | 'unweighted_min_edges' | 'greedy_exploration' | 'negative_weights';
  verdictSummary: string;
  reasons: string[];
  graphVertexCount: number;
  graphEdgeCount: number;
}

export interface VisualizerStep {
  stepNumber: number;
  type: 'select' | 'relax' | 'update_distance' | 'destination_reached' | 'negative_cycle' | 'done';
  currentNodeId: string;
  neighborNodeId?: string;
  edgeWeight?: number;
  tentativeDistance: number;
  heuristic?: number;
  fScore?: number;
  explanation: string;
  visitedNodes: string[];
  frontierNodes: string[];
  frontierDetails?: { id: string; priority: number; g?: number; h?: number }[];
  tentativeDistances: Record<string, number>;
  parentMap: Record<string, string>;
  heapOperations: number;
  dataStructureLabel?: string;
}

export type MapStyleMode = 'light' | 'dark' | 'satellite';

export interface ProviderRouteMetrics {
  distanceKm: number;
  durationMin: number;
  trafficDelayMin?: number;
  freeFlowDurationMin?: number;
  sourceLabel: 'TomTom Routing API' | 'Road Network Graph';
  travelMode: TravelMode;
  alternativesCount?: number;
  routeCoordinates?: [number, number][];
}

export interface SavedRoute {
  id: string;
  name: string;
  source: Place;
  destination: Place;
  preferences: RoutePreferences;
  algorithmId?: RoutingAlgorithmId;
  distanceKm: number;
  durationMin: number;
  cost?: number;
  coordinates?: [number, number][];
  trafficLevel?: 'low' | 'moderate' | 'heavy';
  savedAt: string;
}
