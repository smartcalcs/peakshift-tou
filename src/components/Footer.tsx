import { Coffee } from 'lucide-react';
import type { PolicyModalType } from './PolicyModal';

interface FooterProps {
  onOpenModal: (modal: Exclude<PolicyModalType, null>) => void;
}

export function Footer({ onOpenModal }: FooterProps) {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <p className="text-sm font-bold text-slate-900">PeakShift</p>
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} PeakShift · Free client-side Time-of-Use electricity cost
            optimizer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onOpenModal('about')}
            className="hover:text-slate-900 hover:underline underline-offset-4 cursor-pointer min-h-[36px] inline-flex items-center"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('privacy')}
            className="hover:text-slate-900 hover:underline underline-offset-4 cursor-pointer min-h-[36px] inline-flex items-center"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('terms')}
            className="hover:text-slate-900 hover:underline underline-offset-4 cursor-pointer min-h-[36px] inline-flex items-center"
          >
            Terms &amp; Disclaimer
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('contact')}
            className="hover:text-slate-900 hover:underline underline-offset-4 cursor-pointer min-h-[36px] inline-flex items-center"
          >
            Contact
          </button>
          <a
            href="https://buy.stripe.com/00w5kF2zfg8P0fJ5GU43S00"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-amber-700 hover:text-amber-800 hover:underline underline-offset-4 min-h-[36px]"
          >
            <Coffee className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Support this Free Tool
          </a>
        </div>
      </div>
    </footer>
  );
}
