import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import { AuthGuard } from '@/common/auth/auth.guard/auth.guard';
import { PERMISSION, SIGNED_IN } from '@/common/auth/decorators';
import type { PermissionResolver } from '@/common/auth/permissions';
import { isAdmin } from '@/common/auth/roles';
import type { AuthUser } from '@/common/auth/verify-token';

// The token's user_role lags a role change by up to an hour; the guard puts the base role read
// from the database (the resolver's, through the permission cache) on the user instead.

const admin: AuthUser = { id: 'u1', email: null, role: 'admin' };

function run(resolver: PermissionResolver, meta: Record<string, unknown>, token: AuthUser = admin) {
  const reflector = { getAllAndOverride: (key: string) => meta[key] } as unknown as Reflector;
  const guard = new AuthGuard(reflector, async () => token, resolver);
  const req: { headers: Record<string, string>; user?: AuthUser } = { headers: { authorization: 'Bearer t' } };
  const ctx = {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
  return guard.canActivate(ctx).then(() => req.user);
}

const demoted: PermissionResolver = Object.assign(async () => ['students.read' as const], {
  access: async () => ({ role: 'sales' as const, permissions: ['students.read' as const] }),
});

describe('AuthGuard — base role from the database', () => {
  it('puts the database role on the user, not the token claim', async () => {
    const user = await run(demoted, { [PERMISSION]: 'students.read' });
    expect(user?.role).toBe('sales');
    expect(user && isAdmin(user)).toBe(false);
    expect(user?.permissions).toEqual(['students.read']);
  });

  it('keeps the token role when the resolver has no database role (tests, systemResolver)', async () => {
    const plain: PermissionResolver = async () => ['students.read'];
    const user = await run(plain, { [PERMISSION]: 'students.read' });
    expect(user?.role).toBe('admin');
  });

  it('keeps the token role with no permissions when the lookup fails on a signed-in route', async () => {
    const failing: PermissionResolver = Object.assign(async () => [], {
      access: async () => Promise.reject(new Error('db down')),
    });
    const teacher: AuthUser = { id: 'u1', email: null, role: 'teacher' };
    const user = await run(failing, { [SIGNED_IN]: true }, teacher);
    expect(user).toMatchObject({ role: 'teacher', permissions: [] });
  });
});
