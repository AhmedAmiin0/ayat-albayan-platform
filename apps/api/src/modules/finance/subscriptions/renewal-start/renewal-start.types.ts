import type { Tables, TablesInsert } from '@ab/db';
import type { BalanceRow } from '@/modules/finance/subscriptions/money/balance.repo';

export type StartRow = Pick<
  Tables<'subscriptions'>,
  'id' | 'status' | 'package' | 'duration' | 'lessons_total' | 'lessons_used_before' | 'starts_on'
>;

export interface StartSources {
  balances: ReadonlyMap<string, BalanceRow>;
  courseEnds: ReadonlyMap<string, string>;
}

/** The new package as stored before its start is checked (subscriptionRow). */
export type NewPackage = Pick<
  TablesInsert<'subscriptions'>,
  'student_id' | 'package' | 'duration' | 'lessons_total' | 'starts_on' | 'lessons_used_before'
>;
