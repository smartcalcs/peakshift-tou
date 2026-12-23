import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_APPLIANCES } from '../data/appliances';
import {
  getBlendedAnnualLabel,
  getPresetById,
  getSeasonLabel,
  getTierLabels,
  getWeekendPeakBehavior,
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

test('LADWP R-1B uses custom tier/season labels, exact Mon-Fri timeline, and weekend Base pricing', () => {
  const ladwp = getPresetById('ladwp-r1b');
  const ac = DEFAULT_APPLIANCES.find((a) => a.id === 'central-ac')!; // 3500W, 3 hrs, 7x/wk

  assert.equal(ladwp.name, 'LADWP (Los Angeles, CA) — Schedule R-1B (Time-of-Use)');
  assert.equal(getWeekendPeakBehavior(ladwp), 'superOffPeak');
  assert.equal(getSeasonLabel(ladwp, 'winter'), 'Low Season (Oct–May)');
  assert.equal(getSeasonLabel(ladwp, 'summer'), 'High Season (Jun–Sep)');
  assert.deepEqual(getTierLabels(ladwp), {
    peak: 'High Peak',
    offPeak: 'Low Peak',
    superOffPeak: 'Base',
    superOffPeakShort: 'Base',
  });
  assert.ok(ladwp.rateNote?.includes('Oct–Dec 2026 R-1B rates'));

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

  // Weekend Base pricing when Current = High Peak, Target = Base, 7x/wk
  const ladwpRates = { ...ladwp.winter, weekendPeakBehavior: getWeekendPeakBehavior(ladwp) };
  const highToBase = calculateApplianceImpact(
    { ...ac, currentTier: 'peak', targetTier: 'superOffPeak', runsPerWeek: 7 },
    ladwpRates,
  );
  assert.equal(highToBase.weekendDowngradeTier, 'superOffPeak');
  const expectedHighCurrent = 10.5 * WEEKS_PER_MONTH * (5 * 0.302 + 2 * 0.278);
  const expectedBaseTarget = 10.5 * WEEKS_PER_MONTH * (7 * 0.278);
  assert.ok(Math.abs(highToBase.currentMonthlyCost - expectedHighCurrent) < 1e-6);
  assert.ok(Math.abs(highToBase.optimizedMonthlyCost - expectedBaseTarget) < 1e-6);
  assert.ok(Math.abs(highToBase.monthlyKwhShifted - 10.5 * 5 * WEEKS_PER_MONTH) < 1e-6);

  // Weekend Base pricing when Current = Low Peak, Target = Base, 7x/wk
  const lowToBase = calculateApplianceImpact(
    { ...ac, currentTier: 'offPeak', targetTier: 'superOffPeak', runsPerWeek: 7 },
    ladwpRates,
  );
  assert.equal(lowToBase.weekendDowngradeTier, 'superOffPeak');
  const expectedLowCurrent = 10.5 * WEEKS_PER_MONTH * (5 * 0.29 + 2 * 0.278);
  assert.ok(Math.abs(lowToBase.currentMonthlyCost - expectedLowCurrent) < 1e-6);
  assert.ok(Math.abs(lowToBase.monthlySavings - 10.5 * WEEKS_PER_MONTH * 5 * (0.29 - 0.278)) < 1e-6);

  // Low Peak -> Low Peak at 7x/wk must have $0.00 savings (no phantom negative savings)
  const lowToLow = calculateApplianceImpact(
    { ...ac, currentTier: 'offPeak', targetTier: 'offPeak', runsPerWeek: 7 },
    ladwpRates,
  );
  assert.equal(lowToLow.weekendDowngradeTier, 'superOffPeak');
  assert.ok(Math.abs(lowToLow.monthlySavings) < 1e-9);
});

test('SCE TOU-D-4-9PM preserves rates, uses Oct-May/Jun-Sep labels, dailyPeak weekends, and Winter solar window', () => {
  const sce = getPresetById('sce-toud-49');
  const ac = DEFAULT_APPLIANCES.find((a) => a.id === 'central-ac')!;

  assert.equal(getWeekendPeakBehavior(sce), 'dailyPeak');
  assert.equal(getSeasonLabel(sce, 'winter'), 'Winter (Oct–May)');
  assert.equal(getSeasonLabel(sce, 'summer'), 'Summer (Jun–Sep)');
  assert.equal(sce.winter.peak, 0.5);
  assert.equal(sce.winter.offPeak, 0.36);
  assert.equal(sce.winter.superOffPeak, 0.32);
  assert.equal(sce.summer.peak, 0.59);
  assert.equal(sce.summer.offPeak, 0.34);
  assert.equal(sce.summer.superOffPeak, null);
  assert.ok(sce.rateNote?.includes('baseline credit'));

  // Winter timeline: 8 AM-4 PM Super Off-Peak, 4-9 PM Peak, 9 PM-8 AM Off-Peak
  const winterSlots = build24HourSchedule(
    sce.winter.peakHours,
    sce.winter.superOffPeakHours,
    sce.winter,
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

  // No weekend downgrade on SCE daily 4-9 PM window
  const sceWinterRates = { ...sce.winter, weekendPeakBehavior: getWeekendPeakBehavior(sce) };
  const sceImpact7 = calculateApplianceImpact(ac, sceWinterRates);
  assert.equal(sceImpact7.weekendDowngradeTier, null);
  assert.equal(sceImpact7.includesWeekendOffPeak, false);
  const expectedAll7 = 10.5 * WEEKS_PER_MONTH * 7 * 0.5;
  assert.ok(Math.abs(sceImpact7.currentMonthlyCost - expectedAll7) < 1e-6);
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
  assert.ok(ladwpText.includes('High Peak $0.302/kWh · Low Peak $0.290/kWh · Base $0.278/kWh'));
  assert.ok(ladwpText.includes('Blended Low + High Season'));
});
