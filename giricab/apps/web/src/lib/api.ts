/**
 * Web -> API client.
 * Uses relative /v1 by default (proxied by Next.js rewrites to the API).
 * Set NEXT_PUBLIC_API_URL to an absolute URL to override.
 * Set NEXT_PUBLIC_API_DISABLED=true to force local demo mode.
 */
function resolveApiBase(): string {
  if (process.env.NEXT_PUBLIC_API_DISABLED === 'true') return '';
  const env = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
  if (env) return env;
  // Default to relative /v1 (works via Next.js rewrite proxy in dev/preview)
  return '/v1';
}

export const API_BASE = resolveApiBase();

export function isApiEnabled() {
  if (process.env.NEXT_PUBLIC_API_DISABLED === 'true') return false;
  // In browser, allow relative /v1 (proxied). On Vercel without backend,
  // the call will fail and the booking page will fall back to local demo.
  return true;
}

function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('giricab_admin_session');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.accessToken || null;
  } catch {
    return null;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAdminToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    },
    cache: 'no-store',
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const msg = data?.error?.message || data?.message || `Request failed (${res.status})`;
    throw new Error(Array.isArray(msg) ? msg.join(', ') : msg);
  }
  return data as T;
}

export const api = {
  quoteAll: (body: any) => request<any>('/pricing/quote/all', { method: 'POST', body: JSON.stringify(body) }),
  createBooking: (body: any) => request<any>('/bookings', { method: 'POST', body: JSON.stringify(body) }),
  createPaymentOrder: (bookingId: string) => request<any>(`/bookings/${bookingId}/create-payment`, { method: 'POST' }),
  confirmPayment: (bookingId: string, body: any) => request<any>(`/bookings/${bookingId}/confirm-payment`, { method: 'POST', body: JSON.stringify(body) }),
  confirmCash: (bookingId: string) => request<any>(`/bookings/${bookingId}/confirm-cash`, { method: 'POST' }),
  getBooking: (bookingId: string) => request<any>(`/bookings/${bookingId}`),
  listBookings: () => request<any>('/bookings'),
  listDrivers: () => request<any>('/bookings/drivers'),
  assignDriver: (bookingId: string, body: any) => request<any>(`/bookings/${bookingId}/assign-driver`, { method: 'POST', body: JSON.stringify(body) }),
  getInvoice: (bookingId: string) => request<any>(`/bookings/${bookingId}/invoice`),
  requestOtp: (body: any) => request<any>('/auth/otp/request', { method: 'POST', body: JSON.stringify(body) }),
  verifyOtp: (body: any) => request<any>('/auth/otp/verify', { method: 'POST', body: JSON.stringify(body) }),
};
