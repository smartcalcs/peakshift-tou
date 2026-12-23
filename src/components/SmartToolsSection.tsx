import { Activity, ArrowUpRight, Car, PlugZap } from 'lucide-react';

interface SmartToolCard {
  id: string;
  title: string;
  category: string;
  description: string;
  typicalSavings: string;
  href: string;
  icon: typeof PlugZap;
}

const SMART_TOOLS: SmartToolCard[] = [
  {
    id: 'heavy-duty-smart-plug',
    title: 'Energy-Monitoring Smart Plug',
    category: '15A Appliance Scheduling',
    description:
      'Track wattage and automate lamps, fans, coffee makers, holiday lights, and small dehumidifiers (within a 15A / 1,800W limit) so they shut off before peak utility hours begin.',
    typicalSavings: 'Typical payback: 2–4 months',
    href: 'https://link.amazon/B0j1AB1t4',
    icon: PlugZap,
  },
  {
    id: 'smart-ev-charger',
    title: 'Smart Level 2 EV Charger',
    category: 'Wi-Fi Utility TOU Sync',
    description:
      'Schedule overnight charging during Super Off-Peak hours (such as 11 PM–7 AM) directly from an app so you plug in once and never pay peak charging rates.',
    typicalSavings: 'Highest ROI load in most homes',
    href: 'https://link.amazon/B02pIYD7K',
    icon: Car,
  },
  {
    id: 'whole-home-energy-monitor',
    title: 'Whole-Home Energy Monitor',
    category: 'Real-Time Circuit Tracking',
    description:
      'Track up to 16 individual circuits inside your breaker panel in real time so you can spot hidden peak-hour loads and verify your actual TOU savings.',
    typicalSavings: 'Tracks up to 16 circuits',
    href: 'https://link.amazon/B05Q1N1W5',
    icon: Activity,
  },
];

export function SmartToolsSection() {
  return (
    <section
      id="smart-tools"
      aria-labelledby="smart-tools-heading"
      className="scroll-mt-20 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 id="smart-tools-heading" className="text-xl font-bold text-slate-900">
            Smart Tools That Automate Off-Peak Shifting
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Set schedules once so high-draw equipment avoids peak windows automatically.
          </p>
        </div>
        <p className="text-xs text-slate-500">
          As an Amazon Associate, I earn from qualifying purchases.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {SMART_TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <article
              key={tool.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    {tool.category}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900">{tool.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {tool.description}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-emerald-700">
                  {tool.typicalSavings}
                </span>
                <a
                  href={tool.href}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  View on Amazon
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
