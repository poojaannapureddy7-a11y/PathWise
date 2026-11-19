import { GraphNode, GraphEdge, TravelMode } from '../utils/types.ts';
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
  { id: 'node_kr_puram', name: 'KR Puram Hanging Bridge / OMR', lat: 13.0012, lng: 77.6765, type: 'junction' },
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
  { id: 'node_hsr_layout', name: 'HSR Layout Agara Lake Jn', lat: 12.9225, lng: 77.6468, type: 'junction' },
  { id: 'node_btm_layout_ring_rd', name: 'BTM Layout / Udupi Garden Jn', lat: 12.9165, lng: 77.6101, type: 'junction' },
  { id: 'node_silk_board_junction', name: 'Central Silk Board Flyover', lat: 12.9176, lng: 77.6238, type: 'junction' },
  { id: 'node_ecity_elevated_ramp', name: 'Elevated Expressway Toll Plaza (Hosur Rd)', lat: 12.8856, lng: 77.6412, type: 'toll_plaza' },
  { id: 'node_bommanahalli_hosur', name: 'Bommanahalli / Kudlu Gate (Surface)', lat: 12.8998, lng: 77.6285, type: 'junction' },
  { id: 'node_electronic_city_phase1', name: 'Electronic City Phase 1', lat: 12.8452, lng: 77.6602, type: 'landmark' },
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
    curvature?: number;
    oneWay?: boolean;
    allowedModes?: TravelMode[];
  } = {}
): GraphEdge {
  const fromNode = BENGALURU_NODES.find(n => n.id === from);
  const toNode = BENGALURU_NODES.find(n => n.id === to);

  const straightDist =
    fromNode && toNode
      ? haversineDistanceKm(
          { lat: fromNode.lat, lng: fromNode.lng },
          { lat: toNode.lat, lng: toNode.lng }
        )
      : 1.0;

  const curvature =
    options.curvature ??
    (roadType === 'highway'
      ? 1.06
      : roadType === 'scenic_park'
      ? 1.24
      : roadType === 'local'
      ? 1.09
      : 1.16);
  const distanceKm = Number((straightDist * curvature).toFixed(2));

  const practicalSpeed =
    roadType === 'highway'
      ? Math.max(38, speedLimitKmh * 0.78)
      : roadType === 'arterial'
      ? Math.max(20, speedLimitKmh * 0.62)
      : roadType === 'collector'
      ? Math.max(16, speedLimitKmh * 0.55)
      : Math.max(12, speedLimitKmh * 0.5);
  const travelTimeMin = Number(((distanceKm / practicalSpeed) * 60).toFixed(1));

  const isToll = options.isToll ?? false;
  const tollFeeInr = options.tollFeeInr ?? 0;

  let turnPenalty = options.turnPenalty;
  if (turnPenalty === undefined) {
    if (roadType === 'highway') turnPenalty = 0.03;
    else if (roadType === 'arterial') turnPenalty = 0.22;
    else if (roadType === 'collector') turnPenalty = 0.48;
    else if (roadType === 'scenic_park') turnPenalty = 0.32;
    else turnPenalty = 0.78;
  }

  let walkSuitability = options.walkSuitability;
  let cycleSuitability = options.cycleSuitability;

  if (walkSuitability === undefined) {
    if (roadType === 'scenic_park') walkSuitability = 0.96;
    else if (roadType === 'pedestrian') walkSuitability = 1.0;
    else if (roadType === 'local') walkSuitability = 0.82;
    else if (roadType === 'collector') walkSuitability = 0.65;
    else if (roadType === 'arterial') walkSuitability = 0.45;
    else walkSuitability = 0.05;
  }

  if (cycleSuitability === undefined) {
    if (roadType === 'scenic_park') cycleSuitability = 0.92;
    else if (roadType === 'local') cycleSuitability = 0.8;
    else if (roadType === 'collector') cycleSuitability = 0.65;
    else if (roadType === 'arterial') cycleSuitability = 0.4;
    else cycleSuitability = 0.05;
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
    oneWay: options.oneWay,
    allowedModes: options.allowedModes,
  };
}

export const BENGALURU_EDGES: GraphEdge[] = [
  // Central Core Connections
  createEdge('node_vidhana_soudha', 'node_high_court', 'Ambedkar Veedhi', 'arterial', 45, { walkSuitability: 0.9, cycleSuitability: 0.85, turnPenalty: 0.14 }),
  createEdge('node_high_court', 'node_chinnaswamy', 'Cubbon Road', 'arterial', 48, { turnPenalty: 0.16 }),
  createEdge('node_high_court', 'node_cubbon_park_inside', 'High Court Park Walkway', 'scenic_park', 24, { walkSuitability: 0.98, cycleSuitability: 0.95, turnPenalty: 0.38, allowedModes: ['walking', 'cycling'] }),
  createEdge('node_cubbon_park_inside', 'node_kasturba_cross', 'Kasturba Promenade', 'scenic_park', 24, { walkSuitability: 0.98, cycleSuitability: 0.95, turnPenalty: 0.36, allowedModes: ['walking', 'cycling'] }),
  createEdge('node_kasturba_cross', 'node_ub_city', 'Vittal Mallya Road', 'collector', 36, { walkSuitability: 0.82, cycleSuitability: 0.72, turnPenalty: 0.45 }),
  createEdge('node_ub_city', 'node_residency_road', 'Lavelle Road / Richmond Rd', 'local', 30, { turnPenalty: 0.72 }),
  createEdge('node_chinnaswamy', 'node_mg_road_metro', 'Mahatma Gandhi Road', 'arterial', 50, { walkSuitability: 0.7, turnPenalty: 0.12 }),
  createEdge('node_mg_road_metro', 'node_brigade_road_jn', 'Brigade Road (One-Way Southbound)', 'local', 26, { walkSuitability: 0.85, cycleSuitability: 0.6, turnPenalty: 0.78, oneWay: true }),
  createEdge('node_brigade_road_jn', 'node_residency_road', 'Residency Road Corridor', 'collector', 38, { turnPenalty: 0.52 }),
  createEdge('node_vidhana_soudha', 'node_hudson_circle', 'Nrupathunga Road', 'arterial', 44, { turnPenalty: 0.12 }),
  createEdge('node_hudson_circle', 'node_kasturba_cross', 'Corporation / Hudson link', 'local', 30, { turnPenalty: 0.68 }),
  createEdge('node_vidhana_soudha', 'node_anand_rao_circle', 'Seshadri Road', 'arterial', 48, { turnPenalty: 0.15 }),
  createEdge('node_vidhana_soudha', 'node_residency_road', 'Kasturba / Richmond Straight Link', 'arterial', 50, { turnPenalty: 0.04, curvature: 1.24 }),
  createEdge('node_anand_rao_circle', 'node_majestic_interchange', 'Subedar Chatram Road', 'collector', 35, { turnPenalty: 0.48 }),
  createEdge('node_hudson_circle', 'node_majestic_interchange', 'KG Road (One-Way Westbound)', 'local', 32, { turnPenalty: 0.7, oneWay: true }),

  // East Corridor (MG Rd / Ulsoor / Indiranagar / KR Puram / Old Airport / Whitefield)
  createEdge('node_mg_road_metro', 'node_trinity_circle', 'MG Road East Expressway', 'arterial', 55, { turnPenalty: 0.14 }),
  createEdge('node_trinity_circle', 'node_halasuru_lake', 'Ulsoor Lake Promenade Rd', 'scenic_park', 36, { walkSuitability: 0.86, cycleSuitability: 0.9, turnPenalty: 0.36, curvature: 1.24 }),
  createEdge('node_halasuru_lake', 'node_indiranagar_100ft', 'CMH Road Main', 'arterial', 48, { turnPenalty: 0.28, curvature: 1.16 }),
  createEdge('node_indiranagar_100ft', 'node_kr_puram', 'Old Madras Road (Indiranagar - KR Puram)', 'arterial', 62, { turnPenalty: 0.16, curvature: 1.18 }),
  createEdge('node_kr_puram', 'node_phoenix_marketcity', 'KR Puram - Whitefield Main Rd', 'arterial', 56, { turnPenalty: 0.18, curvature: 1.14 }),
  createEdge('node_kr_puram', 'node_marathahalli_bridge', 'Outer Ring Road (KR Puram - Marathahalli)', 'highway', 65, { turnPenalty: 0.06 }),
  createEdge('node_trinity_circle', 'node_domlur_flyover', 'Old Airport Road Access', 'arterial', 54, { turnPenalty: 0.08, curvature: 1.04 }),
  createEdge('node_domlur_flyover', 'node_indiranagar_100ft', 'Indiranagar 100 Feet Road', 'collector', 40, { walkSuitability: 0.75, cycleSuitability: 0.7, turnPenalty: 0.44 }),
  createEdge('node_domlur_flyover', 'node_old_airport_manipal', 'HAL Old Airport Road', 'arterial', 52, { turnPenalty: 0.06, curvature: 1.03 }),
  createEdge('node_old_airport_manipal', 'node_marathahalli_bridge', 'HAL Airport Straight Corridor', 'arterial', 54, { turnPenalty: 0.06, curvature: 1.03 }),
  createEdge('node_marathahalli_bridge', 'node_bellandur_ecospace', 'Outer Ring Road (ORR South)', 'arterial', 55, { turnPenalty: 0.14 }),
  createEdge('node_marathahalli_bridge', 'node_phoenix_marketcity', 'Whitefield Main Corridor', 'arterial', 46, { turnPenalty: 0.12, curvature: 1.04 }),
  createEdge('node_phoenix_marketcity', 'node_whitefield_itpb', 'ITPB Boulevard', 'arterial', 45, { turnPenalty: 0.18 }),

  // South Corridor (Lalbagh / Jayanagar / Koramangala / HSR / Silk Board / Electronic City)
  createEdge('node_hudson_circle', 'node_lalbagh_north', 'JC Road / Minerva Circle', 'local', 32, { turnPenalty: 0.68, curvature: 1.0 }),
  createEdge('node_residency_road', 'node_lalbagh_north', 'Richmond / Double Road Flyover', 'arterial', 50, { turnPenalty: 0.14 }),
  createEdge('node_residency_road', 'node_nimhans_hosur_rd', 'Richmond Flyover - Hosur Spine', 'highway', 56, { turnPenalty: 0.04, curvature: 1.26 }),
  createEdge('node_lalbagh_north', 'node_lalbagh_west', 'Lalbagh Botanical Perimeter', 'scenic_park', 28, { walkSuitability: 0.94, cycleSuitability: 0.92, turnPenalty: 0.35 }),
  createEdge('node_lalbagh_west', 'node_gandhi_bazaar', 'Bull Temple / Gandhi Bazaar Rd', 'collector', 34, { walkSuitability: 0.85, turnPenalty: 0.52 }),
  createEdge('node_gandhi_bazaar', 'node_south_end_circle', 'KR Road / South End', 'collector', 38, { turnPenalty: 0.46 }),
  createEdge('node_south_end_circle', 'node_jayanagar_4th_block', 'Jayanagar 11th Main', 'arterial', 42, { walkSuitability: 0.82, cycleSuitability: 0.78, turnPenalty: 0.28 }),
  createEdge('node_lalbagh_north', 'node_nimhans_hosur_rd', 'Hosur Main Road (Dairy Circle)', 'arterial', 44, { turnPenalty: 0.28, curvature: 1.0 }),
  createEdge('node_nimhans_hosur_rd', 'node_christ_university', 'Hosur Road / Christ Campus', 'arterial', 42, { turnPenalty: 0.26, curvature: 1.0 }),
  createEdge('node_christ_university', 'node_silk_board_junction', 'Hosur Main Road (Madiwala Surface)', 'local', 28, { turnPenalty: 0.48, curvature: 1.0, walkSuitability: 0.45, cycleSuitability: 0.4 }),
  createEdge('node_christ_university', 'node_koramangala_sony_world', 'Koramangala 80 Feet Road', 'collector', 38, { turnPenalty: 0.5 }),
  createEdge('node_koramangala_sony_world', 'node_domlur_flyover', 'Intermediate Ring Road (IRR)', 'arterial', 68, { turnPenalty: 0.24, curvature: 1.08 }),
  createEdge('node_koramangala_sony_world', 'node_hsr_layout', 'Agara / Koramangala 1st Block Link', 'arterial', 62, { turnPenalty: 0.24, walkSuitability: 0.75, cycleSuitability: 0.75, curvature: 1.08 }),
  createEdge('node_hsr_layout', 'node_bellandur_ecospace', 'Agara - Bellandur ORR Bypass', 'arterial', 55, { turnPenalty: 0.12 }),
  createEdge('node_hsr_layout', 'node_btm_layout_ring_rd', 'HSR 27th Main / Outer Ring Rd', 'arterial', 48, { turnPenalty: 0.22 }),
  createEdge('node_hsr_layout', 'node_bommanahalli_hosur', 'HSR Sector 2 - Kudlu Bypass Rd', 'collector', 46, { turnPenalty: 0.32, walkSuitability: 0.7, cycleSuitability: 0.75 }),
  createEdge('node_hsr_layout', 'node_ecity_elevated_ramp', 'Agara - Kudlu Elevated Ramp Access (Toll)', 'highway', 76, {
    isToll: true,
    tollFeeInr: 65,
    turnPenalty: 0.22,
    walkSuitability: 0.0,
    cycleSuitability: 0.0,
    curvature: 1.12,
    allowedModes: ['driving'],
  }),
  createEdge('node_koramangala_sony_world', 'node_silk_board_junction', 'Madiwala / Sarjapur Jn Link', 'collector', 40, { turnPenalty: 0.48 }),
  createEdge('node_jayanagar_4th_block', 'node_btm_layout_ring_rd', 'BTM 29th Main', 'collector', 36, { turnPenalty: 0.48 }),
  createEdge('node_jayanagar_4th_block', 'node_nice_road_south', 'Bannerghatta - NICE South Corridor', 'arterial', 58, { turnPenalty: 0.14, curvature: 1.18 }),
  createEdge('node_btm_layout_ring_rd', 'node_silk_board_junction', 'Outer Ring Road (BTM to Silk Board)', 'arterial', 48, { turnPenalty: 0.22 }),
  createEdge('node_silk_board_junction', 'node_bellandur_ecospace', 'Outer Ring Road East (ORR)', 'arterial', 48, { turnPenalty: 0.18 }),

  // Electronic City Access: Distinct Elevated Toll Corridor vs Surface Hosur Corridor
  createEdge('node_silk_board_junction', 'node_ecity_elevated_ramp', 'Electronic City Elevated Flyover (Toll)', 'highway', 88, {
    isToll: true,
    tollFeeInr: 65,
    turnPenalty: 0.02,
    walkSuitability: 0.0,
    cycleSuitability: 0.0,
    curvature: 1.18,
    allowedModes: ['driving'],
  }),
  createEdge('node_ecity_elevated_ramp', 'node_electronic_city_phase1', 'Electronic City Elevated Expressway (Toll)', 'highway', 88, {
    isToll: true,
    tollFeeInr: 0,
    turnPenalty: 0.02,
    walkSuitability: 0.0,
    cycleSuitability: 0.0,
    curvature: 1.18,
    allowedModes: ['driving'],
  }),
  createEdge('node_silk_board_junction', 'node_bommanahalli_hosur', 'Hosur Surface Rd (Silk Board - Bommanahalli)', 'local', 32, {
    isToll: false,
    tollFeeInr: 0,
    turnPenalty: 0.65,
    walkSuitability: 0.35,
    cycleSuitability: 0.4,
    curvature: 1.0,
  }),
  createEdge('node_bommanahalli_hosur', 'node_electronic_city_phase1', 'Hosur Surface Highway (Toll-Free)', 'arterial', 40, {
    isToll: false,
    tollFeeInr: 0,
    turnPenalty: 0.45,
    walkSuitability: 0.3,
    cycleSuitability: 0.35,
    curvature: 1.0,
  }),

  // NICE Toll Road southern bypass
  createEdge('node_electronic_city_phase1', 'node_nice_road_south', 'NICE Ring Road Expressway (South)', 'highway', 90, {
    isToll: true,
    tollFeeInr: 95,
    turnPenalty: 0.03,
    walkSuitability: 0.0,
    cycleSuitability: 0.0,
    allowedModes: ['driving'],
  }),

  // West Corridor
  createEdge('node_majestic_interchange', 'node_rajajinagar_dr_rajkumar', 'Okalipuram / Dr Rajkumar Rd', 'arterial', 45),
  createEdge('node_rajajinagar_dr_rajkumar', 'node_orion_mall', 'Brigade Gateway Link', 'collector', 40),
  createEdge('node_majestic_interchange', 'node_malleshwaram_8th_cross', 'Sampige Road Commercial', 'local', 32, { walkSuitability: 0.78, turnPenalty: 0.68 }),
  createEdge('node_malleshwaram_8th_cross', 'node_orion_mall', 'Margosa / Subhash Circle', 'collector', 35),
  createEdge('node_malleshwaram_8th_cross', 'node_sankey_tank', '18th Cross Margosa / Sankey', 'scenic_park', 30, { walkSuitability: 0.88, cycleSuitability: 0.88 }),
  createEdge('node_orion_mall', 'node_yeshwanthpur_jn', 'Tumkur Road Service Road', 'arterial', 45),
  createEdge('node_yeshwanthpur_jn', 'node_iisc_cv_raman', 'CV Raman Road Corridor', 'arterial', 50),
  createEdge('node_sankey_tank', 'node_iisc_cv_raman', 'Prof CNR Rao Circle link', 'collector', 40),

  // North Corridor
  createEdge('node_vidhana_soudha', 'node_bangalore_palace', 'Palace Cross Road', 'collector', 40),
  createEdge('node_anand_rao_circle', 'node_cantonment_station', 'Millers Road', 'arterial', 45),
  createEdge('node_cantonment_station', 'node_bangalore_palace', 'Jayamahal Road', 'arterial', 48),
  createEdge('node_cantonment_station', 'node_manyata_nagawara', 'Tannery / Nagawara Bypass (Hebbal Bypass)', 'arterial', 48, { turnPenalty: 0.34, curvature: 1.12 }),
  createEdge('node_bangalore_palace', 'node_mekhri_circle', 'Bellary Road / Ramanashree', 'arterial', 58, { turnPenalty: 0.14 }),
  createEdge('node_iisc_cv_raman', 'node_mekhri_circle', 'CV Raman Road East', 'arterial', 50),
  createEdge('node_mekhri_circle', 'node_hebbal_flyover', 'Bellary Road Expressway', 'highway', 70),
  createEdge('node_hebbal_flyover', 'node_manyata_nagawara', 'Outer Ring Road (Hebbal-Manyata)', 'arterial', 60, { turnPenalty: 0.14 }),
  createEdge('node_manyata_nagawara', 'node_kr_puram', 'ORR Nagawara - KR Puram', 'arterial', 56, { turnPenalty: 0.14 }),
  createEdge('node_manyata_nagawara', 'node_phoenix_marketcity', 'Ring Road Outer East Arc', 'arterial', 52),
  createEdge('node_hebbal_flyover', 'node_yelahanka_bypass', 'NH 44 Bellary Road (Yelahanka)', 'highway', 75),

  // Airport Routes
  createEdge('node_yelahanka_bypass', 'node_airport_toll_plaza', 'KIA Highway Expressway (Toll)', 'highway', 90, {
    isToll: true,
    tollFeeInr: 110,
    turnPenalty: 0.02,
    walkSuitability: 0.0,
    cycleSuitability: 0.0,
    allowedModes: ['driving'],
  }),
  createEdge('node_airport_toll_plaza', 'node_kempegowda_airport_t2', 'Terminal 2 Approach Expressway', 'highway', 75, {
    walkSuitability: 0.1,
    cycleSuitability: 0.1,
    allowedModes: ['driving'],
  }),
  createEdge('node_manyata_nagawara', 'node_kempegowda_airport_t2', 'Hennur / Bagalur Alternate Airport Rd (Toll-Free)', 'arterial', 54, {
    isToll: false,
    tollFeeInr: 0,
    turnPenalty: 0.35,
    walkSuitability: 0.3,
    cycleSuitability: 0.35,
  }),
];

export function isEdgeAllowedForMode(edge: GraphEdge, mode: TravelMode): boolean {
  if (edge.allowedModes && edge.allowedModes.length > 0) {
    return edge.allowedModes.includes(mode);
  }
  if (mode === 'walking') {
    return edge.walkSuitability > 0.1 && !edge.isToll;
  }
  if (mode === 'cycling') {
    return edge.cycleSuitability > 0.1 && !edge.isToll;
  }
  if (mode === 'driving') {
    return edge.roadType !== 'pedestrian';
  }
  return true;
}

export function buildBengaluruRoadGraph(mode?: TravelMode): Graph {
  const graph = new Graph();
  const activeEdges = mode
    ? BENGALURU_EDGES.filter(e => isEdgeAllowedForMode(e, mode))
    : BENGALURU_EDGES;

  const connectedNodeIds = new Set<string>();
  for (const edge of activeEdges) {
    connectedNodeIds.add(edge.from);
    connectedNodeIds.add(edge.to);
  }

  for (const node of BENGALURU_NODES) {
    if (!mode || connectedNodeIds.has(node.id)) {
      graph.addNode(node);
    }
  }

  for (const edge of activeEdges) {
    // Only driving mode enforces one-way motorized street restrictions; pedestrians & cyclists can traverse both ways
    const bidirectional = mode === 'driving' ? !edge.oneWay : true;
    graph.addEdge(edge, bidirectional);
  }

  return graph;
}
