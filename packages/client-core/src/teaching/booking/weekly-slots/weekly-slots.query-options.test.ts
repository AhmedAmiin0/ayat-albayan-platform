import { bookingRoutes, salesBookingRoutes } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import {
  salesWeeklySlotsKeys,
  salesWeeklySlotsQueryOptions,
  weeklySlotsKeys,
  weeklySlotsQueryOptions,
} from './weekly-slots.query-options';

const TEACHER = '33333333-3333-4333-8333-333333333333';
const STUDENT = '11111111-1111-4111-8111-111111111111';
const QUERY = {
  teacherId: TEACHER,
  durationMin: 45,
  studentIds: STUDENT,
  tz: 'Africa/Cairo',
  from: '2026-12-20',
  weeks: 8,
};
const ASKED = `teacherId=${TEACHER}&durationMin=45&studentIds=${STUDENT}`;
const TAIL = 'tz=Africa%2FCairo&from=2026-12-20&weeks=8';

describe('weekly slots queryOptions (docs/75)', () => {
  it('asks the admin read under its route key', async () => {
    const call = vi.fn().mockResolvedValue({ days: [] });
    const q = weeklySlotsQueryOptions(call, QUERY);
    expect(q.queryKey).toEqual(bookingRoutes.weeklySlots.key.of(QUERY));
    expect(q.queryKey.slice(0, weeklySlotsKeys.all.length)).toEqual([...weeklySlotsKeys.all]);
    await q.queryFn();
    const path = `/booking/weekly-slots?${ASKED}&${TAIL}`;
    expect(call).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET', path }));
  });

  it('asks the assistant’s read under /sales, keyed apart from the admin’s', async () => {
    const call = vi.fn().mockResolvedValue({ days: [] });
    const q = salesWeeklySlotsQueryOptions(call, QUERY);
    expect(q.queryKey).toEqual(salesBookingRoutes.weeklySlots.key.of(QUERY));
    expect(q.queryKey).not.toEqual(weeklySlotsQueryOptions(call, QUERY).queryKey);
    expect(q.queryKey.slice(0, salesWeeklySlotsKeys.all.length)).toEqual([
      ...salesWeeklySlotsKeys.all,
    ]);
    await q.queryFn();
    const path = `/sales/booking/weekly-slots?${ASKED}&${TAIL}`;
    expect(call).toHaveBeenCalledWith(expect.objectContaining({ path }));
  });

  it('keeps the grid fresh for half a minute', () => {
    expect(weeklySlotsQueryOptions(vi.fn(), QUERY).staleTime).toBe(30_000);
    expect(salesWeeklySlotsQueryOptions(vi.fn(), QUERY).staleTime).toBe(30_000);
  });
});
