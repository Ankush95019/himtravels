import { describe, expect, it, vi, afterEach } from 'vitest';
import { AuthService } from './auth.service';

describe('AuthService email/password', () => {
  afterEach(() => {
    delete process.env.GOOGLE_CLIENT_ID;
    vi.unstubAllGlobals();
  });

  it('registers and logs in with email + password', async () => {
    const svc = new AuthService();
    const reg: any = await svc.registerEmail({ name: 'Asha Rana', email: ' Asha@Example.com ', password: 'hillride123' });
    expect(reg.user.email).toBe('asha@example.com');
    expect(reg.user.name).toBe('Asha Rana');
    expect(reg.user.role).toBe('CUSTOMER');
    expect(reg.user.passwordHash).toBeUndefined();
    // Registration does not sign in: client shows a toast then login form.
    expect(reg.accessToken).toBeUndefined();

    const login: any = await svc.loginEmail({ email: 'asha@example.com', password: 'hillride123' });
    expect(login.user.id).toBe(reg.user.id);
  });

  it('rejects duplicate registration and wrong passwords', async () => {
    const svc = new AuthService();
    await svc.registerEmail({ name: 'Asha Rana', email: 'asha@example.com', password: 'hillride123' });
    await expect(
      svc.registerEmail({ name: 'Asha Rana', email: 'asha@example.com', password: 'hillride123' }),
    ).rejects.toThrow(/already exists/);
    await expect(svc.loginEmail({ email: 'asha@example.com', password: 'wrong-pass-1' })).rejects.toThrow(
      /Invalid email or password/,
    );
    await expect(svc.loginEmail({ email: 'nobody@example.com', password: 'hillride123' })).rejects.toThrow(
      /Invalid email or password/,
    );
  });

  it('validates name, email and password length', async () => {
    const svc = new AuthService();
    await expect(svc.registerEmail({ name: 'A', email: 'a@b.com', password: 'hillride123' })).rejects.toThrow(/full name/);
    await expect(svc.registerEmail({ name: 'Asha Rana', email: 'not-an-email', password: 'hillride123' })).rejects.toThrow(/valid email/);
    await expect(svc.registerEmail({ name: 'Asha Rana', email: 'a@b.com', password: 'short' })).rejects.toThrow(/at least 8/);
  });

  it('blocks a blocked customer from signing in again', async () => {
    const svc = new AuthService();
    const reg: any = await svc.registerEmail({ name: 'Asha Rana', email: 'asha@example.com', password: 'hillride123' });
    svc.setUserBlocked(reg.user.id, true);
    await expect(svc.loginEmail({ email: 'asha@example.com', password: 'hillride123' })).rejects.toThrow(/blocked/);
    svc.setUserBlocked(reg.user.id, false);
    const again: any = await svc.loginEmail({ email: 'asha@example.com', password: 'hillride123' });
    expect(again.user.id).toBe(reg.user.id);
  });

  it('reads and updates own profile, and changes password', async () => {
    const svc = new AuthService();
    const reg: any = await svc.registerEmail({ name: 'Asha Rana', email: 'asha@example.com', password: 'hillride123' });
    const updated: any = svc.updateProfile(reg.user.id, { name: 'Asha R. Negi' });
    expect(updated.name).toBe('Asha R. Negi');
    expect(updated.passwordHash).toBeUndefined();

    const profile: any = svc.getProfile(reg.user.id);
    expect(profile.email).toBe('asha@example.com');
    expect(profile.hasPassword).toBe(true);

    await expect(svc.changePassword(reg.user.id, { currentPassword: 'nope-nope', newPassword: 'newpass123' })).rejects.toThrow(/incorrect/);
    await svc.changePassword(reg.user.id, { currentPassword: 'hillride123', newPassword: 'newpass123' });
    const login: any = await svc.loginEmail({ email: 'asha@example.com', password: 'newpass123' });
    expect(login.user.id).toBe(reg.user.id);
  });

  it('rejects email takeover on profile update', async () => {
    const svc = new AuthService();
    const a: any = await svc.registerEmail({ name: 'Asha Rana', email: 'asha@example.com', password: 'hillride123' });
    await svc.registerEmail({ name: 'Bala Krish', email: 'bala@example.com', password: 'hillride123' });
    expect(() => svc.updateProfile(a.user.id, { email: 'bala@example.com' })).toThrow(/already in use/);
  });

  it('lists customers for admin without password hashes', async () => {
    const svc = new AuthService();
    await svc.registerEmail({ name: 'Asha Rana', email: 'asha@example.com', password: 'hillride123' });
    const list = svc.listUsersAdmin();
    expect(list).toHaveLength(1);
    expect(list[0].email).toBe('asha@example.com');
    expect((list[0] as any).passwordHash).toBeUndefined();
    expect((list[0] as any).hasPassword).toBe(true);
  });
});

describe('AuthService Google sign-in', () => {
  afterEach(() => {
    delete process.env.GOOGLE_CLIENT_ID;
  });

  const okFetch = (info: any) =>
    (async () => ({ ok: true, status: 200, json: async () => info })) as any;

  it('creates (then reuses) a customer from a valid Google token', async () => {
    const svc = new AuthService();
    const info = { email: 'Gita@Gmail.com', name: 'Gita Negi', email_verified: 'true', aud: 'client-123' };
    const first: any = await svc.loginGoogle('valid-token', okFetch(info));
    expect(first.user.email).toBe('gita@gmail.com');
    expect(first.user.provider).toBe('google');
    const second: any = await svc.loginGoogle('valid-token', okFetch(info));
    expect(second.user.id).toBe(first.user.id);
  });

  it('rejects invalid, unverified and wrong-audience tokens', async () => {
    const svc = new AuthService();
    const badFetch = (async () => ({ ok: false, status: 400, json: async () => ({}) })) as any;
    await expect(svc.loginGoogle('nope', badFetch)).rejects.toThrow(/Invalid Google token/);

    const unverified = okFetch({ email: 'gita@gmail.com', email_verified: 'false', aud: 'x' });
    await expect(svc.loginGoogle('tok', unverified)).rejects.toThrow(/not verified/);

    process.env.GOOGLE_CLIENT_ID = 'expected-client';
    const wrongAud = okFetch({ email: 'gita@gmail.com', email_verified: 'true', aud: 'someone-else' });
    await expect(svc.loginGoogle('tok', wrongAud)).rejects.toThrow(/audience/);
  });
});

describe('AuthService OTP (existing flow)', () => {
  it('rejects the former master OTP and grants admin only to explicitly configured numbers', async () => {
    const previous = process.env.ADMIN_PHONES;
    process.env.ADMIN_PHONES = '+919800000000';
    const svc = new AuthService();
    await svc.requestOtp('+919812345678', 'LOGIN');
    await expect(svc.verifyOtp('+919812345678', '123456', 'LOGIN')).rejects.toThrow(/Invalid OTP/);
    const customerOtp = (svc as any).otps.get('+919812345678::LOGIN').code;
    const customer: any = await svc.verifyOtp('+919812345678', customerOtp, 'LOGIN');
    expect(customer.user.role).toBe('CUSTOMER');

    await svc.requestOtp('+919800000000', 'LOGIN');
    const adminOtp = (svc as any).otps.get('+919800000000::LOGIN').code;
    const admin: any = await svc.verifyOtp('+919800000000', adminOtp, 'LOGIN');
    expect(admin.user.role).toBe('ADMIN');
    if (previous === undefined) delete process.env.ADMIN_PHONES;
    else process.env.ADMIN_PHONES = previous;
  });
});

describe('AuthService durable database path', () => {
  it('persists email users and password hashes through the database client across service instances', async () => {
    const rows: any[] = [];
    const client: any = {
      user: {
        create: async ({ data }: any) => {
          if (rows.some((row) => row.email === data.email)) throw { code: 'P2002' };
          const row = { id: `db-user-${rows.length + 1}`, phone: null, phoneVerified: false, isActive: true, createdAt: new Date(), ...data, roles: [{ role: { slug: 'CUSTOMER' } }] };
          rows.push(row);
          return row;
        },
        findUnique: async ({ where }: any) => rows.find((row) => (where.id && row.id === where.id) || (where.email && row.email === where.email) || (where.phone && row.phone === where.phone)) || null,
        update: async ({ where, data }: any) => {
          const row = rows.find((item) => item.id === where.id);
          Object.assign(row, data);
          return row;
        },
      },
    };
    const prisma: any = { enabled: true, client };
    const creator = new AuthService(prisma);
    const registration: any = await creator.registerEmail({ name: 'Asha Rana', email: 'asha@example.com', password: 'durablepass123' });
    expect(registration.user.id).toBe('db-user-1');
    expect(rows).toHaveLength(1);
    expect(rows[0].passwordHash).toMatch(/^scrypt:/);
    expect(registration.user.passwordHash).toBeUndefined();

    const freshProcess = new AuthService(prisma);
    const login: any = await freshProcess.loginEmail({ email: 'asha@example.com', password: 'durablepass123' });
    expect(login.user.id).toBe(registration.user.id);
    expect(login.accessToken).toBeTruthy();
  });
});
