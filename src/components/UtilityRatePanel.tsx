import { useState } from 'react';
import { RotateCcw, Split } from 'lucide-react';
import {
  UTILITY_PRESETS,
  getSeasonLabel,
  getTierLabels,
  type RateTier,
  type Season,
  type TierRateNumbers,
  type UtilityPreset,
} from '../data/utilityPresets';
import {
  build24HourSchedule,
  formatHourFull,
  formatRate,
  getTierDisplayName,
  hasSuperOffPeakTier,
  type ActiveRates,
} from '../utils/calculations';

interface UtilityRatePanelProps {
  selectedPreset: UtilityPreset;
  season: Season;
  activeRates: ActiveRates;
  isSplitMode: boolean;
  deliveryRates: TierRateNumbers;
  supplyRates: TierRateNumbers;
  peakHours: number[];
  superOffPeakHours: number[];
  customPeakStart: number;
  customPeakEnd: number;
  customSuperStart: number;
  customSuperEnd: number;
  hasCustomEdits: boolean;
  onSelectPreset: (presetId: string) => void;
  onChangeSeason: (season: Season) => void;
  onToggleSplitMode: () => void;
  onRateChange: (tier: RateTier, value: number | null) => void;
  onSplitRateChange: (
    component: 'delivery' | 'supply',
    tier: RateTier,
    value: number | null,
  ) => void;
  onCustomPeakWindowChange: (start: number, end: number) => void;
  onCustomSuperWindowChange: (start: number, end: number) => void;
  onResetRates: () => void;
}

const HOURS_OPTIONS = Array.from({ length: 24 }, (_, h) => ({
  value: h,
  label: formatHourFull(h),
}));

export function UtilityRatePanel({
  selectedPreset,
  season,
  activeRates,
  isSplitMode,
  deliveryRates,
  supplyRates,
  peakHours,
  superOffPeakHours,
  customPeakStart,
  customPeakEnd,
  customSuperStart,
  customSuperEnd,
  hasCustomEdits,
  onSelectPreset,
  onChangeSeason,
  onToggleSplitMode,
  onRateChange,
  onSplitRateChange,
  onCustomPeakWindowChange,
  onCustomSuperWindowChange,
  onResetRates,
}: UtilityRatePanelProps) {
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);

  const isCustom = Boolean(selectedPreset.isCustom);
  const superEnabled = hasSuperOffPeakTier(activeRates);
  const seasonMeta = selectedPreset[season];
  const tierLabels = getTierLabels(selectedPreset);
  const winterButtonLabel = getSeasonLabel(selectedPreset, 'winter');
  const summerButtonLabel = getSeasonLabel(selectedPreset, 'summer');
  const schedule = build24HourSchedule(
    peakHours,
    superOffPeakHours,
    activeRates,
    isCustom ? undefined : seasonMeta.hourlyTooltipOverrides,
    !hasCustomEdits,
  );
  const inspectedSlot = hoveredHour !== null ? schedule[hoveredHour] : null;

  const parseRateInput = (raw: string): number => {
    const parsed = Number.parseFloat(raw);
    if (Number.isNaN(parsed)) return 0;
    return Math.max(0, Math.min(parsed, 10));
  };

  const handleNumericRateInput = (tier: RateTier, raw: string) => {
    onRateChange(tier, parseRateInput(raw));
  };

  const handleNumericSplitInput = (
    component: 'delivery' | 'supply',
    tier: RateTier,
    raw: string,
  ) => {
    onSplitRateChange(component, tier, parseRateInput(raw));
  };

  return (
    <section
      id="rates"
      aria-labelledby="rates-heading"
      className="scroll-mt-20 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6"
    >
      {/* Top Row: Utility Preset + Season Switch */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="utility-preset-select"
              id="rates-heading"
              className="block text-sm font-semibold text-slate-900"
            >
              Utility Rate Plan
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onToggleSplitMode}
                aria-pressed={isSplitMode}
                className={`inline-flex items-center gap-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isSplitMode
                    ? 'text-emerald-700 hover:text-emerald-800'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Split className="w-3.5 h-3.5" aria-hidden="true" />
                {isSplitMode ? 'Delivery + Supply Split' : 'Split Delivery & Supply'}
              </button>
              {hasCustomEdits && !isCustom && (
                <button
                  type="button"
                  onClick={onResetRates}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset preset rates
                </button>
              )}
            </div>
          </div>
          <select
            id="utility-preset-select"
            value={selectedPreset.id}
            onChange={(e) => {
              setHoveredHour(null);
              onSelectPreset(e.target.value);
            }}
            className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 transition-colors"
          >
            {UTILITY_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>
        </div>

        {/* Season Segmented Control (for preset utilities) */}
        {!isCustom && (
          <div className="shrink-0">
            <span className="block text-xs font-medium text-slate-500 mb-1.5">
              Billing Season
            </span>
            <div
              role="group"
              aria-label="Billing season"
              className="inline-flex w-full sm:w-auto p-1 bg-slate-100 rounded-xl border border-slate-200/70"
            >
              <button
                type="button"
                onClick={() => {
                  setHoveredHour(null);
                  onChangeSeason('winter');
                }}
                aria-pressed={season === 'winter'}
                className={`flex-1 sm:flex-none min-h-[38px] px-2.5 sm:px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  season === 'winter'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {winterButtonLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setHoveredHour(null);
                  onChangeSeason('summer');
                }}
                aria-pressed={season === 'summer'}
                className={`flex-1 sm:flex-none min-h-[38px] px-2.5 sm:px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  season === 'summer'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {summerButtonLabel}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Editable $/kWh Rate Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-5 border-b border-slate-100">
        {/* Peak Rate */}
        <div>
          <label
            htmlFor={isSplitMode ? 'rate-peak-delivery' : 'rate-peak-input'}
            className="flex items-center justify-between gap-2 text-xs font-semibold text-rose-700 mb-1.5"
          >
            <span>{tierLabels.peak} Rate ($/kWh)</span>
            <span className="font-normal text-slate-500 text-right">
              {isCustom
                ? `${formatHourFull(customPeakStart)} – ${formatHourFull(customPeakEnd)}`
                : seasonMeta.peakWindowLabel}
            </span>
          </label>
          {isSplitMode ? (
            <div className="p-2.5 bg-rose-50/40 border border-rose-200 rounded-xl space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="rate-peak-delivery"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    Delivery
                  </label>
                  <div className="relative">
                    <span
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400"
                      aria-hidden="true"
                    >
                      $
                    </span>
                    <input
                      id="rate-peak-delivery"
                      type="number"
                      inputMode="decimal"
                      step="0.001"
                      min="0"
                      max="10"
                      aria-label={`${tierLabels.peak} Delivery ($/kWh)`}
                      value={deliveryRates.peak}
                      onChange={(e) => handleNumericSplitInput('delivery', 'peak', e.target.value)}
                      className="w-full min-h-[38px] pl-6 pr-2 py-1.5 text-sm font-mono font-semibold tabular-nums text-slate-900 bg-white border border-rose-200/80 rounded-lg focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="rate-peak-supply"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    Supply
                  </label>
                  <div className="relative">
                    <span
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400"
                      aria-hidden="true"
                    >
                      $
                    </span>
                    <input
                      id="rate-peak-supply"
                      type="number"
                      inputMode="decimal"
                      step="0.001"
                      min="0"
                      max="10"
                      aria-label={`${tierLabels.peak} Supply ($/kWh)`}
                      value={supplyRates.peak}
                      onChange={(e) => handleNumericSplitInput('supply', 'peak', e.target.value)}
                      className="w-full min-h-[38px] pl-6 pr-2 py-1.5 text-sm font-mono font-semibold tabular-nums text-slate-900 bg-white border border-rose-200/80 rounded-lg focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                    />
                  </div>
                </div>
              </div>
              <div className="pt-1.5 border-t border-rose-200/60 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Total</span>
                <span
                  data-testid="rate-peak-total"
                  className="font-mono font-bold tabular-nums text-rose-800"
                >
                  {formatRate(activeRates.peak)}
                </span>
              </div>
            </div>
          ) : (
            <div className="relative">
              <span
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono text-slate-400"
                aria-hidden="true"
              >
                $
              </span>
              <input
                id="rate-peak-input"
                type="number"
                inputMode="decimal"
                step="0.001"
                min="0"
                max="10"
                value={activeRates.peak}
                onChange={(e) => handleNumericRateInput('peak', e.target.value)}
                className="w-full min-h-[44px] pl-7 pr-14 py-2 text-base font-mono font-semibold tabular-nums text-slate-900 bg-rose-50/40 border border-rose-200 rounded-xl focus:bg-white focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                /kWh
              </span>
            </div>
          )}
        </div>

        {/* Off-Peak Rate */}
        <div>
          <label
            htmlFor={isSplitMode ? 'rate-offpeak-delivery' : 'rate-offpeak-input'}
            className="flex items-center justify-between gap-2 text-xs font-semibold text-amber-700 mb-1.5"
          >
            <span>{tierLabels.offPeak} Rate ($/kWh)</span>
            <span className="font-normal text-slate-500 text-right">
              {isCustom ? 'Standard hours' : (seasonMeta.offPeakWindowLabel ?? 'Standard hours')}
            </span>
          </label>
          {isSplitMode ? (
            <div className="p-2.5 bg-amber-50/40 border border-amber-200 rounded-xl space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="rate-offpeak-delivery"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    Delivery
                  </label>
                  <div className="relative">
                    <span
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400"
                      aria-hidden="true"
                    >
                      $
                    </span>
                    <input
                      id="rate-offpeak-delivery"
                      type="number"
                      inputMode="decimal"
                      step="0.001"
                      min="0"
                      max="10"
                      aria-label={`${tierLabels.offPeak} Delivery ($/kWh)`}
                      value={deliveryRates.offPeak}
                      onChange={(e) =>
                        handleNumericSplitInput('delivery', 'offPeak', e.target.value)
                      }
                      className="w-full min-h-[38px] pl-6 pr-2 py-1.5 text-sm font-mono font-semibold tabular-nums text-slate-900 bg-white border border-amber-200/80 rounded-lg focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="rate-offpeak-supply"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    Supply
                  </label>
                  <div className="relative">
                    <span
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400"
                      aria-hidden="true"
                    >
                      $
                    </span>
                    <input
                      id="rate-offpeak-supply"
                      type="number"
                      inputMode="decimal"
                      step="0.001"
                      min="0"
                      max="10"
                      aria-label={`${tierLabels.offPeak} Supply ($/kWh)`}
                      value={supplyRates.offPeak}
                      onChange={(e) => handleNumericSplitInput('supply', 'offPeak', e.target.value)}
                      className="w-full min-h-[38px] pl-6 pr-2 py-1.5 text-sm font-mono font-semibold tabular-nums text-slate-900 bg-white border border-amber-200/80 rounded-lg focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                    />
                  </div>
                </div>
              </div>
              <div className="pt-1.5 border-t border-amber-200/60 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Total</span>
                <span
                  data-testid="rate-offpeak-total"
                  className="font-mono font-bold tabular-nums text-amber-800"
                >
                  {formatRate(activeRates.offPeak)}
                </span>
              </div>
            </div>
          ) : (
            <div className="relative">
              <span
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono text-slate-400"
                aria-hidden="true"
              >
                $
              </span>
              <input
                id="rate-offpeak-input"
                type="number"
                inputMode="decimal"
                step="0.001"
                min="0"
                max="10"
                value={activeRates.offPeak}
                onChange={(e) => handleNumericRateInput('offPeak', e.target.value)}
                className="w-full min-h-[44px] pl-7 pr-14 py-2 text-base font-mono font-semibold tabular-nums text-slate-900 bg-amber-50/40 border border-amber-200 rounded-xl focus:bg-white focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                /kWh
              </span>
            </div>
          )}
        </div>

        {/* Super Off-Peak / Base Rate */}
        <div>
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-emerald-700 mb-1.5">
            <label htmlFor={isSplitMode ? 'rate-super-delivery' : 'rate-super-input'}>
              {tierLabels.superOffPeak} ($/kWh)
            </label>
            {isCustom ? (
              <label className="inline-flex items-center gap-1.5 font-normal text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={superEnabled}
                  onChange={(e) =>
                    onRateChange('superOffPeak', e.target.checked ? 0.12 : null)
                  }
                  className="w-4 h-4 rounded accent-emerald-600"
                />
                Include tier
              </label>
            ) : (
              <span className="font-normal text-slate-500 text-right">
                {superEnabled
                  ? seasonMeta.superOffPeakWindowLabel ?? 'Discounted window'
                  : 'Not on this plan'}
              </span>
            )}
          </div>
          {superEnabled ? (
            isSplitMode ? (
              <div className="p-2.5 bg-emerald-50/40 border border-emerald-200 rounded-xl space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="rate-super-delivery"
                      className="block text-[11px] font-medium text-slate-600 mb-1"
                    >
                      Delivery
                    </label>
                    <div className="relative">
                      <span
                        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400"
                        aria-hidden="true"
                      >
                        $
                      </span>
                      <input
                        id="rate-super-delivery"
                        type="number"
                        inputMode="decimal"
                        step="0.001"
                        min="0"
                        max="10"
                        aria-label={`${tierLabels.superOffPeak} Delivery ($/kWh)`}
                        value={deliveryRates.superOffPeak ?? 0}
                        onChange={(e) =>
                          handleNumericSplitInput('delivery', 'superOffPeak', e.target.value)
                        }
                        className="w-full min-h-[38px] pl-6 pr-2 py-1.5 text-sm font-mono font-semibold tabular-nums text-slate-900 bg-white border border-emerald-200/80 rounded-lg focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="rate-super-supply"
                      className="block text-[11px] font-medium text-slate-600 mb-1"
                    >
                      Supply
                    </label>
                    <div className="relative">
                      <span
                        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400"
                        aria-hidden="true"
                      >
                        $
                      </span>
                      <input
                        id="rate-super-supply"
                        type="number"
                        inputMode="decimal"
                        step="0.001"
                        min="0"
                        max="10"
                        aria-label={`${tierLabels.superOffPeak} Supply ($/kWh)`}
                        value={supplyRates.superOffPeak ?? 0}
                        onChange={(e) =>
                          handleNumericSplitInput('supply', 'superOffPeak', e.target.value)
                        }
                        className="w-full min-h-[38px] pl-6 pr-2 py-1.5 text-sm font-mono font-semibold tabular-nums text-slate-900 bg-white border border-emerald-200/80 rounded-lg focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                      />
                    </div>
                  </div>
                </div>
                <div className="pt-1.5 border-t border-emerald-200/60 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Total</span>
                  <span
                    data-testid="rate-super-total"
                    className="font-mono font-bold tabular-nums text-emerald-800"
                  >
                    {formatRate(activeRates.superOffPeak ?? 0)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono text-slate-400"
                  aria-hidden="true"
                >
                  $
                </span>
                <input
                  id="rate-super-input"
                  type="number"
                  inputMode="decimal"
                  step="0.001"
                  min="0"
                  max="10"
                  value={activeRates.superOffPeak ?? 0}
                  onChange={(e) => handleNumericRateInput('superOffPeak', e.target.value)}
                  className="w-full min-h-[44px] pl-7 pr-14 py-2 text-base font-mono font-semibold tabular-nums text-slate-900 bg-emerald-50/40 border border-emerald-200 rounded-xl focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                  /kWh
                </span>
              </div>
            )
          ) : (
            <div className="min-h-[44px] px-3.5 py-2 flex items-center justify-between text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
              <span>
                2-tier plan ({tierLabels.peak} &amp; {tierLabels.offPeak} only)
              </span>
              {!isCustom && (
                <button
                  type="button"
                  onClick={() =>
                    onRateChange(
                      'superOffPeak',
                      Math.max(0.05, Number((activeRates.offPeak * 0.75).toFixed(3))),
                    )
                  }
                  className="text-emerald-700 font-medium hover:underline cursor-pointer whitespace-nowrap ml-2"
                >
                  + Add
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Custom Plan Peak & Super Off-Peak Window Selectors */}
      {isCustom && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="text-xs font-semibold text-rose-700 min-w-[96px]">
              Peak Window
            </span>
            <select
              aria-label="Custom peak start hour"
              value={customPeakStart}
              onChange={(e) => onCustomPeakWindowChange(Number(e.target.value), customPeakEnd)}
              className="flex-1 min-h-[40px] px-3 py-1.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
            >
              {HOURS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <span className="text-xs text-slate-400">to</span>
            <select
              aria-label="Custom peak end hour"
              value={customPeakEnd}
              onChange={(e) => onCustomPeakWindowChange(customPeakStart, Number(e.target.value))}
              className="flex-1 min-h-[40px] px-3 py-1.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
            >
              {HOURS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {superEnabled && (
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <span className="text-xs font-semibold text-emerald-700 min-w-[96px]">
                Super Off-Peak
              </span>
              <select
                aria-label="Custom super off-peak start hour"
                value={customSuperStart}
                onChange={(e) =>
                  onCustomSuperWindowChange(Number(e.target.value), customSuperEnd)
                }
                className="flex-1 min-h-[40px] px-3 py-1.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
              >
                {HOURS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <span className="text-xs text-slate-400">to</span>
              <select
                aria-label="Custom super off-peak end hour"
                value={customSuperEnd}
                onChange={(e) =>
                  onCustomSuperWindowChange(customSuperStart, Number(e.target.value))
                }
                className="flex-1 min-h-[40px] px-3 py-1.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
              >
                {HOURS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* 24-Hour Rate Timeline */}
      <div className="pt-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
            <span className="font-semibold text-slate-900">24-Hour Rate Timeline</span>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300">
              ·
            </span>
            <span className="text-slate-500">{selectedPreset.notes}</span>
          </div>
          <div
            data-testid="timeline-inspected-rate"
            className="text-xs font-mono tabular-nums text-slate-700 shrink-0 min-h-[18px]"
          >
            {inspectedSlot ? (
              <span>
                {inspectedSlot.rangeLabel}:{' '}
                <strong
                  className={
                    inspectedSlot.tier === 'peak'
                      ? 'text-rose-700'
                      : inspectedSlot.tier === 'superOffPeak'
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                  }
                >
                  {inspectedSlot.customLabel ?? getTierDisplayName(inspectedSlot.tier, tierLabels)}{' '}
                  {formatRate(inspectedSlot.rate)}
                </strong>
                {inspectedSlot.customDetail && (
                  <span className="text-slate-500 font-sans ml-1.5">
                    ({inspectedSlot.customDetail})
                  </span>
                )}
              </span>
            ) : (
              <span className="text-slate-500">Tap or hover any hour to inspect rate</span>
            )}
          </div>
        </div>

        {/* 24 color-coded hourly segments */}
        <div
          role="list"
          aria-label="24-hour electricity rate timeline"
          className="grid grid-cols-24 gap-0.5 sm:gap-1"
        >
          {schedule.map((slot) => {
            const isSelected = hoveredHour === slot.hour;
            const slotLabel =
              slot.customLabel ?? getTierDisplayName(slot.tier, tierLabels);
            const barColor =
              slot.tier === 'peak'
                ? 'bg-rose-500 hover:bg-rose-600'
                : slot.tier === 'superOffPeak'
                  ? 'bg-emerald-500 hover:bg-emerald-600'
                  : 'bg-amber-400 hover:bg-amber-500';
            return (
              <button
                key={slot.hour}
                type="button"
                role="listitem"
                onMouseEnter={() => setHoveredHour(slot.hour)}
                onMouseLeave={() => setHoveredHour(null)}
                onFocus={() => setHoveredHour(slot.hour)}
                onBlur={() => setHoveredHour(null)}
                onClick={() =>
                  setHoveredHour((prev) => (prev === slot.hour ? null : slot.hour))
                }
                aria-label={`${slot.rangeLabel}: ${slotLabel} at ${formatRate(slot.rate)}`}
                className={`h-8 sm:h-9 rounded-sm transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900 ${barColor} ${
                  isSelected ? 'scale-y-110 ring-2 ring-slate-900/80 z-10' : ''
                }`}
              />
            );
          })}
        </div>

        {/* Tick labels */}
        <div className="flex items-center justify-between mt-1.5 text-[11px] font-mono tabular-nums text-slate-500 select-none">
          <span>12 AM</span>
          <span>6 AM</span>
          <span>12 PM</span>
          <span>6 PM</span>
          <span>11 PM</span>
        </div>

        {/* Clean inline unboxed legend (no pills) */}
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
          <div className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 shrink-0" aria-hidden="true" />
            <span className="font-medium text-slate-800">{tierLabels.peak}</span>
            <span className="font-mono tabular-nums text-slate-500">
              {formatRate(activeRates.peak)}
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-400 shrink-0" aria-hidden="true" />
            <span className="font-medium text-slate-800">{tierLabels.offPeak}</span>
            <span className="font-mono tabular-nums text-slate-500">
              {formatRate(activeRates.offPeak)}
            </span>
          </div>
          {superEnabled && activeRates.superOffPeak !== null && (
            <div className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs bg-emerald-500 shrink-0"
                aria-hidden="true"
              />
              <span className="font-medium text-slate-800">{tierLabels.superOffPeak}</span>
              <span className="font-mono tabular-nums text-slate-500">
                {formatRate(activeRates.superOffPeak)}
              </span>
            </div>
          )}
        </div>

        {selectedPreset.rateNote && (
          <p
            data-testid="preset-rate-note"
            className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500 leading-relaxed"
          >
            {selectedPreset.rateNote}
          </p>
        )}
      </div>
    </section>
  );
}
