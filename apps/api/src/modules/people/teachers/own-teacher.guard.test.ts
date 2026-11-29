import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ROLE_USERS } from '@/common/auth/auth.fakes';
import type { AuthUser } from '@/common/auth/verify-token';
import { OwnTeacherGuard } from './own-teacher.guard';
import type { TeachersRepo } from './teachers.repo';

const OWN_ROW = 'tc000000-0000-4000-8000-0000000000c1';

function guardFor(rowOfProfile: string | null) {
  const idByProfile = vi.fn().mockResolvedValue(rowOfProfile);
  const guard = new OwnTeacherGuard({ idByProfile } as unknown as TeachersRepo);
  return { guard, idByProfile };
}

function ctxOf(user: AuthUser | undefined, id?: string): ExecutionContext {
  const req = { user, params: { id } };
  return {
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
}

describe('OwnTeacherGuard (R-TCH-02)', () => {
  it('lets an admin read any teacher without a lookup', async () => {
    const { guard, idByProfile } = guardFor(null);
    await expect(guard.canActivate(ctxOf(ROLE_USERS.admin, OWN_ROW))).resolves.toBe(true);
    expect(idByProfile).not.toHaveBeenCalled();
  });

  it('lets a teacher read the row of their own profile', async () => {
    const { guard, idByProfile } = guardFor(OWN_ROW);
    await expect(guard.canActivate(ctxOf(ROLE_USERS.teacher, OWN_ROW))).resolves.toBe(true);
    expect(idByProfile).toHaveBeenCalledWith(ROLE_USERS.teacher?.id);
  });

  it('refuses a teacher on another teacher row', async () => {
    const { guard } = guardFor('tc000000-0000-4000-8000-0000000000c2');
    await expect(guard.canActivate(ctxOf(ROLE_USERS.teacher, OWN_ROW))).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('refuses a teacher without an id, a teacher with no row and any other role', async () => {
    await expect(guardFor(null).guard.canActivate(ctxOf(ROLE_USERS.teacher))).rejects.toThrow(
      ForbiddenException,
    );
    const noRow = guardFor(null).guard;
    await expect(noRow.canActivate(ctxOf(ROLE_USERS.teacher, OWN_ROW))).rejects.toThrow(
      ForbiddenException,
    );
    const sales = guardFor(OWN_ROW).guard;
    await expect(sales.canActivate(ctxOf(ROLE_USERS.sales, OWN_ROW))).rejects.toThrow(
      ForbiddenException,
    );
    const anonymous = guardFor(OWN_ROW).guard;
    await expect(anonymous.canActivate(ctxOf(undefined, OWN_ROW))).rejects.toThrow(
      ForbiddenException,
    );
  });
});
