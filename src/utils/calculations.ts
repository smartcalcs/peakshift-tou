import type { ApplianceItem } from '../data/appliances';
import type { RateTier, Season } from '../data/utilityPresets';

/** Exact average weeks per calendar month (52 / 12 ≈ 4.3333) */
export const WEEKS_PER_MONTH = 52 / 12;

export interface ActiveRates {
  peak: number;
  offPeak: number;
  superOffPeak: number | null;
  weekdaysOnlyPeak?: boolean;
}

export interface ApplianceCostResult {
  id: string;
  name: string;
  kwhPerRun: number;
  monthlyKwh: number;
  effectiveCurrentTier: RateTier;
  effectiveTargetTier: Exclude<RateTier, 'peak'>;
  currentRate: number;
  targetRate: number;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  monthlyKwhShifted: number;
  includesWeekendOffPeak: boolean;
}

export interface PortfolioSummary {
  enabledCount: number;
  totalCurrentMonthlyCost: number;
  totalOptimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  isBlendedAnnual: boolean;
  billReductionPercent: number;
  totalMonthlyKwh: number;
  totalMonthlyKwhShifted: number;
  perAppliance: ApplianceCostResult[];
}

export interface HourSlot {
  hour: number;
  shortLabel: string;
  rangeLabel: string;
  tier: RateTier;
  rate: number;
}

export interface CustomApplianceInput {
  name: string;
  watts: string;
  hoursPerRun: string;
  runsPerWeek: string;
}

export interface CustomApplianceValidation {
  valid: boolean;
  errors: Partial<Record<keyof CustomApplianceInput, string>>;
  parsed?: {
    name: string;
    watts: number;
    hoursPerRun: number;
    runsPerWeek: number;
  };
}

export function sanitizeRate(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(value, 10);
}

export function hasSuperOffPeakTier(rates: ActiveRates): boolean {
  return rates.superOffPeak !== null && Number.isFinite(rates.superOffPeak);
}

export function getCheapestTier(rates: ActiveRates): Exclude<RateTier, 'peak'> {
  if (hasSuperOffPeakTier(rates) && (rates.superOffPeak as number) <= rates.offPeak) {
    return 'superOffPeak';
  }
  return 'offPeak';
}

export function resolveTier(tier: RateTier, rates: ActiveRates): RateTier {
  if (tier === 'superOffPeak' && !hasSuperOffPeakTier(rates)) {
    return 'offPeak';
  }
  return tier;
}

export function getEffectiveRate(tier: RateTier, rates: ActiveRates): number {
  const resolved = resolveTier(tier, rates);
  if (resolved === 'peak') return sanitizeRate(rates.peak);
  if (resolved === 'superOffPeak' && rates.superOffPeak !== null) {
    return sanitizeRate(rates.superOffPeak);
  }
  return sanitizeRate(rates.offPeak);
}

export function calculateKwhPerRun(watts: number, hoursPerRun: number): number {
  if (!Number.isFinite(watts) || !Number.isFinite(hoursPerRun) || watts <= 0 || hoursPerRun <= 0) {
    return 0;
  }
  return (watts * hoursPerRun) / 1000;
}

export function calculateMonthlyKwh(watts: number, hoursPerRun: number, runsPerWeek: number): number {
  if (!Number.isFinite(runsPerWeek) || runsPerWeek <= 0) return 0;
  return calculateKwhPerRun(watts, hoursPerRun) * runsPerWeek * WEEKS_PER_MONTH;
}

export function calculateApplianceImpact(
  appliance: ApplianceItem,
  rates: ActiveRates,
): ApplianceCostResult {
  const kwhPerRun = calculateKwhPerRun(appliance.watts, appliance.hoursPerRun);
  const monthlyKwh = calculateMonthlyKwh(appliance.watts, appliance.hoursPerRun, appliance.runsPerWeek);

  const effectiveCurrentTier = resolveTier(appliance.currentTier, rates);
  const effectiveTargetTier = resolveTier(appliance.targetTier, rates) as Exclude<RateTier, 'peak'>;

  const currentRate = getEffectiveRate(effectiveCurrentTier, rates);
  const targetRate = getEffectiveRate(effectiveTargetTier, rates);

  const includesWeekendOffPeak =
    Boolean(rates.weekdaysOnlyPeak) &&
    effectiveCurrentTier === 'peak' &&
    appliance.runsPerWeek > 5;

  const weekdayRuns = includesWeekendOffPeak ? 5 : appliance.runsPerWeek;
  const weekendRuns = includesWeekendOffPeak ? appliance.runsPerWeek - 5 : 0;

  const currentMonthlyCost = includesWeekendOffPeak
    ? kwhPerRun *
      WEEKS_PER_MONTH *
      (weekdayRuns * getEffectiveRate('peak', rates) +
        weekendRuns * getEffectiveRate('offPeak', rates))
    : monthlyKwh * currentRate;
  const optimizedMonthlyCost = monthlyKwh * targetRate;
  const monthlySavings = currentMonthlyCost - optimizedMonthlyCost;
  const annualSavings = monthlySavings * 12;

  let monthlyKwhShifted = 0;
  if (includesWeekendOffPeak) {
    monthlyKwhShifted =
      effectiveTargetTier === 'offPeak'
        ? kwhPerRun * weekdayRuns * WEEKS_PER_MONTH
        : monthlyKwh;
  } else if (effectiveCurrentTier !== effectiveTargetTier) {
    monthlyKwhShifted = monthlyKwh;
  }

  return {
    id: appliance.id,
    name: appliance.name,
    kwhPerRun,
    monthlyKwh,
    effectiveCurrentTier,
    effectiveTargetTier,
    currentRate,
    targetRate,
    currentMonthlyCost,
    optimizedMonthlyCost,
    monthlySavings,
    annualSavings,
    monthlyKwhShifted,
    includesWeekendOffPeak,
  };
}

export function calculatePortfolioSummary(
  appliances: ApplianceItem[],
  rates: ActiveRates,
  otherSeasonRates?: ActiveRates,
): PortfolioSummary {
  const enabled = appliances.filter((a) => a.enabled);
  const perAppliance = enabled.map((a) => calculateApplianceImpact(a, rates));

  const totalCurrentMonthlyCost = perAppliance.reduce((sum, item) => sum + item.currentMonthlyCost, 0);
  const totalOptimizedMonthlyCost = perAppliance.reduce((sum, item) => sum + item.optimizedMonthlyCost, 0);
  const monthlySavings = totalCurrentMonthlyCost - totalOptimizedMonthlyCost;

  const isBlendedAnnual = Boolean(otherSeasonRates);
  let annualSavings = monthlySavings * 12;
  if (otherSeasonRates) {
    const otherSeasonMonthlySavings = enabled.reduce(
      (sum, item) => sum + calculateApplianceImpact(item, otherSeasonRates).monthlySavings,
      0,
    );
    annualSavings = 6 * monthlySavings + 6 * otherSeasonMonthlySavings;
  }

  const billReductionPercent =
    totalCurrentMonthlyCost > 0 ? (monthlySavings / totalCurrentMonthlyCost) * 100 : 0;
  const totalMonthlyKwh = perAppliance.reduce((sum, item) => sum + item.monthlyKwh, 0);
  const totalMonthlyKwhShifted = perAppliance.reduce((sum, item) => sum + item.monthlyKwhShifted, 0);

  return {
    enabledCount: enabled.length,
    totalCurrentMonthlyCost,
    totalOptimizedMonthlyCost,
    monthlySavings,
    annualSavings,
    isBlendedAnnual,
    billReductionPercent,
    totalMonthlyKwh,
    totalMonthlyKwhShifted,
    perAppliance,
  };
}

export function shiftAllEnabledToCheapest(
  appliances: ApplianceItem[],
  rates: ActiveRates,
): ApplianceItem[] {
  const cheapest = getCheapestTier(rates);
  return appliances.map((item) =>
    item.enabled
      ? {
          ...item,
          targetTier: cheapest,
        }
      : item,
  );
}

export function formatHourShort(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  if (normalized === 0) return '12a';
  if (normalized === 12) return '12p';
  return normalized < 12 ? `${normalized}a` : `${normalized - 12}p`;
}

export function formatHourFull(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const suffix = normalized < 12 ? 'AM' : 'PM';
  const h12 = normalized % 12 === 0 ? 12 : normalized % 12;
  return `${h12}:00 ${suffix}`;
}

export function expandHourRange(startHour: number, endHour: number): number[] {
  const start = ((Math.floor(startHour) % 24) + 24) % 24;
  const end = ((Math.floor(endHour) % 24) + 24) % 24;
  if (start === end) return [];
  const hours: number[] = [];
  let current = start;
  while (current !== end) {
    hours.push(current);
    current = (current + 1) % 24;
  }
  return hours;
}

export function build24HourSchedule(
  peakHours: number[],
  superOffPeakHours: number[],
  rates: ActiveRates,
): HourSlot[] {
  const peakSet = new Set(peakHours);
  const superSet = hasSuperOffPeakTier(rates) ? new Set(superOffPeakHours) : new Set<number>();

  return Array.from({ length: 24 }, (_, hour) => {
    let tier: RateTier = 'offPeak';
    if (peakSet.has(hour)) {
      tier = 'peak';
    } else if (superSet.has(hour)) {
      tier = 'superOffPeak';
    }

    return {
      hour,
      shortLabel: formatHourShort(hour),
      rangeLabel: `${formatHourFull(hour)} – ${formatHourFull((hour + 1) % 24)}`,
      tier,
      rate: getEffectiveRate(tier, rates),
    };
  });
}

export function validateCustomAppliance(input: CustomApplianceInput): CustomApplianceValidation {
  const errors: Partial<Record<keyof CustomApplianceInput, string>> = {};
  const trimmedName = input.name.trim();
  const watts = Number(input.watts);
  const hoursPerRun = Number(input.hoursPerRun);
  const runsPerWeek = Number(input.runsPerWeek);

  if (!trimmedName) {
    errors.name = 'Enter an appliance name.';
  } else if (trimmedName.length > 50) {
    errors.name = 'Keep the name under 50 characters.';
  }

  if (!input.watts.trim() || !Number.isFinite(watts) || watts < 10 || watts > 50000) {
    errors.watts = 'Enter wattage between 10W and 50,000W.';
  }

  if (!input.hoursPerRun.trim() || !Number.isFinite(hoursPerRun) || hoursPerRun <= 0 || hoursPerRun > 24) {
    errors.hoursPerRun = 'Enter hours per run between 0.1 and 24.';
  }

  if (!input.runsPerWeek.trim() || !Number.isFinite(runsPerWeek) || runsPerWeek < 1 || runsPerWeek > 21) {
    errors.runsPerWeek = 'Enter runs per week between 1 and 21.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    parsed: {
      name: trimmedName,
      watts: Math.round(watts),
      hoursPerRun: Math.round(hoursPerRun * 10) / 10,
      runsPerWeek: Math.round(runsPerWeek),
    },
  };
}

const CURRENCY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return CURRENCY_FORMATTER.format(safe);
}

const CHART_LABEL_ALIASES: Record<string, string> = {
  'Electric Clothes Dryer': 'Clothes Dryer',
  'Level 2 EV Charger': 'EV Charger',
  'Central AC / Heat Pump': 'Central AC',
  'Electric Water Heater': 'Water Heater',
  'Washing Machine': 'Washer',
};

export function getShortChartLabel(name: string, maxLen = 14): string {
  const alias = CHART_LABEL_ALIASES[name] ?? name;
  if (alias.length <= maxLen) return alias;
  return `${alias.slice(0, maxLen - 1)}…`;
}

export function formatRate(rate: number): string {
  const safe = Number.isFinite(rate) ? rate : 0;
  return `$${safe.toFixed(3)}/kWh`;
}

export function getTierDisplayName(tier: RateTier): string {
  if (tier === 'peak') return 'Peak';
  if (tier === 'superOffPeak') return 'Super Off-Peak';
  return 'Off-Peak';
}

export function buildShareSummaryText(params: {
  utilityName: string;
  season: Season;
  isCustomPlan: boolean;
  rates: ActiveRates;
  summary: PortfolioSummary;
}): string {
  const { utilityName, season, isCustomPlan, rates, summary } = params;
  const seasonLabel = isCustomPlan ? 'Custom Schedule' : season === 'winter' ? 'Winter' : 'Summer';
  const rateParts = [
    `Peak ${formatRate(rates.peak)}`,
    `Off-Peak ${formatRate(rates.offPeak)}`,
  ];
  if (hasSuperOffPeakTier(rates)) {
    rateParts.push(`Super Off-Peak ${formatRate(rates.superOffPeak as number)}`);
  }

  const lines = [
    `PeakShift TOU Savings Summary`,
    `Plan: ${utilityName} (${seasonLabel})`,
    `Rates: ${rateParts.join(' · ')}`,
    ``,
    `Estimated Monthly Savings: ${formatCurrency(summary.monthlySavings)} (${summary.billReductionPercent.toFixed(1)}% tracked cost reduction)`,
    `Estimated Annual Savings: ${formatCurrency(summary.annualSavings)}${summary.isBlendedAnnual ? ' (Blended Winter + Summer)' : ''}`,
    `Monthly Cost: ${formatCurrency(summary.totalCurrentMonthlyCost)} -> ${formatCurrency(summary.totalOptimizedMonthlyCost)}`,
    `Monthly Energy Shifted: ${Math.round(summary.totalMonthlyKwhShifted)} kWh across ${summary.enabledCount} appliance${summary.enabledCount === 1 ? '' : 's'}`,
  ];

  if (summary.perAppliance.length > 0) {
    lines.push(``, `Breakdown:`);
    for (const item of summary.perAppliance) {
      lines.push(
        `- ${item.name}: ${formatCurrency(item.currentMonthlyCost)} -> ${formatCurrency(item.optimizedMonthlyCost)}/mo (Save ${formatCurrency(item.monthlySavings)}/mo)`,
      );
    }
  }

  return lines.join('\n');
}
