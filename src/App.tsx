/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import { AppliancePlanner } from './components/AppliancePlanner';
import { EducationFaqSection } from './components/EducationFaqSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroKpiStrip } from './components/HeroKpiStrip';
import { PolicyModal, type PolicyModalType } from './components/PolicyModal';
import { ResultsChartCard } from './components/ResultsChartCard';
import { SmartToolsSection } from './components/SmartToolsSection';
import { UtilityRatePanel } from './components/UtilityRatePanel';
import { DEFAULT_APPLIANCES, type ApplianceItem } from './data/appliances';
import {
  getPresetById,
  getSeasonLabel,
  getTierLabels,
  getWeekendPeakBehavior,
  type RateTier,
  type Season,
} from './data/utilityPresets';
import {
  calculatePortfolioSummary,
  expandHourRange,
  shiftAllEnabledToCheapest,
  type ActiveRates,
} from './utils/calculations';

export default function App() {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('pse-327');
  const [season, setSeason] = useState<Season>('winter');

  const selectedPreset = useMemo(
    () => getPresetById(selectedPresetId),
    [selectedPresetId],
  );

  // Editable rate state synchronized whenever preset or season changes
  const [activeRates, setActiveRates] = useState<ActiveRates>(() => {
    const initial = getPresetById('pse-327').winter;
    return {
      peak: initial.peak,
      offPeak: initial.offPeak,
      superOffPeak: initial.superOffPeak,
    };
  });
  const [hasCustomEdits, setHasCustomEdits] = useState(false);

  // Preserve Custom Utility Plan rates & windows across preset switches
  const [customPlanRates, setCustomPlanRates] = useState<ActiveRates>(() => {
    const customDefault = getPresetById('custom').winter;
    return {
      peak: customDefault.peak,
      offPeak: customDefault.offPeak,
      superOffPeak: customDefault.superOffPeak,
    };
  });
  const [customPeakStart, setCustomPeakStart] = useState(16); // 4:00 PM
  const [customPeakEnd, setCustomPeakEnd] = useState(21); // 9:00 PM
  const [customSuperStart, setCustomSuperStart] = useState(23); // 11:00 PM
  const [customSuperEnd, setCustomSuperEnd] = useState(7); // 7:00 AM

  const [appliances, setAppliances] = useState<ApplianceItem[]>(DEFAULT_APPLIANCES);
  const [activeModal, setActiveModal] = useState<PolicyModalType>(null);

  const syncRatesFromPreset = (presetId: string, nextSeason: Season) => {
    const preset = getPresetById(presetId);
    if (preset.isCustom) {
      setActiveRates({
        peak: customPlanRates.peak,
        offPeak: customPlanRates.offPeak,
        superOffPeak: customPlanRates.superOffPeak,
      });
      setHasCustomEdits(false);
      return;
    }
    const seasonal = preset[nextSeason];
    setActiveRates({
      peak: seasonal.peak,
      offPeak: seasonal.offPeak,
      superOffPeak: seasonal.superOffPeak,
    });
    setHasCustomEdits(false);
  };

  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    syncRatesFromPreset(presetId, season);
  };

  const handleChangeSeason = (nextSeason: Season) => {
    setSeason(nextSeason);
    syncRatesFromPreset(selectedPresetId, nextSeason);
  };

  const handleRateChange = (tier: RateTier, value: number | null) => {
    setActiveRates((prev) => {
      const next = {
        ...prev,
        [tier]: value,
      };
      if (selectedPreset.isCustom) {
        setCustomPlanRates(next);
      }
      return next;
    });
    setHasCustomEdits(true);
  };

  const handleResetRates = () => {
    syncRatesFromPreset(selectedPresetId, season);
  };

  const peakHours = useMemo(() => {
    if (selectedPreset.isCustom) {
      return expandHourRange(customPeakStart, customPeakEnd);
    }
    return selectedPreset[season].peakHours;
  }, [selectedPreset, season, customPeakStart, customPeakEnd]);

  const superOffPeakHours = useMemo(() => {
    if (selectedPreset.isCustom) {
      return activeRates.superOffPeak !== null
        ? expandHourRange(customSuperStart, customSuperEnd)
        : [];
    }
    const presetSuper = selectedPreset[season].superOffPeakHours;
    if (presetSuper.length > 0) return presetSuper;
    // If user manually added a Super Off-Peak rate on a 2-tier preset, show standard overnight 11pm-7am
    return activeRates.superOffPeak !== null ? [23, 0, 1, 2, 3, 4, 5, 6] : [];
  }, [
    selectedPreset,
    season,
    activeRates.superOffPeak,
    customSuperStart,
    customSuperEnd,
  ]);

  const weekendPeakBehavior = getWeekendPeakBehavior(selectedPreset);
  const tierLabels = useMemo(() => getTierLabels(selectedPreset), [selectedPreset]);
  const seasonDisplayLabel = useMemo(
    () => getSeasonLabel(selectedPreset, season),
    [selectedPreset, season],
  );
  const blendedAnnualLabel =
    selectedPreset.winterLabel && !selectedPreset.winterLabel.startsWith('Winter')
      ? 'Blended Low + High Season'
      : 'Blended Winter + Summer';

  const effectiveActiveRates = useMemo<ActiveRates>(
    () => ({
      ...activeRates,
      weekendPeakBehavior,
    }),
    [activeRates, weekendPeakBehavior],
  );

  const otherSeasonRates = useMemo<ActiveRates | undefined>(() => {
    if (selectedPreset.isCustom) return undefined;
    const opposite = selectedPreset[season === 'winter' ? 'summer' : 'winter'];
    return {
      peak: opposite.peak,
      offPeak: opposite.offPeak,
      superOffPeak: opposite.superOffPeak,
      weekendPeakBehavior,
    };
  }, [selectedPreset, season, weekendPeakBehavior]);

  const summary = useMemo(
    () => calculatePortfolioSummary(appliances, effectiveActiveRates, otherSeasonRates),
    [appliances, effectiveActiveRates, otherSeasonRates],
  );

  const handleToggleAppliance = (id: string) => {
    setAppliances((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item,
      ),
    );
  };

  const handleUpdateAppliance = (id: string, patch: Partial<ApplianceItem>) => {
    setAppliances((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const handleRemoveAppliance = (id: string) => {
    setAppliances((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddCustomAppliance = (item: ApplianceItem) => {
    setAppliances((prev) => [item, ...prev]);
  };

  const handleShiftAllToCheapest = () => {
    setAppliances((prev) => shiftAllEnabledToCheapest(prev, effectiveActiveRates));
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-6 space-y-6 sm:space-y-8">
        {/* Crisp Editorial Intro Header */}
        <div className="max-w-3xl space-y-2">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
            Time-of-Use Electricity &amp; Appliance Cost Optimizer
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Compare your utility&apos;s Peak, Off-Peak, and Super Off-Peak rates to calculate how
            much you save each month by shifting EV charging, laundry, and home appliances.
          </p>
        </div>

        {/* 1. Top Panel: Utility Rate Selector, Custom Inputs & 24-Hour Timeline */}
        <UtilityRatePanel
          selectedPreset={selectedPreset}
          season={season}
          activeRates={activeRates}
          peakHours={peakHours}
          superOffPeakHours={superOffPeakHours}
          customPeakStart={customPeakStart}
          customPeakEnd={customPeakEnd}
          customSuperStart={customSuperStart}
          customSuperEnd={customSuperEnd}
          hasCustomEdits={hasCustomEdits}
          onSelectPreset={handleSelectPreset}
          onChangeSeason={handleChangeSeason}
          onRateChange={handleRateChange}
          onCustomPeakWindowChange={(start, end) => {
            setCustomPeakStart(start);
            setCustomPeakEnd(end);
          }}
          onCustomSuperWindowChange={(start, end) => {
            setCustomSuperStart(start);
            setCustomSuperEnd(end);
          }}
          onResetRates={handleResetRates}
        />

        {/* 2. Live Hero KPI Cards Strip */}
        <HeroKpiStrip summary={summary} blendedAnnualLabel={blendedAnnualLabel} />

        {/* 3. Main 2-Column Workspace: Appliance Planner + Sticky Results & Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 min-w-0">
            <AppliancePlanner
              appliances={appliances}
              activeRates={effectiveActiveRates}
              tierLabels={tierLabels}
              onToggleAppliance={handleToggleAppliance}
              onUpdateAppliance={handleUpdateAppliance}
              onRemoveAppliance={handleRemoveAppliance}
              onAddCustomAppliance={handleAddCustomAppliance}
              onShiftAllToCheapest={handleShiftAllToCheapest}
            />
          </div>

          <div className="lg:col-span-5 min-w-0">
            <ResultsChartCard
              utilityName={selectedPreset.shortName}
              season={season}
              seasonDisplayLabel={seasonDisplayLabel}
              blendedAnnualLabel={blendedAnnualLabel}
              tierLabels={tierLabels}
              isCustomPlan={Boolean(selectedPreset.isCustom)}
              activeRates={effectiveActiveRates}
              summary={summary}
            />
          </div>
        </div>

        {/* 4. Smart Tools Affiliate Section */}
        <SmartToolsSection />

        {/* 5. Educational TOU Guide + 5-Item FAQ Accordion */}
        <EducationFaqSection />
      </main>

      <Footer onOpenModal={(modal) => setActiveModal(modal)} />

      <PolicyModal
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
}
