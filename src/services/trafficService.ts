import { GraphEdge } from '../utils/types.ts';

export type TrafficSeverity = 'low' | 'moderate' | 'heavy' | 'severe';

export interface TrafficHotspot {
  id: string;
  corridorName: string;
  nodeIds: string[];
  multiplier: number; // Base congestion factor (1.0 = free flow)
  severity: TrafficSeverity;
  avgSpeedKmh: number;
  note: string;
}

export interface BengaluruTrafficSummary {
  city: string;
  activeHotspots: number;
  greenCorridors: number;
  yellowCorridors: number;
  redCorridors: number;
  heavyCorridors: number;
  istTimeLabel: string;
  periodLabel: string;
  statusLabel: string;
}

/**
 * Bengaluru corridor traffic telemetry profiles.
 * Mirrors real-world bottlenecks across Silk Board, Outer Ring Road, Marathahalli,
 * Hebbal Flyover, Majestic, and Central Business District vs quieter parallel links.
 */
export const BENGALURU_TRAFFIC_HOTSPOTS: TrafficHotspot[] = [
  {
    id: 'silk-board',
    corridorName: 'Central Silk Board & Hosur Rd',
    nodeIds: ['node_silk_board_junction', 'node_btm_layout_ring_rd'],
    multiplier: 2.25,
    severity: 'severe',
    avgSpeedKmh: 11,
    note: 'Heavy bottleneck at Silk Board flyover merge & BTM ORR',
  },
  {
    id: 'orr-bellandur',
    corridorName: 'Outer Ring Road (Bellandur – Marathahalli)',
    nodeIds: ['node_bellandur_ecospace', 'node_marathahalli_bridge'],
    multiplier: 2.05,
    severity: 'severe',
    avgSpeedKmh: 13,
    note: 'Peak IT corridor congestion along Bellandur & Ecospace ORR',
  },
  {
    id: 'bommanahalli-hosur',
    corridorName: 'Bommanahalli / Kudlu Surface Hosur Rd',
    nodeIds: ['node_bommanahalli_hosur'],
    multiplier: 1.72,
    severity: 'heavy',
    avgSpeedKmh: 17,
    note: 'Surface signal delays below the elevated expressway',
  },
  {
    id: 'koramangala-sony',
    corridorName: 'Madiwala & Dairy Circle (Hosur Surface)',
    nodeIds: ['node_christ_university', 'node_nimhans_hosur_rd'],
    multiplier: 1.92,
    severity: 'heavy',
    avgSpeedKmh: 15,
    note: 'Heavy signal & bus-lane bottleneck at Dairy Circle & Madiwala',
  },
  {
    id: 'hebbal-flyover',
    corridorName: 'Hebbal Flyover & Mekhri Circle',
    nodeIds: ['node_hebbal_flyover', 'node_mekhri_circle'],
    multiplier: 1.76,
    severity: 'heavy',
    avgSpeedKmh: 20,
    note: 'Airport & ORR ramp merging congestion at Hebbal',
  },
  {
    id: 'whitefield-itpb',
    corridorName: 'Whitefield Main Rd / Phoenix – ITPB',
    nodeIds: ['node_phoenix_marketcity', 'node_whitefield_itpb'],
    multiplier: 1.74,
    severity: 'heavy',
    avgSpeedKmh: 17,
    note: 'Tech park shift congestion near Hoodi & ITPB',
  },
  {
    id: 'majestic-cbd',
    corridorName: 'Majestic / KG Road / Hudson Circle',
    nodeIds: ['node_majestic_interchange', 'node_hudson_circle', 'node_anand_rao_circle'],
    multiplier: 1.48,
    severity: 'moderate',
    avgSpeedKmh: 20,
    note: 'Dense bus terminal & commercial junction flow',
  },
  {
    id: 'mg-indiranagar',
    corridorName: 'MG Road – Trinity – Indiranagar 100ft',
    nodeIds: ['node_mg_road_metro', 'node_trinity_circle', 'node_indiranagar_100ft'],
    multiplier: 1.4,
    severity: 'moderate',
    avgSpeedKmh: 23,
    note: 'Moderate CBD and Metro pillar corridor traffic',
  },
  {
    id: 'hsr-krpuram-bypass',
    corridorName: 'HSR Agara / KR Puram / Jayanagar Link',
    nodeIds: ['node_hsr_layout', 'node_kr_puram', 'node_jayanagar_4th_block'],
    multiplier: 1.15,
    severity: 'low',
    avgSpeedKmh: 34,
    note: 'Smooth parallel bypass corridor',
  },
  {
    id: 'cubbon-scenic',
    corridorName: 'Cubbon Park & Lalbagh Perimeter',
    nodeIds: ['node_cubbon_park_inside', 'node_high_court', 'node_lalbagh_west'],
    multiplier: 1.06,
    severity: 'low',
    avgSpeedKmh: 31,
    note: 'Clear green zone flow with low vehicular density',
  },
];

export function getBengaluruClockContext(now: Date = new Date()): {
  hour: number;
  minute: number;
  isWeekend: boolean;
  timeFactor: number;
  istTimeLabel: string;
  periodLabel: string;
} {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour12: false,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).formatToParts(now);

    const getVal = (type: string) => parts.find(p => p.type === type)?.value || '';
    const hour = Number(getVal('hour')) % 24;
    const minute = Number(getVal('minute')) % 60;
    const weekday = getVal('weekday');
    const isWeekend = weekday === 'Sat' || weekday === 'Sun';

    const hh = String(hour).padStart(2, '0');
    const mm = String(minute).padStart(2, '0');
    const istTimeLabel = `${hh}:${mm} IST`;

    let timeFactor = 1.0;
    let periodLabel = 'Normal Flow';

    if (!isWeekend && hour >= 8 && hour < 12) {
      timeFactor = 1.08;
      periodLabel = 'Morning Peak';
    } else if (!isWeekend && hour >= 17 && hour < 21) {
      timeFactor = 1.12;
      periodLabel = 'Evening Peak';
    } else if (hour >= 12 && hour < 17) {
      timeFactor = 0.98;
      periodLabel = isWeekend ? 'Weekend Midday' : 'Midday Flow';
    } else if (hour >= 21 || hour < 6) {
      timeFactor = 0.86;
      periodLabel = 'Night / Off-Peak';
    } else {
      timeFactor = 0.96;
      periodLabel = isWeekend ? 'Weekend Flow' : 'Early Commute';
    }

    return { hour, minute, isWeekend, timeFactor, istTimeLabel, periodLabel };
  } catch {
    return {
      hour: 18,
      minute: 0,
      isWeekend: false,
      timeFactor: 1.0,
      istTimeLabel: 'Live IST',
      periodLabel: 'Live Traffic',
    };
  }
}

export function classifyTrafficSeverity(multiplier: number): TrafficSeverity {
  if (multiplier >= 1.95) return 'severe';
  if (multiplier >= 1.65) return 'heavy';
  if (multiplier >= 1.32) return 'moderate';
  return 'low';
}

export function getTrafficColorHex(severity: TrafficSeverity): string {
  switch (severity) {
    case 'severe':
      return '#EF4444'; // Red (Severe congestion)
    case 'heavy':
      return '#F97316'; // Orange (Heavy traffic)
    case 'moderate':
      return '#FACC15'; // Yellow (Moderate traffic)
    case 'low':
    default:
      return '#22C55E'; // Green (Free flow)
  }
}

export function getEdgeTrafficMultiplier(edge: GraphEdge): {
  multiplier: number;
  severity: TrafficSeverity;
  colorHex: string;
} {
  if (edge.roadType === 'pedestrian' || edge.roadType === 'scenic_park') {
    return { multiplier: 1.05, severity: 'low', colorHex: getTrafficColorHex('low') };
  }

  const { timeFactor } = getBengaluruClockContext();
  let baseMultiplier =
    edge.roadType === 'arterial'
      ? 1.38
      : edge.roadType === 'highway' && !edge.isToll
      ? 1.36
      : edge.roadType === 'collector'
      ? 1.24
      : 1.1;

  for (const hotspot of BENGALURU_TRAFFIC_HOTSPOTS) {
    if (hotspot.nodeIds.includes(edge.from) || hotspot.nodeIds.includes(edge.to)) {
      if (hotspot.multiplier > baseMultiplier) {
        baseMultiplier = hotspot.multiplier;
      }
    }
  }

  // Scale excess congestion above 1.0 by current IST Bengaluru time-of-day factor
  let adjustedMultiplier = 1.0 + (baseMultiplier - 1.0) * timeFactor;

  // Elevated toll expressways bypass surface bottlenecks cleanly
  if (edge.roadType === 'highway' && edge.isToll) {
    adjustedMultiplier = Math.max(1.06, adjustedMultiplier * 0.56);
  }

  const finalMultiplier = Number(adjustedMultiplier.toFixed(2));
  const severity = classifyTrafficSeverity(finalMultiplier);

  return {
    multiplier: finalMultiplier,
    severity,
    colorHex: getTrafficColorHex(severity),
  };
}

export function getBengaluruTrafficSummary(): BengaluruTrafficSummary {
  const { timeFactor, istTimeLabel, periodLabel } = getBengaluruClockContext();
  let greenCorridors = 0;
  let yellowCorridors = 0;
  let redCorridors = 0;

  for (const h of BENGALURU_TRAFFIC_HOTSPOTS) {
    const liveMult = 1.0 + (h.multiplier - 1.0) * timeFactor;
    const sev = classifyTrafficSeverity(liveMult);
    if (sev === 'low') greenCorridors++;
    else if (sev === 'moderate') yellowCorridors++;
    else redCorridors++;
  }

  return {
    city: 'Bengaluru',
    activeHotspots: BENGALURU_TRAFFIC_HOTSPOTS.length,
    greenCorridors,
    yellowCorridors,
    redCorridors,
    heavyCorridors: redCorridors,
    istTimeLabel,
    periodLabel,
    statusLabel: 'Bengaluru Live IST Road Telemetry',
  };
}
