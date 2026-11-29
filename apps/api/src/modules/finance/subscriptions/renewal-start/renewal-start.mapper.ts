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

function toStartPackage(row: StartRow, s: StartSources): StartPackage {
  const balance = s.balances.get(row.id);
  const before = row.lessons_used_before;
  const used = balance?.lessons_used ?? before;
  return {
    id: row.id,
    status: row.status,
    package: row.package,
    duration: row.duration,
    lessons_total: row.lessons_total,
    starts_on: row.starts_on,
    remaining: balance?.remaining ?? row.lessons_total - before,
    used_here: Math.max(0, used - before),
    ends_on: lastLessonDay(balance) ?? s.courseEnds.get(row.id) ?? null,
  };
}

export const toStartPackages = (rows: readonly Tables<'subscriptions'>[], s: StartSources): StartPackage[] =>
  rows.map((row) => toStartPackage(row, s));
