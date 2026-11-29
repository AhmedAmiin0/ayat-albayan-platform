import type { Tables } from '@ab/db';
import type { StartPackage } from '@ab/money';
import { localDateIn, RIYADH_TZ } from '@ab/time';
import type { BalanceRow } from '@/modules/finance/subscriptions/money/balance.repo';
import type { StartRow, StartSources } from './renewal-start.types';

// A package's end for the renewal rule: the academy day of its last lesson (held, else the
// projected one of v_subscription_balance), else its course's last rule day.

const dayOf = (instant: string | null): string | null =>
  instant === null ? null : localDateIn(new Date(instant), RIYADH_TZ);

const lastLessonDay = (b: BalanceRow | undefined): string | null =>
  dayOf(b?.ended_at ?? b?.projected_end_at ?? null);

/** Lessons counted on the platform: the view's count minus the ones used before it. */
const usedHere = (row: StartRow, b: BalanceRow | undefined): number =>
  Math.max(0, (b?.lessons_used ?? row.lessons_used_before) - row.lessons_used_before);

const remainingOf = (row: StartRow, b: BalanceRow | undefined): number =>
  b?.remaining ?? row.lessons_total - row.lessons_used_before;

function toStartPackage(row: StartRow, s: StartSources): StartPackage {
  const balance = s.balances.get(row.id);
  return {
    id: row.id,
    status: row.status,
    package: row.package,
    duration: row.duration,
    lessons_total: row.lessons_total,
    starts_on: row.starts_on,
    remaining: remainingOf(row, balance),
    used_here: usedHere(row, balance),
    ends_on: lastLessonDay(balance) ?? s.courseEnds.get(row.id) ?? null,
  };
}

export const toStartPackages = (
  rows: readonly Tables<'subscriptions'>[],
  s: StartSources,
): StartPackage[] => rows.map((row) => toStartPackage(row, s));
