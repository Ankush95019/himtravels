import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
/**
 * GiriCab driver app (Phase 6) — sibling of the driver PWA at /driver.
 * Same /v1 API: return-trip suggestions + one-tap claim, KYC document
 * checklist + submit, live trip ping, start/end OTP verification.
 * Set EXPO_PUBLIC_API_URL for staging/production.
 * Store release still needs: EAS credentials, Play/App Store accounts,
 * FCM/APNs, and the background-location permission review (Play asks
 * for a demo video justifying always-on location).
 */
const API = process.env.EXPO_PUBLIC_API_URL || 'https://himtravels.onrender.com/v1';

type Tab = 'home' | 'trip' | 'kyc';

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

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  // Return trips
  const [currentCity, setCurrentCity] = useState('Manali');
  const [homeCity, setHomeCity] = useState('Chandigarh');
  const [legs, setLegs] = useState<any[]>([]);

  // Trip tools
  const [bookingId, setBookingId] = useState('');
  const [otp, setOtp] = useState('');
  const [lat, setLat] = useState('30.7333');
  const [lng, setLng] = useState('76.7794');
  const [tripOut, setTripOut] = useState('');

  // KYC
  const [driverId, setDriverId] = useState('drv_001');
  const [kyc, setKyc] = useState<any>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr('');
    try {
      await fn();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const loadReturnTrips = () =>
    run(async () => {
      const q = `?currentCity=${encodeURIComponent(currentCity)}&homeCity=${encodeURIComponent(homeCity)}`;
      const r = await call(`/driver/return-trips${q}`);
      setLegs(r?.data || []);
      if (!r?.data?.length) setMsg('No return legs match right now — try a nearby city.');
      else setMsg('');
    });

  const claim = (leg: any) =>
    run(async () => {
      await call(`/driver/return-trips/${encodeURIComponent(leg.id)}/claim`, { driverId: driverId.trim() || 'drv_001' });
      setMsg(`Claimed ${leg.fromCity} → ${leg.toCity}. Ops will confirm your assignment.`);
      await loadReturnTrips();
    });

  const ping = () =>
    run(async () => {
      const r = await call(`/trips/${encodeURIComponent(bookingId.trim())}/ping`, {
        lat: Number(lat) || 30.7333,
        lng: Number(lng) || 76.7794,
      });
      setTripOut(JSON.stringify(r?.data || r).slice(0, 300));
    });

  const loadTrip = () =>
    run(async () => {
      const r = await call(`/trips/${encodeURIComponent(bookingId.trim())}`);
      setTripOut(JSON.stringify(r?.data || r).slice(0, 400));
    });

  const verifyOtp = (kind: 'START' | 'END') =>
    run(async () => {
      const r = await call(`/trips/${encodeURIComponent(bookingId.trim())}/verify-otp`, { kind, otp: otp.trim() });
      setTripOut(JSON.stringify(r?.data || r).slice(0, 300));
    });

  const loadKyc = () =>
    run(async () => {
      const r = await call(`/driver/kyc/${encodeURIComponent(driverId.trim())}`);
      setKyc(r?.data || r);
    });

  const submitDoc = (docType: string) =>
    run(async () => {
      await call(`/driver/kyc/${encodeURIComponent(driverId.trim())}/documents`, { docType });
      setMsg(`${docType} submitted — waiting for ops verification.`);
      await loadKyc();
    });

  return (
    <View style={s.root}>
      <StatusBar style="auto" />
      <View style={s.topbar}>
        <Text style={s.logo}>GiriCab Driver</Text>
        <Text style={s.tagline}>Earn on every leg home</Text>
      </View>

      <View style={s.tabs}>
        {(['home', 'trip', 'kyc'] as Tab[]).map((t) => (
          <TouchableOpacity key={t} style={[s.tab, tab === t && s.tabOn]} onPress={() => setTab(t)}>
            <Text style={[s.tabText, tab === t && s.tabTextOn]}>{t === 'home' ? 'Return trips' : t === 'trip' ? 'Live trip' : 'My documents'}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {err ? <Text style={s.err}>{err}</Text> : null}
      {msg ? <Text style={s.msg}>{msg}</Text> : null}
      {busy ? <ActivityIndicator style={s.spinner} color="#0E7C66" /> : null}

      <ScrollView contentContainerStyle={s.body}>
        {tab === 'home' ? (
          <View style={s.col}>
            <Text style={s.h2}>Where are you, where's home?</Text>
            <TextInput style={s.input} placeholder="Current city" value={currentCity} onChangeText={setCurrentCity} autoCapitalize="words" />
            <TextInput style={s.input} placeholder="Home city" value={homeCity} onChangeText={setHomeCity} autoCapitalize="words" />
            <TouchableOpacity style={s.btn} disabled={busy || !currentCity.trim()} onPress={() => void loadReturnTrips()}>
              <Text style={s.btnText}>Find return trips</Text>
            </TouchableOpacity>
            {legs.map((l: any) => (
              <View key={l.id} style={s.card}>
                <View style={s.rowBetween}>
                  <Text style={s.cardTitle}>{l.fromCity} → {l.toCity}</Text>
                  <Text style={s.price}>{inr(l.dealPaise ?? l.normalPaise ?? 0)}</Text>
                </View>
                <Text style={s.muted}>
                  {l.matchType ? `${String(l.matchType).replace(/_/g, ' ')} · ` : ''}
                  {l.departsAt ? String(l.departsAt).slice(0, 16).replace('T', ' ') : ''}
                  {l.normalPaise ? ` · full fare ${inr(l.normalPaise)}` : ''}
                </Text>
                <TouchableOpacity style={s.btn} disabled={busy} onPress={() => void claim(l)}>
                  <Text style={s.btnText}>Claim this return</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        ) : null}

        {tab === 'trip' ? (
          <View style={s.col}>
            <Text style={s.h2}>Live trip tools</Text>
            <TextInput style={s.input} placeholder="Booking ID" value={bookingId} onChangeText={setBookingId} autoCapitalize="none" />
            <TouchableOpacity style={s.btnGhost} disabled={busy || !bookingId.trim()} onPress={() => void loadTrip()}>
              <Text style={s.btnGhostText}>Load trip</Text>
            </TouchableOpacity>
            <View style={s.row}>
              <TextInput style={[s.input, s.flex1]} placeholder="Latitude" value={lat} onChangeText={setLat} keyboardType="decimal-pad" />
              <TextInput style={[s.input, s.flex1]} placeholder="Longitude" value={lng} onChangeText={setLng} keyboardType="decimal-pad" />
            </View>
            <TouchableOpacity style={s.btn} disabled={busy || !bookingId.trim()} onPress={() => void ping()}>
              <Text style={s.btnText}>Send location ping</Text>
            </TouchableOpacity>
            <TextInput style={s.input} placeholder="Trip OTP (from customer)" value={otp} onChangeText={setOtp} keyboardType="number-pad" />
            <View style={s.row}>
              <TouchableOpacity style={[s.btnGhost, s.flex1]} disabled={busy || !bookingId.trim() || !otp.trim()} onPress={() => void verifyOtp('START')}>
                <Text style={s.btnGhostText}>Verify start OTP</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.btnGhost, s.flex1]} disabled={busy || !bookingId.trim() || !otp.trim()} onPress={() => void verifyOtp('END')}>
                <Text style={s.btnGhostText}>Verify end OTP</Text>
              </TouchableOpacity>
            </View>
            {tripOut ? <Text style={s.out}>{tripOut}</Text> : null}
          </View>
        ) : null}

        {tab === 'kyc' ? (
          <View style={s.col}>
            <Text style={s.h2}>My documents (KYC)</Text>
            <Text style={s.muted}>All six documents verified = you can go live. Ops sees submissions instantly.</Text>
            <TextInput style={s.input} placeholder="Driver ID (e.g. drv_001)" value={driverId} onChangeText={setDriverId} autoCapitalize="none" />
            <TouchableOpacity style={s.btn} disabled={busy || !driverId.trim()} onPress={() => void loadKyc()}>
              <Text style={s.btnText}>Load my checklist</Text>
            </TouchableOpacity>
            {kyc ? (
              <View style={s.col}>
                <Text style={s.cardTitle}>
                  {kyc.completionPct}% complete {kyc.canGoLive ? '· ready to go live' : ''}
                </Text>
                {(kyc.expiringSoon || []).length > 0 ? (
                  <Text style={s.warn}>Expiring soon: {(kyc.expiringSoon as any[]).map((d: any) => (typeof d === 'string' ? d : d.docType)).join(', ')}</Text>
                ) : null}
                {(kyc.documents || kyc.checklist || []).map((d: any) => (
                  <View key={d.docType} style={s.card}>
                    <View style={s.rowBetween}>
                      <Text style={s.cardTitle}>{String(d.docType).replace(/_/g, ' ')}</Text>
                      <Text style={[s.badge, d.status === 'VERIFIED' ? s.badgeOk : d.status === 'REJECTED' ? s.badgeBad : s.badgeWait]}>{d.status || 'MISSING'}</Text>
                    </View>
                    {d.note ? <Text style={s.muted}>{d.note}</Text> : null}
                    {d.status !== 'VERIFIED' ? (
                      <TouchableOpacity style={s.btnGhost} disabled={busy} onPress={() => void submitDoc(d.docType)}>
                        <Text style={s.btnGhostText}>{d.status === 'PENDING' ? 'Re-submit' : 'Submit for verification'}</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FCFAF7' },
  topbar: { paddingTop: 52, paddingHorizontal: 20, paddingBottom: 10 },
  logo: { fontSize: 28, fontWeight: '700', color: '#0B3D2E' },
  tagline: { fontSize: 12, letterSpacing: 2, color: '#6B7C76', textTransform: 'uppercase' },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 10 },
  tab: { borderWidth: 1, borderColor: '#D8D3C9', borderRadius: 999, paddingVertical: 7, paddingHorizontal: 13, backgroundColor: '#fff' },
  tabOn: { backgroundColor: '#0E7C66', borderColor: '#0E7C66' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#4D5F59' },
  tabTextOn: { color: '#fff' },
  body: { padding: 16, paddingBottom: 40 },
  col: { gap: 12 },
  row: { flexDirection: 'row', gap: 10 },
  flex1: { flex: 1 },
  h2: { fontSize: 20, fontWeight: '700', color: '#123B2F', marginTop: 4 },
  card: { borderWidth: 1, borderColor: '#ECEAE5', borderRadius: 14, backgroundColor: '#fff', padding: 14, gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#123B2F' },
  price: { fontSize: 16, fontWeight: '700', color: '#0E7C66' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  muted: { fontSize: 13, color: '#6B7C76', lineHeight: 18 },
  warn: { fontSize: 13, color: '#B45309', backgroundColor: '#FEF3C7', borderRadius: 10, padding: 10 },
  input: { borderWidth: 1, borderColor: '#D8D3C9', borderRadius: 12, backgroundColor: '#fff', padding: 13, fontSize: 15 },
  btn: { backgroundColor: '#0E7C66', borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  btnGhost: { borderWidth: 1, borderColor: '#0E7C66', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 10, alignItems: 'center', backgroundColor: '#fff' },
  btnGhostText: { color: '#0E7C66', fontWeight: '700', fontSize: 14 },
  badge: { fontSize: 11, fontWeight: '800', borderRadius: 999, paddingVertical: 3, paddingHorizontal: 9, overflow: 'hidden' },
  badgeOk: { backgroundColor: '#0E7C66', color: '#fff' },
  badgeBad: { backgroundColor: '#FEE2E2', color: '#B91C1C' },
  badgeWait: { backgroundColor: '#FEF3C7', color: '#92400E' },
  err: { marginHorizontal: 16, marginBottom: 6, color: '#B91C1C', fontSize: 13 },
  msg: { marginHorizontal: 16, marginBottom: 6, color: '#166534', fontSize: 13 },
  spinner: { marginBottom: 6 },
  out: { fontSize: 12, color: '#4D5F59', backgroundColor: '#fff', borderWidth: 1, borderColor: '#ECEAE5', borderRadius: 10, padding: 10 },
});
