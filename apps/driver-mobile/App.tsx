import { useState } from 'react';
import { View, Text, TextInput, Button, ScrollView, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
/**
 * GiriCab driver app (Phase 6 scaffold, sibling of the driver PWA at /driver).
 * Same /v1 API: OTP login, POST /trips/:id/ping (background location in prod),
 * POST /trips/:id/verify-otp, earnings via wallet/payouts endpoints.
 * Store release needs EAS credentials + background-location permission review.
 */
const API = process.env.EXPO_PUBLIC_API_URL || 'https://giricab.in/v1';
export default function App() {
  const [bookingId, setBookingId] = useState(''); const [otp, setOtp] = useState(''); const [out, setOut] = useState('Driver OTP login via /auth/otp/* (same as PWA).');
  const ping = async () => { const r = await fetch(`${API}/trips/${bookingId}/ping`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lat: 30.7333, lng: 76.7794 }) }); setOut(JSON.stringify(await r.json()).slice(0, 300)); };
  return (
    <ScrollView contentContainerStyle={s.c}><StatusBar style="auto" />
      <Text style={s.h}>GiriCab Driver</Text>
      <TextInput style={s.i} placeholder="Booking ID" value={bookingId} onChangeText={setBookingId} />
      <Button title="Send live location ping" onPress={ping} />
      <TextInput style={s.i} placeholder="Trip OTP (from customer)" value={otp} onChangeText={setOtp} keyboardType="number-pad" />
      <Button title="Verify start OTP" onPress={async () => { const r = await fetch(`${API}/trips/${bookingId}/verify-otp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'START', otp }) }); setOut(JSON.stringify(await r.json()).slice(0, 300)); }} />
      <Text style={s.out}>{out}</Text>
    </ScrollView>
  );
}
const s = StyleSheet.create({ c: { padding: 24, gap: 12 }, h: { fontSize: 28, fontWeight: '700' }, i: { borderWidth: 1, borderColor: '#ccc', borderRadius: 10, padding: 12 }, out: { fontSize: 13 } });
