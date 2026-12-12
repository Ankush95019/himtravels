import type { ApiError } from '@giricab/types';

export interface ApiClientOptions {
  baseUrl: string;
  getAccessToken?: () => string | null | Promise<string | null>;
  onUnauthorized?: () => void;
}

export class ApiClient {
  private baseUrl: string;
  private getAccessToken?: ApiClientOptions['getAccessToken'];
  private onUnauthorized?: ApiClientOptions['onUnauthorized'];

  constructor(opts: ApiClientOptions) {
    this.baseUrl = opts.baseUrl.replace(/\/$/, '');
    this.getAccessToken = opts.getAccessToken;
    this.onUnauthorized = opts.onUnauthorized;
  }

  async request<T>(path: string, init: RequestInit & { idempotencyKey?: string } = {}): Promise<T> {
    const token = await this.getAccessToken?.();
    const headers = new Headers(init.headers);
    headers.set('Accept', 'application/json');
    if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (init.idempotencyKey) headers.set('Idempotency-Key', init.idempotencyKey);

    const res = await fetch(`${this.baseUrl}${path}`, { ...init, headers });
    if (res.status === 401) this.onUnauthorized?.();

    const text = await res.text();
    const data = text ? JSON.parse(text) : null;

    if (!res.ok) {
      const err = data as ApiError | null;
      throw new Error(err?.error?.message || `Request failed (${res.status})`);
    }
    return data as T;
  }

  get<T>(path: string) { return this.request<T>(path); }
  post<T>(path: string, body: unknown, idempotencyKey?: string) {
    return this.request<T>(path, { method: 'POST', body: JSON.stringify(body), idempotencyKey });
  }
  patch<T>(path: string, body: unknown) {
    return this.request<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
  }
}

export function createApiClient(opts: ApiClientOptions) {
  return new ApiClient(opts);
}
