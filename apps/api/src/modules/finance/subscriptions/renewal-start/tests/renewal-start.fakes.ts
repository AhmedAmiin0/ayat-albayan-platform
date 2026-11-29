// Fixtures of the renewal start HTTP tests (test-only, excluded from the build).
import { TIER_PACKAGE_SIZE } from '@ab/money';
import {
  STUDENT_ID,
  subRow,
  WEEKLY_SA,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import type { Mocks } from '@/modules/finance/subscriptions/tests/test-app';

export const TODAY = '2026-11-29';
export const NOW = new Date(`${TODAY}T09:00:00Z`);
export const CURRENT_ID = '5b000000-0000-4000-8000-0000000000c2';
export const OPEN_ID = '5b000000-0000-4000-8000-0000000000d1';
/** The current package: paid, started on 2026-11-01, its last lesson on 2026-12-20 (Riyadh). */
export const CURRENT = subRow({ id: CURRENT_ID, status: 'active', starts_on: '2026-11-01' });
const CURRENT_BALANCE = {
  subscription_id: CURRENT_ID,
  student_id: STUDENT_ID,
  lessons_total: 4,
  lessons_used: 2,
  remaining: 2,
  is_last: true,
  ended_at: null,
  projected_end_at: '2026-12-20T15:00:00Z',
};
/** The same offer as the WEEKLY_SA quote, unpaid and untouched (a renewal saved before). */
export const openRenewal = (startsOn: string) =>
  subRow({
    id: OPEN_ID,
    status: 'unpaid',
    starts_on: startsOn,
    package: TIER_PACKAGE_SIZE.weekly,
    duration: WEEKLY_SA.duration,
    lessons_total: WEEKLY_SA.lessons,
  });

/** The student has CURRENT (plus `more`), read before the insert. */
export function withCurrent(m: Mocks, more: ReturnType<typeof subRow>[] = []): void {
  m.subs.forStudent.mockResolvedValue([CURRENT, ...more]);
  m.balances.forSubscriptions.mockResolvedValue(new Map([[CURRENT_ID, CURRENT_BALANCE]]));
}
