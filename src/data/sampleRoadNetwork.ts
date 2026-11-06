import { GraphNode, GraphEdge } from '../utils/types.ts';
import { haversineDistanceKm } from '../utils/geoUtils.ts';
import { Graph } from '../algorithms/Graph.ts';

export const BENGALURU_NODES: GraphNode[] = [
  // Central Core
  { id: 'node_vidhana_soudha', name: 'Vidhana Soudha Junction', lat: 12.9796, lng: 77.5907, type: 'landmark' },
  { id: 'node_high_court', name: 'High Court / Attara Kacheri', lat: 12.9778, lng: 77.5927, type: 'junction' },
  { id: 'node_chinnaswamy', name: 'Chinnaswamy Stadium Circle', lat: 12.9788, lng: 77.5997, type: 'junction' },
  { id: 'node_cubbon_park_inside', name: 'Cubbon Park Promenade', lat: 12.9750, lng: 77.5929, type: 'landmark' },
  { id: 'node_kasturba_cross', name: 'Kasturba Road / Museum Jn', lat: 12.9730, lng: 77.5940, type: 'intersection' },
  { id: 'node_ub_city', name: 'UB City / Vittal Mallya Rd', lat: 12.9719, lng: 77.5958, type: 'junction' },
  { id: 'node_mg_road_metro', name: 'MG Road / Trinity Circle West', lat: 12.9756, lng: 77.6066, type: 'transit_hub' },
  { id: 'node_brigade_road_jn', name: 'MG Road / Brigade Road Jn', lat: 12.9740, lng: 77.6075, type: 'intersection' },
  { id: 'node_residency_road', name: 'Residency Road / Richmond Circle', lat: 12.9658, lng: 77.5982, type: 'intersection' },
  { id: 'node_hudson_circle', name: 'Hudson Circle / Corporation', lat: 12.9698, lng: 77.5873, type: 'junction' },
  { id: 'node_majestic_interchange', name: 'Majestic / KSR Railway Terminus', lat: 12.9772, lng: 77.5713, type: 'transit_hub' },
  { id: 'node_anand_rao_circle', name: 'Anand Rao Circle Flyover', lat: 12.9815, lng: 77.5772, type: 'junction' },

  // East Bengaluru
  { id: 'node_trinity_circle', name: 'Trinity Circle / Taj MG Road', lat: 12.9729, lng: 77.6205, type: 'junction' },
  { id: 'node_halasuru_lake', name: 'Ulsoor / Halasuru Lake Rd', lat: 12.9818, lng: 77.6212, type: 'junction' },
  { id: 'node_indiranagar_100ft', name: 'Indiranagar 100 Feet Road / CMH Jn', lat: 12.9784, lng: 77.6387, type: 'transit_hub' },
  { id: 'node_domlur_flyover', name: 'Domlur Flyover / Inner Ring Rd', lat: 12.9609, lng: 77.6386, type: 'junction' },
  { id: 'node_old_airport_manipal', name: 'Old Airport Rd / Manipal Hospital', lat: 12.9592, lng: 77.6499, type: 'intersection' },
  { id: 'node_marathahalli_bridge', name: 'Marathahalli Bridge Jn', lat: 12.9562, lng: 77.7011, type: 'junction' },
  { id: 'node_bellandur_ecospace', name: 'Bellandur ORR / Ecospace', lat: 12.9260, lng: 77.6833, type: 'junction' },
  { id: 'node_whitefield_itpb', name: 'Whitefield ITPB Main Road', lat: 12.9872, lng: 77.7376, type: 'junction' },
  { id: 'node_phoenix_marketcity', name: 'Phoenix Marketcity Whitefield Rd', lat: 12.9975, lng: 77.6967, type: 'junction' },

  // South Bengaluru
  { id: 'node_lalbagh_north', name: 'Lalbagh North Gate / Subbaiah Circle', lat: 12.9575, lng: 77.5878, type: 'junction' },
  { id: 'node_lalbagh_west', name: 'Lalbagh West Gate / Basavanagudi', lat: 12.9507, lng: 77.5848, type: 'junction' },
  { id: 'node_gandhi_bazaar', name: 'Gandhi Bazaar / Vidyarthi Bhavan', lat: 12.9431, lng: 77.5709, type: 'junction' },
  { id: 'node_south_end_circle', name: 'South End Circle Metro', lat: 12.9351, lng: 77.5779, type: 'transit_hub' },
  { id: 'node_jayanagar_4th_block', name: 'Jayanagar 4th Block Complex', lat: 12.9304, lng: 77.5801, type: 'junction' },
  { id: 'node_nimhans_hosur_rd', name: 'NIMHANS / Dairy Circle', lat: 12.9404, lng: 77.5985, type: 'junction' },
  { id: 'node_christ_university', name: 'Christ University Hosur Rd', lat: 12.9343, lng: 77.6061, type: 'junction' },
  { id: 'node_koramangala_sony_world', name: 'Koramangala 80ft Rd / Sony World', lat: 12.9364, lng: 77.6276, type: 'junction' },
  { id: 'node_btm_layout_ring_rd', name: 'BTM Layout / Udupi Garden Jn', lat: 12.9165, lng: 77.6101, type: 'junction' },
  { id: 'node_silk_board_junction', name: 'Central Silk Board Flyover', lat: 12.9176, lng: 77.6238, type: 'junction' },
  { id: 'node_electronic_city_phase1', name: 'Electronic City Toll Plaza / Phase 1', lat: 12.8452, lng: 77.6602, type: 'toll_plaza' },
  { id: 'node_nice_road_south', name: 'NICE Road South Interchange', lat: 12.8710, lng: 77.5450, type: 'toll_plaza' },

  // West Bengaluru
  { id: 'node_rajajinagar_dr_rajkumar', name: 'Dr Rajkumar Rd / Rajajinagar', lat: 13.0012, lng: 77.5562, type: 'junction' },
  { id: 'node_orion_mall', name: 'Orion Mall / Brigade Gateway', lat: 13.0112, lng: 77.5550, type: 'junction' },
  { id: 'node_malleshwaram_8th_cross', name: 'Malleshwaram 8th Cross CTR', lat: 12.9987, lng: 77.5714, type: 'junction' },
  { id: 'node_sankey_tank', name: 'Sankey Tank / Sadashivanagar', lat: 13.0102, lng: 77.5752, type: 'landmark' },
  { id: 'node_yeshwanthpur_jn', name: 'Yeshwanthpur Junction Terminus', lat: 13.0238, lng: 77.5501, type: 'transit_hub' },
  { id: 'node_iisc_cv_raman', name: 'IISc Main Gate / CV Raman Rd', lat: 13.0219, lng: 77.5671, type: 'landmark' },

  // North Bengaluru
  { id: 'node_mekhri_circle', name: 'Mekhri Circle Underpass', lat: 13.0076, lng: 77.5843, type: 'junction' },
  { id: 'node_bangalore_palace', name: 'Bangalore Palace Gate', lat: 12.9988, lng: 77.5921, type: 'landmark' },
  { id: 'node_cantonment_station', name: 'Bengaluru Cantonment Railway Station', lat: 12.9936, lng: 77.5982, type: 'transit_hub' },
  { id: 'node_hebbal_flyover', name: 'Hebbal Flyover Interchange', lat: 13.0358, lng: 77.5970, type: 'junction' },
  { id: 'node_manyata_nagawara', name: 'Manyata Tech Park / Nagawara Jn', lat: 13.0475, lng: 77.6206, type: 'junction' },
  { id: 'node_yelahanka_bypass', name: 'Yelahanka Bypass / Bellary Rd', lat: 13.1007, lng: 77.5963, type: 'junction' },
  { id: 'node_airport_toll_plaza', name: 'Kempegowda Airport Toll Plaza', lat: 13.1850, lng: 77.6750, type: 'toll_plaza' },
  { id: 'node_kempegowda_airport_t2', name: 'Kempegowda Airport Terminal 2', lat: 13.1986, lng: 77.7066, type: 'transit_hub' },
];

/**
 * Generates an edge between two node IDs with realistic distance, travel time, and profile suitability.
 */
function createEdge(
  from: string,
  to: string,
  name: string,
  roadType: GraphEdge['roadType'],
  speedLimitKmh: number,
  options: {
    isToll?: boolean;
    tollFeeInr?: number;
    turnPenalty?: number;
    walkSuitability?: number;
    cycleSuitability?: number;
    preferencePenalty?: number;
  } = {}
): GraphEdge {
  const fromNode = BENGALURU_NODES.find(n => n.id === from);
  const toNode = BENGALURU_NODES.find(n => n.id === to);

  const straightDist = fromNode && toNode
    ? haversineDistanceKm({ lat: fromNode.lat, lng: fromNode.lng }, { lat: toNode.lat, lng: toNode.lng })
    : 1.0;

  // Road curvature factor: city roads are usually 1.15 - 1.3x straight-line distance
  const curvature = roadType === 'highway' ? 1.08 : roadType === 'scenic_park' ? 1.25 : 1.18;
  const distanceKm = Number((straightDist * curvature).toFixed(2));

  // Avg practical speed in Bengaluru city traffic: ~60% of speed limit during peak/moderate flow
  const practicalSpeed = Math.max(12, speedLimitKmh * 0.65);
  const travelTimeMin = Number(((distanceKm / practicalSpeed) * 60).toFixed(1));

  const isToll = options.isToll ?? false;
  const tollFeeInr = options.tollFeeInr ?? 0;
  const turnPenalty = options.turnPenalty ?? 0.15;

  let walkSuitability = options.walkSuitability;
  let cycleSuitability = options.cycleSuitability;

  if (walkSuitability === undefined) {
    if (roadType === 'scenic_park') walkSuitability = 0.95;
    else if (roadType === 'pedestrian') walkSuitability = 1.0;
    else if (roadType === 'local') walkSuitability = 0.8;
    else if (roadType === 'collector') walkSuitability = 0.65;
    else if (roadType === 'arterial') walkSuitability = 0.45;
    else walkSuitability = 0.05; // highway
  }

  if (cycleSuitability === undefined) {
    if (roadType === 'scenic_park') cycleSuitability = 0.9;
    else if (roadType === 'local') cycleSuitability = 0.8;
    else if (roadType === 'collector') cycleSuitability = 0.65;
    else if (roadType === 'arterial') cycleSuitability = 0.4;
    else cycleSuitability = 0.05; // highway
  }

  return {
    from,
    to,
    name,
    distanceKm,
    travelTimeMin,
    roadType,
    speedLimitKmh,
    turnPenalty,
    isToll,
    tollFeeInr,
    walkSuitability,
    cycleSuitability,
    preferencePenalty: options.preferencePenalty ?? 0,
  };
}

export const BENGALURU_EDGES: GraphEdge[] = [
  // Central Core Connections
  createEdge('node_vidhana_soudha', 'node_high_court', 'Ambedkar Veedhi', 'arterial', 40, { walkSuitability: 0.9, cycleSuitability: 0.85 }),
  createEdge('node_high_court', 'node_chinnaswamy', 'Cubbon Road', 'arterial', 45),
  createEdge('node_high_court', 'node_cubbon_park_inside', 'High Court Park Walkway', 'scenic_park', 25, { walkSuitability: 0.98, cycleSuitability: 0.95, turnPenalty: 0.05 }),
  createEdge('node_cubbon_park_inside', 'node_kasturba_cross', 'Kasturba Promenade', 'scenic_park', 25, { walkSuitability: 0.98, cycleSuitability: 0.95 }),
  createEdge('node_kasturba_cross', 'node_ub_city', 'Vittal Mallya Road', 'arterial', 40, { walkSuitability: 0.8, cycleSuitability: 0.7 }),
  createEdge('node_ub_city', 'node_residency_road', 'Lavelle Road / Richmond Rd', 'collector', 40),
  createEdge('node_chinnaswamy', 'node_mg_road_metro', 'Mahatma Gandhi Road', 'arterial', 45, { walkSuitability: 0.7 }),
  createEdge('node_mg_road_metro', 'node_brigade_road_jn', 'Brigade Road Promenade', 'local', 30, { walkSuitability: 0.85, cycleSuitability: 0.6 }),
  createEdge('node_brigade_road_jn', 'node_residency_road', 'Residency Road Corridor', 'arterial', 45),
  createEdge('node_vidhana_soudha', 'node_hudson_circle', 'Nrupathunga Road', 'arterial', 40),
  createEdge('node_hudson_circle', 'node_kasturba_cross', 'Corporation / Hudson link', 'collector', 35),
  createEdge('node_vidhana_soudha', 'node_anand_rao_circle', 'Seshadri Road', 'arterial', 45),
  createEdge('node_anand_rao_circle', 'node_majestic_interchange', 'Subedar Chatram Road', 'arterial', 35),
  createEdge('node_majestic_interchange', 'node_hudson_circle', 'KG Road (Kempegowda Rd)', 'arterial', 35),

  // East Corridor (MG Rd -> Indiranagar -> Domlur -> Marathahalli -> Whitefield)
  createEdge('node_mg_road_metro', 'node_trinity_circle', 'MG Road East Expressway', 'arterial', 50),
  createEdge('node_trinity_circle', 'node_halasuru_lake', 'Ulsoor Lake Promenade Rd', 'collector', 40, { walkSuitability: 0.8, cycleSuitability: 0.85 }),
  createEdge('node_halasuru_lake', 'node_indiranagar_100ft', 'CMH Road Main', 'arterial', 40),
  createEdge('node_trinity_circle', 'node_domlur_flyover', 'Old Airport Road Access', 'arterial', 50),
  createEdge('node_domlur_flyover', 'node_indiranagar_100ft', 'Indiranagar 100 Feet Road', 'arterial', 45, { walkSuitability: 0.75, cycleSuitability: 0.7 }),
  createEdge('node_domlur_flyover', 'node_old_airport_manipal', 'HAL Old Airport Road', 'arterial', 50),
  createEdge('node_old_airport_manipal', 'node_marathahalli_bridge', 'HAL Airport Corridor', 'arterial', 55),
  createEdge('node_marathahalli_bridge', 'node_bellandur_ecospace', 'Outer Ring Road (ORR South)', 'arterial', 55),
  createEdge('node_marathahalli_bridge', 'node_phoenix_marketcity', 'Whitefield Main Corridor', 'arterial', 50),
  createEdge('node_phoenix_marketcity', 'node_whitefield_itpb', 'ITPB Boulevard', 'arterial', 45),

  // South Corridor (Lalbagh -> Jayanagar -> Koramangala -> Silk Board -> Electronic City)
  createEdge('node_hudson_circle', 'node_lalbagh_north', 'JC Road / Minerva Circle', 'arterial', 40),
  createEdge('node_residency_road', 'node_lalbagh_north', 'Richmond / Double Road Flyover', 'arterial', 45),
  createEdge('node_lalbagh_north', 'node_lalbagh_west', 'Lalbagh Perimeter Road', 'scenic_park', 30, { walkSuitability: 0.9, cycleSuitability: 0.9 }),
  createEdge('node_lalbagh_west', 'node_gandhi_bazaar', 'Bull Temple / Gandhi Bazaar Rd', 'collector', 35, { walkSuitability: 0.85 }),
  createEdge('node_gandhi_bazaar', 'node_south_end_circle', 'KR Road / South End', 'arterial', 40),
  createEdge('node_south_end_circle', 'node_jayanagar_4th_block', 'Jayanagar 11th Main', 'arterial', 40, { walkSuitability: 0.8, cycleSuitability: 0.75 }),
  createEdge('node_lalbagh_north', 'node_nimhans_hosur_rd', 'Hosur Main Road (Dairy Circle)', 'arterial', 45),
  createEdge('node_nimhans_hosur_rd', 'node_christ_university', 'Hosur Road / Christ Campus', 'arterial', 50),
  createEdge('node_christ_university', 'node_koramangala_sony_world', 'Koramangala 80 Feet Road', 'arterial', 45),
  createEdge('node_koramangala_sony_world', 'node_domlur_flyover', 'Intermediate Ring Road (IRR)', 'arterial', 50),
  createEdge('node_koramangala_sony_world', 'node_silk_board_junction', 'Sarjapur Rd / Madiwala link', 'arterial', 45),
  createEdge('node_jayanagar_4th_block', 'node_btm_layout_ring_rd', 'BTM 29th Main', 'collector', 35),
  createEdge('node_btm_layout_ring_rd', 'node_silk_board_junction', 'Outer Ring Road (BTM to Silk Board)', 'arterial', 50),
  createEdge('node_silk_board_junction', 'node_bellandur_ecospace', 'Outer Ring Road East (ORR)', 'arterial', 50),

  // Electronic City Access (Surface Road Free vs Elevated Expressway Toll)
  createEdge('node_silk_board_junction', 'node_electronic_city_phase1', 'Electronic City Elevated Expressway (Toll)', 'highway', 80, {
    isToll: true,
    tollFeeInr: 65,
    turnPenalty: 0.02,
    walkSuitability: 0.0,
    cycleSuitability: 0.0,
  }),
  createEdge('node_silk_board_junction', 'node_electronic_city_phase1', 'Hosur Road Surface Highway (Toll-Free)', 'arterial', 45, {
    isToll: false,
    tollFeeInr: 0,
    turnPenalty: 0.25,
    walkSuitability: 0.2,
    cycleSuitability: 0.25,
  }),

  // NICE Toll Road southern bypass
  createEdge('node_electronic_city_phase1', 'node_nice_road_south', 'NICE Ring Road Expressway (South)', 'highway', 90, {
    isToll: true,
    tollFeeInr: 95,
    turnPenalty: 0.02,
    walkSuitability: 0.0,
    cycleSuitability: 0.0,
  }),

  // West Corridor (Majestic -> Rajajinagar -> Malleshwaram -> Orion Mall -> Yeshwanthpur)
  createEdge('node_majestic_interchange', 'node_rajajinagar_dr_rajkumar', 'Okalipuram / Dr Rajkumar Rd', 'arterial', 45),
  createEdge('node_rajajinagar_dr_rajkumar', 'node_orion_mall', 'Brigade Gateway Link', 'collector', 40),
  createEdge('node_majestic_interchange', 'node_malleshwaram_8th_cross', 'Sampige Road Commercial', 'arterial', 40, { walkSuitability: 0.7 }),
  createEdge('node_malleshwaram_8th_cross', 'node_orion_mall', 'Margosa / Subhash Circle', 'collector', 35),
  createEdge('node_malleshwaram_8th_cross', 'node_sankey_tank', '18th Cross Margosa / Sankey', 'collector', 35, { walkSuitability: 0.85, cycleSuitability: 0.85 }),
  createEdge('node_orion_mall', 'node_yeshwanthpur_jn', 'Tumkur Road Service Road', 'arterial', 45),
  createEdge('node_yeshwanthpur_jn', 'node_iisc_cv_raman', 'CV Raman Road Corridor', 'arterial', 50),
  createEdge('node_sankey_tank', 'node_iisc_cv_raman', 'Prof CNR Rao Circle link', 'collector', 40),

  // North Corridor (Palace -> Mekhri Circle -> Hebbal -> Manyata -> Airport)
  createEdge('node_vidhana_soudha', 'node_bangalore_palace', 'Palace Cross Road', 'collector', 40),
  createEdge('node_anand_rao_circle', 'node_cantonment_station', 'Millers Road', 'arterial', 45),
  createEdge('node_cantonment_station', 'node_bangalore_palace', 'Jayamahal Road', 'arterial', 45),
  createEdge('node_bangalore_palace', 'node_mekhri_circle', 'Bellary Road / Ramanashree', 'arterial', 55),
  createEdge('node_iisc_cv_raman', 'node_mekhri_circle', 'CV Raman Road East', 'arterial', 50),
  createEdge('node_mekhri_circle', 'node_hebbal_flyover', 'Bellary Road Expressway', 'highway', 65),
  createEdge('node_hebbal_flyover', 'node_manyata_nagawara', 'Outer Ring Road (Hebbal-Manyata)', 'arterial', 60),
  createEdge('node_manyata_nagawara', 'node_phoenix_marketcity', 'Ring Road Outer East Arc', 'arterial', 50),
  createEdge('node_hebbal_flyover', 'node_yelahanka_bypass', 'NH 44 Bellary Road (Yelahanka)', 'highway', 70),

  // Airport Routes: Airport Expressway (Toll) vs Alternate Road (Toll-Free)
  createEdge('node_yelahanka_bypass', 'node_airport_toll_plaza', 'KIA Highway Expressway (Toll)', 'highway', 85, {
    isToll: true,
    tollFeeInr: 110,
    turnPenalty: 0.02,
    walkSuitability: 0.0,
    cycleSuitability: 0.0,
  }),
  createEdge('node_airport_toll_plaza', 'node_kempegowda_airport_t2', 'Terminal 2 Approach Expressway', 'highway', 70, {
    walkSuitability: 0.1,
    cycleSuitability: 0.1,
  }),
  createEdge('node_manyata_nagawara', 'node_kempegowda_airport_t2', 'Hennur / Bagalur Alternate Airport Rd (Toll-Free)', 'arterial', 55, {
    isToll: false,
    tollFeeInr: 0,
    turnPenalty: 0.35,
    walkSuitability: 0.3,
    cycleSuitability: 0.35,
  }),
];

/**
 * Builds and returns the initialized Graph instance.
 */
export function buildBengaluruRoadGraph(): Graph {
  const graph = new Graph();

  for (const node of BENGALURU_NODES) {
    graph.addNode(node);
  }

  for (const edge of BENGALURU_EDGES) {
    graph.addEdge(edge, true);
  }

  return graph;
}
