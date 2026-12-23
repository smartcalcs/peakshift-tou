export type Season = 'winter' | 'summer';

export type RateTier = 'peak' | 'offPeak' | 'superOffPeak';

export type WeekendPeakBehavior = 'offPeak' | 'superOffPeak' | 'dailyPeak';

export type UtilityRegionGroup = 'Washington' | 'California' | 'Illinois' | 'Other';

export const UTILITY_GROUP_ORDER: UtilityRegionGroup[] = [
  'Washington',
  'California',
  'Illinois',
  'Other',
];

export interface TierRateNumbers {
  peak: number;
  offPeak: number;
  superOffPeak: number | null;
}

export interface HourlyTooltipOverride {
  label: string;
  /** Exact total $/kWh for this hour (when preset rates have not been manually overridden) */
  rate?: number;
  /** Optional breakdown detail, e.g. "Supply 4.656¢ + Delivery 4.475¢" */
  detail?: string;
}

export interface TierLabels {
  peak: string;
  offPeak: string;
  superOffPeak: string;
  /** Compact label for the 3-button Current Run Time toggle */
  superOffPeakShort?: string;
}

export interface ResolvedTierLabels {
  peak: string;
  offPeak: string;
  superOffPeak: string;
  superOffPeakShort: string;
}

export const DEFAULT_TIER_LABELS: ResolvedTierLabels = {
  peak: 'Peak',
  offPeak: 'Off-Peak',
  superOffPeak: 'Super Off-Peak',
  superOffPeakShort: 'Super Off',
};

export interface SeasonalRates {
  peak: number;
  offPeak: number;
  superOffPeak: number | null;
  /** Optional split Supply component per tier ($/kWh) */
  supplyRates?: TierRateNumbers;
  /** Optional split Delivery component per tier ($/kWh) */
  deliveryRates?: TierRateNumbers;
  /** 24-hour clock hours (0-23) that belong to Peak period on weekdays/active days */
  peakHours: number[];
  /** 24-hour clock hours (0-23) that belong to Super Off-Peak period */
  superOffPeakHours: number[];
  /** Optional 24-entry array (indexed 0–23) for exact per-hour timeline tooltip names/rates */
  hourlyTooltipOverrides?: Array<HourlyTooltipOverride | string | null>;
  peakWindowLabel: string;
  offPeakWindowLabel?: string;
  superOffPeakWindowLabel?: string;
  seasonMonthsLabel: string;
}

export interface UtilityPreset {
  id: string;
  name: string;
  shortName: string;
  state: string;
  regionGroup: UtilityRegionGroup;
  scheduleCode: string;
  notes: string;
  /** Optional plan caveat displayed as a muted note near the 24-Hour Rate Timeline */
  rateNote?: string;
  /** Optional custom label for the Winter / Low Season toggle button */
  winterLabel?: string;
  /** Optional custom label for the Summer / High Season toggle button */
  summerLabel?: string;
  /** Number of Winter / Non-Summer months per year for blended annual savings (defaults to 6) */
  winterMonths?: number;
  /** Optional custom display names for Peak, Off-Peak, and Super Off-Peak tiers */
  tierLabels?: Partial<TierLabels>;
  /** Whether this preset displays Delivery + Supply inputs by default */
  supportsDeliverySupplySplit?: boolean;
  /** How weekend runs (runsPerWeek > 5) are priced when an appliance runs during weekday peak tiers */
  weekendPeakBehavior?: WeekendPeakBehavior;
  /** @deprecated Prefer weekendPeakBehavior; kept optional for compatibility */
  weekdaysOnlyPeak?: boolean;
  isCustom?: boolean;
  /** Optional explicit 24-hour tier schedule for Winter / Low / Non-Summer season */
  winterSchedule?: RateTier[];
  /** Optional explicit 24-hour tier schedule for Summer / High season */
  summerSchedule?: RateTier[];
  winter: SeasonalRates;
  summer: SeasonalRates;
}

function makeHourlySchedule(peakHours: number[], superOffPeakHours: number[]): RateTier[] {
  const peakSet = new Set(peakHours);
  const superSet = new Set(superOffPeakHours);
  return Array.from({ length: 24 }, (_, hour) => {
    if (peakSet.has(hour)) return 'peak';
    if (superSet.has(hour)) return 'superOffPeak';
    return 'offPeak';
  });
}

function makeTwoTierGreenTooltips(
  peakHours: number[],
  peakLabel: string,
  otherLabel: string,
): HourlyTooltipOverride[] {
  const peakSet = new Set(peakHours);
  return Array.from({ length: 24 }, (_, hour) => ({
    label: peakSet.has(hour) ? peakLabel : otherLabel,
  }));
}

function complementHours(excluded: number[]): number[] {
  const excludedSet = new Set(excluded);
  return Array.from({ length: 24 }, (_, hour) => hour).filter((hour) => !excludedSet.has(hour));
}

const COMED_PEAK_HOURS = [13, 14, 15, 16, 17, 18]; // 1 PM–7 PM (6 hrs)
const COMED_SUPER_OFF_PEAK_HOURS = [21, 22, 23, 0, 1, 2, 3, 4, 5]; // 9 PM–6 AM (9 hrs)

const COMED_DTOD_DELIVERY: TierRateNumbers = {
  peak: 0.119,
  offPeak: 0.044,
  superOffPeak: 0.033,
};

function buildComEdHourlyTooltips(params: {
  supplyPeakCents: number;
  supplyMorningCents: number;
  supplyEveningCents: number;
  supplyOvernightCents: number;
  supplyTag?: string;
}): HourlyTooltipOverride[] {
  const {
    supplyPeakCents,
    supplyMorningCents,
    supplyEveningCents,
    supplyOvernightCents,
    supplyTag = 'Supply',
  } = params;
  const delPeak = 11.852;
  const delMorning = 4.475;
  const delEvening = 4.185;
  const delOvernight = 3.345;

  const fmtCents = (c: number) => `${Number(c.toFixed(3))}¢`;

  return Array.from({ length: 24 }, (_, hour) => {
    if (hour >= 13 && hour <= 18) {
      return {
        label: 'Mid-Day Peak',
        rate: (supplyPeakCents + delPeak) / 100,
        detail: `${supplyTag} ${fmtCents(supplyPeakCents)} + Delivery ${fmtCents(delPeak)}`,
      };
    }
    if (hour >= 6 && hour <= 12) {
      return {
        label: 'Morning (Off-Peak)',
        rate: (supplyMorningCents + delMorning) / 100,
        detail: `${supplyTag} ${fmtCents(supplyMorningCents)} + Delivery ${fmtCents(delMorning)}`,
      };
    }
    if (hour === 19 || hour === 20) {
      return {
        label: 'Evening (Off-Peak)',
        rate: (supplyEveningCents + delEvening) / 100,
        detail: `${supplyTag} ${fmtCents(supplyEveningCents)} + Delivery ${fmtCents(delEvening)}`,
      };
    }
    return {
      label: 'Overnight (Super Off-Peak)',
      rate: (supplyOvernightCents + delOvernight) / 100,
      detail: `${supplyTag} ${fmtCents(supplyOvernightCents)} + Delivery ${fmtCents(delOvernight)}`,
    };
  });
}

export const UTILITY_PRESETS: UtilityPreset[] = [
  {
    id: 'pse-327',
    name: 'Puget Sound Energy (WA) — Schedule 327 (TOU + Super Off-Peak)',
    shortName: 'PSE Schedule 327',
    state: 'WA',
    regionGroup: 'Washington',
    scheduleCode: 'Schedule 327',
    notes: 'Oct 2026 all-in rates incl. riders. Peak applies Mon–Fri; weekends are Off-Peak & Super Off-Peak.',
    weekendPeakBehavior: 'offPeak',
    winter: {
      peak: 0.551,
      offPeak: 0.175,
      superOffPeak: 0.123,
      peakHours: [7, 8, 9, 17, 18, 19],
      superOffPeakHours: [23, 0, 1, 2, 3, 4, 5, 6],
      peakWindowLabel: '7–10 AM, 5–8 PM (M–F)',
      superOffPeakWindowLabel: '11 PM–7 AM Daily',
      seasonMonthsLabel: 'Oct–Mar',
    },
    summer: {
      peak: 0.319,
      offPeak: 0.17,
      superOffPeak: 0.123,
      peakHours: [7, 8, 9, 17, 18, 19],
      superOffPeakHours: [23, 0, 1, 2, 3, 4, 5, 6],
      peakWindowLabel: '7–10 AM, 5–8 PM (M–F)',
      superOffPeakWindowLabel: '11 PM–7 AM Daily',
      seasonMonthsLabel: 'Apr–Sep',
    },
  },
  {
    id: 'pse-307',
    name: 'Puget Sound Energy (WA) — Schedule 307 (Standard TOU)',
    shortName: 'PSE Schedule 307',
    state: 'WA',
    regionGroup: 'Washington',
    scheduleCode: 'Schedule 307',
    notes: 'Oct 2026 all-in rates incl. riders. All other weekday hours and weekends are Off-Peak.',
    weekendPeakBehavior: 'offPeak',
    winter: {
      peak: 0.58,
      offPeak: 0.156,
      superOffPeak: null,
      peakHours: [7, 8, 9, 17, 18, 19],
      superOffPeakHours: [],
      peakWindowLabel: '7–10 AM, 5–8 PM (M–F)',
      seasonMonthsLabel: 'Oct–Mar',
    },
    summer: {
      peak: 0.383,
      offPeak: 0.156,
      superOffPeak: null,
      peakHours: [17, 18, 19],
      superOffPeakHours: [],
      peakWindowLabel: '5–8 PM (M–F)',
      seasonMonthsLabel: 'Apr–Sep',
    },
  },
  {
    id: 'comed-tod',
    name: 'ComEd (Chicago, IL) — Time-of-Day Pricing (TOD Supply + DTOD Delivery)',
    shortName: 'ComEd TOD + DTOD',
    state: 'IL',
    regionGroup: 'Illinois',
    scheduleCode: 'Rate BEST + DTOD',
    notes: '4 daily windows 365 days/yr: 1–7 PM Peak, 6 AM–1 PM Morning, 7–9 PM Evening, 9 PM–6 AM Overnight.',
    rateNote:
      'Base Supply + Delivery only for Single-Family (Non-Electric Heat); excludes ~$0.025/kWh per-kWh fees/taxes (partially offset by a ~$0.008/kWh credit through May 31, 2027) and ~$19.37/mo fixed customer + metering charges. Morning (6 AM–1 PM) & Evening (7–9 PM) are hour-weighted in the Off-Peak box; hover the timeline for exact rates. Delivery resets Jan 2027; optional $2/mo EV credit available.',
    winterLabel: 'Non-Summer (Oct–May)',
    summerLabel: 'Summer (Jun–Sep)',
    winterMonths: 8,
    supportsDeliverySupplySplit: true,
    weekendPeakBehavior: 'dailyPeak',
    winter: {
      peak: 0.266,
      offPeak: 0.094,
      superOffPeak: 0.067,
      deliveryRates: { ...COMED_DTOD_DELIVERY },
      supplyRates: {
        peak: 0.147,
        offPeak: 0.05,
        superOffPeak: 0.034,
      },
      peakHours: COMED_PEAK_HOURS,
      superOffPeakHours: COMED_SUPER_OFF_PEAK_HOURS,
      hourlyTooltipOverrides: buildComEdHourlyTooltips({
        supplyPeakCents: 14.7,
        supplyMorningCents: 4.656,
        supplyEveningCents: 6.009,
        supplyOvernightCents: 3.394,
      }),
      peakWindowLabel: '1–7 PM Daily',
      offPeakWindowLabel: '6 AM–1 PM, 7–9 PM',
      superOffPeakWindowLabel: '9 PM–6 AM Daily',
      seasonMonthsLabel: 'Oct–May',
    },
    summer: {
      peak: 0.285,
      offPeak: 0.086,
      superOffPeak: 0.061,
      deliveryRates: { ...COMED_DTOD_DELIVERY },
      supplyRates: {
        peak: 0.166,
        offPeak: 0.042,
        superOffPeak: 0.028,
      },
      peakHours: COMED_PEAK_HOURS,
      superOffPeakHours: COMED_SUPER_OFF_PEAK_HOURS,
      hourlyTooltipOverrides: buildComEdHourlyTooltips({
        supplyPeakCents: 16.594,
        supplyMorningCents: 3.778,
        supplyEveningCents: 5.793,
        supplyOvernightCents: 2.829,
      }),
      peakWindowLabel: '1–7 PM Daily',
      offPeakWindowLabel: '6 AM–1 PM, 7–9 PM',
      superOffPeakWindowLabel: '9 PM–6 AM Daily',
      seasonMonthsLabel: 'Jun–Sep',
    },
  },
  {
    id: 'comed-hourly-dtod',
    name: 'ComEd (Chicago, IL) — Delivery TOD + Hourly Pricing (Est. Avg)',
    shortName: 'ComEd Hourly + DTOD',
    state: 'IL',
    regionGroup: 'Illinois',
    scheduleCode: 'Hourly + DTOD',
    notes: '4 daily windows 365 days/yr: 1–7 PM Peak, 6 AM–1 PM Morning, 7–9 PM Evening, 9 PM–6 AM Overnight.',
    rateNote:
      'Uses Oct 2025–Sep 2026 average hourly supply prices — edit to match your typical overnight/daytime average. Hourly Pricing adds a monthly capacity charge (~$10.10/kW-mo) and can spike sharply (topped $1/kWh in 12 hours over that year). To model Hourly + Flat Delivery, set all 3 Delivery boxes to $0.063. Excludes ~$19.37/mo fixed charges and per-kWh riders/taxes. Delivery resets Jan 2027.',
    winterLabel: 'Non-Summer (Oct–May)',
    summerLabel: 'Summer (Jun–Sep)',
    winterMonths: 8,
    supportsDeliverySupplySplit: true,
    weekendPeakBehavior: 'dailyPeak',
    winter: {
      peak: 0.178,
      offPeak: 0.086,
      superOffPeak: 0.06,
      deliveryRates: { ...COMED_DTOD_DELIVERY },
      supplyRates: {
        peak: 0.059,
        offPeak: 0.042,
        superOffPeak: 0.027,
      },
      peakHours: COMED_PEAK_HOURS,
      superOffPeakHours: COMED_SUPER_OFF_PEAK_HOURS,
      hourlyTooltipOverrides: buildComEdHourlyTooltips({
        supplyPeakCents: 5.9,
        supplyMorningCents: 3.7,
        supplyEveningCents: 5.9,
        supplyOvernightCents: 2.7,
        supplyTag: 'Avg Hourly Supply',
      }),
      peakWindowLabel: '1–7 PM Daily',
      offPeakWindowLabel: '6 AM–1 PM, 7–9 PM',
      superOffPeakWindowLabel: '9 PM–6 AM Daily',
      seasonMonthsLabel: 'Oct–May',
    },
    summer: {
      peak: 0.178,
      offPeak: 0.086,
      superOffPeak: 0.06,
      deliveryRates: { ...COMED_DTOD_DELIVERY },
      supplyRates: {
        peak: 0.059,
        offPeak: 0.042,
        superOffPeak: 0.027,
      },
      peakHours: COMED_PEAK_HOURS,
      superOffPeakHours: COMED_SUPER_OFF_PEAK_HOURS,
      hourlyTooltipOverrides: buildComEdHourlyTooltips({
        supplyPeakCents: 5.9,
        supplyMorningCents: 3.7,
        supplyEveningCents: 5.9,
        supplyOvernightCents: 2.7,
        supplyTag: 'Avg Hourly Supply',
      }),
      peakWindowLabel: '1–7 PM Daily',
      offPeakWindowLabel: '6 AM–1 PM, 7–9 PM',
      superOffPeakWindowLabel: '9 PM–6 AM Daily',
      seasonMonthsLabel: 'Jun–Sep',
    },
  },
  {
    id: 'comed-fixed-dtod',
    name: 'ComEd (Chicago, IL) — Fixed Supply + Delivery TOD',
    shortName: 'ComEd Fixed + DTOD',
    state: 'IL',
    regionGroup: 'Illinois',
    scheduleCode: 'Fixed PTC + DTOD',
    notes: 'Flat Price to Compare supply + 4 daily DTOD delivery windows 365 days/yr.',
    rateNote:
      'Base Price to Compare supply + DTOD delivery for Single-Family (Non-Electric Heat). Multi-family and electric-heat homes pay lower delivery rates (editable). Excludes ~$19.37/mo fixed charges and per-kWh riders/taxes. Delivery resets Jan 2027.',
    winterLabel: 'Non-Summer (Oct–May)',
    summerLabel: 'Summer (Jun–Sep)',
    winterMonths: 8,
    supportsDeliverySupplySplit: true,
    weekendPeakBehavior: 'dailyPeak',
    winter: {
      peak: 0.22,
      offPeak: 0.145,
      superOffPeak: 0.134,
      deliveryRates: { ...COMED_DTOD_DELIVERY },
      supplyRates: {
        peak: 0.101,
        offPeak: 0.101,
        superOffPeak: 0.101,
      },
      peakHours: COMED_PEAK_HOURS,
      superOffPeakHours: COMED_SUPER_OFF_PEAK_HOURS,
      hourlyTooltipOverrides: buildComEdHourlyTooltips({
        supplyPeakCents: 10.103,
        supplyMorningCents: 10.103,
        supplyEveningCents: 10.103,
        supplyOvernightCents: 10.103,
        supplyTag: 'Fixed Supply',
      }),
      peakWindowLabel: '1–7 PM Daily',
      offPeakWindowLabel: '6 AM–1 PM, 7–9 PM',
      superOffPeakWindowLabel: '9 PM–6 AM Daily',
      seasonMonthsLabel: 'Oct–May',
    },
    summer: {
      peak: 0.223,
      offPeak: 0.148,
      superOffPeak: 0.137,
      deliveryRates: { ...COMED_DTOD_DELIVERY },
      supplyRates: {
        peak: 0.104,
        offPeak: 0.104,
        superOffPeak: 0.104,
      },
      peakHours: COMED_PEAK_HOURS,
      superOffPeakHours: COMED_SUPER_OFF_PEAK_HOURS,
      hourlyTooltipOverrides: buildComEdHourlyTooltips({
        supplyPeakCents: 10.399,
        supplyMorningCents: 10.399,
        supplyEveningCents: 10.399,
        supplyOvernightCents: 10.399,
        supplyTag: 'Fixed Supply',
      }),
      peakWindowLabel: '1–7 PM Daily',
      offPeakWindowLabel: '6 AM–1 PM, 7–9 PM',
      superOffPeakWindowLabel: '9 PM–6 AM Daily',
      seasonMonthsLabel: 'Jun–Sep',
    },
  },
  {
    id: 'pge-etouc',
    name: 'PG&E (CA) — E-TOU-C (4–9 PM Daily Peak)',
    shortName: 'PG&E E-TOU-C',
    state: 'CA',
    regionGroup: 'California',
    scheduleCode: 'E-TOU-C',
    notes: 'Peak applies every day including weekends and holidays from 4 PM to 9 PM.',
    weekendPeakBehavior: 'dailyPeak',
    winter: {
      peak: 0.398,
      offPeak: 0.368,
      superOffPeak: null,
      peakHours: [16, 17, 18, 19, 20],
      superOffPeakHours: [],
      peakWindowLabel: '4–9 PM Daily',
      seasonMonthsLabel: 'Oct–May',
    },
    summer: {
      peak: 0.522,
      offPeak: 0.399,
      superOffPeak: null,
      peakHours: [16, 17, 18, 19, 20],
      superOffPeakHours: [],
      peakWindowLabel: '4–9 PM Daily',
      seasonMonthsLabel: 'Jun–Sep',
    },
  },
  {
    id: 'pge-ev2a',
    name: 'PG&E (CA) — EV2-A (Home Charging, 4–9 PM Peak / 12 AM–3 PM Off-Peak)',
    shortName: 'PG&E EV2-A',
    state: 'CA',
    regionGroup: 'California',
    scheduleCode: 'EV2-A',
    notes: 'Whole-home EV rate with deeply discounted 12 AM–3 PM Off-Peak pricing and 4–9 PM daily Peak.',
    weekendPeakBehavior: 'dailyPeak',
    winter: {
      peak: 0.411,
      offPeak: 0.226,
      superOffPeak: null,
      peakHours: [16, 17, 18, 19, 20],
      superOffPeakHours: [],
      peakWindowLabel: '4–9 PM Daily',
      superOffPeakWindowLabel: '12 AM–3 PM Lowest Off-Peak',
      seasonMonthsLabel: 'Oct–May',
    },
    summer: {
      peak: 0.538,
      offPeak: 0.226,
      superOffPeak: null,
      peakHours: [16, 17, 18, 19, 20],
      superOffPeakHours: [],
      peakWindowLabel: '4–9 PM Daily',
      superOffPeakWindowLabel: '12 AM–3 PM Lowest Off-Peak',
      seasonMonthsLabel: 'Jun–Sep',
    },
  },
  {
    id: 'ladwp-r1b',
    name: 'LADWP (Los Angeles, CA) — Schedule R-1B (Time-of-Use)',
    shortName: 'LADWP R-1B',
    state: 'CA',
    regionGroup: 'California',
    scheduleCode: 'Schedule R-1B',
    notes: 'Mon–Fri: 1–5 PM High Peak, 10 AM–1 PM & 5–8 PM Low Peak, 8 PM–10 AM Base. Weekends & holidays are Base.',
    rateNote:
      'Pre-tax 2026 R-1B home-meter rates (excl. ~$12/mo service charge & city taxes; Jun 2026 was slightly lower than Jul–Sep). Quarterly reset posted for Jan–Mar 2027 is ~$0.301 High/Low Peak & ~$0.277 Base. Dedicated EV meter gets 2.5¢ off Base (~$0.252 Oct–Dec 2026, $0 service charge) — edit Base to model it.',
    winterLabel: 'Low Season (Oct–May)',
    summerLabel: 'High Season (Jun–Sep)',
    winterMonths: 8,
    tierLabels: {
      peak: 'High Peak',
      offPeak: 'Low Peak',
      superOffPeak: 'Base',
      superOffPeakShort: 'Base',
    },
    weekendPeakBehavior: 'superOffPeak',
    winter: {
      peak: 0.302,
      offPeak: 0.302,
      superOffPeak: 0.278,
      peakHours: [13, 14, 15, 16],
      superOffPeakHours: [20, 21, 22, 23, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      peakWindowLabel: '1–5 PM (M–F)',
      offPeakWindowLabel: '10 AM–1 PM, 5–8 PM (M–F)',
      superOffPeakWindowLabel: '8 PM–10 AM + Weekends',
      seasonMonthsLabel: 'Oct–May',
    },
    summer: {
      peak: 0.351,
      offPeak: 0.293,
      superOffPeak: 0.265,
      peakHours: [13, 14, 15, 16],
      superOffPeakHours: [20, 21, 22, 23, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      peakWindowLabel: '1–5 PM (M–F)',
      offPeakWindowLabel: '10 AM–1 PM, 5–8 PM (M–F)',
      superOffPeakWindowLabel: '8 PM–10 AM + Weekends',
      seasonMonthsLabel: 'Jun–Sep',
    },
  },
  {
    id: 'sce-toud-49',
    name: 'Southern California Edison (CA) — TOU-D-4-9PM (Default)',
    shortName: 'SCE TOU-D-4-9PM',
    state: 'CA',
    regionGroup: 'California',
    scheduleCode: 'TOU-D-4-9PM',
    notes: 'Daily 4–9 PM Peak/Mid-Peak window. Winter adds an 8 AM–4 PM Super Off-Peak solar window.',
    rateNote:
      "Oct 2026 bundled rates before ~$0.09/kWh baseline credit (first monthly block) and $0.79/day ($24.15/mo) base charge. Summer weekends 4–9 PM are $0.440 (Mid-Peak). Clean Power Alliance (CPA) customers: toggle 'Split Delivery & Supply' to match your generation line.",
    winterLabel: 'Winter (Oct–May)',
    summerLabel: 'Summer (Jun–Sep)',
    winterMonths: 8,
    weekendPeakBehavior: 'dailyPeak',
    winterSchedule: makeHourlySchedule([16, 17, 18, 19, 20], [8, 9, 10, 11, 12, 13, 14, 15]),
    summerSchedule: makeHourlySchedule([16, 17, 18, 19, 20], complementHours([16, 17, 18, 19, 20])),
    winter: {
      peak: 0.5,
      offPeak: 0.36,
      superOffPeak: 0.32,
      peakHours: [16, 17, 18, 19, 20],
      superOffPeakHours: [8, 9, 10, 11, 12, 13, 14, 15],
      peakWindowLabel: '4–9 PM Daily',
      offPeakWindowLabel: '9 PM–8 AM Daily',
      superOffPeakWindowLabel: '8 AM–4 PM Daily',
      seasonMonthsLabel: 'Oct–May',
    },
    summer: {
      peak: 0.59,
      offPeak: 0.33,
      superOffPeak: 0.33,
      peakHours: [16, 17, 18, 19, 20],
      superOffPeakHours: complementHours([16, 17, 18, 19, 20]),
      hourlyTooltipOverrides: makeTwoTierGreenTooltips([16, 17, 18, 19, 20], 'Peak', 'Off-Peak'),
      peakWindowLabel: '4–9 PM Daily',
      offPeakWindowLabel: 'All other hours',
      superOffPeakWindowLabel: 'Same as Off-Peak',
      seasonMonthsLabel: 'Jun–Sep',
    },
  },
  {
    id: 'sce-toud-58',
    name: 'Southern California Edison (CA) — TOU-D-5-8PM',
    shortName: 'SCE TOU-D-5-8PM',
    state: 'CA',
    regionGroup: 'California',
    scheduleCode: 'TOU-D-5-8PM',
    notes: 'Daily 5–8 PM Peak/Mid-Peak window. Winter adds an 8 AM–5 PM Super Off-Peak solar window.',
    rateNote:
      'Oct 2026 bundled rates before ~$0.09/kWh baseline credit and $0.79/day base charge. Summer weekends 5–8 PM are $0.510 (Mid-Peak). Shortest peak window, highest peak rate.',
    winterLabel: 'Winter (Oct–May)',
    summerLabel: 'Summer (Jun–Sep)',
    winterMonths: 8,
    weekendPeakBehavior: 'dailyPeak',
    winterSchedule: makeHourlySchedule([17, 18, 19], [8, 9, 10, 11, 12, 13, 14, 15, 16]),
    summerSchedule: makeHourlySchedule([17, 18, 19], complementHours([17, 18, 19])),
    winter: {
      peak: 0.55,
      offPeak: 0.37,
      superOffPeak: 0.32,
      peakHours: [17, 18, 19],
      superOffPeakHours: [8, 9, 10, 11, 12, 13, 14, 15, 16],
      peakWindowLabel: '5–8 PM Daily',
      offPeakWindowLabel: '8 PM–8 AM Daily',
      superOffPeakWindowLabel: '8 AM–5 PM Daily',
      seasonMonthsLabel: 'Oct–May',
    },
    summer: {
      peak: 0.72,
      offPeak: 0.34,
      superOffPeak: 0.34,
      peakHours: [17, 18, 19],
      superOffPeakHours: complementHours([17, 18, 19]),
      hourlyTooltipOverrides: makeTwoTierGreenTooltips([17, 18, 19], 'Peak', 'Off-Peak'),
      peakWindowLabel: '5–8 PM Daily',
      offPeakWindowLabel: 'All other hours',
      superOffPeakWindowLabel: 'Same as Off-Peak',
      seasonMonthsLabel: 'Jun–Sep',
    },
  },
  {
    id: 'sce-toud-prime',
    name: 'Southern California Edison (CA) — TOU-D-PRIME (EV / Battery / NEM 3.0)',
    shortName: 'SCE TOU-D-PRIME',
    state: 'CA',
    regionGroup: 'California',
    scheduleCode: 'TOU-D-PRIME',
    notes: 'Daily 4–9 PM Peak/Mid-Peak window with deeply discounted off-peak rates for EV, battery & solar homes.',
    rateNote:
      'Oct 2026 bundled rates for EV, battery, heat-pump & new solar (NEM 3.0) homes. No baseline credit; excl. $0.79/day ($24.15/mo) base charge. Summer weekends 4–9 PM are $0.390 (Mid-Peak).',
    winterLabel: 'Winter (Oct–May)',
    summerLabel: 'Summer (Jun–Sep)',
    winterMonths: 8,
    weekendPeakBehavior: 'dailyPeak',
    winterSchedule: makeHourlySchedule([16, 17, 18, 19, 20], [8, 9, 10, 11, 12, 13, 14, 15]),
    summerSchedule: makeHourlySchedule([16, 17, 18, 19, 20], complementHours([16, 17, 18, 19, 20])),
    winter: {
      peak: 0.45,
      offPeak: 0.3,
      superOffPeak: 0.24,
      peakHours: [16, 17, 18, 19, 20],
      superOffPeakHours: [8, 9, 10, 11, 12, 13, 14, 15],
      peakWindowLabel: '4–9 PM Daily',
      offPeakWindowLabel: '9 PM–8 AM Daily',
      superOffPeakWindowLabel: '8 AM–4 PM Daily',
      seasonMonthsLabel: 'Oct–May',
    },
    summer: {
      peak: 0.61,
      offPeak: 0.26,
      superOffPeak: 0.26,
      peakHours: [16, 17, 18, 19, 20],
      superOffPeakHours: complementHours([16, 17, 18, 19, 20]),
      hourlyTooltipOverrides: makeTwoTierGreenTooltips([16, 17, 18, 19, 20], 'Peak', 'Off-Peak'),
      peakWindowLabel: '4–9 PM Daily',
      offPeakWindowLabel: 'All other hours',
      superOffPeakWindowLabel: 'Same as Off-Peak',
      seasonMonthsLabel: 'Jun–Sep',
    },
  },
  {
    id: 'cpa-tou-smart',
    name: 'Clean Power Alliance (LA/Ventura on SCE) — TOU-SMART Pilot',
    shortName: 'CPA TOU-SMART Pilot',
    state: 'CA',
    regionGroup: 'California',
    scheduleCode: 'TOU-SMART Pilot',
    notes: '4–9 PM On-Peak, 9 PM–8 AM Off-Peak, and $0.00 generation daytime 8 AM–4 PM Super Off-Peak.',
    rateNote:
      'Two-year CPA pilot launched Oct 2026 with $0.00 daytime generation (8 AM–4 PM daily). Uses CPA Jul 2026 avg generation (4–9 PM M–F $0.280, 9 PM–8 AM $0.090, 8 AM–4 PM $0.000) + est. ~$0.270 SCE delivery/surcharges (editable). Excl. $0.79/day base charge.',
    winterLabel: 'Winter (Oct–May)',
    summerLabel: 'Summer (Jun–Sep)',
    winterMonths: 8,
    supportsDeliverySupplySplit: true,
    weekendPeakBehavior: 'dailyPeak',
    winterSchedule: makeHourlySchedule([16, 17, 18, 19, 20], [8, 9, 10, 11, 12, 13, 14, 15]),
    summerSchedule: makeHourlySchedule([16, 17, 18, 19, 20], [8, 9, 10, 11, 12, 13, 14, 15]),
    winter: {
      peak: 0.55,
      offPeak: 0.36,
      superOffPeak: 0.27,
      deliveryRates: { peak: 0.27, offPeak: 0.27, superOffPeak: 0.27 },
      supplyRates: { peak: 0.28, offPeak: 0.09, superOffPeak: 0 },
      peakHours: [16, 17, 18, 19, 20],
      superOffPeakHours: [8, 9, 10, 11, 12, 13, 14, 15],
      peakWindowLabel: '4–9 PM On-Peak',
      offPeakWindowLabel: '9 PM–8 AM Daily',
      superOffPeakWindowLabel: '8 AM–4 PM Daily',
      seasonMonthsLabel: 'Oct–May',
    },
    summer: {
      peak: 0.55,
      offPeak: 0.36,
      superOffPeak: 0.27,
      deliveryRates: { peak: 0.27, offPeak: 0.27, superOffPeak: 0.27 },
      supplyRates: { peak: 0.28, offPeak: 0.09, superOffPeak: 0 },
      peakHours: [16, 17, 18, 19, 20],
      superOffPeakHours: [8, 9, 10, 11, 12, 13, 14, 15],
      peakWindowLabel: '4–9 PM On-Peak',
      offPeakWindowLabel: '9 PM–8 AM Daily',
      superOffPeakWindowLabel: '8 AM–4 PM Daily',
      seasonMonthsLabel: 'Jun–Sep',
    },
  },
  {
    id: 'gwp-l1b',
    name: 'Glendale Water & Power (LA County) — Schedule L-1-B (TOU)',
    shortName: 'Glendale L-1-B',
    state: 'CA',
    regionGroup: 'California',
    scheduleCode: 'Schedule L-1-B',
    notes: 'Peak applies Mon–Fri (12–9 PM Low Season, 2–8 PM High Season); all other hours & weekends are Base.',
    rateNote:
      'Published GWP Schedule L-1-B energy rates (excl. $0.75/day customer charge & taxes). Peak applies M–F; weekends & holidays are Base. Separate EV incentive pays $20/mo for Level 2 charging 9 PM–12 PM weekdays & anytime weekends.',
    winterLabel: 'Low Season (Nov–Jun)',
    summerLabel: 'High Season (Jul–Oct)',
    winterMonths: 8,
    tierLabels: {
      peak: 'Peak',
      offPeak: 'Base',
      superOffPeak: 'Base (Same Rate)',
      superOffPeakShort: 'Base',
    },
    weekendPeakBehavior: 'superOffPeak',
    winterSchedule: makeHourlySchedule(
      [12, 13, 14, 15, 16, 17, 18, 19, 20],
      complementHours([12, 13, 14, 15, 16, 17, 18, 19, 20]),
    ),
    summerSchedule: makeHourlySchedule(
      [14, 15, 16, 17, 18, 19],
      complementHours([14, 15, 16, 17, 18, 19]),
    ),
    winter: {
      peak: 0.592,
      offPeak: 0.197,
      superOffPeak: 0.197,
      peakHours: [12, 13, 14, 15, 16, 17, 18, 19, 20],
      superOffPeakHours: complementHours([12, 13, 14, 15, 16, 17, 18, 19, 20]),
      hourlyTooltipOverrides: makeTwoTierGreenTooltips(
        [12, 13, 14, 15, 16, 17, 18, 19, 20],
        'Peak',
        'Base',
      ),
      peakWindowLabel: '12–9 PM (M–F)',
      offPeakWindowLabel: 'All other hrs + Wknds',
      superOffPeakWindowLabel: 'Same as Base',
      seasonMonthsLabel: 'Nov–Jun',
    },
    summer: {
      peak: 0.71,
      offPeak: 0.237,
      superOffPeak: 0.237,
      peakHours: [14, 15, 16, 17, 18, 19],
      superOffPeakHours: complementHours([14, 15, 16, 17, 18, 19]),
      hourlyTooltipOverrides: makeTwoTierGreenTooltips([14, 15, 16, 17, 18, 19], 'Peak', 'Base'),
      peakWindowLabel: '2–8 PM (M–F)',
      offPeakWindowLabel: 'All other hrs + Wknds',
      superOffPeakWindowLabel: 'Same as Base',
      seasonMonthsLabel: 'Jul–Oct',
    },
  },
  {
    id: 'bwp-tou',
    name: 'Burbank Water & Power (LA County) — Residential TOU (Est. Base)',
    shortName: 'Burbank TOU',
    state: 'CA',
    regionGroup: 'California',
    scheduleCode: 'Residential TOU',
    notes: 'Winter: 8 AM–11 PM Mid-Peak & 11 PM–8 AM Off-Peak. Summer adds 4–7 PM On-Peak (M–F); weekends Off-Peak.',
    rateNote:
      "Starter base rates from BWP's Solar Net Billing breakdown; excl. variable ECAC charge, service charge, 7% In-Lieu & 7% UUT. Edit to match your bill. BWP Phase 2 rate update starts Jan 1, 2027.",
    winterLabel: 'Winter (Nov–May)',
    summerLabel: 'Summer (Jun–Oct)',
    winterMonths: 7,
    tierLabels: {
      peak: 'On-Peak',
      offPeak: 'Mid-Peak',
      superOffPeak: 'Off-Peak',
      superOffPeakShort: 'Off-Peak',
    },
    weekendPeakBehavior: 'superOffPeak',
    winterSchedule: makeHourlySchedule([], [23, 0, 1, 2, 3, 4, 5, 6, 7]),
    summerSchedule: makeHourlySchedule([16, 17, 18], [23, 0, 1, 2, 3, 4, 5, 6, 7]),
    winter: {
      peak: 0.228,
      offPeak: 0.228,
      superOffPeak: 0.122,
      peakHours: [],
      superOffPeakHours: [23, 0, 1, 2, 3, 4, 5, 6, 7],
      peakWindowLabel: 'No On-Peak hrs',
      offPeakWindowLabel: '8 AM–11 PM',
      superOffPeakWindowLabel: '11 PM–8 AM + Wknds',
      seasonMonthsLabel: 'Nov–May',
    },
    summer: {
      peak: 0.356,
      offPeak: 0.228,
      superOffPeak: 0.122,
      peakHours: [16, 17, 18],
      superOffPeakHours: [23, 0, 1, 2, 3, 4, 5, 6, 7],
      peakWindowLabel: '4–7 PM (M–F)',
      offPeakWindowLabel: '8 AM–4 PM, 7–11 PM',
      superOffPeakWindowLabel: '11 PM–8 AM + Wknds',
      seasonMonthsLabel: 'Jun–Oct',
    },
  },
  {
    id: 'smud-tod-58',
    name: 'SMUD (Sacramento, CA) — Time-of-Day (5–8 PM)',
    shortName: 'SMUD TOD 5–8 PM',
    state: 'CA',
    regionGroup: 'California',
    scheduleCode: 'Time-of-Day 5–8 PM',
    notes: 'Mon–Fri 5–8 PM Peak; Summer adds 12–5 PM & 8 PM–12 AM Mid-Peak. Weekends & holidays are Off-Peak all day.',
    rateNote:
      'Standard SMUD 5–8 PM TOD rates (excl. $27/mo fixed charge & local taxes). Weekends & holidays are Off-Peak all day. Registered EV owners get 1.5¢/kWh off midnight–6 AM — edit Off-Peak to $0.114 (Non-Summer) or $0.140 (Summer) to model it.',
    winterLabel: 'Non-Summer (Oct–May)',
    summerLabel: 'Summer (Jun–Sep)',
    winterMonths: 8,
    tierLabels: {
      peak: 'Peak',
      offPeak: 'Mid-Peak',
      superOffPeak: 'Off-Peak',
      superOffPeakShort: 'Off-Peak',
    },
    weekendPeakBehavior: 'superOffPeak',
    winterSchedule: makeHourlySchedule([17, 18, 19], complementHours([17, 18, 19])),
    summerSchedule: makeHourlySchedule([17, 18, 19], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]),
    winter: {
      peak: 0.178,
      offPeak: 0.129,
      superOffPeak: 0.129,
      peakHours: [17, 18, 19],
      superOffPeakHours: complementHours([17, 18, 19]),
      hourlyTooltipOverrides: makeTwoTierGreenTooltips([17, 18, 19], 'Peak', 'Off-Peak'),
      peakWindowLabel: '5–8 PM (M–F)',
      offPeakWindowLabel: 'Same as Off-Peak',
      superOffPeakWindowLabel: 'All other hrs + Wknds',
      seasonMonthsLabel: 'Oct–May',
    },
    summer: {
      peak: 0.377,
      offPeak: 0.214,
      superOffPeak: 0.155,
      peakHours: [17, 18, 19],
      superOffPeakHours: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      peakWindowLabel: '5–8 PM (M–F)',
      offPeakWindowLabel: '12–5 PM, 8 PM–12 AM',
      superOffPeakWindowLabel: '12 AM–12 PM + Wknds',
      seasonMonthsLabel: 'Jun–Sep',
    },
  },
  {
    id: 'sdge-toudr1',
    name: 'SDG&E (CA) — TOU-DR1 (4–9 PM Daily Peak)',
    shortName: 'SDG&E TOU-DR1',
    state: 'CA',
    regionGroup: 'California',
    scheduleCode: 'TOU-DR1',
    notes: 'High evening peak spread (4–9 PM daily) with overnight Super Off-Peak (12 AM–6 AM).',
    weekendPeakBehavior: 'dailyPeak',
    winter: {
      peak: 0.61,
      offPeak: 0.495,
      superOffPeak: 0.438,
      peakHours: [16, 17, 18, 19, 20],
      superOffPeakHours: [0, 1, 2, 3, 4, 5],
      peakWindowLabel: '4–9 PM Daily',
      superOffPeakWindowLabel: '12 AM–6 AM Daily',
      seasonMonthsLabel: 'Nov–May',
    },
    summer: {
      peak: 0.685,
      offPeak: 0.475,
      superOffPeak: 0.377,
      peakHours: [16, 17, 18, 19, 20],
      superOffPeakHours: [0, 1, 2, 3, 4, 5],
      peakWindowLabel: '4–9 PM Daily',
      superOffPeakWindowLabel: '12 AM–6 AM Daily',
      seasonMonthsLabel: 'Jun–Oct',
    },
  },
  {
    id: 'custom',
    name: 'Custom Utility Plan (Enter Your Own Rates)',
    shortName: 'Custom Plan',
    state: 'Custom',
    regionGroup: 'Other',
    scheduleCode: 'Custom',
    notes: 'Enter your utility’s Peak, Off-Peak, and optional Super Off-Peak rates and peak hours window.',
    weekendPeakBehavior: 'dailyPeak',
    isCustom: true,
    winter: {
      peak: 0.45,
      offPeak: 0.18,
      superOffPeak: 0.12,
      peakHours: [16, 17, 18, 19, 20],
      superOffPeakHours: [23, 0, 1, 2, 3, 4, 5, 6],
      peakWindowLabel: '4–9 PM',
      superOffPeakWindowLabel: '11 PM–7 AM',
      seasonMonthsLabel: 'Custom',
    },
    summer: {
      peak: 0.45,
      offPeak: 0.18,
      superOffPeak: 0.12,
      peakHours: [16, 17, 18, 19, 20],
      superOffPeakHours: [23, 0, 1, 2, 3, 4, 5, 6],
      peakWindowLabel: '4–9 PM',
      superOffPeakWindowLabel: '11 PM–7 AM',
      seasonMonthsLabel: 'Custom',
    },
  },
];

export function getPresetById(id: string): UtilityPreset {
  return UTILITY_PRESETS.find((p) => p.id === id) ?? UTILITY_PRESETS[0];
}

export function getGroupedUtilityPresets(): Array<{
  label: UtilityRegionGroup;
  presets: UtilityPreset[];
}> {
  return UTILITY_GROUP_ORDER.map((label) => ({
    label,
    presets: UTILITY_PRESETS.filter((p) => p.regionGroup === label),
  })).filter((group) => group.presets.length > 0);
}

export function getSeasonLabel(preset: UtilityPreset, season: Season): string {
  if (season === 'winter') {
    if (preset.winterLabel) return preset.winterLabel;
    return preset.winter.seasonMonthsLabel
      ? `Winter (${preset.winter.seasonMonthsLabel})`
      : 'Winter (Oct–Mar)';
  }
  if (preset.summerLabel) return preset.summerLabel;
  return preset.summer.seasonMonthsLabel
    ? `Summer (${preset.summer.seasonMonthsLabel})`
    : 'Summer (Apr–Sep)';
}

export function getBlendedAnnualLabel(preset: UtilityPreset): string {
  if (!preset.winterLabel && !preset.summerLabel) {
    return 'Blended Winter + Summer';
  }
  const winterName = (preset.winterLabel ?? 'Winter').replace(/\s*\([^)]*\)\s*$/, '').trim();
  const summerName = (preset.summerLabel ?? 'Summer').replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (winterName === 'Low Season' && summerName === 'High Season') {
    return 'Blended Low + High Season';
  }
  return `Blended ${winterName} + ${summerName}`;
}

export function getTierLabels(preset?: Pick<UtilityPreset, 'tierLabels'>): ResolvedTierLabels {
  const custom = preset?.tierLabels;
  const superLabel = custom?.superOffPeak ?? DEFAULT_TIER_LABELS.superOffPeak;
  return {
    peak: custom?.peak ?? DEFAULT_TIER_LABELS.peak,
    offPeak: custom?.offPeak ?? DEFAULT_TIER_LABELS.offPeak,
    superOffPeak: superLabel,
    superOffPeakShort:
      custom?.superOffPeakShort ??
      (custom?.superOffPeak ? custom.superOffPeak : DEFAULT_TIER_LABELS.superOffPeakShort),
  };
}

export function getWeekendPeakBehavior(
  preset: Pick<UtilityPreset, 'weekendPeakBehavior' | 'weekdaysOnlyPeak'>,
): WeekendPeakBehavior {
  if (preset.weekendPeakBehavior) return preset.weekendPeakBehavior;
  return preset.weekdaysOnlyPeak ? 'offPeak' : 'dailyPeak';
}

export function getWinterMonths(preset: Pick<UtilityPreset, 'winterMonths'>): number {
  if (typeof preset.winterMonths === 'number' && Number.isFinite(preset.winterMonths)) {
    return Math.max(0, Math.min(12, preset.winterMonths));
  }
  return 6;
}
