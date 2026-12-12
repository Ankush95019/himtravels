import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { randomInt, createHmac } from 'crypto';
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
}

@Injectable()
export class AuthService {
  private otps = new Map<string, OtpRecord>();
  private users = new Map<string, AuthUser>(); // phone -> user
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

    // Find or create user
    let user = this.users.get(normalized);
    if (!user) {
      const role = this.resolveRole(normalized);
      user = { id: `usr_${createHmac('sha256', 'giricab').update(normalized).digest('hex').slice(0, 12)}`, phone: normalized, role };
      this.users.set(normalized, user);
    } else {
      // Keep role in sync with env-configured admin phones
      user.role = this.resolveRole(normalized);
    }

    const accessToken = jwt.sign(
      { sub: user.id, phone: user.phone, role: user.role },
      this.jwtSecret(),
      { expiresIn: process.env.JWT_ACCESS_TTL || '15m' } as jwt.SignOptions,
    );
    const refreshToken = jwt.sign(
      { sub: user.id, type: 'refresh' },
      this.jwtSecret(),
      { expiresIn: process.env.JWT_REFRESH_TTL || '30d' } as jwt.SignOptions,
    );

    return {
      ok: true,
      user,
      accessToken,
      refreshToken,
    };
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
