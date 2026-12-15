import { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
/**
 * GiriCab customer app (Phase 6).
 * API-first: every screen calls the same /v1 API as the website.
 * Set EXPO_PUBLIC_API_URL to point at staging/production
 * (default: the production Render API). Booking creation is public;
 * OTP login (same account as web) lands with MSG91 at commercial launch.
 * Store release still needs: EAS credentials, Play/App Store accounts,
 * FCM/APNs keys, background-location review, and a device QA pass.
 */
const API = process.env.EXPO_PUBLIC_API_URL || 'https://himtravels.onrender.com/v1';

type Tab = 'book' | 'trips' | 'deals' | 'refer';

async function call(path: string, body?: any): Promise<any> {
  const r = await fetch(`${API}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.message || `Request failed (${r.status})`);
  return j;
}

const inr = (paise: number) => `₹${Math.round((paise || 0) / 100).toLocaleString('en-IN')}`;
const humanRoute = (id: string) =>
  String(id || '')
    .replace(/^r-/, '')
    .split('-')
    .map((w) => (w === 'chd' ? 'Chandigarh' : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' → ');

export default function App() {
  const [tab, setTab] = useState<Tab>('book');

  // Book tab state
  const [routes, setRoutes] = useState<any[]>([]);
  const [routeId, setRouteId] = useState<string>('');
  const [quotes, setQuotes] = useState<any[]>([]);
  const [pickedQuote, setPickedQuote] = useState<any>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pickup, setPickup] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [myBookings, setMyBookings] = useState<any[]>([]);

  // Trips tab state
  const [lookupId, setLookupId] = useState('');
  const [tripInfo, setTripInfo] = useState<any>(null);

  // Deals tab state
  const [legs, setLegs] = useState<any[]>([]);

  // Refer tab state
  const [refCode, setRefCode] = useState('');
  const [refStats, setRefStats] = useState<any>(null);
  const [joinPhone, setJoinPhone] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [refMsg, setRefMsg] = useState('');

  const loadRoutes = useCallback(async () => {
    try {
      const r = await call('/pricing/routes');
      const list = r?.data || [];
      setRoutes(list);
      if (list[0]?.id && !routeId) setRouteId(list[0].id);
    } catch (e: any) {
      setErr(e.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadRoutes();
  }, [loadRoutes]);

  const loadQuotes = async (rid: string) => {
    setBusy(true);
    setErr('');
    setPickedQuote(null);
    try {
      const pickupAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      const r = await call('/pricing/quote/all', { bookingType: 'ONE_WAY', routeId: rid, vehicleCategorySlug: 'SEDAN', pickupAt });
      setQuotes(r?.data || []);
    } catch (e: any) {
      setErr(e.message);
      setQuotes([]);
    } finally {
      setBusy(false);
    }
  };

  const totalOf = (q: any) => {
    const s = q?.snapshot || {};
    if (typeof s.totalPaise === 'number') return s.totalPaise;
    const lines: any[] = s.lines || [];
    return lines.reduce((sum: number, l: any) => sum + (l.amountPaise || 0), 0);
  };

  const createBooking = async () => {
    if (!pickedQuote) return;
    setBusy(true);
    setErr('');
    try {
      const pickupAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      const r = await call('/bookings', {
        quoteRequest: {
          bookingType: 'ONE_WAY',
          routeId,
          vehicleCategorySlug: pickedQuote.vehicleCategorySlug,
          pickupAt,
        },
        customer: { name: name.trim() || 'GiriCab traveller', phone: phone.trim() },
        pickupAddress: pickup.trim() || 'Pickup point',
        paymentCollectionType: 'CASH',
      });
      const b = r?.data || r;
      setMyBookings((prev) => [{ ...b, __totalPaise: totalOf(pickedQuote), __cat: pickedQuote.vehicleCategorySlug }, ...prev]);
      setPickedQuote(null);
      setTab('trips');
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const loadLegs = async () => {
    setBusy(true);
    try {
      const r = await call('/empty-legs');
      setLegs(r?.data || []);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const lookupTrip = async () => {
    setBusy(true);
    setErr('');
    setTripInfo(null);
    try {
      const id = lookupId.trim();
      if (!id) return;
      const [booking, trip] = await Promise.all([
        call(`/bookings/${encodeURIComponent(id)}`).catch(() => null),
        call(`/trips/${encodeURIComponent(id)}`).catch(() => null),
      ]);
      setTripInfo({ booking: booking?.data || booking, trip: trip?.data || trip });
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const getMyCode = async () => {
    setRefMsg('');
    try {
      const r = await call('/referrals/code', { phone: phone.trim() });
      const d = r?.data;
      if (d?.code) setRefCode(d.code);
      const s = await call(`/referrals/${encodeURIComponent(phone.trim())}`);
      setRefStats(s?.data || null);
    } catch (e: any) {
      setRefMsg(e.message);
    }
  };

  const applyJoinCode = async () => {
    setRefMsg('');
    try {
      await call('/referrals/apply', { phone: joinPhone.trim(), code: joinCode.trim() });
      setRefMsg('Code applied — ₹250 wallet credit lands when your first trip completes.');
    } catch (e: any) {
      setRefMsg(e.message);
    }
  };

  return (
    <View style={s.root}>
      <StatusBar style="auto" />
      <View style={s.topbar}>
        <Text style={s.logo}>GiriCab</Text>
        <Text style={s.tagline}>Hill rides, done right</Text>
      </View>

      <View style={s.tabs}>
        {(['book', 'trips', 'deals', 'refer'] as Tab[]).map((t) => (
          <TouchableOpacity key={t} style={[s.tab, tab === t && s.tabOn]} onPress={() => { setTab(t); if (t === 'deals' && legs.length === 0) void loadLegs(); }}>
            <Text style={[s.tabText, tab === t && s.tabTextOn]}>{t === 'book' ? 'Book' : t === 'trips' ? 'My trips' : t === 'deals' ? 'Deals' : 'Refer & earn'}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {err ? <Text style={s.err}>{err}</Text> : null}
      {busy ? <ActivityIndicator style={s.spinner} color="#0E7C66" /> : null}

      <ScrollView contentContainerStyle={s.body}>
        {tab === 'book' ? (
          <View style={s.col}>
            <Text style={s.h2}>Where to?</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chips}>
              {routes.map((r: any) => (
                <TouchableOpacity
                  key={r.id}
                  style={[s.chip, routeId === r.id && s.chipOn]}
                  onPress={() => { setRouteId(r.id); void loadQuotes(r.id); }}
                >
                  <Text style={[s.chipText, routeId === r.id && s.chipTextOn]}>{humanRoute(r.id)}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {quotes.length === 0 ? <Text style={s.muted}>Pick a route to see live fares.</Text> : null}
            {quotes.map((q: any) => {
              const on = pickedQuote?.vehicleCategorySlug === q.vehicleCategorySlug;
              return (
                <TouchableOpacity key={q.vehicleCategorySlug} style={[s.card, on && s.cardOn]} onPress={() => setPickedQuote(q)}>
                  <View style={s.rowBetween}>
                    <Text style={s.cardTitle}>{String(q.vehicleCategorySlug).replace(/_/g, ' ')}</Text>
                    <Text style={s.price}>{inr(totalOf(q))}</Text>
                  </View>
                  <Text style={s.muted}>All-inclusive · tolls & tax included</Text>
                </TouchableOpacity>
              );
            })}
            {pickedQuote ? (
              <View style={s.col}>
                <TextInput style={s.input} placeholder="Your name" value={name} onChangeText={setName} />
                <TextInput style={s.input} placeholder="+91 mobile number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
                <TextInput style={s.input} placeholder="Pickup address" value={pickup} onChangeText={setPickup} />
                <TouchableOpacity style={[s.btn, busy && s.btnDisabled]} disabled={busy || phone.trim().length < 10} onPress={() => void createBooking()}>
                  <Text style={s.btnText}>Book {String(pickedQuote.vehicleCategorySlug).replace(/_/g, ' ')} · {inr(totalOf(pickedQuote))}</Text>
                </TouchableOpacity>
                <Text style={s.muted}>Cash to driver or pay online in the website flow. Free reschedule on road closures.</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {tab === 'trips' ? (
          <View style={s.col}>
            <Text style={s.h2}>My trips</Text>
            {myBookings.length === 0 ? <Text style={s.muted}>Bookings you create in this app appear here.</Text> : null}
            {myBookings.map((b: any) => (
              <View key={b.id} style={s.card}>
                <View style={s.rowBetween}>
                  <Text style={s.cardTitle}>{b.__cat}</Text>
                  <Text style={s.price}>{inr(b.__totalPaise || 0)}</Text>
                </View>
                <Text style={s.muted}>{b.reference || b.id} · {b.status || 'CONFIRMED'}</Text>
              </View>
            ))}
            <Text style={s.h2}>Track a booking</Text>
            <TextInput style={s.input} placeholder="Booking ID or reference" value={lookupId} onChangeText={setLookupId} autoCapitalize="none" />
            <TouchableOpacity style={s.btn} disabled={busy || !lookupId.trim()} onPress={() => void lookupTrip()}>
              <Text style={s.btnText}>Look up</Text>
            </TouchableOpacity>
            {tripInfo ? (
              <View style={s.card}>
                <Text style={s.cardTitle}>{tripInfo.booking?.status || 'Trip'}</Text>
                <Text style={s.muted}>{JSON.stringify(tripInfo.trip || tripInfo.booking).slice(0, 300)}</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {tab === 'deals' ? (
          <View style={s.col}>
            <Text style={s.h2}>Empty-leg deals</Text>
            <Text style={s.muted}>Drivers returning empty sell the return leg at a discount. Tap Book to grab one as your car.</Text>
            {legs.length === 0 ? <Text style={s.muted}>No deals right now — check back before your trip.</Text> : null}
            {legs.map((l: any) => (
              <View key={l.id} style={s.card}>
                <View style={s.rowBetween}>
                  <Text style={s.cardTitle}>{l.fromCity} → {l.toCity}</Text>
                  <Text style={s.price}>{inr(l.dealPaise ?? l.normalPaise ?? 0)}</Text>
                </View>
                <Text style={s.muted}>{l.departsAt ? String(l.departsAt).slice(0, 16).replace('T', ' ') : ''}{l.normalPaise ? ` · was ${inr(l.normalPaise)}` : ''}</Text>
              </View>
            ))}
            <TouchableOpacity style={s.btnGhost} onPress={() => void loadLegs()}>
              <Text style={s.btnGhostText}>Refresh deals</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {tab === 'refer' ? (
          <View style={s.col}>
            <Text style={s.h2}>Refer & earn ₹250</Text>
            <Text style={s.muted}>Share your code — when a friend completes their first trip, you both get ₹250 wallet credit.</Text>
            <TextInput style={s.input} placeholder="Your +91 number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <TouchableOpacity style={s.btn} disabled={busy || phone.trim().length < 10} onPress={() => void getMyCode()}>
              <Text style={s.btnText}>Get my code</Text>
            </TouchableOpacity>
            {refCode ? <Text style={s.bigCode}>{refCode}</Text> : null}
            {refStats ? (
              <Text style={s.muted}>
                Friends joined: {refStats.invitedCount} · Rewards paid: {refStats.settledCount} · Earned: {inr(refStats.earnedPaise || 0)}
              </Text>
            ) : null}
            <Text style={s.h2}>Joining with a code?</Text>
            <TextInput style={s.input} placeholder="Your number" value={joinPhone} onChangeText={setJoinPhone} keyboardType="phone-pad" />
            <TextInput style={s.input} placeholder="Friend's code (GC…)" value={joinCode} onChangeText={(v) => setJoinCode(v.toUpperCase())} autoCapitalize="characters" />
            <TouchableOpacity style={s.btnGhost} disabled={busy || joinPhone.trim().length < 10 || joinCode.trim().length < 4} onPress={() => void applyJoinCode()}>
              <Text style={s.btnGhostText}>Apply code</Text>
            </TouchableOpacity>
            {refMsg ? <Text style={s.muted}>{refMsg}</Text> : null}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FCFAF7' },
  topbar: { paddingTop: 52, paddingHorizontal: 20, paddingBottom: 10 },
  logo: { fontSize: 30, fontWeight: '700', color: '#0B3D2E' },
  tagline: { fontSize: 12, letterSpacing: 2, color: '#6B7C76', textTransform: 'uppercase' },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 10 },
  tab: { borderWidth: 1, borderColor: '#D8D3C9', borderRadius: 999, paddingVertical: 7, paddingHorizontal: 13, backgroundColor: '#fff' },
  tabOn: { backgroundColor: '#0E7C66', borderColor: '#0E7C66' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#4D5F59' },
  tabTextOn: { color: '#fff' },
  body: { padding: 16, paddingBottom: 40 },
  col: { gap: 12 },
  h2: { fontSize: 20, fontWeight: '700', color: '#123B2F', marginTop: 4 },
  chips: { flexGrow: 0 },
  chip: { borderWidth: 1, borderColor: '#D8D3C9', borderRadius: 999, paddingVertical: 8, paddingHorizontal: 13, backgroundColor: '#fff', marginRight: 8 },
  chipOn: { backgroundColor: '#0E7C66', borderColor: '#0E7C66' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#4D5F59' },
  chipTextOn: { color: '#fff' },
  card: { borderWidth: 1, borderColor: '#ECEAE5', borderRadius: 14, backgroundColor: '#fff', padding: 14, gap: 4 },
  cardOn: { borderColor: '#0E7C66', backgroundColor: '#EFF7F3' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#123B2F' },
  price: { fontSize: 16, fontWeight: '700', color: '#0E7C66' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  muted: { fontSize: 13, color: '#6B7C76', lineHeight: 18 },
  input: { borderWidth: 1, borderColor: '#D8D3C9', borderRadius: 12, backgroundColor: '#fff', padding: 13, fontSize: 15 },
  btn: { backgroundColor: '#0E7C66', borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  btnGhost: { borderWidth: 1, borderColor: '#0E7C66', borderRadius: 12, paddingVertical: 12, alignItems: 'center', backgroundColor: '#fff' },
  btnGhostText: { color: '#0E7C66', fontWeight: '700', fontSize: 15 },
  err: { marginHorizontal: 16, marginBottom: 6, color: '#B91C1C', fontSize: 13 },
  spinner: { marginBottom: 6 },
  bigCode: { fontSize: 28, fontWeight: '800', letterSpacing: 3, color: '#0B3D2E', textAlign: 'center', paddingVertical: 6 },
});
