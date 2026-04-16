/**
 * Animated loading skeleton placeholders.
 */

export function CarCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-200 animate-pulse">
      <div className="h-56 bg-slate-200" />
      <div className="p-6 space-y-4">
        <div className="flex justify-between">
          <div className="h-5 bg-slate-200 rounded w-2/3" />
          <div className="h-5 bg-slate-200 rounded w-1/5" />
        </div>
        <div className="h-4 bg-slate-100 rounded w-1/2" />
        <div className="flex gap-3">
          <div className="h-8 bg-slate-100 rounded-lg w-full" />
        </div>
        <div className="h-11 bg-slate-200 rounded-xl w-full" />
      </div>
    </div>
  );
}

export function CarGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {Array.from({ length: count }).map((_, i) => (
        <CarCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-[400px] bg-slate-200 rounded-3xl mb-8" />
      <div className="h-8 bg-slate-200 rounded w-1/3 mb-4" />
      <div className="h-5 bg-slate-100 rounded w-1/4 mb-8" />
      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-20 bg-slate-100 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="animate-pulse space-y-3">
      <div className="h-12 bg-slate-200 rounded-xl" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-16 bg-slate-100 rounded-lg" />
      ))}
    </div>
  );
}
