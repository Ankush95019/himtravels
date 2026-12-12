export type AdminSession = {
  accessToken: string;
  user: { id: string; phone: string; role: string };
};

const KEY = 'giricab_admin_session';

export function getAdminSession(): AdminSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AdminSession;
  } catch {
    return null;
  }
}

export function setAdminSession(session: AdminSession) {
  localStorage.setItem(KEY, JSON.stringify(session));
}

export function clearAdminSession() {
  localStorage.removeItem(KEY);
}

export function adminAuthHeaders(): Record<string, string> {
  const s = getAdminSession();
  if (!s?.accessToken) return {};
  return { Authorization: `Bearer ${s.accessToken}` };
}
