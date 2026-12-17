import { SCHEDULE_RULE_STATUSES } from '@ab/catalog';
import type { Tables } from '@ab/db';
import type { BalanceView } from '@ab/money';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { readChunked } from '@/common/db/read-all';

export type BalanceRow = BalanceView & { student_id: string; is_last: boolean };

/** A view row: every column is nullable in the generated types; null ids never happen. */
export function toBalance(r: Tables<'v_subscription_balance'>): BalanceRow | null {
  if (r.subscription_id === null || r.student_id === null) return null;
  return {
    subscription_id: r.subscription_id,
    student_id: r.student_id,
    lessons_total: r.lessons_total ?? 0,
    lessons_used: r.lessons_used ?? 0,
    remaining: r.remaining ?? 0,
    is_last: r.is_last ?? false,
    ended_at: r.ended_at,
    projected_end_at: r.projected_end_at,
  };
}

/** An unknown package (just created, view lag impossible but typed): only the lessons used before the platform. */
export function emptyBalance(sub: {
  id: string;
  lessons_total: number;
  lessons_used_before?: number;
}): BalanceView {
  const used = sub.lessons_used_before ?? 0;
  return {
    subscription_id: sub.id,
    lessons_total: sub.lessons_total,
    lessons_used: used,
    remaining: sub.lessons_total - used,
    ended_at: null,
    projected_end_at: null,
  };
}

/**
 * v_subscription_balance (migration 123; FIFO units, R-SUB-01/03). Service role only: under a
 * teacher's or guardian's RLS the view would give partial numbers.
 */
@Injectable()
export class BalanceRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async forSubscriptions(ids: readonly string[]): Promise<Map<string, BalanceRow>> {
    const data = await readChunked(ids, (chunk) =>
      this.db.from('v_subscription_balance').select('*').in('subscription_id', chunk),
    );
    const rows = data.map(toBalance).filter((r) => r !== null);
    return new Map(rows.map((r) => [r.subscription_id, r]));
  }

  async forStudents(studentIds: readonly string[]): Promise<BalanceRow[]> {
    const data = await readChunked(studentIds, (chunk) =>
      this.db.from('v_subscription_balance').select('*').in('student_id', chunk),
    );
    return data.map(toBalance).filter((r) => r !== null);
  }

  /** The last day of each package's course (the latest ends_on of its deciding rules). */
  async courseEnds(ids: readonly string[]): Promise<Map<string, string>> {
    const data = await readChunked(ids, (chunk) =>
      this.db
        .from('schedule_rules')
        .select('subscription_id, ends_on, status')
        .in('subscription_id', chunk)
        .not('ends_on', 'is', null),
    );
    return lastDays(data);
  }
}

/** A capped course rule; rows without a package or an end day are not a course's end. */
const ruleEnd = z.object({
  subscription_id: z.string().min(1),
  ends_on: z.iso.date(),
  status: z.enum(SCHEDULE_RULE_STATUSES),
});
type RuleEnd = z.infer<typeof ruleEnd>;

const isLive = (r: RuleEnd): boolean => r.status !== 'ended';

const capped = (rows: readonly unknown[]): RuleEnd[] =>
  rows.flatMap((r) => {
    const parsed = ruleEnd.safeParse(r);
    return parsed.success ? [parsed.data] : [];
  });

/**
 * A change stores a rule that never ran as ended on its own first day, which can fall after the
 * course's new end: a package's rules still live decide, else all of them (a finished course).
 */
const lastDays = (rows: readonly unknown[]): Map<string, string> => {
  const rules = capped(rows);
  const live = new Set(rules.filter(isLive).map((r) => r.subscription_id));
  const deciding = (r: RuleEnd): boolean => isLive(r) || !live.has(r.subscription_id);
  return rules.filter(deciding).reduce((ends, r) => {
    const later = r.ends_on > (ends.get(r.subscription_id) ?? '');
    return later ? ends.set(r.subscription_id, r.ends_on) : ends;
  }, new Map<string, string>());
};
