import { useState, type FormEvent } from 'react';
import { Minus, Plus, Sparkles, Trash2 } from 'lucide-react';
import type { ApplianceItem } from '../data/appliances';
import {
  DEFAULT_TIER_LABELS,
  type RateTier,
  type ResolvedTierLabels,
} from '../data/utilityPresets';
import {
  calculateApplianceImpact,
  formatCurrency,
  getCheapestTier,
  hasSuperOffPeakTier,
  validateCustomAppliance,
  type ActiveRates,
  type CustomApplianceInput,
} from '../utils/calculations';

interface AppliancePlannerProps {
  appliances: ApplianceItem[];
  activeRates: ActiveRates;
  tierLabels?: ResolvedTierLabels;
  onToggleAppliance: (id: string) => void;
  onUpdateAppliance: (id: string, patch: Partial<ApplianceItem>) => void;
  onRemoveAppliance: (id: string) => void;
  onAddCustomAppliance: (item: ApplianceItem) => void;
  onShiftAllToCheapest: () => void;
  onSelectEvOnly: () => void;
  onToggleAllAppliances: () => void;
}

const INITIAL_FORM: CustomApplianceInput = {
  name: '',
  watts: '1200',
  hoursPerRun: '1',
  runsPerWeek: '5',
};

export function AppliancePlanner({
  appliances,
  activeRates,
  tierLabels = DEFAULT_TIER_LABELS,
  onToggleAppliance,
  onUpdateAppliance,
  onRemoveAppliance,
  onAddCustomAppliance,
  onShiftAllToCheapest,
  onSelectEvOnly,
  onToggleAllAppliances,
}: AppliancePlannerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [formInput, setFormInput] = useState<CustomApplianceInput>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof CustomApplianceInput, string>>>({});

  const superAvailable = hasSuperOffPeakTier(activeRates);
  const cheapestTier = getCheapestTier(activeRates);
  const enabledCount = appliances.filter((a) => a.enabled).length;
  const allEnabled = appliances.length > 0 && enabledCount === appliances.length;
  const isEvOnlyActive =
    enabledCount === 1 &&
    appliances.some((a) => a.id === 'ev-charger-l2' && a.enabled);

  const allAlreadyCheapest =
    enabledCount > 0 &&
    appliances
      .filter((a) => a.enabled)
      .every((a) => a.targetTier === cheapestTier || (!superAvailable && a.targetTier === 'offPeak'));

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateCustomAppliance(formInput);
    if (!result.valid || !result.parsed) {
      setFormErrors(result.errors);
      return;
    }

    const newItem: ApplianceItem = {
      id: `custom-${Date.now()}`,
      name: result.parsed.name,
      watts: result.parsed.watts,
      hoursPerRun: result.parsed.hoursPerRun,
      runsPerWeek: result.parsed.runsPerWeek,
      enabled: true,
      currentTier: 'peak',
      targetTier: cheapestTier,
      unitLabel: 'run',
      isCustom: true,
    };

    onAddCustomAppliance(newItem);
    setFormInput(INITIAL_FORM);
    setFormErrors({});
    setShowAddForm(false);
  };

  return (
    <section
      id="planner"
      aria-labelledby="planner-heading"
      className="scroll-mt-20 bg-white border border-slate-200 rounded-2xl overflow-hidden"
    >
      {/* Planner Header & Primary Actions */}
      <div className="p-4 sm:p-6 border-b border-slate-200 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 id="planner-heading" className="text-lg font-bold text-slate-900">
              Appliance Shift Planner
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {enabledCount} of {appliances.length} appliances enabled · Toggle items and adjust usage below
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSelectEvOnly}
              aria-pressed={isEvOnlyActive}
              className={`inline-flex items-center justify-center min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
                isEvOnlyActive
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  : 'text-slate-700 bg-white hover:bg-slate-100 border-slate-200'
              }`}
            >
              EV Only
            </button>
            <button
              type="button"
              onClick={onToggleAllAppliances}
              className="inline-flex items-center justify-center min-h-[38px] px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              {allEnabled ? 'Disable All' : 'Enable All'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAddForm((prev) => !prev);
                setFormErrors({});
              }}
              aria-expanded={showAddForm}
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Custom Appliance
            </button>
          </div>
        </div>

        {/* Prominent 1-Click Shift All CTA */}
        <button
          type="button"
          onClick={onShiftAllToCheapest}
          disabled={enabledCount === 0}
          className={`w-full min-h-[46px] px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
            allAlreadyCheapest
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
              : 'text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {allAlreadyCheapest
              ? `Optimized — All Enabled Set to ${cheapestTier === 'superOffPeak' ? tierLabels.superOffPeak : tierLabels.offPeak}`
              : 'Shift All Enabled Appliances to Cheapest Hours'}
          </span>
        </button>

        {/* Inline Add Custom Appliance Form */}
        {showAddForm && (
          <form
            onSubmit={handleAddSubmit}
            noValidate
            aria-label="Add custom appliance"
            className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">New Custom Appliance</h3>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setFormErrors({});
                }}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="custom-appliance-name"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Appliance Name
                </label>
                <input
                  id="custom-appliance-name"
                  type="text"
                  placeholder="e.g., Hot Tub Heater, Dehumidifier"
                  value={formInput.name}
                  onChange={(e) => setFormInput((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full min-h-[42px] px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
                {formErrors.name && (
                  <p className="mt-1 text-xs text-rose-600" role="alert">
                    {formErrors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="custom-appliance-watts"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Power Draw (Watts)
                </label>
                <input
                  id="custom-appliance-watts"
                  type="number"
                  inputMode="numeric"
                  min="10"
                  max="50000"
                  value={formInput.watts}
                  onChange={(e) => setFormInput((prev) => ({ ...prev, watts: e.target.value }))}
                  className="w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
                {formErrors.watts && (
                  <p className="mt-1 text-xs text-rose-600" role="alert">
                    {formErrors.watts}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="custom-appliance-hours"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Hours / Run
                  </label>
                  <input
                    id="custom-appliance-hours"
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min="0.1"
                    max="24"
                    value={formInput.hoursPerRun}
                    onChange={(e) =>
                      setFormInput((prev) => ({ ...prev, hoursPerRun: e.target.value }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                  {formErrors.hoursPerRun && (
                    <p className="mt-1 text-xs text-rose-600" role="alert">
                      {formErrors.hoursPerRun}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="custom-appliance-runs"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Runs / Week
                  </label>
                  <input
                    id="custom-appliance-runs"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="21"
                    value={formInput.runsPerWeek}
                    onChange={(e) =>
                      setFormInput((prev) => ({ ...prev, runsPerWeek: e.target.value }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                  {formErrors.runsPerWeek && (
                    <p className="mt-1 text-xs text-rose-600" role="alert">
                      {formErrors.runsPerWeek}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setFormErrors({});
                }}
                className="min-h-[40px] px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                Add to Planner
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Appliance List */}
      <ul className="divide-y divide-slate-100">
        {appliances.map((item) => {
          const impact = calculateApplianceImpact(item, activeRates);
          const currentTierOptions: RateTier[] = superAvailable
            ? ['peak', 'offPeak', 'superOffPeak']
            : ['peak', 'offPeak'];
          const targetTierOptions: Exclude<RateTier, 'peak'>[] = superAvailable
            ? ['offPeak', 'superOffPeak']
            : ['offPeak'];

          return (
            <li
              key={item.id}
              data-testid={`appliance-row-${item.id}`}
              className={`p-4 sm:px-6 transition-colors ${
                item.enabled ? 'bg-white' : 'bg-slate-50/50'
              }`}
            >
              {/* Row Top Header */}
              <div className="flex items-start sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.enabled}
                    aria-label={`Toggle ${item.name}`}
                    onClick={() => onToggleAppliance(item.id)}
                    className={`relative mt-0.5 sm:mt-0 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                      item.enabled ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                        item.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>

                  <div className="min-w-0">
                    <h3
                      className={`text-sm sm:text-base font-semibold leading-snug ${
                        item.enabled ? 'text-slate-900' : 'text-slate-500'
                      }`}
                    >
                      {item.name}
                    </h3>
                    <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                      {item.watts.toLocaleString()}W · {impact.kwhPerRun.toFixed(1)} kWh/{item.unitLabel} ·{' '}
                      {Math.round(impact.monthlyKwh)} kWh/mo
                    </p>
                  </div>
                </div>

                {/* Right Cost/Savings Summary */}
                <div className="flex items-center gap-2 shrink-0 text-right">
                  {item.enabled ? (
                    <div>
                      <p
                        className={`text-sm sm:text-base font-bold font-mono tabular-nums ${
                          impact.monthlySavings > 0.005
                            ? 'text-emerald-700'
                            : impact.monthlySavings < -0.005
                              ? 'text-rose-700'
                              : 'text-slate-600'
                        }`}
                      >
                        {impact.monthlySavings >= 0 ? 'Save ' : ''}
                        {formatCurrency(impact.monthlySavings)}/mo
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-500">
                        {formatCurrency(impact.currentMonthlyCost)} →{' '}
                        {formatCurrency(impact.optimizedMonthlyCost)}
                      </p>
                      {impact.weekendDowngradeTier && (
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {impact.weekendDowngradeTier === 'superOffPeak'
                            ? `Includes weekend ${tierLabels.superOffPeak.replace(/\s*\(Same Rate\)\s*/i, '')} rate`
                            : `Includes weekend ${tierLabels.offPeak}`}
                        </p>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 whitespace-nowrap">Off</span>
                  )}

                  {item.isCustom && (
                    <button
                      type="button"
                      onClick={() => onRemoveAppliance(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {/* Expanded Controls When Enabled */}
              {item.enabled && (
                <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
                  {/* Usage Sliders & Steppers */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Hours per run */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <label
                          htmlFor={`hours-${item.id}`}
                          className="font-medium text-slate-600"
                        >
                          Hours per {item.unitLabel}
                        </label>
                        <span className="font-mono font-semibold tabular-nums text-slate-900">
                          {item.hoursPerRun} hr{item.hoursPerRun === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Decrease hours for ${item.name}`}
                          onClick={() =>
                            onUpdateAppliance(item.id, {
                              hoursPerRun: Math.max(
                                0.5,
                                Math.round((item.hoursPerRun - 0.5) * 10) / 10,
                              ),
                            })
                          }
                          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer shrink-0"
                        >
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <input
                          id={`hours-${item.id}`}
                          type="range"
                          min="0.5"
                          max="12"
                          step="0.5"
                          value={Math.min(item.hoursPerRun, 12)}
                          onChange={(e) =>
                            onUpdateAppliance(item.id, {
                              hoursPerRun: Number(e.target.value),
                            })
                          }
                          className="tou-slider flex-1 min-w-0"
                        />
                        <button
                          type="button"
                          aria-label={`Increase hours for ${item.name}`}
                          onClick={() =>
                            onUpdateAppliance(item.id, {
                              hoursPerRun: Math.min(
                                24,
                                Math.round((item.hoursPerRun + 0.5) * 10) / 10,
                              ),
                            })
                          }
                          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* Runs per week */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <label
                          htmlFor={`runs-${item.id}`}
                          className="font-medium text-slate-600"
                        >
                          Runs per week
                        </label>
                        <span className="font-mono font-semibold tabular-nums text-slate-900">
                          {item.runsPerWeek}x / week
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Decrease runs per week for ${item.name}`}
                          onClick={() =>
                            onUpdateAppliance(item.id, {
                              runsPerWeek: Math.max(1, item.runsPerWeek - 1),
                            })
                          }
                          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer shrink-0"
                        >
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <input
                          id={`runs-${item.id}`}
                          type="range"
                          min="1"
                          max="14"
                          step="1"
                          value={Math.min(item.runsPerWeek, 14)}
                          onChange={(e) =>
                            onUpdateAppliance(item.id, {
                              runsPerWeek: Number(e.target.value),
                            })
                          }
                          className="tou-slider flex-1 min-w-0"
                        />
                        <button
                          type="button"
                          aria-label={`Increase runs per week for ${item.name}`}
                          onClick={() =>
                            onUpdateAppliance(item.id, {
                              runsPerWeek: Math.min(21, item.runsPerWeek + 1),
                            })
                          }
                          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Current Run Time & Target Run Time Selectors */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="block text-xs font-medium text-slate-600 mb-1.5">
                        Current Run Time
                      </span>
                      <div
                        role="group"
                        aria-label={`Current run time for ${item.name}`}
                        className="flex p-1 bg-slate-100 rounded-lg gap-1"
                      >
                        {currentTierOptions.map((tier) => {
                          const active = impact.effectiveCurrentTier === tier;
                          const activeStyle =
                            tier === 'peak'
                              ? 'bg-rose-600 text-white font-semibold'
                              : tier === 'superOffPeak'
                                ? 'bg-emerald-600 text-white font-semibold'
                                : 'bg-amber-300 text-slate-900 font-semibold';
                          return (
                            <button
                              key={tier}
                              type="button"
                              aria-pressed={active}
                              onClick={() =>
                                onUpdateAppliance(item.id, { currentTier: tier })
                              }
                              className={`flex-1 min-h-[34px] px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                                active
                                  ? activeStyle
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {tier === 'peak'
                                ? tierLabels.peak
                                : tier === 'superOffPeak'
                                  ? tierLabels.superOffPeakShort
                                  : tierLabels.offPeak}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-slate-600 mb-1.5">
                        Target Run Time
                      </span>
                      <div
                        role="group"
                        aria-label={`Target run time for ${item.name}`}
                        className="flex p-1 bg-slate-100 rounded-lg gap-1"
                      >
                        {targetTierOptions.map((tier) => {
                          const active = impact.effectiveTargetTier === tier;
                          const activeStyle =
                            tier === 'superOffPeak'
                              ? 'bg-emerald-600 text-white font-semibold'
                              : 'bg-amber-300 text-slate-900 font-semibold';
                          return (
                            <button
                              key={tier}
                              type="button"
                              aria-pressed={active}
                              onClick={() =>
                                onUpdateAppliance(item.id, { targetTier: tier })
                              }
                              className={`flex-1 min-h-[34px] px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                                active
                                  ? activeStyle
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {tier === 'superOffPeak'
                                ? tierLabels.superOffPeak
                                : tierLabels.offPeak}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
