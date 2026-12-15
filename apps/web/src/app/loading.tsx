/**
 * Route loading skeleton: shown instantly while the next page chunk
 * loads, so navigation never flashes a blank/white screen.
 */
export default function Loading() {
  return (
    <div className="container-page py-10 sm:py-14" aria-busy="true" aria-label="Loading page">
      <div className="h-5 w-40 animate-pulse rounded-full bg-sand-200/70 dark:bg-white/10" />
      <div className="mt-5 h-11 w-3/4 max-w-xl animate-pulse rounded-2xl bg-sand-200/70 dark:bg-white/10" />
      <div className="mt-3 h-11 w-1/2 max-w-md animate-pulse rounded-2xl bg-sand-200/60 dark:bg-white/[0.07]" />
      <p className="mt-5 h-4 w-2/3 max-w-lg animate-pulse rounded-lg bg-sand-200/50 dark:bg-white/5" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="card p-5">
            <div className="h-24 animate-pulse rounded-xl bg-sand-100 dark:bg-white/5" />
            <div className="mt-4 h-4 w-3/4 animate-pulse rounded-lg bg-sand-200/60 dark:bg-white/[0.07]" />
            <div className="mt-2.5 h-4 w-1/2 animate-pulse rounded-lg bg-sand-200/40 dark:bg-white/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
