export type Season = 'winter' | 'summer';

export type RateTier = 'peak' | 'offPeak' | 'superOffPeak';

export type WeekendPeakBehavior = 'offPeak' | 'superOffPeak' | 'dailyPeak';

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
  /** 24-hour clock hours (0-23) that belong to Peak period on weekdays/active days */
  peakHours: number[];
  /** 24-hour clock hours (0-23) that belong to Super Off-Peak period */
  superOffPeakHours: number[];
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
  scheduleCode: string;
  notes: string;
  /** Optional plan caveat displayed as a muted note near the 24-Hour Rate Timeline */
  rateNote?: string;
  /** Optional custom label for the Winter / Low Season toggle button */
  winterLabel?: string;
  /** Optional custom label for the Summer / High Season toggle button */
  summerLabel?: string;
  /** Optional custom display names for Peak, Off-Peak, and Super Off-Peak tiers */
  tierLabels?: Partial<TierLabels>;
  /** How weekend runs (runsPerWeek > 5) are priced when an appliance runs during weekday peak tiers */
  weekendPeakBehavior?: WeekendPeakBehavior;
  /** @deprecated Prefer weekendPeakBehavior; kept optional for compatibility */
  weekdaysOnlyPeak?: boolean;
  isCustom?: boolean;
  winter: SeasonalRates;
  summer: SeasonalRates;
}

export const UTILITY_PRESETS: UtilityPreset[] = [
  {
    id: 'pse-327',
    name: 'Puget Sound Energy (WA) — Schedule 327 (TOU + Super Off-Peak)',
    shortName: 'PSE Schedule 327',
    state: 'WA',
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
    id: 'pge-etouc',
    name: 'PG&E (CA) — E-TOU-C (4–9 PM Daily Peak)',
    shortName: 'PG&E E-TOU-C',
    state: 'CA',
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
    scheduleCode: 'Schedule R-1B',
    notes: 'Mon–Fri: 1–5 PM High Peak, 10 AM–1 PM & 5–8 PM Low Peak, 8 PM–10 AM Base. Weekends & holidays are Base.',
    rateNote:
      'Approximate pre-tax Oct–Dec 2026 R-1B rates (excludes ~$12/mo service charge; Low Peak & seasonal rates are editable—verify against your LADWP bill). Peak tiers apply Mon–Fri; weekends & holidays are Base.',
    winterLabel: 'Low Season (Oct–May)',
    summerLabel: 'High Season (Jun–Sep)',
    tierLabels: {
      peak: 'High Peak',
      offPeak: 'Low Peak',
      superOffPeak: 'Base',
      superOffPeakShort: 'Base',
    },
    weekendPeakBehavior: 'superOffPeak',
    winter: {
      peak: 0.302,
      offPeak: 0.29,
      superOffPeak: 0.278,
      peakHours: [13, 14, 15, 16],
      superOffPeakHours: [20, 21, 22, 23, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      peakWindowLabel: '1–5 PM (M–F)',
      offPeakWindowLabel: '10 AM–1 PM, 5–8 PM (M–F)',
      superOffPeakWindowLabel: '8 PM–10 AM + Weekends',
      seasonMonthsLabel: 'Oct–May',
    },
    summer: {
      peak: 0.302,
      offPeak: 0.29,
      superOffPeak: 0.278,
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
    name: 'Southern California Edison (CA) — TOU-D-4-9PM',
    shortName: 'SCE TOU-D-4-9PM',
    state: 'CA',
    scheduleCode: 'TOU-D-4-9PM',
    notes: 'Daily 4–9 PM Peak/Mid-Peak window. Winter adds an 8 AM–4 PM Super Off-Peak solar window.',
    rateNote:
      'Approximate bundled pre-credit SCE estimates (TOU-D-4-9PM includes a ~$0.09/kWh baseline credit up to allocation; CCA generation rates vary). Edit any rate above to match your exact SCE bill.',
    winterLabel: 'Winter (Oct–May)',
    summerLabel: 'Summer (Jun–Sep)',
    weekendPeakBehavior: 'dailyPeak',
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
      offPeak: 0.34,
      superOffPeak: null,
      peakHours: [16, 17, 18, 19, 20],
      superOffPeakHours: [],
      peakWindowLabel: '4–9 PM Daily',
      seasonMonthsLabel: 'Jun–Sep',
    },
  },
  {
    id: 'sdge-toudr1',
    name: 'SDG&E (CA) — TOU-DR1 (4–9 PM Daily Peak)',
    shortName: 'SDG&E TOU-DR1',
    state: 'CA',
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

