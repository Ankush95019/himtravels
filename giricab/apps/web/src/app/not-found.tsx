import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container-page py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">404</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-ink-950">This road doesn’t exist</h1>
      <p className="mt-3 text-base text-[#5A6A66]">The page you’re looking for may have moved.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="btn-primary">Go home</Link>
        <Link href="/routes" className="btn-secondary">Browse routes</Link>
      </div>
    </div>
  );
}
