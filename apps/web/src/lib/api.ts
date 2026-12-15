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
    const driverRaw = localStorage.getItem('giricab_driver_session');
    const driver = driverRaw ? JSON.parse(driverRaw) : null;
    if (driver?.accessToken) return driver.accessToken;
    const raw = localStorage.getItem('giricab_admin_session');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.accessToken || null;
  } catch {
    return null;
  }
}

function getCustomerToken(): string | null {
  try {
    const raw = window.localStorage.getItem('giricab_customer');
    return raw ? JSON.parse(raw)?.token || null : null;
  } catch {
    return null;
  }
}

const REQUEST_TIMEOUT_MS = 25000;

async function request<T>(path: string, init: RequestInit = {}, customer = false): Promise<T> {
  const token = customer ? getCustomerToken() : getAdminToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const callerSignal = (init as any).signal as AbortSignal | undefined;
  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) controller.abort();
    else callerSignal.addEventListener('abort', onCallerAbort, { once: true });
  }
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers || {}),
      },
      cache: 'no-store',
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error('The server took too long to respond (it may be waking up). Please try again in a moment.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (callerSignal) callerSignal.removeEventListener('abort', onCallerAbort);
  }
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
  createBooking: (body: any) => request<any>('/bookings', { method: 'POST', body: JSON.stringify(body) }, true),
  createPaymentOrder: (bookingId: string) => request<any>(`/bookings/${bookingId}/create-payment`, { method: 'POST' }, true),
  confirmPayment: (bookingId: string, body: any) => request<any>(`/bookings/${bookingId}/confirm-payment`, { method: 'POST', body: JSON.stringify(body) }, true),
  confirmCash: (bookingId: string) => request<any>(`/bookings/${bookingId}/confirm-cash`, { method: 'POST' }),
  getBooking: (bookingId: string) => request<any>(`/bookings/${bookingId}`, {}, true),
  listBookings: () => request<any>('/bookings'),
  listDrivers: () => request<any>('/bookings/drivers'),
  assignDriver: (bookingId: string, body: any) => request<any>(`/bookings/${bookingId}/assign-driver`, { method: 'POST', body: JSON.stringify(body) }),
  getInvoice: (bookingId: string) => request<any>(`/bookings/${bookingId}/invoice`, {}, true),
  requestOtp: (body: any) => request<any>('/auth/otp/request', { method: 'POST', body: JSON.stringify(body) }),
  verifyOtp: (body: any) => request<any>('/auth/otp/verify', { method: 'POST', body: JSON.stringify(body) }),
  // Customer auth: email/password + Google (phone OTP above reuses these)
  registerEmail: (body: { name: string; email: string; password: string }) =>
    request<any>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  loginEmail: (body: { email: string; password: string }) =>
    request<any>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  loginGoogle: (idToken: string) =>
    request<any>('/auth/google', { method: 'POST', body: JSON.stringify({ idToken }) }),
  // Customer account (own data only, customer token)
  me: () => request<any>('/auth/me', {}, true),
  updateMe: (body: { name?: string; email?: string }) =>
    request<any>('/auth/me', { method: 'PATCH', body: JSON.stringify(body) }, true),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    request<any>('/auth/me/password', { method: 'POST', body: JSON.stringify(body) }, true),
  myBookings: () => request<any>('/bookings/mine', {}, true),
  cancelMyBooking: (id: string, reason?: string) =>
    request<any>(`/bookings/${id}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) }, true),
  confirmPayDriver: (id: string) =>
    request<any>(`/bookings/${id}/confirm-pay-driver`, { method: 'POST' }, true),
  paymentsConfig: () => request<any>('/payments/config'),
  // Admin: customer management
  adminCustomers: () => request<any>('/admin/customers'),
  setCustomerBlocked: (id: string, blocked: boolean) =>
    request<any>(`/admin/customers/${id}`, { method: 'PATCH', body: JSON.stringify({ blocked }) }),
  // Admin: fleet management
  adminDrivers: () => request<any>('/admin/drivers'),
  createDriver: (body: any) => request<any>('/admin/drivers', { method: 'POST', body: JSON.stringify(body) }),
  updateDriver: (id: string, body: any) => request<any>(`/admin/drivers/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteDriver: (id: string) => request<any>(`/admin/drivers/${id}`, { method: 'DELETE' }),
  // Platform (Phase 2/3)
  roadAlerts: () => request<any>('/road-alerts'),
  createRoadAlert: (body: any) => request<any>('/road-alerts', { method: 'POST', body: JSON.stringify(body) }),
  driverTrips: () => request<any>('/driver/trips'),
  acceptDriverTrip: (bookingId: string) => request<any>(`/driver/trips/${bookingId}/accept`, { method: 'POST' }),
  marketplaceRides: () => request<any>('/marketplace/rides'),
  bookMarketplaceRide: (id: string, seats = 1) => request<any>(`/marketplace/rides/${id}/book`, { method: 'POST', body: JSON.stringify({ seats }) }, true),
  customerRideBookings: () => request<any>('/customer/rides', {}, true),
  cancelCustomerRideBooking: (id: string) => request<any>(`/customer/rides/${id}/cancel`, { method: 'POST' }, true),
  driverRideOffers: () => request<any>('/driver/rides'),
  createDriverRideOffer: (body: any) => request<any>('/driver/rides', { method: 'POST', body: JSON.stringify(body) }),
  updateDriverRideOffer: (id: string, body: any) => request<any>(`/driver/rides/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  withdrawDriverRideOffer: (id: string) => request<any>(`/driver/rides/${id}`, { method: 'DELETE' }),
  adminAnalytics: () => request<any>('/admin/analytics/overview'),
  getDriverKyc: (driverId: string) => request<any>(`/driver/kyc/${driverId}`),
  submitDriverKyc: (driverId: string, body: any) => request<any>(`/driver/kyc/${driverId}/documents`, { method: 'POST', body: JSON.stringify(body) }),
  listDriverKyc: () => request<any>('/admin/driver-kyc'),
  reviewDriverKyc: (driverId: string, docType: string, body: any) => request<any>(`/admin/driver-kyc/${driverId}/${docType}`, { method: 'PATCH', body: JSON.stringify(body) }),
  getReferralCode: (phone: string) => request<any>('/referrals/code', { method: 'POST', body: JSON.stringify({ phone }) }),
  applyReferral: (phone: string, code: string) => request<any>('/referrals/apply', { method: 'POST', body: JSON.stringify({ phone, code }) }),
  getReferralStats: (phone: string) => request<any>(`/referrals/${encodeURIComponent(phone)}`),
  listReferrals: () => request<any>('/admin/referrals'),
  getWallet: (phone: string) => request<any>(`/wallet/${encodeURIComponent(phone)}`),
  creditWallet: (body: { phone: string; amountPaise: number; reason?: string }) =>
    request<any>('/wallet/credit', { method: 'POST', body: JSON.stringify(body) }),
  listCityLaunches: () => request<any>('/admin/city-launches'),
  createCityLaunch: (city: string, cityId?: string) => request<any>('/admin/city-launches', { method: 'POST', body: JSON.stringify({ city, cityId }) }),
  updateCityLaunch: (city: string, body: any) => request<any>(`/admin/city-launches/${encodeURIComponent(city)}`, { method: 'PATCH', body: JSON.stringify(body) }),
  getFlags: (phone?: string) => request<any>(phone ? `/flags?phone=${encodeURIComponent(phone)}` : '/flags'),
  listFlags: () => request<any>('/admin/flags'),
  createFlag: (body: any) => request<any>('/admin/flags', { method: 'POST', body: JSON.stringify(body) }),
  updateFlag: (key: string, body: any) => request<any>(`/admin/flags/${encodeURIComponent(key)}`, { method: 'PATCH', body: JSON.stringify(body) }),
  // Stations (admin CRUD; public list feeds search dropdowns)
  locations: () => request<any>('/locations'),
  adminStations: () => request<any>('/admin/stations'),
  createStation: (body: any) => request<any>('/admin/stations', { method: 'POST', body: JSON.stringify(body) }),
  updateStation: (id: string, body: any) => request<any>(`/admin/stations/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteStation: (id: string) => request<any>(`/admin/stations/${id}`, { method: 'DELETE' }),
  deleteCoupon: (code: string) => request<any>(`/coupons/${code}`, { method: 'DELETE' }),
  deleteRoadAlert: (id: string) => request<any>(`/road-alerts/${id}`, { method: 'DELETE' }),
  deleteGuide: (slug: string) => request<any>(`/cms/guides/${slug}`, { method: 'DELETE' }),
  getPublicSettings: () => request<any>('/settings/public'),
  getAdminSettings: () => request<any>('/admin/settings'),
  updateSettings: (body: any) => request<any>('/admin/settings', { method: 'PATCH', body: JSON.stringify(body) }),
  getTrip: (bookingId: string) => request<any>(`/trips/${bookingId}`),
  tripPing: (bookingId: string, body: any) => request<any>(`/trips/${bookingId}/ping`, { method: 'POST', body: JSON.stringify(body) }),
  tripSos: (bookingId: string, body: any) => request<any>(`/trips/${bookingId}/sos`, { method: 'POST', body: JSON.stringify(body) }, true),
  verifyTripOtp: (bookingId: string, kind: string, otp: string) => request<any>(`/trips/${bookingId}/verify-otp`, { method: 'POST', body: JSON.stringify({ kind, otp }) }),
  tripOtps: (bookingId: string) => request<any>(`/trips/${bookingId}/otps`, {}, true),
  reviews: () => request<any>('/reviews'),
  createReview: (body: any) => request<any>('/reviews', { method: 'POST', body: JSON.stringify(body) }),
  createTicket: (body: any) => request<any>('/support/tickets', { method: 'POST', body: JSON.stringify(body) }),
  listTickets: () => request<any>('/support/tickets'),
  updateTicket: (id: string, body: any) => request<any>(`/support/tickets/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  coupons: () => request<any>('/coupons'),
  createCoupon: (body: any) => request<any>('/coupons', { method: 'POST', body: JSON.stringify(body) }),
  validateCoupon: (code: string, totalPaise: number) => request<any>('/platform/coupons/validate', { method: 'POST', body: JSON.stringify({ code, totalPaise }) }),
  cancellationPreview: (amountPaise: number, pickupAt: string, cancelledBy?: string) => request<any>(`/platform/cancellation-preview?amountPaise=${amountPaise}&pickupAt=${encodeURIComponent(pickupAt)}${cancelledBy ? `&cancelledBy=${cancelledBy}` : ''}`),
  compareRides: (distanceMeters: number, durationSeconds: number, cabPaise: number, passengers = 2) => request<any>(`/platform/compare?distanceMeters=${distanceMeters}&durationSeconds=${durationSeconds}&cabPaise=${cabPaise}&passengers=${passengers}`),
  dispatchSuggestions: (drivers: any, opts: any) => request<any>('/platform/dispatch/suggestions', { method: 'POST', body: JSON.stringify({ drivers, opts }) }),
  payouts: () => request<any>('/payouts'),
  transitionBooking: (id: string, body: any) => request<any>(`/bookings/${id}/transition`, { method: 'POST', body: JSON.stringify(body) }),
  auditLog: () => request<any>('/admin/audit?limit=100'),
  // Growth (Phase 4)
  guides: () => request<any>('/cms/guides'),
  guide: (slug: string) => request<any>(`/cms/guides/${slug}`),
  createGuide: (body: any) => request<any>('/cms/guides', { method: 'POST', body: JSON.stringify(body) }),
  whatsappChat: (text: string, phone?: string) => request<any>('/whatsapp/webhook', { method: 'POST', body: JSON.stringify({ message: text, from: phone || '' }) }),
  planTrip: (body: any) => request<any>('/trip-planner/plan', { method: 'POST', body: JSON.stringify(body) }),
  flightStatus: (flightNo: string, date?: string) => request<any>(`/flights/${encodeURIComponent(flightNo)}/status${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  logDemand: (body: any) => request<any>('/demand/search', { method: 'POST', body: JSON.stringify(body) }),
  listDemand: () => request<any>('/demand/search'),
};
