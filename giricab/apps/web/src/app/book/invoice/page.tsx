'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Printer, ArrowLeft, Mountain } from 'lucide-react';
import { api, isApiEnabled } from '@/lib/api';
import { formatPaise } from '@/lib/utils';

function InvoiceContent() {
  const params = useSearchParams();
  const id = params.get('id');
  const [invoice, setInvoice] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id || !isApiEnabled()) { setLoading(false); setError('No booking id provided or API disabled.'); return; }
    (async () => {
      try {
        const res = await api.getInvoice(id);
        setInvoice(res.data);
      } catch (e: any) {
        setError(e?.message || 'Failed to load invoice.');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) return <div className="container-page py-20 text-center text-sm text-[#6B7C76]">Loading invoice...</div>;
  if (error || !invoice) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="font-display text-2xl font-semibold text-ink-950">Invoice unavailable</h1>
        <p className="mt-2 text-sm text-[#6B7C76]">{error || 'Invoice not found.'}</p>
        <p className="mt-2 text-xs text-[#7A8783]">Invoices are generated for API bookings after confirmation. Create a booking through the site to see a live invoice.</p>
        <Link href="/" className="btn-primary mt-6 inline-flex">Go home</Link>
      </div>
    );
  }

  const issued = new Date(invoice.issuedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });

  return (
    <div className="relative overflow-hidden bg-sand-50 py-8 sm:py-12 print:bg-white print:py-0">
      <div className="pointer-events-none absolute -top-16 right-0 h-72 w-72 rounded-full bg-brand-100/40 blur-3xl print:hidden" />
      <div className="pointer-events-none absolute bottom-10 left-0 h-56 w-56 rounded-full bg-saffron-100/40 blur-3xl print:hidden" />
      <div className="container-page relative max-w-4xl">
        <div className="mb-4 flex items-center justify-between gap-3 print:hidden">
          <Link href={`/book/confirmation?id=${encodeURIComponent(invoice.bookingId)}`} className="inline-flex items-center gap-2 text-sm font-medium text-brand-700 hover:text-brand-800">
            <ArrowLeft className="h-4 w-4" /> Back to booking
          </Link>
          <button onClick={() => window.print()} className="btn-primary py-2.5">
            <Printer className="h-4 w-4" /> Print / Save PDF
          </button>
        </div>

        <div className="card overflow-hidden print:shadow-none print:border-[#ccc]">
          <div className="border-b border-[#E6E2DA] bg-gradient-to-r from-brand-50 to-sand-50 px-6 py-6 sm:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white">
                  <Mountain className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-display text-2xl font-semibold text-brand-800">Giri<span className="text-saffron-500">Cab</span></p>
                  <p className="text-xs text-[#6B7C76]">Hill rides, done right</p>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8783]">Tax Invoice</p>
                <p className="mt-1 font-mono text-lg font-semibold text-ink-950">{invoice.invoiceNumber}</p>
                <p className="mt-1 text-xs text-[#6B7C76]">Issued: {issued} IST</p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 px-6 py-6 sm:grid-cols-2 sm:px-8 border-b border-[#ECEAE5]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#7A8783]">Billed by</p>
              <p className="mt-2 text-sm font-semibold text-ink-900">{invoice.seller.legalName}</p>
              <p className="mt-1 text-sm text-[#5A6A66]">{invoice.seller.address}</p>
              <p className="mt-1 text-sm text-[#5A6A66]">GSTIN: <span className="font-mono">{invoice.seller.gstin}</span></p>
              <p className="mt-1 text-sm text-[#5A6A66]">{invoice.seller.email} · {invoice.seller.phone}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#7A8783]">Billed to</p>
              <p className="mt-2 text-sm font-semibold text-ink-900">{invoice.billedTo.name}</p>
              <p className="mt-1 text-sm text-[#5A6A66]">{invoice.billedTo.phone}</p>
              {invoice.billedTo.email && <p className="mt-1 text-sm text-[#5A6A66]">{invoice.billedTo.email}</p>}
              <p className="mt-3 text-xs text-[#7A8783]">Booking: <span className="font-mono font-medium text-ink-900">{invoice.bookingNumber}</span></p>
            </div>
          </div>

          <div className="px-6 py-5 sm:px-8 border-b border-[#ECEAE5] bg-sand-50/50">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#7A8783]">Trip details</p>
            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div><span className="text-[#7A8783]">Route</span><p className="font-medium text-ink-900">{invoice.route.routeId || '—'}</p></div>
              <div><span className="text-[#7A8783]">Type</span><p className="font-medium text-ink-900">{invoice.route.bookingType?.replace(/_/g, ' ')}</p></div>
              <div><span className="text-[#7A8783]">Vehicle</span><p className="font-medium text-ink-900">{invoice.route.vehicleCategory}</p></div>
              <div><span className="text-[#7A8783]">Pickup</span><p className="font-medium text-ink-900">{invoice.route.pickupAt ? new Date(invoice.route.pickupAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) : '—'}</p></div>
              <div className="sm:col-span-2"><span className="text-[#7A8783]">Pickup address</span><p className="font-medium text-ink-900">{invoice.route.pickupAddress}</p></div>
              <div className="sm:col-span-2"><span className="text-[#7A8783]">Drop address</span><p className="font-medium text-ink-900">{invoice.route.dropAddress || '—'}</p></div>
            </div>
          </div>

          <div className="px-6 py-5 sm:px-8">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E6E2DA] text-left text-xs uppercase tracking-wide text-[#7A8783]">
                  <th className="py-2 pr-4 font-semibold">Description</th>
                  <th className="py-2 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EDE8]">
                {(invoice.lines || []).map((line: any, i: number) => (
                  <tr key={i}>
                    <td className="py-3 pr-4 text-[#4D5F59]">{line.label}</td>
                    <td className="py-3 text-right font-medium text-ink-900 whitespace-nowrap">{formatPaise(line.amountPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-[#E6E2DA] px-6 py-5 sm:px-8">
            <div className="ml-auto max-w-sm space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-[#6B7C76]">Taxable value</span><span className="text-ink-900">{formatPaise(invoice.subtotalPaise)}</span></div>
              <div className="flex justify-between"><span className="text-[#6B7C76]">CGST (2.5%)</span><span className="text-ink-900">{formatPaise(invoice.cgstPaise)}</span></div>
              <div className="flex justify-between"><span className="text-[#6B7C76]">SGST (2.5%)</span><span className="text-ink-900">{formatPaise(invoice.sgstPaise)}</span></div>
              <div className="flex justify-between border-t border-[#E6E2DA] pt-2 text-base font-semibold"><span className="text-ink-950">Grand total</span><span className="text-ink-950">{formatPaise(invoice.totalPaise)}</span></div>
              <div className="flex justify-between text-xs"><span className="text-[#7A8783]">Advance / collected</span><span className="text-[#5A6A66]">{formatPaise(invoice.amountPaidPaise)}</span></div>
              <div className="flex justify-between text-xs"><span className="text-[#7A8783]">Balance due</span><span className="text-[#5A6A66]">{formatPaise(Math.max(0, invoice.totalPaise - invoice.amountPaidPaise))}</span></div>
            </div>
          </div>

          <div className="border-t border-[#E6E2DA] bg-sand-50 px-6 py-4 sm:px-8">
            <p className="text-xs text-[#6B7C76]">{invoice.note}</p>
            <p className="mt-1 text-xs text-[#8A9692]">For support: {invoice.seller.email} · {invoice.seller.phone} · giricab.in</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function InvoicePage() {
  return (
    <Suspense fallback={<div className="container-page py-20 text-center text-sm text-[#6B7C76]">Loading...</div>}>
      <InvoiceContent />
    </Suspense>
  );
}
