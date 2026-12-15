import { Injectable, BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { randomInt, createHmac, scrypt, randomBytes, timingSafeEqual } from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt) as (password: string, salt: string, keylen: number) => Promise<Buffer>;
type FetchLike = (url: string) => Promise<{ ok: boolean; status: number; json: () => Promise<any> }>;
import * as jwt from 'jsonwebtoken';

export type OtpPurpose = 'LOGIN' | 'BOOKING_VERIFY' | 'TRIP_START' | 'TRIP_END';

interface OtpRecord {
  phone: string;
  purpose: OtpPurpose;
  code: string;
  expiresAt: number;
  attempts: number;
}

export type UserRole = 'CUSTOMER' | 'ADMIN' | 'OPS';

export interface AuthUser {
  id: string;
  phone: string;
  role: UserRole;
  email?: string;
  name?: string;
  provider?: 'phone' | 'email' | 'google';
  blocked?: boolean;
  createdAt?: string;
  passwordHash?: string;
}

@Injectable()
export class AuthService {
  private otps = new Map<string, OtpRecord>();
  private users = new Map<string, AuthUser>(); // phone -> user (or email:<addr> for email/gg users)
  private byEmail = new Map<string, AuthUser>(); // normalized email -> user
  private otpRate = new Map<string, { count: number; windowStart: number }>();

  private readonly otpTtlMs = parseInt(process.env.OTP_TTL_SECONDS || '300', 10) * 1000;
  private readonly maxAttempts = parseInt(process.env.OTP_MAX_ATTEMPTS || '5', 10);
  private readonly devMasterOtp = process.env.NODE_ENV !== 'production';
  private readonly otpWindowMs = 10 * 60 * 1000;
  private readonly otpMaxPerWindow = parseInt(process.env.OTP_MAX_PER_WINDOW || '5', 10);

  private key(phone: string, purpose: OtpPurpose) {
    return `${phone}::${purpose}`;
  }

  private jwtSecret() {
    return process.env.JWT_ACCESS_SECRET || 'dev-only-secret-change-me-min-32-chars-1234';
  }

  private enforceRateLimit(phone: string) {
    const now = Date.now();
    const rec = this.otpRate.get(phone);
    if (!rec || now - rec.windowStart > this.otpWindowMs) {
      this.otpRate.set(phone, { count: 1, windowStart: now });
      return;
    }
    if (rec.count >= this.otpMaxPerWindow) {
      throw new BadRequestException('Too many OTP requests. Please try again later.');
    }
    rec.count += 1;
  }

  async requestOtp(phone: string, purpose: OtpPurpose = 'LOGIN') {
    const normalized = this.normalizePhone(phone);
    this.enforceRateLimit(normalized);
    const code = String(randomInt(100000, 999999));
    const rec: OtpRecord = {
      phone: normalized,
      purpose,
      code,
      expiresAt: Date.now() + this.otpTtlMs,
      attempts: 0,
    };
    this.otps.set(this.key(normalized, purpose), rec);

    const msg91Key = process.env.MSG91_AUTH_KEY;
    const msg91OtpTemplate = process.env.MSG91_OTP_TEMPLATE_ID; // DLT-approved OTP template
    if (msg91Key && msg91OtpTemplate) {
      try {
        const res = await fetch('https://control.msg91.com/api/v5/otp', {
          method: 'POST',
          headers: { authkey: msg91Key, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            template_id: msg91OtpTemplate,
            mobile: normalized.replace(/^\+/, ''),
            otp: code,
            otp_expiry: Math.floor(this.otpTtlMs / 60000),
          }),
        });
        const text = await res.text();
        if (!res.ok) {
          console.error(`[AUTH][MSG91 OTP] failed status=${res.status} body=${text.slice(0, 200)}`);
          if (process.env.NODE_ENV === 'production') {
            throw new BadRequestException('Could not send OTP. Please try again.');
          }
          console.log(`[AUTH][DEV OTP fallback] phone=${normalized} purpose=${purpose} code=${code}`);
        } else {
          console.log(`[AUTH][MSG91 OTP] sent phone=${normalized} purpose=${purpose} status=${res.status}`);
        }
      } catch (e: any) {
        if (process.env.NODE_ENV === 'production') throw e;
        console.warn(`[AUTH][MSG91 OTP] error, dev fallback: ${e?.message || e}`);
        console.log(`[AUTH][DEV OTP fallback] phone=${normalized} purpose=${purpose} code=${code}`);
      }
    } else {
      // DEV MODE: log OTP to console. Configure MSG91_AUTH_KEY + MSG91_OTP_TEMPLATE_ID for real SMS.
      console.log(`[AUTH][DEV OTP] phone=${normalized} purpose=${purpose} code=${code}`);
    }

    return {
      ok: true,
      phone: normalized,
      purpose,
      expiresInSeconds: Math.floor(this.otpTtlMs / 1000),
      // Never return code in production. In dev, we hint.
      devHint: this.devMasterOtp ? 'Dev mode: use the OTP logged by the API, or 123456.' : undefined,
    };
  }

  async verifyOtp(phone: string, code: string, purpose: OtpPurpose = 'LOGIN') {
    const normalized = this.normalizePhone(phone);
    const rec = this.otps.get(this.key(normalized, purpose));
    if (!rec) throw new BadRequestException('OTP not requested or expired. Please request a new OTP.');
    if (Date.now() > rec.expiresAt) {
      this.otps.delete(this.key(normalized, purpose));
      throw new BadRequestException('OTP expired. Please request a new OTP.');
    }
    rec.attempts += 1;
    if (rec.attempts > this.maxAttempts) {
      this.otps.delete(this.key(normalized, purpose));
      throw new BadRequestException('Too many attempts. Please request a new OTP.');
    }

    const masterOk = this.devMasterOtp && code === '123456';
    if (!masterOk && rec.code !== code) {
      throw new UnauthorizedException('Invalid OTP.');
    }

    this.otps.delete(this.key(normalized, purpose));

    const user = this.findOrCreatePhoneUser(normalized);
    return this.issueTokens(user);
  }

  private findOrCreatePhoneUser(normalizedPhone: string): AuthUser {
    let user = this.users.get(normalizedPhone);
    if (!user) {
      const role = this.resolveRole(normalizedPhone);
      user = {
        id: `usr_${createHmac('sha256', 'giricab').update(normalizedPhone).digest('hex').slice(0, 12)}`,
        phone: normalizedPhone,
        role,
        provider: 'phone',
        createdAt: new Date().toISOString(),
      };
      this.users.set(normalizedPhone, user);
    } else {
      // Keep role in sync with env-configured admin phones
      user.role = this.resolveRole(normalizedPhone);
    }
    return user;
  }

  private publicUser(user: AuthUser): Omit<AuthUser, 'passwordHash'> {
    const { passwordHash: _omit, ...rest } = user;
    return rest;
  }

  private issueTokens(user: AuthUser) {
    if (user.blocked) {
      throw new UnauthorizedException('This account has been blocked. Please contact GiriCab support.');
    }
    const accessToken = jwt.sign(
      { sub: user.id, phone: user.phone || undefined, email: user.email, role: user.role },
      this.jwtSecret(),
      { expiresIn: process.env.JWT_ACCESS_TTL || '15m' } as jwt.SignOptions,
    );
    const refreshToken = jwt.sign(
      { sub: user.id, type: 'refresh' },
      this.jwtSecret(),
      { expiresIn: process.env.JWT_REFRESH_TTL || '30d' } as jwt.SignOptions,
    );
    return { ok: true, user: this.publicUser(user), accessToken, refreshToken };
  }

  private normalizeEmail(email: string): string {
    const e = String(email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) {
      throw new BadRequestException('A valid email address is required.');
    }
    return e;
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('hex');
    const key = await scryptAsync(password, salt, 64);
    return `scrypt:${salt}:${key.toString('hex')}`;
  }

  private async verifyPassword(password: string, stored: string): Promise<boolean> {
    const [scheme, salt, hash] = String(stored || '').split(':');
    if (scheme !== 'scrypt' || !salt || !hash) return false;
    const key = await scryptAsync(password, salt, 64);
    const expected = Buffer.from(hash, 'hex');
    return key.length === expected.length && timingSafeEqual(key, expected);
  }

  private findOrCreateByEmail(email: string, name: string | undefined, provider: 'email' | 'google'): AuthUser {
    const existing = this.byEmail.get(email);
    if (existing) {
      if (!existing.name && name) existing.name = name;
      return existing;
    }
    const user: AuthUser = {
      id: `usr_${createHmac('sha256', 'giricab').update(email).digest('hex').slice(0, 12)}`,
      phone: '',
      role: 'CUSTOMER',
      email,
      name: name || email.split('@')[0],
      provider,
      createdAt: new Date().toISOString(),
    };
    this.users.set(`email:${email}`, user);
    this.byEmail.set(email, user);
    return user;
  }

  async registerEmail(body: { name?: string; email?: string; password?: string }) {
    const name = String(body?.name || '').trim();
    if (name.length < 2) throw new BadRequestException('Please enter your full name.');
    const email = this.normalizeEmail(body?.email || '');
    const password = String(body?.password || '');
    if (password.length < 8) throw new BadRequestException('Password must be at least 8 characters.');
    if (password.length > 72) throw new BadRequestException('Password is too long.');
    if (this.byEmail.has(email)) {
      throw new BadRequestException('An account with this email already exists. Please sign in.');
    }
    const user = this.findOrCreateByEmail(email, name, 'email');
    user.name = name;
    user.provider = 'email';
    user.passwordHash = await this.hashPassword(password);
    // Registration does not sign in: the client shows a success toast and
    // switches to the login form (account created -> please login).
    return { ok: true, user: this.publicUser(user) };
  }

  async loginEmail(body: { email?: string; password?: string }) {
    const email = this.normalizeEmail(body?.email || '');
    const user = this.byEmail.get(email);
    const password = String(body?.password || '');
    if (!user || !user.passwordHash || !(await this.verifyPassword(password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    return this.issueTokens(user);
  }

  async loginGoogle(idToken: string, fetchImpl: FetchLike = (globalThis as any).fetch) {
    const token = String(idToken || '').trim();
    if (!token) throw new BadRequestException('Google sign-in token is required.');
    let info: any;
    try {
      const res = await fetchImpl(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token)}`);
      if (!res.ok) throw new UnauthorizedException('Invalid Google token.');
      info = await res.json();
    } catch (e) {
      if (e instanceof UnauthorizedException) throw e;
      throw new UnauthorizedException('Could not verify Google token. Please try again.');
    }
    if (info.email_verified !== 'true' && info.email_verified !== true) {
      throw new UnauthorizedException('Google email is not verified.');
    }
    const expectedAud = process.env.GOOGLE_CLIENT_ID;
    if (expectedAud && info.aud !== expectedAud) {
      throw new UnauthorizedException('Google token audience mismatch.');
    }
    const email = this.normalizeEmail(info.email || '');
    const user = this.findOrCreateByEmail(email, info.name, 'google');
    return this.issueTokens(user);
  }

  /* -------- admin customer management -------- */

  listUsersAdmin() {
    return [...this.users.values()]
      .map((u) => ({ ...this.publicUser(u), hasPassword: !!u.passwordHash }))
      .reverse();
  }

  setUserBlocked(id: string, blocked: boolean) {
    const user = [...this.users.values()].find((u) => u.id === id);
    if (!user) throw new NotFoundException('Customer not found.');
    user.blocked = blocked === true;
    return { ...this.publicUser(user), hasPassword: !!user.passwordHash };
  }

  private findById(id: string): AuthUser {
    const user = [...this.users.values()].find((u) => u.id === id);
    if (!user) throw new NotFoundException('Account not found.');
    return user;
  }

  /** Customer own-profile (GET /auth/me) — never exposes the password hash. */
  getProfile(id: string) {
    const u = this.findById(id);
    return { ...this.publicUser(u), hasPassword: !!u.passwordHash };
  }

  /** Customer updates own name/email (PATCH /auth/me), scoped to themselves. */
  updateProfile(id: string, patch: { name?: string; email?: string }) {
    const user = this.findById(id);
    if (patch?.name !== undefined) {
      const name = String(patch.name).trim();
      if (name.length < 2) throw new BadRequestException('Please enter your full name.');
      user.name = name;
    }
    if (patch?.email !== undefined) {
      const email = this.normalizeEmail(patch.email);
      const owner = this.byEmail.get(email);
      if (owner && owner.id !== user.id) {
        throw new BadRequestException('That email is already in use by another account.');
      }
      if (user.email && user.email !== email) this.byEmail.delete(user.email);
      user.email = email;
      this.byEmail.set(email, user);
    }
    return { ...this.publicUser(user), hasPassword: !!user.passwordHash };
  }

  /** Email/password customers change their own password (POST /auth/me/password). */
  async changePassword(id: string, body: { currentPassword?: string; newPassword?: string }) {
    const user = this.findById(id);
    if (!user.passwordHash) {
      throw new BadRequestException(
        `This account has no password — sign in with ${user.provider === 'google' ? 'Google' : 'phone OTP'} instead.`,
      );
    }
    if (!(await this.verifyPassword(String(body?.currentPassword || ''), user.passwordHash))) {
      throw new UnauthorizedException('Current password is incorrect.');
    }
    const next = String(body?.newPassword || '');
    if (next.length < 8) throw new BadRequestException('New password must be at least 8 characters.');
    user.passwordHash = await this.hashPassword(next);
    return { ok: true };
  }

  verifyAccessToken(token: string): AuthUser {
    try {
      const payload = jwt.verify(token, this.jwtSecret()) as any;
      return { id: payload.sub, phone: payload.phone, role: payload.role || 'CUSTOMER' };
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  private resolveRole(phone: string): UserRole {
    const adminPhones = (process.env.ADMIN_PHONES || '+919800000000,+919999999999')
      .split(',')
      .map((p) => this.normalizePhone(p.trim()))
      .filter(Boolean);
    if (adminPhones.includes(phone)) return 'ADMIN';
    const opsPhones = (process.env.OPS_PHONES || '')
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => this.normalizePhone(p));
    if (opsPhones.includes(phone)) return 'OPS';
    return 'CUSTOMER';
  }

  private normalizePhone(phone: string): string {
    const raw = String(phone || '').trim();
    const digits = raw.replace(/\D/g, '');
    if (!digits) throw new BadRequestException('Phone number is required.');
    if (digits.length === 10) return `+91${digits}`;
    if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
    if (digits.length === 13 && digits.startsWith('091')) return `+${digits.slice(1)}`;
    if (raw.startsWith('+')) return `+${digits}`;
    return `+${digits}`;
  }
}
