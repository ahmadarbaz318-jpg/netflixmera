import { ExternalLink, ShoppingBag } from 'lucide-react';
import { AFFILIATE_GEAR, SHOW_AFFILIATE_GEAR } from '../config/affiliates';
import { MediaImage } from './MediaImage';

export function AffiliateGearShelf() {
  if (!SHOW_AFFILIATE_GEAR || AFFILIATE_GEAR.length === 0) return null;

  return (
    <section
      aria-label="Hostel Cinema Gear"
      className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-6 pb-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)] mb-1">
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Dorm Setup Essentials</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-white">
            Hostel Cinema Gear
          </h2>
          <p className="text-xs sm:text-sm text-[#9CA3AF]">
            Curated audio &amp; projection upgrades for late-night hostel watch parties
          </p>
        </div>
      </div>

      <div className="flex md:grid md:grid-cols-3 gap-4 overflow-x-auto md:overflow-visible snap-x snap-mandatory scrollbar-none pb-2">
        {AFFILIATE_GEAR.map((gear) => (
          <article
            key={gear.id}
            className="group min-w-[272px] sm:min-w-[300px] md:min-w-0 snap-start flex flex-col justify-between rounded-2xl bg-white/[0.04] hover:bg-white/[0.07] backdrop-blur-xl border border-white/10 hover:border-[var(--accent-primary)]/45 overflow-hidden transition-all duration-200 shadow-[0_12px_32px_rgba(0,0,0,0.3)]"
          >
            <div>
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0D0D14]">
                <MediaImage
                  src={gear.imageUrl}
                  alt={gear.title}
                  title={gear.title}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#090910]/85 to-transparent"
                />
              </div>

              <div className="p-4 sm:p-5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF] tabular-nums">
                  <span className="text-[var(--accent-primary)] font-semibold">
                    {gear.platform}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-white font-mono font-semibold">
                    {gear.priceLabel}
                  </span>
                </div>

                <h3 className="font-display text-base font-bold text-white leading-snug">
                  {gear.title}
                </h3>

                <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed line-clamp-2">
                  {gear.tagline}
                </p>
              </div>
            </div>

            <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-1">
              <a
                href={gear.affiliateUrl}
                target="_blank"
                rel="sponsored noopener noreferrer"
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.07] hover:bg-[var(--accent-primary)] border border-white/10 hover:border-transparent text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                <span>View on {gear.platform}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </article>
        ))}
      </div>

      <p className="mt-2.5 text-[11px] text-[#9CA3AF]/80">
        Affiliate links — we may earn a small commission at no extra cost to you.
      </p>
    </section>
  );
}
