/**
 * Customer session (separate from the admin session in admin-auth.ts).
 * Stored in localStorage; Header subscribes to stay in sync without a
 * page reload. Tokens are short-lived access tokens from the API.
 */

export interface CustomerUser {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
}

export interface CustomerSession {
  token: string;
  user: CustomerUser;
}

const KEY = 'giricab_customer';
export const CUSTOMER_AUTH_EVENT = 'giricab-customer-auth';

export function getCustomerSession(): CustomerSession | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CustomerSession;
    if (!parsed?.token || !parsed?.user?.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setCustomerSession(session: CustomerSession): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(session));
  } catch { /* ignore */ }
  window.dispatchEvent(new Event(CUSTOMER_AUTH_EVENT));
}

export function clearCustomerSession(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch { /* ignore */ }
  window.dispatchEvent(new Event(CUSTOMER_AUTH_EVENT));
}

/** Subscribe to login/logout (same-tab event + cross-tab storage). */
export function subscribeCustomerSession(cb: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) cb();
  };
  window.addEventListener(CUSTOMER_AUTH_EVENT, cb);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(CUSTOMER_AUTH_EVENT, cb);
    window.removeEventListener('storage', onStorage);
  };
}

export function customerDisplayName(user: CustomerUser): string {
  if (user.name && user.name.trim()) return user.name.trim();
  if (user.phone) return user.phone;
  if (user.email) return user.email.split('@')[0];
  return 'Traveller';
}

export function customerInitials(user: CustomerUser): string {
  const name = customerDisplayName(user);
  const parts = name.replace(/[^A-Za-z ]/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (name.trim()[0] || 'G').toUpperCase();
}

export const OPEN_AUTH_EVENT = 'giricab-open-auth';

/** Ask the Header to open the login modal (account page, CTAs). */
export function openAuthModal(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(OPEN_AUTH_EVENT));
  }
}
