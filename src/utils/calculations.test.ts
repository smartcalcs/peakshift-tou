import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_APPLIANCES } from '../data/appliances';
import {
  UTILITY_PRESETS,
  getBlendedAnnualLabel,
  getGroupedUtilityPresets,
  getPresetById,
  getSeasonLabel,
  getTierLabels,
  getWeekendPeakBehavior,
  getWinterMonths,
} from '../data/utilityPresets';
import {
  WEEKS_PER_MONTH,
  build24HourSchedule,
  buildShareSummaryText,
  calculateApplianceImpact,
  calculateMonthlyKwh,
  calculatePortfolioSummary,
  expandHourRange,
  formatCurrency,
  formatRateInput,
  getCheapestTier,
  getShortChartLabel,
  selectEvOnlyAppliances,
  shiftAllEnabledToCheapest,
  sumDeliveryAndSupplyRates,
  toggleAllAppliances,
  validateCustomAppliance,
} from './calculations';

test('calculateMonthlyKwh matches Watts * Hours / 1000 * Runs/Week * (52/12)', () => {
  // Electric Clothes Dryer: 3000W, 1 hr, 5x/week
  const expected = (3000 * 1 / 1000) * 5 * WEEKS_PER_MONTH;
  assert.equal(calculateMonthlyKwh(3000, 1, 5), expected);
  assert.equal(Math.round(expected * 100) / 100, 65);
});

test('Dishwasher uses realistic defaults (1,500W, 1 hr active heating, 1.5 kWh/cycle, 5x/week)', () => {
  const pse327 = getPresetById('pse-327');
  const dishwasher = DEFAULT_APPLIANCES.find((a) => a.id === 'dishwasher')!;
  const impact = calculateApplianceImpact(dishwasher, pse327.winter);

  assert.equal(dishwasher.watts, 1500);
  assert.equal(dishwasher.hoursPerRun, 1);
  assert.equal(dishwasher.runsPerWeek, 5);
  assert.ok(Math.abs(impact.kwhPerRun - 1.5) < 1e-9);
  assert.ok(Math.abs(impact.monthlyKwh - 32.5) < 1e-6);
  assert.ok(impact.monthlySavings > 10 && impact.monthlySavings < 20);
});

test('PSE Schedule 327 Winter savings calculation for Level 2 EV Charger', () => {
  const pse327 = getPresetById('pse-327');
  const ev = DEFAULT_APPLIANCES.find((a) => a.id === 'ev-charger-l2')!;
  const impact = calculateApplianceImpact(ev, pse327.winter);

  // 7.2kW * 3h = 21.6 kWh/run * 3/wk * (52/12) = 280.8 kWh/mo
  assert.ok(Math.abs(impact.kwhPerRun - 21.6) < 1e-9);
  assert.ok(Math.abs(impact.monthlyKwh - 280.8) < 1e-6);
  // Peak $0.551 -> Super Off-Peak $0.123 => $0.428/kWh saved => $120.1824/mo
  assert.ok(Math.abs(impact.monthlySavings - 280.8 * (0.551 - 0.123)) < 1e-6);
  assert.equal(impact.effectiveTargetTier, 'superOffPeak');
});

test('Plans without Super Off-Peak gracefully fall back to Off-Peak', () => {
  const pse307 = getPresetById('pse-307');
  const ev = DEFAULT_APPLIANCES.find((a) => a.id === 'ev-charger-l2')!;
  assert.equal(ev.targetTier, 'superOffPeak');

  const impact = calculateApplianceImpact(ev, pse307.winter);
  assert.equal(impact.effectiveTargetTier, 'offPeak');
  assert.equal(impact.targetRate, 0.156);
  assert.equal(getCheapestTier(pse307.winter), 'offPeak');
});

test('shiftAllEnabledToCheapest updates only enabled appliances to cheapest tier', () => {
  const pse327 = getPresetById('pse-327');
  const modified = DEFAULT_APPLIANCES.map((a) => ({
    ...a,
    targetTier: 'offPeak' as const,
  }));

  const shifted = shiftAllEnabledToCheapest(modified, pse327.winter);
  for (const item of shifted) {
    if (item.enabled) {
      assert.equal(item.targetTier, 'superOffPeak');
    } else {
      assert.equal(item.targetTier, 'offPeak');
    }
  }
});

test('calculatePortfolioSummary aggregates default 3 enabled appliances accurately', () => {
  const pse327 = getPresetById('pse-327');
  const summary = calculatePortfolioSummary(DEFAULT_APPLIANCES, pse327.winter);

  assert.equal(summary.enabledCount, 3);
  assert.equal(summary.isBlendedAnnual, false);
  assert.ok(summary.monthlySavings > 150);
  assert.ok(Math.abs(summary.annualSavings - summary.monthlySavings * 12) < 1e-6);
  assert.ok(summary.billReductionPercent > 70 && summary.billReductionPercent < 80);
  assert.equal(summary.totalMonthlyKwhShifted, summary.totalMonthlyKwh);
});

test('calculatePortfolioSummary blends 6 months Winter + 6 months Summer when otherSeasonRates is provided', () => {
  const pse327 = getPresetById('pse-327');
  const winterOnly = calculatePortfolioSummary(DEFAULT_APPLIANCES, pse327.winter);
  const summerOnly = calculatePortfolioSummary(DEFAULT_APPLIANCES, pse327.summer);
  const blended = calculatePortfolioSummary(DEFAULT_APPLIANCES, pse327.winter, pse327.summer);

  assert.equal(blended.isBlendedAnnual, true);
  assert.equal(blended.monthlySavings, winterOnly.monthlySavings);
  const expectedAnnual = 6 * winterOnly.monthlySavings + 6 * summerOnly.monthlySavings;
  assert.ok(Math.abs(blended.annualSavings - expectedAnnual) < 1e-6);
});

test('weekday-only Peak plans price 5 weekday runs at Peak and weekend runs at Off-Peak when runsPerWeek > 5', () => {
  const pse327 = getPresetById('pse-327');
  const pse307 = getPresetById('pse-307');
  const pge = getPresetById('pge-etouc');
  const ac = DEFAULT_APPLIANCES.find((a) => a.id === 'central-ac')!; // 3500W, 3 hrs, 7x/wk, Peak -> Off-Peak
  const poolPump = DEFAULT_APPLIANCES.find((a) => a.id === 'pool-pump')!;

  // Pool Pump disabled by default
  assert.equal(poolPump.enabled, false);
  assert.equal(getWeekendPeakBehavior(pse327), 'offPeak');
  assert.equal(getWeekendPeakBehavior(pse307), 'offPeak');
  assert.equal(getSeasonLabel(pse327, 'winter'), 'Winter (Oct–Mar)');
  assert.equal(getSeasonLabel(pse327, 'summer'), 'Summer (Apr–Sep)');

  // PSE 327 Winter with weekendPeakBehavior = 'offPeak'
  const pseRates = { ...pse327.winter, weekendPeakBehavior: getWeekendPeakBehavior(pse327) };
  const acImpact7 = calculateApplianceImpact(ac, pseRates);
  assert.equal(acImpact7.includesWeekendOffPeak, true);
  assert.equal(acImpact7.weekendDowngradeTier, 'offPeak');
  // 10.5 kWh/day * (52/12) * (5 * 0.551 + 2 * 0.175)
  const expectedCurrent7 = 10.5 * WEEKS_PER_MONTH * (5 * 0.551 + 2 * 0.175);
  assert.ok(Math.abs(acImpact7.currentMonthlyCost - expectedCurrent7) < 1e-6);
  // Only 5 weekday runs shift when Target is Off-Peak
  assert.ok(Math.abs(acImpact7.monthlyKwhShifted - 10.5 * 5 * WEEKS_PER_MONTH) < 1e-6);

  // 6x/week -> 5 Peak + 1 Off-Peak
  const acImpact6 = calculateApplianceImpact({ ...ac, runsPerWeek: 6 }, pseRates);
  assert.equal(acImpact6.includesWeekendOffPeak, true);
  const expectedCurrent6 = 10.5 * WEEKS_PER_MONTH * (5 * 0.551 + 1 * 0.175);
  assert.ok(Math.abs(acImpact6.currentMonthlyCost - expectedCurrent6) < 1e-6);

  // 5x/week -> all 5 at Peak (no weekend split)
  const acImpact5 = calculateApplianceImpact({ ...ac, runsPerWeek: 5 }, pseRates);
  assert.equal(acImpact5.includesWeekendOffPeak, false);
  assert.equal(acImpact5.weekendDowngradeTier, null);
  const expectedCurrent5 = 10.5 * WEEKS_PER_MONTH * 5 * 0.551;
  assert.ok(Math.abs(acImpact5.currentMonthlyCost - expectedCurrent5) < 1e-6);

  // Daily-Peak plan (PG&E E-TOU-C) -> all 7 at Peak (no weekend split)
  const pgeRates = { ...pge.summer, weekendPeakBehavior: getWeekendPeakBehavior(pge) };
  const pgeImpact7 = calculateApplianceImpact(ac, pgeRates);
  assert.equal(pgeImpact7.includesWeekendOffPeak, false);
  assert.equal(pgeImpact7.weekendDowngradeTier, null);
  const expectedPge7 = 10.5 * WEEKS_PER_MONTH * 7 * 0.522;
  assert.ok(Math.abs(pgeImpact7.currentMonthlyCost - expectedPge7) < 1e-6);
});

test('LADWP R-1B uses updated 2026 Low/High Season rates, 8/4 blend, exact Mon-Fri timeline, and weekend Base pricing', () => {
  const ladwp = getPresetById('ladwp-r1b');
  const ac = DEFAULT_APPLIANCES.find((a) => a.id === 'central-ac')!; // 3500W, 3 hrs, 7x/wk

  assert.equal(ladwp.name, 'LADWP (Los Angeles, CA) — Schedule R-1B (Time-of-Use)');
  assert.equal(getWeekendPeakBehavior(ladwp), 'superOffPeak');
  assert.equal(getWinterMonths(ladwp), 8);
  assert.equal(getSeasonLabel(ladwp, 'winter'), 'Low Season (Oct–May)');
  assert.equal(getSeasonLabel(ladwp, 'summer'), 'High Season (Jun–Sep)');
  assert.equal(ladwp.winter.peak, 0.302);
  assert.equal(ladwp.winter.offPeak, 0.302);
  assert.equal(ladwp.winter.superOffPeak, 0.278);
  assert.equal(ladwp.summer.peak, 0.351);
  assert.equal(ladwp.summer.offPeak, 0.293);
  assert.equal(ladwp.summer.superOffPeak, 0.265);
  assert.deepEqual(getTierLabels(ladwp), {
    peak: 'High Peak',
    offPeak: 'Low Peak',
    superOffPeak: 'Base',
    superOffPeakShort: 'Base',
  });
  assert.ok(ladwp.rateNote?.includes('Pre-tax 2026 R-1B home-meter rates'));

  // Verify 24-hour schedule: 4h High Peak (1-5 PM), 6h Low Peak (10 AM-1 PM, 5-8 PM), 14h Base (8 PM-10 AM)
  const slots = build24HourSchedule(
    ladwp.winter.peakHours,
    ladwp.winter.superOffPeakHours,
    ladwp.winter,
  );
  const highPeakHours = slots.filter((s) => s.tier === 'peak').map((s) => s.hour);
  const lowPeakHours = slots.filter((s) => s.tier === 'offPeak').map((s) => s.hour);
  const baseHours = slots.filter((s) => s.tier === 'superOffPeak').map((s) => s.hour);

  assert.deepEqual(highPeakHours, [13, 14, 15, 16]);
  assert.deepEqual(lowPeakHours, [10, 11, 12, 17, 18, 19]);
  assert.deepEqual(baseHours, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 20, 21, 22, 23]);

  // Weekend Base pricing when Current = High Peak, Target = Base, 7x/wk (High Season)
  const ladwpHighRates = { ...ladwp.summer, weekendPeakBehavior: getWeekendPeakBehavior(ladwp) };
  const highToBase = calculateApplianceImpact(
    { ...ac, currentTier: 'peak', targetTier: 'superOffPeak', runsPerWeek: 7 },
    ladwpHighRates,
  );
  assert.equal(highToBase.weekendDowngradeTier, 'superOffPeak');
  const expectedHighCurrent = 10.5 * WEEKS_PER_MONTH * (5 * 0.351 + 2 * 0.265);
  const expectedBaseTarget = 10.5 * WEEKS_PER_MONTH * (7 * 0.265);
  assert.ok(Math.abs(highToBase.currentMonthlyCost - expectedHighCurrent) < 1e-6);
  assert.ok(Math.abs(highToBase.optimizedMonthlyCost - expectedBaseTarget) < 1e-6);
  assert.ok(Math.abs(highToBase.monthlyKwhShifted - 10.5 * 5 * WEEKS_PER_MONTH) < 1e-6);

  // Weekend Base pricing when Current = Low Peak, Target = Base, 7x/wk (High Season)
  const lowToBase = calculateApplianceImpact(
    { ...ac, currentTier: 'offPeak', targetTier: 'superOffPeak', runsPerWeek: 7 },
    ladwpHighRates,
  );
  assert.equal(lowToBase.weekendDowngradeTier, 'superOffPeak');
  const expectedLowCurrent = 10.5 * WEEKS_PER_MONTH * (5 * 0.293 + 2 * 0.265);
  assert.ok(Math.abs(lowToBase.currentMonthlyCost - expectedLowCurrent) < 1e-6);
  assert.ok(Math.abs(lowToBase.monthlySavings - 10.5 * WEEKS_PER_MONTH * 5 * (0.293 - 0.265)) < 1e-6);

  // Low Peak -> Low Peak at 7x/wk must have $0.00 savings (no phantom negative savings)
  const lowToLow = calculateApplianceImpact(
    { ...ac, currentTier: 'offPeak', targetTier: 'offPeak', runsPerWeek: 7 },
    ladwpHighRates,
  );
  assert.equal(lowToLow.weekendDowngradeTier, 'superOffPeak');
  assert.ok(Math.abs(lowToLow.monthlySavings) < 1e-9);
});

test('SCE TOU-D-4-9PM uses Oct 2026 bundled rates, 8/4 blend, dailyPeak weekends, and seasonal timelines', () => {
  const sce = getPresetById('sce-toud-49');
  const ac = DEFAULT_APPLIANCES.find((a) => a.id === 'central-ac')!;

  assert.equal(getWeekendPeakBehavior(sce), 'dailyPeak');
  assert.equal(getWinterMonths(sce), 8);
  assert.equal(getSeasonLabel(sce, 'winter'), 'Winter (Oct–May)');
  assert.equal(getSeasonLabel(sce, 'summer'), 'Summer (Jun–Sep)');
  assert.equal(sce.winter.peak, 0.5);
  assert.equal(sce.winter.offPeak, 0.36);
  assert.equal(sce.winter.superOffPeak, 0.32);
  assert.equal(sce.summer.peak, 0.59);
  assert.equal(sce.summer.offPeak, 0.33);
  assert.equal(sce.summer.superOffPeak, 0.33);
  assert.ok(sce.rateNote?.includes('baseline credit'));

  // Winter timeline: 8 AM-4 PM Super Off-Peak (green), 4-9 PM Peak (red), 9 PM-8 AM Off-Peak (amber)
  const winterSlots = build24HourSchedule(
    sce.winter.peakHours,
    sce.winter.superOffPeakHours,
    sce.winter,
    sce.winter.hourlyTooltipOverrides,
    true,
    sce.winterSchedule,
  );
  assert.deepEqual(
    winterSlots.filter((s) => s.tier === 'superOffPeak').map((s) => s.hour),
    [8, 9, 10, 11, 12, 13, 14, 15],
  );
  assert.deepEqual(
    winterSlots.filter((s) => s.tier === 'peak').map((s) => s.hour),
    [16, 17, 18, 19, 20],
  );
  assert.deepEqual(
    winterSlots.filter((s) => s.tier === 'offPeak').map((s) => s.hour),
    [0, 1, 2, 3, 4, 5, 6, 7, 21, 22, 23],
  );

  // Summer timeline: 4-9 PM Peak (red), all other 19 hrs green (Off-Peak)
  const summerSlots = build24HourSchedule(
    sce.summer.peakHours,
    sce.summer.superOffPeakHours,
    sce.summer,
    sce.summer.hourlyTooltipOverrides,
    true,
    sce.summerSchedule,
  );
  assert.deepEqual(
    summerSlots.filter((s) => s.tier === 'peak').map((s) => s.hour),
    [16, 17, 18, 19, 20],
  );
  assert.equal(summerSlots.filter((s) => s.tier === 'superOffPeak').length, 19);
  assert.equal(summerSlots[10].customLabel, 'Off-Peak');
  assert.equal(summerSlots[10].rate, 0.33);

  // No weekend downgrade on SCE daily 4-9 PM window
  const sceWinterRates = { ...sce.winter, weekendPeakBehavior: getWeekendPeakBehavior(sce) };
  const sceImpact7 = calculateApplianceImpact(ac, sceWinterRates);
  assert.equal(sceImpact7.weekendDowngradeTier, null);
  assert.equal(sceImpact7.includesWeekendOffPeak, false);
  const expectedAll7 = 10.5 * WEEKS_PER_MONTH * 7 * 0.5;
  assert.ok(Math.abs(sceImpact7.currentMonthlyCost - expectedAll7) < 1e-6);
});

test('Dropdown groups exactly 17 unique presets across Washington (2), California (11), Illinois (3), and Other (1)', () => {
  assert.equal(UTILITY_PRESETS.length, 17);
  const uniqueIds = new Set(UTILITY_PRESETS.map((p) => p.id));
  const uniqueNames = new Set(UTILITY_PRESETS.map((p) => p.name));
  assert.equal(uniqueIds.size, 17);
  assert.equal(uniqueNames.size, 17);

  const groups = getGroupedUtilityPresets();
  assert.deepEqual(
    groups.map((g) => [g.label, g.presets.length]),
    [
      ['Washington', 2],
      ['California', 11],
      ['Illinois', 3],
      ['Other', 1],
    ],
  );
});

test('All 6 new California presets configure seasonal schedules, rates, split defaults, and winterMonths accurately', () => {
  // 1. SCE TOU-D-5-8PM
  const sce58 = getPresetById('sce-toud-58');
  assert.equal(getWinterMonths(sce58), 8);
  assert.equal(sce58.summer.peak, 0.72);
  assert.equal(sce58.summer.offPeak, 0.34);
  assert.equal(sce58.winter.peak, 0.55);
  assert.equal(sce58.winter.superOffPeak, 0.32);
  assert.deepEqual(
    build24HourSchedule(sce58.summer.peakHours, sce58.summer.superOffPeakHours, sce58.summer, sce58.summer.hourlyTooltipOverrides, true, sce58.summerSchedule)
      .filter((s) => s.tier === 'peak')
      .map((s) => s.hour),
    [17, 18, 19],
  );

  // 2. SCE TOU-D-PRIME
  const scePrime = getPresetById('sce-toud-prime');
  assert.equal(getWinterMonths(scePrime), 8);
  assert.equal(scePrime.summer.peak, 0.61);
  assert.equal(scePrime.summer.offPeak, 0.26);
  assert.equal(scePrime.winter.superOffPeak, 0.24);

  // 3. CPA TOU-SMART Pilot (Delivery + Supply split open by default)
  const cpa = getPresetById('cpa-tou-smart');
  assert.equal(cpa.supportsDeliverySupplySplit, true);
  assert.equal(getWinterMonths(cpa), 8);
  const cpaSum = sumDeliveryAndSupplyRates(cpa.winter.deliveryRates!, cpa.winter.supplyRates!);
  assert.deepEqual(cpaSum, { peak: 0.55, offPeak: 0.36, superOffPeak: 0.27 });
  assert.equal(formatRateInput(cpa.winter.supplyRates!.superOffPeak!), '0.000');

  // 4. Glendale L-1-B (Low 12-9 PM Peak vs High 2-8 PM Peak)
  const gwp = getPresetById('gwp-l1b');
  assert.equal(getWinterMonths(gwp), 8);
  assert.equal(getWeekendPeakBehavior(gwp), 'superOffPeak');
  assert.equal(getSeasonLabel(gwp, 'winter'), 'Low Season (Nov–Jun)');
  assert.equal(getSeasonLabel(gwp, 'summer'), 'High Season (Jul–Oct)');
  const gwpLowSlots = build24HourSchedule(gwp.winter.peakHours, gwp.winter.superOffPeakHours, gwp.winter, gwp.winter.hourlyTooltipOverrides, true, gwp.winterSchedule);
  const gwpHighSlots = build24HourSchedule(gwp.summer.peakHours, gwp.summer.superOffPeakHours, gwp.summer, gwp.summer.hourlyTooltipOverrides, true, gwp.summerSchedule);
  assert.equal(gwpLowSlots.filter((s) => s.tier === 'peak').length, 9);
  assert.equal(gwpLowSlots.filter((s) => s.tier === 'superOffPeak').length, 15);
  assert.equal(gwpHighSlots.filter((s) => s.tier === 'peak').length, 6);
  assert.equal(gwpHighSlots.filter((s) => s.tier === 'superOffPeak').length, 18);

  // 5. Burbank BWP (Winter 0 On-Peak hrs vs Summer 4-7 PM On-Peak, 7/5 blend)
  const bwp = getPresetById('bwp-tou');
  assert.equal(getWinterMonths(bwp), 7);
  assert.equal(getWeekendPeakBehavior(bwp), 'superOffPeak');
  const bwpWinterSlots = build24HourSchedule(bwp.winter.peakHours, bwp.winter.superOffPeakHours, bwp.winter, undefined, true, bwp.winterSchedule);
  const bwpSummerSlots = build24HourSchedule(bwp.summer.peakHours, bwp.summer.superOffPeakHours, bwp.summer, undefined, true, bwp.summerSchedule);
  assert.equal(bwpWinterSlots.filter((s) => s.tier === 'peak').length, 0);
  assert.equal(bwpWinterSlots.filter((s) => s.tier === 'offPeak').length, 15);
  assert.equal(bwpWinterSlots.filter((s) => s.tier === 'superOffPeak').length, 9);
  assert.deepEqual(
    bwpSummerSlots.filter((s) => s.tier === 'peak').map((s) => s.hour),
    [16, 17, 18],
  );

  // 6. SMUD 5-8 PM (Non-Summer 3 red + 21 green vs Summer 3 red + 9 amber + 12 green, 8/4 blend)
  const smud = getPresetById('smud-tod-58');
  assert.equal(getWinterMonths(smud), 8);
  assert.equal(getWeekendPeakBehavior(smud), 'superOffPeak');
  const smudNonSummerSlots = build24HourSchedule(smud.winter.peakHours, smud.winter.superOffPeakHours, smud.winter, smud.winter.hourlyTooltipOverrides, true, smud.winterSchedule);
  const smudSummerSlots = build24HourSchedule(smud.summer.peakHours, smud.summer.superOffPeakHours, smud.summer, undefined, true, smud.summerSchedule);
  assert.equal(smudNonSummerSlots.filter((s) => s.tier === 'peak').length, 3);
  assert.equal(smudNonSummerSlots.filter((s) => s.tier === 'superOffPeak').length, 21);
  assert.equal(smudSummerSlots.filter((s) => s.tier === 'peak').length, 3);
  assert.equal(smudSummerSlots.filter((s) => s.tier === 'offPeak').length, 9);
  assert.equal(smudSummerSlots.filter((s) => s.tier === 'superOffPeak').length, 12);
});

test('ComEd Chicago presets configure Delivery + Supply splits, 4 daily windows, and exact Morning/Evening tooltips', () => {
  const tod = getPresetById('comed-tod');
  const hourly = getPresetById('comed-hourly-dtod');
  const fixed = getPresetById('comed-fixed-dtod');

  for (const preset of [tod, hourly, fixed]) {
    assert.equal(preset.supportsDeliverySupplySplit, true);
    assert.equal(getWeekendPeakBehavior(preset), 'dailyPeak');
    assert.equal(getSeasonLabel(preset, 'winter'), 'Non-Summer (Oct–May)');
    assert.equal(getSeasonLabel(preset, 'summer'), 'Summer (Jun–Sep)');
    assert.equal(getBlendedAnnualLabel(preset), 'Blended Non-Summer + Summer');
    assert.ok(preset.rateNote && preset.rateNote.length > 20);

    for (const season of ['winter', 'summer'] as const) {
      const s = preset[season];
      assert.ok(s.deliveryRates && s.supplyRates);
      const summed = sumDeliveryAndSupplyRates(s.deliveryRates, s.supplyRates);
      assert.equal(summed.peak, s.peak);
      assert.equal(summed.offPeak, s.offPeak);
      assert.equal(summed.superOffPeak, s.superOffPeak);

      const slots = build24HourSchedule(
        s.peakHours,
        s.superOffPeakHours,
        s,
        s.hourlyTooltipOverrides,
        true,
      );
      assert.deepEqual(
        slots.filter((sl) => sl.tier === 'peak').map((sl) => sl.hour),
        [13, 14, 15, 16, 17, 18],
      );
      assert.deepEqual(
        slots.filter((sl) => sl.tier === 'superOffPeak').map((sl) => sl.hour),
        [0, 1, 2, 3, 4, 5, 21, 22, 23],
      );
      assert.deepEqual(
        slots.filter((sl) => sl.tier === 'offPeak').map((sl) => sl.hour),
        [6, 7, 8, 9, 10, 11, 12, 19, 20],
      );
      assert.equal(slots[8].customLabel, 'Morning (Off-Peak)');
      assert.equal(slots[19].customLabel, 'Evening (Off-Peak)');
      assert.equal(slots[15].customLabel, 'Mid-Day Peak');
      assert.equal(slots[2].customLabel, 'Overnight (Super Off-Peak)');
    }
  }

  // Exact Morning vs. Evening hover rates on ComEd TOD Non-Summer
  const todWinterSlots = build24HourSchedule(
    tod.winter.peakHours,
    tod.winter.superOffPeakHours,
    tod.winter,
    tod.winter.hourlyTooltipOverrides,
    true,
  );
  assert.ok(Math.abs(todWinterSlots[8].rate - (4.656 + 4.475) / 100) < 1e-6);
  assert.ok(Math.abs(todWinterSlots[19].rate - (6.009 + 4.185) / 100) < 1e-6);

  // When user edits rates (useExactOverrideRates = false), timeline keeps Morning/Evening label but uses edited total
  const editedRates = { peak: 0.25, offPeak: 0.15, superOffPeak: 0.08 };
  const editedSlots = build24HourSchedule(
    tod.winter.peakHours,
    tod.winter.superOffPeakHours,
    editedRates,
    tod.winter.hourlyTooltipOverrides,
    false,
  );
  assert.equal(editedSlots[8].customLabel, 'Morning (Off-Peak)');
  assert.equal(editedSlots[8].rate, 0.15);
  assert.equal(editedSlots[8].customDetail, undefined);

  // Verify ComEd Fixed + DTOD Summer total
  assert.equal(fixed.summer.peak, 0.223);
  assert.equal(fixed.summer.offPeak, 0.148);
  assert.equal(fixed.summer.superOffPeak, 0.137);

  // All three ComEd presets use 8 Non-Summer + 4 Summer months; PSE stays 6/6
  assert.equal(getWinterMonths(tod), 8);
  assert.equal(getWinterMonths(hourly), 8);
  assert.equal(getWinterMonths(fixed), 8);
  assert.equal(getWinterMonths(getPresetById('pse-327')), 6);
  assert.equal(getWinterMonths(getPresetById('pse-307')), 6);

  // ComEd TOD 8/4 blended annual savings at default 378.3 kWh/mo (~$910.40/yr from either season view)
  const todNonSummerView = calculatePortfolioSummary(
    DEFAULT_APPLIANCES,
    tod.winter,
    tod.summer,
    getWinterMonths(tod),
  );
  const todSummerView = calculatePortfolioSummary(
    DEFAULT_APPLIANCES,
    tod.summer,
    tod.winter,
    12 - getWinterMonths(tod),
  );
  assert.equal(formatCurrency(todNonSummerView.annualSavings), '$910.40');
  assert.equal(formatCurrency(todSummerView.annualSavings), '$910.40');
  assert.ok(Math.abs(todNonSummerView.annualSavings - todSummerView.annualSavings) < 1e-6);

  // Delivery/Supply input formatting consistently renders 3 decimal places on preset values
  assert.equal(formatRateInput(tod.winter.supplyRates!.offPeak), '0.050');
  assert.equal(formatRateInput(tod.winter.deliveryRates!.peak), '0.119');
  assert.equal(formatRateInput(0), '0.000');
  assert.equal(formatRateInput(0.06), '0.060');
  assert.equal(formatRateInput(0.0465), '0.0465');
});

test('selectEvOnlyAppliances and toggleAllAppliances update enabled states cleanly', () => {
  const evOnly = selectEvOnlyAppliances(DEFAULT_APPLIANCES);
  const enabledAfterEvOnly = evOnly.filter((a) => a.enabled);
  assert.equal(enabledAfterEvOnly.length, 1);
  assert.equal(enabledAfterEvOnly[0].id, 'ev-charger-l2');

  // Toggle all from EV Only -> enables every appliance
  const allOn = toggleAllAppliances(evOnly);
  assert.equal(allOn.filter((a) => a.enabled).length, DEFAULT_APPLIANCES.length);

  // Toggle all from all enabled -> disables every appliance
  const allOff = toggleAllAppliances(allOn);
  assert.equal(allOff.filter((a) => a.enabled).length, 0);

  // Sum delivery + supply handles null superOffPeak cleanly
  const twoTier = sumDeliveryAndSupplyRates(
    { peak: 0.119, offPeak: 0.044, superOffPeak: null },
    { peak: 0.147, offPeak: 0.05, superOffPeak: null },
  );
  assert.deepEqual(twoTier, { peak: 0.266, offPeak: 0.094, superOffPeak: null });
});

test('formatCurrency adds thousands separators and getShortChartLabel maps long names', () => {
  assert.equal(formatCurrency(2076.48), '$2,076.48');
  assert.equal(formatCurrency(-12.5), '-$12.50');
  assert.equal(getShortChartLabel('Electric Clothes Dryer'), 'Clothes Dryer');
  assert.equal(getShortChartLabel('Level 2 EV Charger'), 'EV Charger');
});

test('build24HourSchedule maps 24 hours accurately including overnight wrap', () => {
  const pse327 = getPresetById('pse-327');
  const slots = build24HourSchedule(
    pse327.winter.peakHours,
    pse327.winter.superOffPeakHours,
    pse327.winter,
  );
  assert.equal(slots.length, 24);
  assert.equal(slots[0].tier, 'superOffPeak'); // 12 AM
  assert.equal(slots[7].tier, 'peak'); // 7 AM
  assert.equal(slots[12].tier, 'offPeak'); // 12 PM
  assert.equal(slots[18].tier, 'peak'); // 6 PM
  assert.equal(slots[23].tier, 'superOffPeak'); // 11 PM

  const overnight = expandHourRange(23, 7);
  assert.deepEqual(overnight, [23, 0, 1, 2, 3, 4, 5, 6]);
});

test('validateCustomAppliance rejects empty/out-of-range fields and accepts valid input', () => {
  const invalid = validateCustomAppliance({
    name: '   ',
    watts: '0',
    hoursPerRun: '30',
    runsPerWeek: '-1',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.watts);
  assert.ok(invalid.errors.hoursPerRun);
  assert.ok(invalid.errors.runsPerWeek);

  const valid = validateCustomAppliance({
    name: 'Home Server Rack',
    watts: '450',
    hoursPerRun: '4.5',
    runsPerWeek: '7',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.parsed, {
    name: 'Home Server Rack',
    watts: 450,
    hoursPerRun: 4.5,
    runsPerWeek: 7,
  });
});

test('buildShareSummaryText formats utility name, custom tier/season labels, savings, and appliance breakdown', () => {
  const pge = getPresetById('pge-etouc');
  const summary = calculatePortfolioSummary(DEFAULT_APPLIANCES, pge.summer);
  const text = buildShareSummaryText({
    utilityName: pge.shortName,
    season: 'summer',
    isCustomPlan: false,
    rates: pge.summer,
    summary,
  });
  assert.ok(text.includes('PG&E E-TOU-C (Summer)'));
  assert.ok(text.includes('Estimated Monthly Savings:'));
  assert.ok(text.includes('Level 2 EV Charger:'));

  const ladwp = getPresetById('ladwp-r1b');
  const ladwpRates = { ...ladwp.winter, weekendPeakBehavior: getWeekendPeakBehavior(ladwp) };
  const ladwpSummary = calculatePortfolioSummary(DEFAULT_APPLIANCES, ladwpRates, ladwpRates);
  const ladwpText = buildShareSummaryText({
    utilityName: ladwp.shortName,
    season: 'winter',
    seasonDisplayLabel: getSeasonLabel(ladwp, 'winter'),
    blendedAnnualLabel: 'Blended Low + High Season',
    tierLabels: getTierLabels(ladwp),
    isCustomPlan: false,
    rates: ladwpRates,
    summary: ladwpSummary,
  });
  assert.ok(ladwpText.includes('LADWP R-1B (Low Season (Oct–May))'));
  assert.ok(ladwpText.includes('High Peak $0.302/kWh · Low Peak $0.302/kWh · Base $0.278/kWh'));
  assert.ok(ladwpText.includes('Blended Low + High Season'));
});
