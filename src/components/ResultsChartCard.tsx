import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ResolvedTierLabels, Season } from '../data/utilityPresets';
import {
  buildShareSummaryText,
  formatCurrency,
  getShortChartLabel,
  type ActiveRates,
  type PortfolioSummary,
} from '../utils/calculations';

interface ResultsChartCardProps {
  utilityName: string;
  season: Season;
  seasonDisplayLabel?: string;
  blendedAnnualLabel?: string;
  tierLabels?: ResolvedTierLabels;
  isCustomPlan: boolean;
  activeRates: ActiveRates;
  summary: PortfolioSummary;
}

interface ChartDatum {
  name: string;
  fullName: string;
  current: number;
  optimized: number;
  savings: number;
}

export function ResultsChartCard({
  utilityName,
  season,
  seasonDisplayLabel,
  blendedAnnualLabel,
  tierLabels,
  isCustomPlan,
  activeRates,
  summary,
}: ResultsChartCardProps) {
  const [copied, setCopied] = useState(false);

  const chartData: ChartDatum[] = summary.perAppliance.map((item) => ({
    name: getShortChartLabel(item.name),
    fullName: item.name,
    current: Number(item.currentMonthlyCost.toFixed(2)),
    optimized: Number(item.optimizedMonthlyCost.toFixed(2)),
    savings: Number(item.monthlySavings.toFixed(2)),
  }));

  const handleCopySummary = async () => {
    const text = buildShareSummaryText({
      utilityName,
      season,
      seasonDisplayLabel,
      blendedAnnualLabel,
      tierLabels,
      isCustomPlan,
      rates: activeRates,
      summary,
    });

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  return (
    <aside
      aria-labelledby="breakdown-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 lg:sticky lg:top-20 space-y-5"
    >
      {/* Header & Before/After Totals */}
      <div className="pb-4 border-b border-slate-100">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="breakdown-heading" className="text-lg font-bold text-slate-900">
            Monthly Cost Breakdown
          </h2>
          <span className="text-xs font-medium text-slate-500">
            {utilityName}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Current Monthly</p>
            <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-rose-700">
              {formatCurrency(summary.totalCurrentMonthlyCost)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Optimized Monthly</p>
            <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-emerald-700">
              {formatCurrency(summary.totalOptimizedMonthlyCost)}
            </p>
          </div>
        </div>
      </div>

      {/* Recharts Grouped Bar Chart */}
      <div>
        <h3 className="text-xs font-semibold text-slate-600 mb-3">
          Current vs. Optimized Monthly Cost per Appliance
        </h3>

        {chartData.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center px-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
            <p className="text-sm font-semibold text-slate-700">No appliances enabled</p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs">
              Toggle on at least one appliance in the planner to compare current vs. off-peak monthly costs.
            </p>
          </div>
        ) : (
          <div className="h-72 w-full" data-testid="savings-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 8, left: -12, bottom: 20 }}
                barGap={4}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#475569', fontSize: 11 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                  interval={0}
                  angle={chartData.length > 3 ? -18 : 0}
                  textAnchor={chartData.length > 3 ? 'end' : 'middle'}
                  height={chartData.length > 3 ? 48 : 30}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val: number) => `$${val}`}
                />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const row = payload[0].payload as ChartDatum;
                    return (
                      <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-md text-xs space-y-1">
                        <p className="font-semibold text-slate-900">{row.fullName}</p>
                        <p className="font-mono tabular-nums text-rose-700">
                          Current: {formatCurrency(row.current)}/mo
                        </p>
                        <p className="font-mono tabular-nums text-emerald-700">
                          Optimized: {formatCurrency(row.optimized)}/mo
                        </p>
                        <p className="pt-1 border-t border-slate-100 font-mono font-semibold tabular-nums text-slate-900">
                          Savings: {formatCurrency(row.savings)}/mo
                        </p>
                      </div>
                    );
                  }}
                />
                <Legend
                  verticalAlign="top"
                  height={28}
                  iconType="square"
                  wrapperStyle={{ fontSize: '12px', color: '#475569' }}
                />
                <Bar
                  dataKey="current"
                  name="Current Monthly Cost"
                  fill="#f43f5e"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="optimized"
                  name="Optimized Monthly Cost"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Share / Copy Summary CTA */}
      <div className="pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={handleCopySummary}
          className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span className="text-emerald-800">Savings Summary Copied!</span>
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4 text-slate-600" aria-hidden="true" />
              <span>Share / Copy My Savings Summary</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
