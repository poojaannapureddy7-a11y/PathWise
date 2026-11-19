import { Graph } from '../algorithms/Graph.ts';
import { GraphEdge, TransitEdgeMetadata } from '../utils/types.ts';
import { haversineDistanceKm } from '../utils/geoUtils.ts';
import { BENGALURU_NODES } from './sampleRoadNetwork.ts';

export const TRANSIT_NETWORK_LABEL =
  'Sample Bengaluru Transit Network (Simulated Namma Metro & BMTC)';

function createTransitEdge(
  from: string,
  to: string,
  name: string,
  transitInfo: TransitEdgeMetadata,
  speedKmh: number
): GraphEdge {
  const fromNode = BENGALURU_NODES.find(n => n.id === from);
  const toNode = BENGALURU_NODES.find(n => n.id === to);

  const straightDist =
    fromNode && toNode
      ? haversineDistanceKm(
          { lat: fromNode.lat, lng: fromNode.lng },
          { lat: toNode.lat, lng: toNode.lng }
        )
      : 1.2;

  const curvature = transitInfo.lineType === 'metro' ? 1.08 : transitInfo.lineType === 'bus' ? 1.16 : 1.05;
  const distanceKm = Number((straightDist * curvature).toFixed(2));
  const travelTimeMin = Number(Math.max(1.5, (distanceKm / speedKmh) * 60).toFixed(1));

  return {
    from,
    to,
    name,
    distanceKm,
    travelTimeMin,
    roadType:
      transitInfo.lineType === 'metro'
        ? 'transit_rail'
        : transitInfo.lineType === 'bus'
        ? 'transit_bus'
        : 'pedestrian',
    speedLimitKmh: speedKmh,
    turnPenalty: transitInfo.lineType === 'metro' ? 0.04 : transitInfo.lineType === 'bus' ? 0.18 : 0.25,
    isToll: false,
    tollFeeInr: 0,
    walkSuitability: transitInfo.lineType === 'walk_transfer' ? 1.0 : 0.7,
    cycleSuitability: 0.4,
    preferencePenalty: transitInfo.lineType === 'walk_transfer' ? 0.35 : 0.05,
    allowedModes: ['transit'],
    transitInfo,
  };
}

export const BENGALURU_TRANSIT_EDGES: GraphEdge[] = [
  // Namma Metro Purple Line (East-West)
  createTransitEdge(
    'node_majestic_interchange',
    'node_vidhana_soudha',
    'Namma Metro Purple Line (Majestic – Vidhana Soudha)',
    {
      lineType: 'metro',
      lineName: 'Purple Line Metro',
      lineCode: 'METRO-P',
      lineColor: '#A855F7',
      waitTimeMin: 4,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['Sir M. Visvesvaraya Station'],
    },
    46
  ),
  createTransitEdge(
    'node_vidhana_soudha',
    'node_mg_road_metro',
    'Namma Metro Purple Line (Vidhana Soudha – MG Road)',
    {
      lineType: 'metro',
      lineName: 'Purple Line Metro',
      lineCode: 'METRO-P',
      lineColor: '#A855F7',
      waitTimeMin: 3,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['Cubbon Park Metro'],
    },
    46
  ),
  createTransitEdge(
    'node_mg_road_metro',
    'node_trinity_circle',
    'Namma Metro Purple Line (MG Road – Trinity)',
    {
      lineType: 'metro',
      lineName: 'Purple Line Metro',
      lineCode: 'METRO-P',
      lineColor: '#A855F7',
      waitTimeMin: 3,
      stopsCount: 1,
      fareInr: 12,
      intermediateStops: [],
    },
    46
  ),
  createTransitEdge(
    'node_trinity_circle',
    'node_halasuru_lake',
    'Namma Metro Purple Line (Trinity – Halasuru)',
    {
      lineType: 'metro',
      lineName: 'Purple Line Metro',
      lineCode: 'METRO-P',
      lineColor: '#A855F7',
      waitTimeMin: 3,
      stopsCount: 1,
      fareInr: 12,
      intermediateStops: [],
    },
    46
  ),
  createTransitEdge(
    'node_halasuru_lake',
    'node_indiranagar_100ft',
    'Namma Metro Purple Line (Halasuru – Indiranagar)',
    {
      lineType: 'metro',
      lineName: 'Purple Line Metro',
      lineCode: 'METRO-P',
      lineColor: '#A855F7',
      waitTimeMin: 3,
      stopsCount: 1,
      fareInr: 15,
      intermediateStops: [],
    },
    48
  ),
  createTransitEdge(
    'node_indiranagar_100ft',
    'node_kr_puram',
    'Namma Metro Purple Line (Indiranagar – KR Puram)',
    {
      lineType: 'metro',
      lineName: 'Purple Line Metro',
      lineCode: 'METRO-P',
      lineColor: '#A855F7',
      waitTimeMin: 4,
      stopsCount: 3,
      fareInr: 25,
      intermediateStops: ['Swami Vivekananda Rd', 'Baiyappanahalli', 'Benniganahalli'],
    },
    52
  ),
  createTransitEdge(
    'node_kr_puram',
    'node_phoenix_marketcity',
    'Namma Metro Purple Line (KR Puram – Garudacharpalya)',
    {
      lineType: 'metro',
      lineName: 'Purple Line Metro',
      lineCode: 'METRO-P',
      lineColor: '#A855F7',
      waitTimeMin: 4,
      stopsCount: 2,
      fareInr: 20,
      intermediateStops: ['Singayyanapalya'],
    },
    50
  ),
  createTransitEdge(
    'node_phoenix_marketcity',
    'node_whitefield_itpb',
    'Namma Metro Purple Line (Garudacharpalya – Whitefield ITPB)',
    {
      lineType: 'metro',
      lineName: 'Purple Line Metro',
      lineCode: 'METRO-P',
      lineColor: '#A855F7',
      waitTimeMin: 4,
      stopsCount: 4,
      fareInr: 25,
      intermediateStops: ['Hoodi', 'Seetharampalya', 'Kundalahalli', 'Pattandur Agrahara'],
    },
    50
  ),

  // Namma Metro Green Line (North-South)
  createTransitEdge(
    'node_yeshwanthpur_jn',
    'node_orion_mall',
    'Namma Metro Green Line (Yeshwanthpur – Sandal Soap Factory)',
    {
      lineType: 'metro',
      lineName: 'Green Line Metro',
      lineCode: 'METRO-G',
      lineColor: '#22C55E',
      waitTimeMin: 4,
      stopsCount: 1,
      fareInr: 15,
      intermediateStops: [],
    },
    46
  ),
  createTransitEdge(
    'node_orion_mall',
    'node_rajajinagar_dr_rajkumar',
    'Namma Metro Green Line (Sandal Soap – Rajajinagar)',
    {
      lineType: 'metro',
      lineName: 'Green Line Metro',
      lineCode: 'METRO-G',
      lineColor: '#22C55E',
      waitTimeMin: 3,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['Mahalakshmi'],
    },
    46
  ),
  createTransitEdge(
    'node_rajajinagar_dr_rajkumar',
    'node_majestic_interchange',
    'Namma Metro Green Line (Rajajinagar – Majestic)',
    {
      lineType: 'metro',
      lineName: 'Green Line Metro',
      lineCode: 'METRO-G',
      lineColor: '#22C55E',
      waitTimeMin: 3,
      stopsCount: 3,
      fareInr: 20,
      intermediateStops: ['Kuvempu Rd', 'Srirampura', 'Mantri Square'],
    },
    46
  ),
  createTransitEdge(
    'node_majestic_interchange',
    'node_lalbagh_west',
    'Namma Metro Green Line (Majestic – Lalbagh)',
    {
      lineType: 'metro',
      lineName: 'Green Line Metro',
      lineCode: 'METRO-G',
      lineColor: '#22C55E',
      waitTimeMin: 3,
      stopsCount: 3,
      fareInr: 20,
      intermediateStops: ['Chickpete', 'KR Market', 'National College'],
    },
    44
  ),
  createTransitEdge(
    'node_lalbagh_west',
    'node_south_end_circle',
    'Namma Metro Green Line (Lalbagh – South End Circle)',
    {
      lineType: 'metro',
      lineName: 'Green Line Metro',
      lineCode: 'METRO-G',
      lineColor: '#22C55E',
      waitTimeMin: 3,
      stopsCount: 1,
      fareInr: 12,
      intermediateStops: [],
    },
    45
  ),
  createTransitEdge(
    'node_south_end_circle',
    'node_jayanagar_4th_block',
    'Namma Metro Green Line (South End – Jayanagar)',
    {
      lineType: 'metro',
      lineName: 'Green Line Metro',
      lineCode: 'METRO-G',
      lineColor: '#22C55E',
      waitTimeMin: 3,
      stopsCount: 1,
      fareInr: 12,
      intermediateStops: [],
    },
    45
  ),

  // BMTC Outer Ring Road Vajra Express (V-500CA)
  createTransitEdge(
    'node_hebbal_flyover',
    'node_manyata_nagawara',
    'BMTC V-500CA (Hebbal – Manyata Tech Park)',
    {
      lineType: 'bus',
      lineName: 'BMTC V-500CA ORR',
      lineCode: 'BUS-500',
      lineColor: '#38BDF8',
      waitTimeMin: 6,
      stopsCount: 2,
      fareInr: 20,
      intermediateStops: ['Veerannapalya'],
    },
    26
  ),
  createTransitEdge(
    'node_manyata_nagawara',
    'node_kr_puram',
    'BMTC V-500CA (Manyata – KR Puram)',
    {
      lineType: 'bus',
      lineName: 'BMTC V-500CA ORR',
      lineCode: 'BUS-500',
      lineColor: '#38BDF8',
      waitTimeMin: 6,
      stopsCount: 4,
      fareInr: 25,
      intermediateStops: ['HBR Layout', 'Kalyan Nagar', 'Ramamurthy Nagar'],
    },
    24
  ),
  createTransitEdge(
    'node_kr_puram',
    'node_marathahalli_bridge',
    'BMTC V-500CA (KR Puram – Marathahalli)',
    {
      lineType: 'bus',
      lineName: 'BMTC V-500CA ORR',
      lineCode: 'BUS-500',
      lineColor: '#38BDF8',
      waitTimeMin: 6,
      stopsCount: 3,
      fareInr: 25,
      intermediateStops: ['Mahadevapura', 'Doddanekundi'],
    },
    22
  ),
  createTransitEdge(
    'node_marathahalli_bridge',
    'node_bellandur_ecospace',
    'BMTC V-500CA (Marathahalli – Bellandur Ecospace)',
    {
      lineType: 'bus',
      lineName: 'BMTC V-500CA ORR',
      lineCode: 'BUS-500',
      lineColor: '#38BDF8',
      waitTimeMin: 6,
      stopsCount: 3,
      fareInr: 20,
      intermediateStops: ['Kadubeesanahalli', 'Devarabisanahalli'],
    },
    20
  ),
  createTransitEdge(
    'node_bellandur_ecospace',
    'node_hsr_layout',
    'BMTC V-500CA (Bellandur – HSR Agara)',
    {
      lineType: 'bus',
      lineName: 'BMTC V-500CA ORR',
      lineCode: 'BUS-500',
      lineColor: '#38BDF8',
      waitTimeMin: 5,
      stopsCount: 2,
      fareInr: 20,
      intermediateStops: ['Iblur Junction'],
    },
    22
  ),
  createTransitEdge(
    'node_hsr_layout',
    'node_silk_board_junction',
    'BMTC V-500CA (HSR Agara – Central Silk Board)',
    {
      lineType: 'bus',
      lineName: 'BMTC V-500CA ORR',
      lineCode: 'BUS-500',
      lineColor: '#38BDF8',
      waitTimeMin: 5,
      stopsCount: 1,
      fareInr: 15,
      intermediateStops: [],
    },
    21
  ),
  createTransitEdge(
    'node_silk_board_junction',
    'node_btm_layout_ring_rd',
    'BMTC 500D (Silk Board – BTM Layout)',
    {
      lineType: 'bus',
      lineName: 'BMTC 500D Ring',
      lineCode: 'BUS-500D',
      lineColor: '#38BDF8',
      waitTimeMin: 5,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['BTM Water Tank'],
    },
    22
  ),
  createTransitEdge(
    'node_btm_layout_ring_rd',
    'node_jayanagar_4th_block',
    'BMTC 500D (BTM – Jayanagar 4th Block)',
    {
      lineType: 'bus',
      lineName: 'BMTC 500D Ring',
      lineCode: 'BUS-500D',
      lineColor: '#38BDF8',
      waitTimeMin: 5,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['Jayadeva Hospital'],
    },
    22
  ),

  // BMTC 356 / Vajra Hosur Road Corridor (CBD – Electronic City)
  createTransitEdge(
    'node_majestic_interchange',
    'node_hudson_circle',
    'BMTC 356C (Majestic – Corporation Circle)',
    {
      lineType: 'bus',
      lineName: 'BMTC 356C Hosur Express',
      lineCode: 'BUS-356',
      lineColor: '#F59E0B',
      waitTimeMin: 5,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['KR Circle'],
    },
    20
  ),
  createTransitEdge(
    'node_hudson_circle',
    'node_lalbagh_north',
    'BMTC 356C (Corporation – Subbaiah Circle)',
    {
      lineType: 'bus',
      lineName: 'BMTC 356C Hosur Express',
      lineCode: 'BUS-356',
      lineColor: '#F59E0B',
      waitTimeMin: 5,
      stopsCount: 1,
      fareInr: 15,
      intermediateStops: [],
    },
    22
  ),
  createTransitEdge(
    'node_lalbagh_north',
    'node_nimhans_hosur_rd',
    'BMTC 356C (Subbaiah Circle – NIMHANS Dairy Circle)',
    {
      lineType: 'bus',
      lineName: 'BMTC 356C Hosur Express',
      lineCode: 'BUS-356',
      lineColor: '#F59E0B',
      waitTimeMin: 5,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['Wilson Garden'],
    },
    22
  ),
  createTransitEdge(
    'node_nimhans_hosur_rd',
    'node_christ_university',
    'BMTC 356C (Dairy Circle – Christ University)',
    {
      lineType: 'bus',
      lineName: 'BMTC 356C Hosur Express',
      lineCode: 'BUS-356',
      lineColor: '#F59E0B',
      waitTimeMin: 4,
      stopsCount: 1,
      fareInr: 15,
      intermediateStops: [],
    },
    22
  ),
  createTransitEdge(
    'node_christ_university',
    'node_silk_board_junction',
    'BMTC 356C (Christ Univ – Madiwala – Silk Board)',
    {
      lineType: 'bus',
      lineName: 'BMTC 356C Hosur Express',
      lineCode: 'BUS-356',
      lineColor: '#F59E0B',
      waitTimeMin: 5,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['Madiwala'],
    },
    20
  ),
  createTransitEdge(
    'node_silk_board_junction',
    'node_bommanahalli_hosur',
    'BMTC 356C (Silk Board – Bommanahalli)',
    {
      lineType: 'bus',
      lineName: 'BMTC 356C Hosur Express',
      lineCode: 'BUS-356',
      lineColor: '#F59E0B',
      waitTimeMin: 5,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['Roopena Agrahara'],
    },
    24
  ),
  createTransitEdge(
    'node_bommanahalli_hosur',
    'node_electronic_city_phase1',
    'BMTC 356C (Bommanahalli – Electronic City)',
    {
      lineType: 'bus',
      lineName: 'BMTC 356C Hosur Express',
      lineCode: 'BUS-356',
      lineColor: '#F59E0B',
      waitTimeMin: 5,
      stopsCount: 3,
      fareInr: 25,
      intermediateStops: ['Kudlu Gate', 'Hosa Road', 'Konappana Agrahara'],
    },
    30
  ),
  createTransitEdge(
    'node_silk_board_junction',
    'node_ecity_elevated_ramp',
    'BMTC Vajra V-356E (Elevated Flyover Shuttle)',
    {
      lineType: 'bus',
      lineName: 'BMTC V-356E Elevated',
      lineCode: 'BUS-356E',
      lineColor: '#F59E0B',
      waitTimeMin: 8,
      stopsCount: 1,
      fareInr: 30,
      intermediateStops: [],
    },
    46
  ),
  createTransitEdge(
    'node_ecity_elevated_ramp',
    'node_electronic_city_phase1',
    'BMTC Vajra V-356E (Electronic City Toll Gate – Phase 1)',
    {
      lineType: 'bus',
      lineName: 'BMTC V-356E Elevated',
      lineCode: 'BUS-356E',
      lineColor: '#F59E0B',
      waitTimeMin: 3,
      stopsCount: 1,
      fareInr: 15,
      intermediateStops: [],
    },
    46
  ),

  // BMTC KIA Vayu Vajra Airport Shuttles & North Corridor
  createTransitEdge(
    'node_majestic_interchange',
    'node_anand_rao_circle',
    'BMTC KIA-9 (Majestic – Anand Rao Circle)',
    {
      lineType: 'bus',
      lineName: 'BMTC KIA-9 Vayu Vajra',
      lineCode: 'KIA-9',
      lineColor: '#06B6D4',
      waitTimeMin: 8,
      stopsCount: 1,
      fareInr: 20,
      intermediateStops: [],
    },
    22
  ),
  createTransitEdge(
    'node_anand_rao_circle',
    'node_bangalore_palace',
    'BMTC KIA-9 (Anand Rao – Palace Guttahalli)',
    {
      lineType: 'bus',
      lineName: 'BMTC KIA-9 Vayu Vajra',
      lineCode: 'KIA-9',
      lineColor: '#06B6D4',
      waitTimeMin: 6,
      stopsCount: 2,
      fareInr: 25,
      intermediateStops: ['Windsor Manor'],
    },
    26
  ),
  createTransitEdge(
    'node_bangalore_palace',
    'node_mekhri_circle',
    'BMTC KIA-9 (Palace – Mekhri Circle)',
    {
      lineType: 'bus',
      lineName: 'BMTC KIA-9 Vayu Vajra',
      lineCode: 'KIA-9',
      lineColor: '#06B6D4',
      waitTimeMin: 6,
      stopsCount: 1,
      fareInr: 20,
      intermediateStops: [],
    },
    28
  ),
  createTransitEdge(
    'node_mekhri_circle',
    'node_hebbal_flyover',
    'BMTC KIA-9 (Mekhri Circle – Hebbal)',
    {
      lineType: 'bus',
      lineName: 'BMTC KIA-9 Vayu Vajra',
      lineCode: 'KIA-9',
      lineColor: '#06B6D4',
      waitTimeMin: 6,
      stopsCount: 2,
      fareInr: 25,
      intermediateStops: ['CBI / Ganganagar'],
    },
    32
  ),
  createTransitEdge(
    'node_hebbal_flyover',
    'node_yelahanka_bypass',
    'BMTC KIA-9 (Hebbal – Yelahanka)',
    {
      lineType: 'bus',
      lineName: 'BMTC KIA-9 Vayu Vajra',
      lineCode: 'KIA-9',
      lineColor: '#06B6D4',
      waitTimeMin: 8,
      stopsCount: 3,
      fareInr: 40,
      intermediateStops: ['Esteem Mall', 'Jakkur', 'Kogilu Cross'],
    },
    44
  ),
  createTransitEdge(
    'node_yelahanka_bypass',
    'node_airport_toll_plaza',
    'BMTC KIA-9 (Yelahanka – Airport Trumpet)',
    {
      lineType: 'bus',
      lineName: 'BMTC KIA-9 Vayu Vajra',
      lineCode: 'KIA-9',
      lineColor: '#06B6D4',
      waitTimeMin: 5,
      stopsCount: 2,
      fareInr: 60,
      intermediateStops: ['Sadahalli Gate'],
    },
    52
  ),
  createTransitEdge(
    'node_airport_toll_plaza',
    'node_kempegowda_airport_t2',
    'BMTC KIA-9 (Airport Trumpet – BLR Terminal 2)',
    {
      lineType: 'bus',
      lineName: 'BMTC KIA-9 Vayu Vajra',
      lineCode: 'KIA-9',
      lineColor: '#06B6D4',
      waitTimeMin: 3,
      stopsCount: 1,
      fareInr: 20,
      intermediateStops: [],
    },
    45
  ),

  // East & Koramangala BMTC Bus Connectors
  createTransitEdge(
    'node_mg_road_metro',
    'node_brigade_road_jn',
    'Walk Transfer (MG Road Metro – Brigade Rd)',
    {
      lineType: 'walk_transfer',
      lineName: 'Walk Transfer',
      lineCode: 'WALK',
      lineColor: '#94A3B8',
      waitTimeMin: 0,
      stopsCount: 0,
      fareInr: 0,
      intermediateStops: [],
    },
    4.5
  ),
  createTransitEdge(
    'node_brigade_road_jn',
    'node_residency_road',
    'BMTC 335E (Brigade Rd – Richmond Circle)',
    {
      lineType: 'bus',
      lineName: 'BMTC 335E Eastbound',
      lineCode: 'BUS-335',
      lineColor: '#38BDF8',
      waitTimeMin: 6,
      stopsCount: 1,
      fareInr: 15,
      intermediateStops: [],
    },
    20
  ),
  createTransitEdge(
    'node_residency_road',
    'node_lalbagh_north',
    'BMTC 25 (Richmond Circle – Subbaiah Circle)',
    {
      lineType: 'bus',
      lineName: 'BMTC 25 Feeder',
      lineCode: 'BUS-25',
      lineColor: '#38BDF8',
      waitTimeMin: 6,
      stopsCount: 1,
      fareInr: 15,
      intermediateStops: [],
    },
    20
  ),
  createTransitEdge(
    'node_trinity_circle',
    'node_domlur_flyover',
    'BMTC 335E (Trinity – Domlur)',
    {
      lineType: 'bus',
      lineName: 'BMTC 335E HAL Rd',
      lineCode: 'BUS-335',
      lineColor: '#38BDF8',
      waitTimeMin: 5,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['Command Hospital'],
    },
    24
  ),
  createTransitEdge(
    'node_domlur_flyover',
    'node_indiranagar_100ft',
    'BMTC Feeder MF-1 (Domlur – Indiranagar Metro)',
    {
      lineType: 'bus',
      lineName: 'Metro Feeder MF-1',
      lineCode: 'MF-1',
      lineColor: '#38BDF8',
      waitTimeMin: 5,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['12th Main Indiranagar'],
    },
    20
  ),
  createTransitEdge(
    'node_domlur_flyover',
    'node_old_airport_manipal',
    'BMTC 335E (Domlur – Manipal Hospital)',
    {
      lineType: 'bus',
      lineName: 'BMTC 335E HAL Rd',
      lineCode: 'BUS-335',
      lineColor: '#38BDF8',
      waitTimeMin: 5,
      stopsCount: 1,
      fareInr: 15,
      intermediateStops: [],
    },
    24
  ),
  createTransitEdge(
    'node_old_airport_manipal',
    'node_marathahalli_bridge',
    'BMTC 335E (Manipal Hospital – Marathahalli)',
    {
      lineType: 'bus',
      lineName: 'BMTC 335E HAL Rd',
      lineCode: 'BUS-335',
      lineColor: '#38BDF8',
      waitTimeMin: 6,
      stopsCount: 3,
      fareInr: 20,
      intermediateStops: ['HAL Gate', 'Kundalahalli Gate'],
    },
    22
  ),
  createTransitEdge(
    'node_domlur_flyover',
    'node_koramangala_sony_world',
    'BMTC 201 (Domlur IRR – Koramangala Sony World)',
    {
      lineType: 'bus',
      lineName: 'BMTC 201 IRR',
      lineCode: 'BUS-201',
      lineColor: '#38BDF8',
      waitTimeMin: 6,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['Ejipura Signal'],
    },
    22
  ),
  createTransitEdge(
    'node_koramangala_sony_world',
    'node_christ_university',
    'BMTC 201 (Sony World – Christ University)',
    {
      lineType: 'bus',
      lineName: 'BMTC 201 IRR',
      lineCode: 'BUS-201',
      lineColor: '#38BDF8',
      waitTimeMin: 6,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['Koramangala Water Tank'],
    },
    20
  ),
  createTransitEdge(
    'node_koramangala_sony_world',
    'node_hsr_layout',
    'BMTC 342F (Koramangala – HSR Agara)',
    {
      lineType: 'bus',
      lineName: 'BMTC 342F',
      lineCode: 'BUS-342',
      lineColor: '#38BDF8',
      waitTimeMin: 7,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['Jakkasandra'],
    },
    22
  ),

  // Walking Transfer & West/Central Links so every node is transit-reachable
  createTransitEdge(
    'node_vidhana_soudha',
    'node_high_court',
    'Walk Transfer (Vidhana Soudha – High Court)',
    {
      lineType: 'walk_transfer',
      lineName: 'Walk Transfer',
      lineCode: 'WALK',
      lineColor: '#94A3B8',
      waitTimeMin: 0,
      stopsCount: 0,
      fareInr: 0,
    },
    4.5
  ),
  createTransitEdge(
    'node_high_court',
    'node_cubbon_park_inside',
    'Walk Transfer (High Court – Cubbon Park)',
    {
      lineType: 'walk_transfer',
      lineName: 'Walk Transfer',
      lineCode: 'WALK',
      lineColor: '#94A3B8',
      waitTimeMin: 0,
      stopsCount: 0,
      fareInr: 0,
    },
    4.5
  ),
  createTransitEdge(
    'node_cubbon_park_inside',
    'node_kasturba_cross',
    'Walk Transfer (Cubbon Park – Kasturba Rd)',
    {
      lineType: 'walk_transfer',
      lineName: 'Walk Transfer',
      lineCode: 'WALK',
      lineColor: '#94A3B8',
      waitTimeMin: 0,
      stopsCount: 0,
      fareInr: 0,
    },
    4.5
  ),
  createTransitEdge(
    'node_kasturba_cross',
    'node_ub_city',
    'Walk Transfer (Kasturba Rd – UB City)',
    {
      lineType: 'walk_transfer',
      lineName: 'Walk Transfer',
      lineCode: 'WALK',
      lineColor: '#94A3B8',
      waitTimeMin: 0,
      stopsCount: 0,
      fareInr: 0,
    },
    4.5
  ),
  createTransitEdge(
    'node_high_court',
    'node_chinnaswamy',
    'Walk Transfer (High Court – Chinnaswamy)',
    {
      lineType: 'walk_transfer',
      lineName: 'Walk Transfer',
      lineCode: 'WALK',
      lineColor: '#94A3B8',
      waitTimeMin: 0,
      stopsCount: 0,
      fareInr: 0,
    },
    4.5
  ),
  createTransitEdge(
    'node_chinnaswamy',
    'node_mg_road_metro',
    'Walk Transfer (Chinnaswamy – MG Road Metro)',
    {
      lineType: 'walk_transfer',
      lineName: 'Walk Transfer',
      lineCode: 'WALK',
      lineColor: '#94A3B8',
      waitTimeMin: 0,
      stopsCount: 0,
      fareInr: 0,
    },
    4.5
  ),
  createTransitEdge(
    'node_lalbagh_west',
    'node_gandhi_bazaar',
    'Walk Transfer (Lalbagh Metro – Gandhi Bazaar)',
    {
      lineType: 'walk_transfer',
      lineName: 'Walk Transfer',
      lineCode: 'WALK',
      lineColor: '#94A3B8',
      waitTimeMin: 0,
      stopsCount: 0,
      fareInr: 0,
    },
    4.5
  ),
  createTransitEdge(
    'node_malleshwaram_8th_cross',
    'node_majestic_interchange',
    'BMTC 80 (Malleshwaram – Majestic)',
    {
      lineType: 'bus',
      lineName: 'BMTC 80 Malleshwaram',
      lineCode: 'BUS-80',
      lineColor: '#38BDF8',
      waitTimeMin: 6,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['Swastik'],
    },
    22
  ),
  createTransitEdge(
    'node_malleshwaram_8th_cross',
    'node_sankey_tank',
    'Walk Transfer (Malleshwaram – Sankey Tank)',
    {
      lineType: 'walk_transfer',
      lineName: 'Walk Transfer',
      lineCode: 'WALK',
      lineColor: '#94A3B8',
      waitTimeMin: 0,
      stopsCount: 0,
      fareInr: 0,
    },
    4.5
  ),
  createTransitEdge(
    'node_sankey_tank',
    'node_iisc_cv_raman',
    'BMTC 252 (Sankey Tank – IISc)',
    {
      lineType: 'bus',
      lineName: 'BMTC 252',
      lineCode: 'BUS-252',
      lineColor: '#38BDF8',
      waitTimeMin: 6,
      stopsCount: 1,
      fareInr: 15,
      intermediateStops: [],
    },
    24
  ),
  createTransitEdge(
    'node_yeshwanthpur_jn',
    'node_iisc_cv_raman',
    'BMTC 252 (Yeshwanthpur – IISc Gate)',
    {
      lineType: 'bus',
      lineName: 'BMTC 252',
      lineCode: 'BUS-252',
      lineColor: '#38BDF8',
      waitTimeMin: 5,
      stopsCount: 1,
      fareInr: 15,
      intermediateStops: [],
    },
    24
  ),
  createTransitEdge(
    'node_iisc_cv_raman',
    'node_mekhri_circle',
    'BMTC 276 (IISc – Mekhri Circle)',
    {
      lineType: 'bus',
      lineName: 'BMTC 276',
      lineCode: 'BUS-276',
      lineColor: '#38BDF8',
      waitTimeMin: 6,
      stopsCount: 2,
      fareInr: 15,
      intermediateStops: ['Sadashivanagar'],
    },
    24
  ),
  createTransitEdge(
    'node_cantonment_station',
    'node_bangalore_palace',
    'BMTC 114 (Cantonment Railway – Bangalore Palace)',
    {
      lineType: 'bus',
      lineName: 'BMTC 114',
      lineCode: 'BUS-114',
      lineColor: '#38BDF8',
      waitTimeMin: 7,
      stopsCount: 1,
      fareInr: 15,
      intermediateStops: [],
    },
    24
  ),
  createTransitEdge(
    'node_jayanagar_4th_block',
    'node_nice_road_south',
    'BMTC 215H (Jayanagar – NICE South Junction)',
    {
      lineType: 'bus',
      lineName: 'BMTC 215H',
      lineCode: 'BUS-215',
      lineColor: '#38BDF8',
      waitTimeMin: 9,
      stopsCount: 4,
      fareInr: 25,
      intermediateStops: ['JP Nagar', 'IIMB', 'Gottigere'],
    },
    26
  ),
];

export function buildBengaluruTransitGraph(): Graph {
  const graph = new Graph();
  for (const node of BENGALURU_NODES) {
    graph.addNode(node);
  }
  for (const edge of BENGALURU_TRANSIT_EDGES) {
    graph.addEdge(edge, true);
  }
  return graph;
}
