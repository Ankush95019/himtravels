'use client';
import { useState } from 'react';
import { Car, MapPin, LogIn } from 'lucide-react';
import { api, isApiEnabled } from '@/lib/api';
import { toast } from '@/lib/toast';

export default function DriverPwaPage() {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp' | 'app'>('phone');
  const [trips, setTrips] = useState<any[]>([]);
  const [rides, setRides] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  const [tripOtp, setTripOtp] = useState('');
  const [editingRideId, setEditingRideId] = useState('');
  const [rideForm, setRideForm] = useState({ fromCity: '', toCity: '', departureAt: '', vehicleCategory: 'SEDAN', seatsTotal: '4', pricePerSeat: '' });

  const requestOtp = async () => {
    try {
      if (!isApiEnabled()) throw new Error('Driver sign-in is unavailable while the API is disabled.');
      await api.requestOtp({ phone, purpose: 'LOGIN' });
      setStep('otp');
      setMessage('OTP sent. Enter the code received on your registered phone.');
      toast('Driver sign-in code sent.');
    } catch (error: any) {
      setMessage(error?.message || 'Could not send OTP.');
    }
  };

  const verify = async () => {
    try {
      const result: any = await api.verifyOtp({ phone, otp, purpose: 'LOGIN' });
      if (result?.user?.role !== 'DRIVER' || !result?.accessToken) {
        setMessage('This phone is not linked to an active, verified driver account. Contact driver support.');
        return;
      }
      localStorage.setItem('giricab_driver_session', JSON.stringify({ accessToken: result.accessToken, user: result.user }));
      const [assigned, published]: any = await Promise.all([api.driverTrips(), api.driverRideOffers()]);
      setTrips(assigned?.data || []);
      setRides(published?.data || []);
      setStep('app');
      setMessage('Signed in to your driver account.');
      toast('Driver account signed in.');
    } catch (error: any) {
      setMessage(error?.message || 'Invalid OTP or driver account unavailable.');
    }
  };

  const acknowledgeTrip = async (bookingId: string) => {
    try {
      await api.acceptDriverTrip(bookingId);
      setTrips((rows) => rows.map((row) => row.id === bookingId ? { ...row, driverAccepted: true } : row));
      setMessage('Ride assignment acknowledged.');
      toast('Ride assignment acknowledged.');
    } catch (error: any) {
      setMessage(error?.message || 'Ride assignment could not be accepted.');
    }
  };

  const saveRide = async () => {
    try {
      const payload = {
        fromCity: rideForm.fromCity,
        toCity: rideForm.toCity,
        departureAt: new Date(rideForm.departureAt).toISOString(),
        vehicleCategory: rideForm.vehicleCategory,
        seatsTotal: Number(rideForm.seatsTotal),
        pricePerSeatPaise: Math.round(Number(rideForm.pricePerSeat) * 100),
      };
      if (editingRideId) await api.updateDriverRideOffer(editingRideId, payload);
      else await api.createDriverRideOffer(payload);
      const result: any = await api.driverRideOffers();
      setRides(result?.data || []);
      setEditingRideId('');
      setRideForm({ fromCity: '', toCity: '', departureAt: '', vehicleCategory: 'SEDAN', seatsTotal: '4', pricePerSeat: '' });
      setMessage(editingRideId ? 'Ride listing updated.' : 'Ride published and visible to customers.');
      toast(editingRideId ? 'Ride listing updated.' : 'Ride published.');
    } catch (error: any) {
      setMessage(error?.message || 'Could not save the ride listing.');
    }
  };

  const editRide = (ride: any) => {
    setEditingRideId(ride.id);
    setRideForm({
      fromCity: ride.fromCity,
      toCity: ride.toCity,
      departureAt: new Date(ride.departureAt).toISOString().slice(0, 16),
      vehicleCategory: ride.vehicleCategory,
      seatsTotal: String(ride.seatsTotal),
      pricePerSeat: (ride.pricePerSeatPaise / 100).toFixed(2),
    });
  };

  const withdrawRide = async (rideId: string) => {
    try {
      const result: any = await api.withdrawDriverRideOffer(rideId);
      setRides((rows) => rows.map((ride) => ride.id === rideId ? { ...ride, isPublished: false } : ride));
      setMessage(result?.consequence || 'Ride withdrawn from customer search.');
      toast('Ride listing withdrawn; existing customer bookings were not cancelled.', 'info');
    } catch (error: any) {
      setMessage(error?.message || 'Could not withdraw this listing.');
    }
  };

  const startTrip = async (bookingId: string) => {
    try {
      await api.verifyTripOtp(bookingId, 'START', tripOtp);
      setTrips((rows) => rows.map((row) => row.id === bookingId ? { ...row, status: 'IN_TRIP' } : row));
      setTripOtp('');
      setMessage('Customer OTP verified; trip started.');
      toast('Trip started.');
    } catch (error: any) {
      setMessage(error?.message || 'Could not start trip. Check the customer Trip Pass OTP.');
    }
  };

  if (step !== 'app') return (
    <div className="container-page max-w-md py-14">
      <span className="eyebrow"><Car className="h-3.5 w-3.5" /> Driver portal</span>
      <h1 className="mt-4 font-display text-3xl">Driver sign-in</h1>
      <p className="mt-2 text-sm text-[#5A6A66]">Use the phone number on an active, verified driver profile. Customer accounts cannot enter the driver portal.</p>
      <div className="card mt-6 grid gap-3 p-5">
        {message ? <p role="status" className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">{message}</p> : null}
        {step === 'phone' ? <>
          <label className="label-text">Registered mobile<input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+91…" className="input-field mt-1" /></label>
          <button onClick={requestOtp} disabled={phone.length < 10} className="btn-primary justify-center disabled:opacity-50"><LogIn className="h-4 w-4" /> Send OTP</button>
        </> : <>
          <label className="label-text">One-time code<input value={otp} onChange={(event) => setOtp(event.target.value)} placeholder="Enter one-time code" className="input-field mt-1" /></label>
          <button onClick={verify} className="btn-primary justify-center">Verify &amp; open driver portal</button>
          <button onClick={() => { setStep('phone'); setOtp(''); }} className="text-sm text-brand-700 underline">Back</button>
        </>}
      </div>
    </div>
  );

  return (
    <div className="container-page py-10">
      <span className="eyebrow"><Car className="h-3.5 w-3.5" /> Driver portal</span>
      <h1 className="mt-3 font-display text-3xl">Your assigned rides</h1>
      {message ? <p role="status" className="mt-3 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">{message}</p> : null}

      <section className="card mt-6 p-5">
        <h2 className="font-display text-2xl">Publish and manage a ride</h2>
        <p className="mt-1 text-sm text-[#5A6A66]">Published rides are visible to customers. Confirmed customer bookings lock listing edits; withdrawing a ride never cancels customer reservations.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="label-text">From city<input value={rideForm.fromCity} onChange={(event) => setRideForm({ ...rideForm, fromCity: event.target.value })} className="input-field mt-1" maxLength={80} /></label>
          <label className="label-text">To city<input value={rideForm.toCity} onChange={(event) => setRideForm({ ...rideForm, toCity: event.target.value })} className="input-field mt-1" maxLength={80} /></label>
          <label className="label-text">Departure time<input type="datetime-local" value={rideForm.departureAt} onChange={(event) => setRideForm({ ...rideForm, departureAt: event.target.value })} className="input-field mt-1" /></label>
          <label className="label-text">Vehicle category<input value={rideForm.vehicleCategory} onChange={(event) => setRideForm({ ...rideForm, vehicleCategory: event.target.value })} className="input-field mt-1" maxLength={50} /></label>
          <label className="label-text">Seats (1–8)<input type="number" min={1} max={8} value={rideForm.seatsTotal} onChange={(event) => setRideForm({ ...rideForm, seatsTotal: event.target.value })} className="input-field mt-1" /></label>
          <label className="label-text">Price per seat (₹)<input type="number" min={1} step="0.01" value={rideForm.pricePerSeat} onChange={(event) => setRideForm({ ...rideForm, pricePerSeat: event.target.value })} className="input-field mt-1" /></label>
        </div>
        <div className="mt-4 flex gap-3">
          <button onClick={() => void saveRide()} className="btn-primary">{editingRideId ? 'Save changes' : 'Publish ride'}</button>
          {editingRideId ? <button onClick={() => { setEditingRideId(''); setRideForm({ fromCity: '', toCity: '', departureAt: '', vehicleCategory: 'SEDAN', seatsTotal: '4', pricePerSeat: '' }); }} className="btn-secondary">Stop editing</button> : null}
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {rides.map((ride) => (
            <article key={ride.id} className="rounded-xl border border-[#ECEAE5] p-4">
              <p className="font-semibold">{ride.fromCity} → {ride.toCity}</p>
              <p className="mt-1 text-sm text-[#5A6A66]">{new Date(ride.departureAt).toLocaleString()} · {ride.seatsAvailable}/{ride.seatsTotal} seats · ₹{(ride.pricePerSeatPaise / 100).toFixed(2)} per seat</p>
              <p className="mt-1 text-xs text-[#7A8783]">{ride.isPublished ? 'Published' : 'Withdrawn'} · {ride._count?.bookings || 0} active customer booking(s)</p>
              {ride.isPublished ? <div className="mt-3 flex gap-2">
                <button disabled={(ride._count?.bookings || 0) > 0} onClick={() => editRide(ride)} className="btn-secondary disabled:opacity-50">Edit</button>
                <button onClick={() => void withdrawRide(ride.id)} className="btn-secondary">Withdraw</button>
              </div> : null}
            </article>
          ))}
        </div>
        {!rides.length ? <p className="mt-4 text-sm text-[#7A8783]">No ride listings yet.</p> : null}
      </section>

      <h2 className="mt-8 font-display text-2xl">Assigned cab bookings</h2>
      {trips.length ? <div className="mt-5 grid gap-4 md:grid-cols-2">
        {trips.map((trip: any) => (
          <article key={trip.id} className="card p-5">
            <p className="flex items-center gap-2 font-semibold"><MapPin className="h-4 w-4 text-brand-600" /> {trip.pickupAddress || 'Pickup'} → {trip.dropAddress || 'Drop-off'}</p>
            <p className="mt-1 text-sm text-[#7A8783]">{new Date(trip.pickupAt).toLocaleString()} • {trip.guestName || 'Customer'} • {trip.bookingNumber}</p>
            {trip.guestPhone ? <a href={`tel:${trip.guestPhone}`} className="mt-1 inline-block text-sm text-brand-700 underline">Call customer</a> : null}
            <p className="mt-1 text-xs font-bold text-brand-700">{trip.status.replaceAll('_', ' ')}</p>
            {!trip.driverAccepted && trip.status === 'DRIVER_ASSIGNED' ? <button onClick={() => void acknowledgeTrip(trip.id)} className="btn-primary mt-3">Acknowledge assignment</button> : null}
            {['DRIVER_ASSIGNED', 'DRIVER_EN_ROUTE', 'DRIVER_ARRIVED'].includes(trip.status) ? <div className="mt-3 flex gap-2"><input value={tripOtp} onChange={(event) => setTripOtp(event.target.value)} placeholder="Customer START OTP" className="input-field" /><button onClick={() => void startTrip(trip.id)} className="btn-primary shrink-0">Start trip</button></div> : null}
          </article>
        ))}
      </div> : <div className="card mt-5 p-6 text-sm text-[#5A6A66]">No bookings are currently assigned to your verified driver profile. New assignments will appear here.</div>}
      <p className="mt-5 text-xs text-[#7A8783]">Ride data is loaded from the authenticated API and scoped to your driver profile.</p>
    </div>
  );
}
