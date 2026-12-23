import { useEffect } from 'react';
import { X } from 'lucide-react';

export type PolicyModalType = 'about' | 'privacy' | 'terms' | 'contact' | null;

interface PolicyModalProps {
  activeModal: PolicyModalType;
  onClose: () => void;
}

const MODAL_TITLES: Record<Exclude<PolicyModalType, null>, string> = {
  about: 'About PeakShift',
  privacy: 'Privacy Policy',
  terms: 'Terms & Disclaimer',
  contact: 'Contact PeakShift',
};

export function PolicyModal({ activeModal, onClose }: PolicyModalProps) {
  useEffect(() => {
    if (!activeModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModal, onClose]);

  if (!activeModal) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="policy-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[85vh] bg-white border border-slate-200 rounded-2xl shadow-xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <h2 id="policy-modal-title" className="text-lg font-bold text-slate-900">
            {MODAL_TITLES[activeModal]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto text-sm text-slate-600 leading-relaxed space-y-4">
          {activeModal === 'about' && (
            <>
              <p>
                <strong>PeakShift</strong> is a free, browser-based Time-of-Use (TOU) electricity
                and appliance cost optimizer built to help homeowners and renters understand exactly
                how much money they can save by moving high-draw appliances out of peak utility
                hours.
              </p>
              <p>
                Every calculation runs 100% locally in your web browser—no account signup, no utility
                login credentials, and no personal energy data uploaded to external servers. We
                maintain presets for major West Coast and Pacific Northwest TOU rate schedules
                alongside a flexible custom plan builder for any utility worldwide.
              </p>
            </>
          )}

          {activeModal === 'privacy' && (
            <>
              <p>
                PeakShift is a client-side calculator. We do not collect, store, or transmit your
                appliance schedules, utility selections, or custom electricity rates to any backend
                database.
              </p>
              <h3 className="text-sm font-bold text-slate-900 pt-1">
                Google AdSense &amp; Third-Party Cookies
              </h3>
              <p>
                This website may display advertisements served by Google AdSense and other
                third-party advertising partners. Third-party vendors, including Google, use cookies
                to serve ads based on a user&apos;s prior visits to this website or other websites on
                the internet.
              </p>
              <p>
                Google&apos;s use of advertising cookies enables it and its partners to serve ads to
                you based on your visit to PeakShift and/or other sites on the internet. You may opt
                out of personalized advertising at any time by visiting{' '}
                <a
                  href="https://adssettings.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 font-medium underline underline-offset-2 hover:text-emerald-800"
                >
                  Google Ads Settings
                </a>{' '}
                or by visiting{' '}
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 font-medium underline underline-offset-2 hover:text-emerald-800"
                >
                  aboutads.info
                </a>
                .
              </p>
              <h3 className="text-sm font-bold text-slate-900 pt-1">Affiliate Links</h3>
              <p>
                Some product links in our Smart Tools section are affiliate links. If you purchase an
                item after clicking an affiliate link, the retailer may use a referral cookie to
                attribute a small commission to PeakShift at no extra cost to you.
              </p>
            </>
          )}

          {activeModal === 'terms' && (
            <>
              <p>
                All cost projections, kWh figures, and savings percentages displayed by PeakShift
                are provided strictly for general educational and informational purposes.
              </p>
              <p>
                Actual residential electricity bills vary significantly based on local municipal
                taxes, fixed monthly basic service charges, baseline credit allowances, tiered usage
                thresholds, seasonal effective dates, fuel cost adjustments, and regulatory riders.
                Utility tariffs change periodically; always verify current rates directly on your
                utility provider&apos;s official tariff schedule before making financial or equipment
                purchasing decisions.
              </p>
              <p>
                PeakShift is an independent tool and is not affiliated with, endorsed by, or
                sponsored by Puget Sound Energy (PSE), Pacific Gas &amp; Electric (PG&amp;E),
                Southern California Edison (SCE), San Diego Gas &amp; Electric (SDG&amp;E), or any
                other utility company.
              </p>
            </>
          )}

          {activeModal === 'contact' && (
            <>
              <p>
                Have a utility schedule you would like us to add, spotted an updated rate filing, or
                have feedback on PeakShift? Send us a note anytime.
              </p>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <p className="text-xs font-medium text-slate-500">Support &amp; Rate Updates</p>
                <a
                  href="mailto:smartcalcs.support@gmail.com"
                  className="mt-1 inline-block text-base font-mono font-semibold text-emerald-700 hover:underline"
                >
                  smartcalcs.support@gmail.com
                </a>
              </div>
              <p className="text-xs text-slate-500">
                Please include your utility name, state, and tariff schedule code when requesting a
                new preset.
              </p>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
