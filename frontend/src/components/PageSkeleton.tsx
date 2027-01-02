/** Shown the moment you tap a link, until the page has its data. */
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto max-w-3xl animate-pulse px-4 py-5 md:px-6 md:py-14">
      <div className="h-9 w-48 rounded-lg bg-bg-hover" />
      <div className="mt-4 h-4 w-2/3 rounded bg-bg-hover" />
      <div className="card mt-8 h-32" />
      <div className="card mt-4 h-72" />
    </div>
  );
}
