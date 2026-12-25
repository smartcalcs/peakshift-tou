import { Coffee, Zap } from 'lucide-react';

export function Header() {
  return (
    <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          aria-label="PeakShift"
          className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 rounded"
        >
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-900 text-emerald-400">
            <Zap className="w-4 h-4" aria-hidden="true" />
          </span>
          <span>PeakShift</span>
        </a>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#rates"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Rates
          </a>
          <a
            href="#planner"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Planner
          </a>
          <a
            href="#smart-tools"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Smart Tools
          </a>
          <a
            href="#faq"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            FAQ
          </a>
        </nav>

        {/* Zone 3: Single subtle support link */}
        <div className="flex items-center shrink-0">
          <a
            href="https://buy.stripe.com/00w5kF2zfg8P0fJ5GU43S00"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <Coffee className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Support this Free Tool</span>
            <span className="sm:hidden">Support</span>
          </a>
        </div>
      </div>
    </header>
  );
}
