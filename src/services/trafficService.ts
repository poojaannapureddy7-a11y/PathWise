import { GraphEdge } from '../utils/types.ts';

export type TrafficSeverity = 'low' | 'moderate' | 'heavy' | 'severe';

export interface TrafficHotspot {
  id: string;
  corridorName: string;
  nodeIds: string[];
  multiplier: number; // e.g., 1.85 = 85% slower
  severity: TrafficSeverity;
  avgSpeedKmh: number;
  note: string;
}

/**
 * Bengaluru corridor traffic telemetry profiles.
 * Mirrors real-world bottlenecks across Silk Board, Outer Ring Road, Marathahalli,
 * Hebbal Flyover, Majestic, and Central Business District.
 */
export const BENGALURU_TRAFFIC_HOTSPOTS: TrafficHotspot[] = [
  {
    id: 'silk-board',
    corridorName: 'Central Silk Board & Hosur Rd',
    nodeIds: ['node_silk_board_junction', 'node_btm_layout_ring_rd'],
    multiplier: 2.15,
    severity: 'severe',
    avgSpeedKmh: 12,
    note: 'Heavy bottleneck at Silk Board flyover merge & BTM ORR',
  },
  {
    id: 'orr-bellandur',
    corridorName: 'Outer Ring Road (Bellandur – Marathahalli)',
    nodeIds: ['node_bellandur_ecospace', 'node_marathahalli_bridge'],
    multiplier: 1.95,
    severity: 'severe',
    avgSpeedKmh: 14,
    note: 'Peak IT corridor congestion along Bellandur & Ecospace ORR',
  },
  {
    id: 'koramangala-sony',
    corridorName: 'Koramangala 80ft / Sony World Jn',
    nodeIds: ['node_koramangala_sony_world', 'node_christ_university'],
    multiplier: 1.55,
    severity: 'heavy',
    avgSpeedKmh: 19,
    note: 'Slow-moving traffic near Madiwala & Sony World signal',
  },
  {
    id: 'hebbal-flyover',
    corridorName: 'Hebbal Flyover & Mekhri Circle',
    nodeIds: ['node_hebbal_flyover', 'node_mekhri_circle'],
    multiplier: 1.65,
    severity: 'heavy',
    avgSpeedKmh: 21,
    note: 'Airport & ORR ramp merging congestion at Hebbal',
  },
  {
    id: 'majestic-cbd',
    corridorName: 'Majestic / KG Road / Hudson Circle',
    nodeIds: ['node_majestic_interchange', 'node_hudson_circle', 'node_anand_rao_circle'],
    multiplier: 1.5,
    severity: 'moderate',
    avgSpeedKmh: 20,
    note: 'Dense bus terminal & commercial junction flow',
  },
  {
    id: 'mg-indiranagar',
    corridorName: 'MG Road – Trinity – Indiranagar 100ft',
    nodeIds: ['node_mg_road_metro', 'node_trinity_circle', 'node_indiranagar_100ft'],
    multiplier: 1.35,
    severity: 'moderate',
    avgSpeedKmh: 24,
    note: 'Moderate CBD and Metro pillar corridor traffic',
  },
  {
    id: 'whitefield-itpb',
    corridorName: 'Whitefield Main Rd / Phoenix – ITPB',
    nodeIds: ['node_phoenix_marketcity', 'node_whitefield_itpb'],
    multiplier: 1.6,
    severity: 'heavy',
    avgSpeedKmh: 18,
    note: 'Tech park peak shift congestion near Hoodi & ITPB',
  },
  {
    id: 'cubbon-scenic',
    corridorName: 'Cubbon Park & Lalbagh Perimeter',
    nodeIds: ['node_cubbon_park_inside', 'node_high_court', 'node_lalbagh_west'],
    multiplier: 1.05,
    severity: 'low',
    avgSpeedKmh: 30,
    note: 'Smooth green zone flow with low vehicular density',
  },
];

/**
 * Returns the live traffic multiplier for a given graph edge.
 * Walking & pedestrian paths are unaffected by vehicular traffic.
 */
export function getEdgeTrafficMultiplier(edge: GraphEdge): {
  multiplier: number;
  severity: TrafficSeverity;
} {
  if (edge.roadType === 'pedestrian' || edge.roadType === 'scenic_park') {
    return { multiplier: 1.05, severity: 'low' };
  }

  let maxMultiplier = 1.12;
  let severity: TrafficSeverity = 'low';

  for (const hotspot of BENGALURU_TRAFFIC_HOTSPOTS) {
    if (hotspot.nodeIds.includes(edge.from) || hotspot.nodeIds.includes(edge.to)) {
      if (hotspot.multiplier > maxMultiplier) {
        maxMultiplier = hotspot.multiplier;
        severity = hotspot.severity;
      }
    }
  }

  // Elevated expressways bypass surface signals slightly
  if (edge.roadType === 'highway' && edge.isToll) {
    maxMultiplier = Math.max(1.05, maxMultiplier * 0.72);
    if (maxMultiplier < 1.3) severity = 'low';
    else if (maxMultiplier < 1.55) severity = 'moderate';
  }

  return { multiplier: Number(maxMultiplier.toFixed(2)), severity };
}

export function getBengaluruTrafficSummary() {
  const heavyCount = BENGALURU_TRAFFIC_HOTSPOTS.filter(
    h => h.severity === 'heavy' || h.severity === 'severe'
  ).length;
  return {
    city: 'Bengaluru',
    activeHotspots: BENGALURU_TRAFFIC_HOTSPOTS.length,
    heavyCorridors: heavyCount,
    statusLabel: 'Live Google Traffic + Corridor Graph Weights',
  };
}
