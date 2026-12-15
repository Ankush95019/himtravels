import 'reflect-metadata';
import { describe, expect, it, afterEach } from 'vitest';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import * as jwt from 'jsonwebtoken';
import { AuthGuard, ROLES_KEY, verifyAccessToken } from './auth';

describe('AuthGuard role boundaries', () => {
  const oldSecret = process.env.JWT_ACCESS_SECRET;
  const oldEnvironment = process.env.NODE_ENV;
  const secret = 'unit-test-signing-key-that-is-long-enough-32';
  const adminHandler = () => undefined;
  const driverHandler = () => undefined;
  const customerHandler = () => undefined;
  Reflect.defineMetadata(ROLES_KEY, ['ADMIN', 'OPS'], adminHandler);
  Reflect.defineMetadata(ROLES_KEY, ['DRIVER'], driverHandler);
  Reflect.defineMetadata(ROLES_KEY, ['CUSTOMER'], customerHandler);

  afterEach(() => {
    if (oldSecret === undefined) delete process.env.JWT_ACCESS_SECRET;
    else process.env.JWT_ACCESS_SECRET = oldSecret;
    if (oldEnvironment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = oldEnvironment;
  });

  const contextFor = (role: string, handler = adminHandler) => {
    const token = jwt.sign({ sub: 'user-1', role }, secret, { expiresIn: '5m' });
    return {
      getHandler: () => handler,
      getClass: () => class AdminController {},
      switchToHttp: () => ({ getRequest: () => ({ headers: { authorization: `Bearer ${token}` } }) }),
    } as any;
  };

  it('denies customer and driver tokens at admin API handlers', () => {
    process.env.JWT_ACCESS_SECRET = secret;
    process.env.NODE_ENV = 'test';
    const guard = new AuthGuard(new Reflector());
    expect(() => guard.canActivate(contextFor('CUSTOMER'))).toThrow(ForbiddenException);
    expect(() => guard.canActivate(contextFor('DRIVER'))).toThrow(ForbiddenException);
  });

  it('allows only an admin/ops token through the admin role boundary', () => {
    process.env.JWT_ACCESS_SECRET = secret;
    process.env.NODE_ENV = 'test';
    const guard = new AuthGuard(new Reflector());
    expect(guard.canActivate(contextFor('ADMIN'))).toBe(true);
    expect(guard.canActivate(contextFor('OPS'))).toBe(true);
  });

  it('keeps customer and driver endpoints separate', () => {
    process.env.JWT_ACCESS_SECRET = secret;
    process.env.NODE_ENV = 'test';
    const guard = new AuthGuard(new Reflector());
    expect(() => guard.canActivate(contextFor('DRIVER', customerHandler))).toThrow(ForbiddenException);
    expect(() => guard.canActivate(contextFor('CUSTOMER', driverHandler))).toThrow(ForbiddenException);
    expect(() => guard.canActivate(contextFor('ADMIN', driverHandler))).toThrow(ForbiddenException);
    expect(guard.canActivate(contextFor('DRIVER', driverHandler))).toBe(true);
  });

  it('rejects development token format in production and fails closed without a strong secret', () => {
    delete process.env.JWT_ACCESS_SECRET;
    process.env.NODE_ENV = 'production';
    expect(() => verifyAccessToken('dev.eyJzdWIiOiJ1c2VyIiwicm9sZSI6IkFETUlOIn0')).toThrow(UnauthorizedException);
    const guard = new AuthGuard(new Reflector());
    expect(() => guard.canActivate(contextFor('CUSTOMER'))).toThrow(UnauthorizedException);
  });
});
