/**
 * Admin route loading skeleton (matches the admin shell surface so
 * navigation feels instant, never blank).
 */
export default function AdminLoading() {
  return (
    <div className="grid gap-5" aria-busy="true" aria-label="Loading admin page">
      <div>
        <div className="h-8 w-56 animate-pulse rounded-xl bg-sand-200/80 dark:bg-white/10" />
        <div className="mt-2.5 h-4 w-80 max-w-full animate-pulse rounded-lg bg-sand-200/60 dark:bg-white/[0.07]" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-sand-200/60 dark:bg-white/[0.06]" />
        ))}
      </div>
      <div className="card card-3d p-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3 border-b border-[#ECEAE5] py-3.5 last:border-0 dark:border-white/5">
            <div className="h-10 w-10 flex-none animate-pulse rounded-full bg-sand-200/70 dark:bg-white/10" />
            <div className="flex-1">
              <div className="h-4 w-2/5 animate-pulse rounded-lg bg-sand-200/60 dark:bg-white/[0.07]" />
              <div className="mt-2 h-3 w-1/4 animate-pulse rounded-lg bg-sand-200/40 dark:bg-white/5" />
            </div>
            <div className="h-7 w-20 animate-pulse rounded-full bg-sand-200/50 dark:bg-white/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
