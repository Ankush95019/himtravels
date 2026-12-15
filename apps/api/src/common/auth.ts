import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, ForbiddenException, SetMetadata, Inject } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import * as jwt from 'jsonwebtoken';

export type AppRole = 'CUSTOMER' | 'DRIVER' | 'ADMIN' | 'OPS';

export interface AuthUser {
  sub: string;
  phone: string;
  role: AppRole;
  email?: string;
}

export const ROLES_KEY = 'roles';
export const Roles = (...roles: AppRole[]) => SetMetadata(ROLES_KEY, roles);
export const Public = () => SetMetadata('isPublic', true);

function jwtSecret() {
  const configured = process.env.JWT_ACCESS_SECRET;
  if (process.env.NODE_ENV === 'production' && (!configured || configured.length < 32)) {
    throw new UnauthorizedException('Authentication is not configured securely.');
  }
  return configured || 'dev-only-secret-change-me-min-32-chars-1234';
}

export function verifyAccessToken(token: string): AuthUser {
  // Support legacy dev. tokens (backward compat) and real JWTs.
  if (token.startsWith('dev.') && process.env.NODE_ENV !== 'production') {
    try {
      const raw = Buffer.from(token.slice(4), 'base64url').toString('utf8');
      const payload = JSON.parse(raw);
      if (!payload?.sub || !payload?.phone || !payload?.role) throw new Error('bad payload');
      return { sub: payload.sub, phone: payload.phone, role: payload.role as AppRole, email: payload.email };
    } catch {
      throw new UnauthorizedException('Invalid or expired token.');
    }
  }
  try {
    const payload = jwt.verify(token, jwtSecret()) as any;
    if (!payload?.sub) throw new Error('missing sub');
    return {
      sub: String(payload.sub),
      phone: String(payload.phone || ''),
      role: (payload.role || 'CUSTOMER') as AppRole,
      email: payload.email ? String(payload.email) : undefined,
    };
  } catch {
    throw new UnauthorizedException('Invalid or expired token.');
  }
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const reflector = this.reflector ?? new Reflector();
    const isPublic = reflector.getAllAndOverride<boolean>('isPublic', [context.getHandler(), context.getClass()]);
    const req = context.switchToHttp().getRequest();
    const auth = (req.headers?.authorization || '') as string;
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : null;

    if (token) {
      try {
        req.user = verifyAccessToken(token);
      } catch (e) {
        if (!isPublic) throw e;
      }
    }

    if (isPublic) return true;
    if (!req.user) throw new UnauthorizedException('Authentication required.');

    const roles = reflector.getAllAndOverride<AppRole[]>(ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (roles && roles.length > 0 && !roles.includes(req.user.role)) {
      throw new ForbiddenException('You do not have access to this resource.');
    }
    return true;
  }
}
