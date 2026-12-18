import type { Permission } from '@ab/catalog';
import { weeklySlotsQuerySchema } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import { errorCode } from '@/common/http/errors';
import type { SalesOwnership } from '@/modules/sales/sales/sales-ownership';
import type { WeeklySlotsService } from '@/modules/teaching/booking/plan/weekly';
import type { SalesBookingScope } from '@/modules/teaching/booking/sales/booking/sales-booking.ownership';
import { SalesWeeklySlots } from '@/modules/teaching/booking/sales/booking/sales-weekly-slots';

const MINE = 'c0000000-0000-4000-8000-000000000001';
const OTHER = 'c0000000-0000-4000-8000-000000000002';
const OWN: SalesOwnership = { leadIds: [], guardianIds: [], studentIds: [MINE], phones: [] };
const user = (permissions: Permission[]): AuthUser => {
  return { id: 'b1', email: null, role: 'sales', permissions };
};
const query = (studentIds?: string) =>
  weeklySlotsQuerySchema.parse({
    teacherId: 'a0000000-0000-4000-8000-000000000001',
    durationMin: 45,
    tz: 'Asia/Riyadh',
    from: '2026-12-20',
    weeks: 8,
    ...(studentIds ? { studentIds } : {}),
  });

function rig() {
  const scope = { of: vi.fn(async () => OWN) };
  const grid = { weekly: vi.fn(async () => ({ days: [] })) };
  const sales = new SalesWeeklySlots(
    scope as unknown as SalesBookingScope,
    grid as unknown as WeeklySlotsService,
  );
  return { sales, scope, grid };
}

describe('SalesWeeklySlots: the assistant’s days picker read', () => {
  it('her own student: the admin read, unchanged', async () => {
    const { sales, grid } = rig();
    await sales.weekly(query(MINE), user(['self.sales']));
    expect(grid.weekly).toHaveBeenCalledWith(query(MINE));
  });

  it('another assistant’s student: 403 not_your_student, nothing read', async () => {
    const { sales, grid } = rig();
    const failed = await sales.weekly(query(OTHER), user(['self.sales'])).catch((e: unknown) => e);
    expect(errorCode(failed)).toBe('not_your_student');
    expect(grid.weekly).not.toHaveBeenCalled();
  });

  it('sales.renew_any reads any student, without reading her scope', async () => {
    const { sales, grid, scope } = rig();
    await sales.weekly(query(OTHER), user(['self.sales', 'sales.renew_any']));
    expect(grid.weekly).toHaveBeenCalledTimes(1);
    expect(scope.of).not.toHaveBeenCalled();
  });

  it('no student named (a new lead’s days): the teacher’s grid, no scope read', async () => {
    const { sales, grid, scope } = rig();
    await sales.weekly(query(), user(['self.sales']));
    expect([grid.weekly.mock.calls.length, scope.of.mock.calls.length]).toEqual([1, 0]);
  });
});
