import { formatCurrency, type PortfolioSummary } from '../utils/calculations';

interface HeroKpiStripProps {
  summary: PortfolioSummary;
  blendedAnnualLabel?: string;
}

export function HeroKpiStrip({
  summary,
  blendedAnnualLabel = 'Blended Winter + Summer',
}: HeroKpiStripProps) {
  const isPositiveSavings = summary.monthlySavings > 0.005;

  return (
    <section
      aria-label="Estimated savings overview"
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200">
        {/* KPI 1: Estimated Monthly Savings (Primary Focal Anchor) */}
        <div className="p-4 sm:p-5 bg-emerald-50/40">
          <p className="text-xs font-medium text-slate-600">Estimated Monthly Savings</p>
          <p
            data-testid="kpi-monthly-savings"
            className={`mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight ${
              isPositiveSavings ? 'text-emerald-700' : 'text-slate-900'
            }`}
          >
            {formatCurrency(summary.monthlySavings)}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {formatCurrency(summary.totalCurrentMonthlyCost)} →{' '}
            {formatCurrency(summary.totalOptimizedMonthlyCost)}/mo
          </p>
        </div>

        {/* KPI 2: Estimated Annual Savings */}
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-600">Estimated Annual Savings</p>
          <p
            data-testid="kpi-annual-savings"
            className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight text-slate-900"
          >
            {formatCurrency(summary.annualSavings)}
          </p>
          <p data-testid="kpi-annual-subtitle" className="mt-1 text-xs text-slate-500">
            {summary.isBlendedAnnual ? blendedAnnualLabel : 'Projected over 12 months'}
          </p>
        </div>

        {/* KPI 3: Tracked Cost Reduction (%) */}
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-600">Tracked Cost Reduction</p>
          <p
            data-testid="kpi-bill-reduction"
            className={`mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight ${
              summary.billReductionPercent > 0 ? 'text-emerald-700' : 'text-slate-900'
            }`}
          >
            {summary.billReductionPercent.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {summary.enabledCount} active appliance{summary.enabledCount === 1 ? '' : 's'}
          </p>
        </div>

        {/* KPI 4: Total Monthly kWh Shifted */}
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-600">Monthly kWh Shifted</p>
          <p
            data-testid="kpi-kwh-shifted"
            className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight text-slate-900"
          >
            {Math.round(summary.totalMonthlyKwhShifted).toLocaleString()}
            <span className="text-base font-medium text-slate-500 ml-1">kWh</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            of {Math.round(summary.totalMonthlyKwh).toLocaleString()} kWh/mo tracked
          </p>
        </div>
      </div>
    </section>
  );
}
