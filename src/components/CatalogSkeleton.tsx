export function CatalogSkeleton() {
  return (
    <div className="min-h-screen bg-[#0A0A0C] pb-24">
      {/* Hero Skeleton */}
      <div className="relative w-full h-[70vh] max-h-[780px] skeleton-shimmer">
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-12 max-w-2xl space-y-4">
          <div className="h-4 w-56 rounded bg-white/10" />
          <div className="h-12 w-80 rounded-lg bg-white/10" />
          <div className="h-4 w-full max-w-md rounded bg-white/10" />
          <div className="flex gap-3 pt-2">
            <div className="h-11 w-36 rounded-lg bg-white/15" />
            <div className="h-11 w-28 rounded-lg bg-white/10" />
          </div>
        </div>
      </div>

      {/* Carousel Skeletons */}
      {[1, 2, 3].map((row) => (
        <div
          key={row}
          className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-6"
        >
          <div className="h-6 w-48 rounded bg-[#141418] skeleton-shimmer mb-4" />
          <div className="flex gap-4 overflow-hidden">
            {[1, 2, 3, 4, 5, 6].map((card) => (
              <div
                key={card}
                className="flex-none w-[152px] sm:w-[180px] md:w-[196px] space-y-2.5"
              >
                <div className="aspect-[3/4] w-full rounded-xl skeleton-shimmer" />
                <div className="h-4 w-3/4 rounded skeleton-shimmer" />
                <div className="h-3 w-1/2 rounded skeleton-shimmer" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
