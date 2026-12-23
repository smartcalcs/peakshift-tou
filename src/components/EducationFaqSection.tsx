import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'kwh-formula',
    question: 'How is my monthly electricity cost and savings calculated?',
    answer:
      'Every appliance estimate uses the standard kilowatt-hour formula: (Watts × Hours per Run ÷ 1,000) × Runs per Week × 4.33 weeks/month × Utility Rate ($/kWh). For example, a 3,000W electric clothes dryer running 1 hour uses 3.0 kWh per cycle. Running it 5 times per week equals 65 kWh per month. Moving those 65 kWh from a $0.551/kWh peak window to a $0.123/kWh super off-peak window saves $27.82 every month on that single appliance.',
  },
  {
    id: 'biggest-savings',
    question: 'Which household appliances save the most money on a Time-of-Use plan?',
    answer:
      'High-wattage loads that run for multiple hours deliver the fastest payoff. Level 2 EV chargers (7,200W) are almost always number one, frequently saving $60 to $120+ per month when shifted to overnight charging. Electric water heaters (4,500W), central heat pumps or air conditioners (3,500W), electric clothes dryers (3,000W), and pool pumps (1,500W) make up the next biggest tier. Small loads like LED lights or laptops use very little power, so focusing on major thermal and motor loads yields the best results with the least lifestyle friction.',
  },
  {
    id: 'offpeak-vs-super',
    question: 'What is the difference between Off-Peak and Super Off-Peak hours?',
    answer:
      'Utilities divide the day into pricing periods based on grid demand. Peak hours (typically 4–9 PM or weekday mornings and evenings) carry the highest per-kWh rates because power plants and transmission lines are under maximum strain. Off-Peak hours offer lower everyday pricing during moderate demand. Several utilities—including Puget Sound Energy Schedule 327, SDG&E TOU-DR1, and SCE winter plans—add a third Super Off-Peak tier late at night or during midday solar surplus, discounting electricity by 50% to 75% compared to peak rates.',
  },
  {
    id: 'weekends-holidays',
    question: 'Do Time-of-Use peak rates apply on weekends and holidays?',
    answer:
      'It depends on your utility tariff. Plans like Puget Sound Energy Schedule 307 and 327 and SCE TOU-D-4-9PM charge peak rates on weekdays (Monday through Friday) only, meaning weekends and major holidays stay at Off-Peak or Super Off-Peak pricing all day. In contrast, plans such as PG&E E-TOU-C, PG&E EV2-A, and SDG&E TOU-DR1 apply their 4–9 PM peak window every day of the week. Check the schedule note inside the Rate Timeline above for your selected utility.',
  },
  {
    id: 'estimate-accuracy',
    question: 'How close are PeakShift estimates to my actual monthly utility bill?',
    answer:
      'PeakShift isolates the variable energy portion of your bill driven by specific appliances so you can see the direct dollar impact of changing run times. Actual utility statements also include fixed monthly customer charges, local municipal taxes, seasonal baseline credits, and periodic fuel or power-cost riders. Because you can edit any $/kWh rate box directly in PeakShift, entering the exact all-in rates from your latest bill produces a highly realistic savings projection.',
  },
];

export function EducationFaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  return (
    <section
      id="faq"
      aria-labelledby="education-heading"
      className="scroll-mt-20 bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 space-y-8"
    >
      {/* Educational Prose Block */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 pb-8 border-b border-slate-100">
        <div className="lg:col-span-7 space-y-3">
          <h2 id="education-heading" className="text-xl sm:text-2xl font-bold text-slate-900">
            How Time-of-Use Electricity Pricing Works
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Under a Time-of-Use (TOU) rate plan, your electric utility charges different prices per
            kilowatt-hour depending on the time of day and season. When millions of households cook,
            run laundry, and cool or heat their homes at once during late afternoon and evening peak
            hours, utilities must fire up expensive peaker power plants. Shifting flexible loads into
            off-peak or overnight super off-peak hours cuts your bill without reducing the total
            energy your home uses.
          </p>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            You do not need to change your entire routine to capture most of the savings. Focusing on
            just three or four heavy appliances—especially EV charging, clothes drying, dishwashing,
            and electric water heating—typically accounts for over 70% of shiftable household
            electricity costs.
          </p>
        </div>

        {/* Formula Reference Box (clean surface contrast, no thick left accent bar) */}
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200/80 rounded-xl p-5 flex flex-col justify-center space-y-3">
          <h3 className="text-sm font-bold text-slate-900">The Appliance Cost Formula</h3>
          <p className="font-mono text-xs sm:text-sm font-medium text-slate-800 bg-white border border-slate-200 rounded-lg px-3.5 py-3 leading-relaxed">
            Cost per Run = (Watts × Hours ÷ 1,000) × Rate
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            Multiply cost per run by your weekly frequency and{' '}
            <span className="font-mono font-medium text-slate-800">4.33 weeks/month</span> to find
            monthly spend. The wider the gap between your Peak and Super Off-Peak $/kWh rate, the
            more every shifted kilowatt-hour stays in your pocket.
          </p>
        </div>
      </div>

      {/* 5-Item Accordion FAQ */}
      <div>
        <h3 className="text-lg font-bold text-slate-900 mb-4">
          Frequently Asked Questions
        </h3>
        <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="w-full min-h-[52px] py-4 flex items-center justify-between gap-4 text-left cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 rounded-lg"
                >
                  <span className="text-sm sm:text-base font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-slate-700' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div
                    id={panelId}
                    className="pt-1 pb-5 pr-6 text-sm text-slate-600 leading-relaxed"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
