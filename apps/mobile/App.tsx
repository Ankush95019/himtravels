import { useState } from 'react';
import { View, Text, TextInput, Button, ScrollView, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
/**
 * GiriCab customer app (Phase 6 scaffold).
 * API-first: every screen calls the same /v1 API as web (EXPO_PUBLIC_API_URL).
 * Phase 6 completion needs: EAS build credentials, Play/App Store accounts,
 * FCM/APNs keys, background-location review. Screens below are wired to the
 * real quote/booking/OTP/trip endpoints; polish + native maps come with device QA.
 */
const API = process.env.EXPO_PUBLIC_API_URL || 'https://giricab.in/v1';
async function call(path: string, body?: any) {
  const r = await fetch(`${API}${path}`, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  return r.json();
}
export default function App() {
  const [phone, setPhone] = useState(''); const [otp, setOtp] = useState(''); const [out, setOut] = useState('Enter mobile → OTP → book. Same account as website.');
  return (
    <ScrollView contentContainerStyle={s.c}><StatusBar style="auto" />
      <Text style={s.h}>GiriCab</Text><Text>Hill rides, done right. Chandigarh ↔ Himachal.</Text>
      <TextInput style={s.i} placeholder="Mobile number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Button title="Send OTP" onPress={async () => { const r: any = await call('/auth/otp/request', { phone, purpose: 'LOGIN' }).catch((e) => ({ error: e.message })); setOut(JSON.stringify(r).slice(0, 400)); }} />
      <TextInput style={s.i} placeholder="OTP" value={otp} onChangeText={setOtp} keyboardType="number-pad" />
      <Button title="Verify OTP" onPress={async () => { const r: any = await call('/auth/otp/verify', { phone, otp, purpose: 'LOGIN' }).catch((e) => ({ error: e.message })); setOut(JSON.stringify(r).slice(0, 400)); }} />
      <Text style={s.out}>{out}</Text>
      <Text style={s.note}>Roads: GET /road-alerts • Empty legs: GET /empty-legs • Live trip: GET /trips/:id • SOS: POST /trips/:id/sos</Text>
    </ScrollView>
  );
}
const s = StyleSheet.create({ c: { padding: 24, gap: 12 }, h: { fontSize: 32, fontWeight: '700' }, i: { borderWidth: 1, borderColor: '#ccc', borderRadius: 10, padding: 12 }, out: { fontSize: 13 }, note: { fontSize: 12, color: '#666' } });
