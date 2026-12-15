'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Users } from 'lucide-react';
import { api, isApiEnabled } from '@/lib/api';
import { formatPaise } from '@/lib/utils';
import { toast } from '@/lib/toast';

export default function SeatSharingPage() {
  const [rides, setRides] = useState<any[]>([]);
  const [myRides, setMyRides] = useState<any[]>([]);
  const [showMine, setShowMine] = useState(false);
  const [seats, setSeats] = useState<Record<string, number>>({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (!isApiEnabled()) throw new Error('Ride listings are unavailable while the API is disabled.');
      const result: any = await api.marketplaceRides();
      setRides(Array.isArray(result?.data) ? result.data : []);
      setMessage('');
    } catch (error: any) {
      setRides([]);
      setMessage(error?.message || 'Could not load published rides.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const loadMine = async () => {
    try {
      const result: any = await api.customerRideBookings();
      setMyRides(Array.isArray(result?.data) ? result.data : []);
    } catch {
      setMyRides([]);
    }
  };

  const book = async (ride: any) => {
    setMessage('');
    try {
      const count = Math.max(1, Math.min(8, Number(seats[ride.id] || 1)));
      const result: any = await api.bookMarketplaceRide(ride.id, count);
      const total = (result?.data?.offer?.pricePerSeatPaise || ride.pricePerSeatPaise) * count;
      setMessage(`Booking confirmed for ${count} seat${count === 1 ? '' : 's'} (${formatPaise(total)}).`);
      toast(`Ride booking confirmed for ${count} seat${count === 1 ? '' : 's'}.`);
      await Promise.all([load(), loadMine()]);
    } catch (error: any) {
      const text = error?.message || 'Sign in to book this ride, then try again.';
      setMessage(text);
      toast(text, 'error');
    }
  };

  const cancel = async (bookingId: string) => {
    try {
      const result: any = await api.cancelCustomerRideBooking(bookingId);
      setMessage(result?.consequence || 'Ride booking cancelled.');
      toast('Ride booking cancelled.');
      await Promise.all([load(), loadMine()]);
    } catch (error: any) {
      const text = error?.message || 'Could not cancel this ride booking.';
      setMessage(text);
      toast(text, 'error');
    }
  };

  return (
    <div className="container-page py-10 sm:py-14">
      <span className="eyebrow"><Users className="h-3.5 w-3.5" /> Driver-published shared rides</span>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">Shared rides, <span className="text-brand-700">published by drivers</span></h1>
      <p className="mt-3 max-w-2xl text-[#5A6A66]">Browse active listings from verified drivers. Availability and seat reservations are checked by the server; a booking is confirmed only after the API accepts it.</p>
      <button onClick={() => { setShowMine((visible) => !visible); void loadMine(); }} className="btn-secondary mt-4">{showMine ? 'Hide my bookings' : 'View my bookings'}</button>
      {showMine ? <section className="card mt-4 p-5" aria-label="My ride bookings">
        <h2 className="font-display text-xl">My ride bookings</h2>
        {myRides.length ? <div className="mt-3 grid gap-3 sm:grid-cols-2">{myRides.map((booking) => <article key={booking.id} className="rounded-xl border border-[#ECEAE5] p-4">
          <p className="font-semibold">{booking.offer.fromCity} → {booking.offer.toCity}</p>
          <p className="mt-1 text-sm text-[#5A6A66]">{new Date(booking.offer.departureAt).toLocaleString()} · {booking.seats} seat(s) · {booking.status}</p>
          {booking.status === 'CONFIRMED' ? <button onClick={() => void cancel(booking.id)} className="btn-secondary mt-3">Cancel booking</button> : null}
        </article>)}</div> : <p className="mt-2 text-sm text-[#7A8783]">Sign in to load your bookings, or no bookings are on this account.</p>}
      </section> : null}
      {message ? <p role="status" className="mt-5 rounded-xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800">{message}</p> : null}
      {loading ? <p className="mt-8 text-sm text-[#5A6A66]" aria-busy="true">Loading published rides…</p> : rides.length ? <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rides.map((ride) => (
          <article key={ride.id} className="card p-5">
            <p className="font-display text-lg font-semibold">{ride.fromCity} → {ride.toCity}</p>
            <p className="mt-1 text-sm text-[#7A8783]">{new Date(ride.departureAt).toLocaleString()} • {ride.vehicleCategory}</p>
            <p className="mt-3 text-sm text-[#5A6A66]">Driver: {ride.driver?.firstName || 'Verified driver'}</p>
            <p className="mt-3 text-2xl font-bold text-brand-700">{formatPaise(ride.pricePerSeatPaise)}<span className="text-sm font-normal text-[#7A8783]"> /seat</span></p>
            <p className="mt-1 text-xs font-semibold text-brand-700">{ride.seatsAvailable} seat{ride.seatsAvailable === 1 ? '' : 's'} available</p>
            <label className="mt-4 block text-sm font-medium text-[#5A6A66]">Seats to book
              <input type="number" min={1} max={Math.min(8, ride.seatsAvailable)} value={seats[ride.id] || 1} onChange={(event) => setSeats((current) => ({ ...current, [ride.id]: Number(event.target.value) }))} className="input-field mt-1" />
            </label>
            <button onClick={() => void book(ride)} className="btn-primary mt-4 w-full justify-center">Book seats</button>
            <p className="mt-2 text-xs text-[#7A8783]">Customer sign-in required. <Link href="/account" className="text-brand-700 underline">Open your account</Link></p>
          </article>
        ))}
      </div> : <div className="card mt-8 p-6" role="status">
        <p className="font-semibold text-ink-900">No driver-published rides are available right now.</p>
        <p className="mt-2 text-sm text-[#5A6A66]">Check again later or book a regular cab. Demo departures and device-only seat holds are not offered.</p>
      </div>}
    </div>
  );
}
