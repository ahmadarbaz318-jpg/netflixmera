import { ArrowUpRight, Sparkles } from 'lucide-react';
import { appConfig } from '../config/appConfig';

export function SponsorShoutoutCard() {
  if (!appConfig.showSponsorCard) return null;

  const { sponsor } = appConfig;

  return (
    <section
      aria-label="Community shoutout"
      className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 my-4"
    >
      <div className="relative overflow-hidden rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 hover:border-[var(--accent-primary)]/40 transition-colors p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_12px_36px_rgba(0,0,0,0.28)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full blur-3xl opacity-25"
          style={{ background: 'var(--accent-primary)' }}
        />

        <div className="relative space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{sponsor.label}</span>
          </div>
          <h3 className="font-display text-base sm:text-lg font-bold text-white leading-snug">
            {sponsor.title}
          </h3>
          <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
            {sponsor.description}
          </p>
        </div>

        <a
          href={sponsor.ctaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="relative min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-semibold shadow-[0_0_20px_var(--accent-glow)] transition-colors whitespace-nowrap shrink-0"
        >
          <span>{sponsor.ctaLabel}</span>
          <ArrowUpRight className="h-4 w-4" />
        </a>
      </div>
    </section>
  );
}
