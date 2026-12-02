import { refundedIn, type StudentBalanceView } from '@ab/money';
import type { ThreadPeople } from '@ab/shared';
import type { Db } from '@/common/db/db.module';
import type { BalanceRepo } from '@/modules/finance/subscriptions/money/balance.repo';
import type { PackagesService } from '@/modules/finance/subscriptions/money/packages.service';
import { rows } from '@/common/db/errors';
import { familyTags, toThreadStudent, type FamilyTag } from './thread-people.mapper';
import type { ThreadRow } from '@/modules/messaging/inbox/threads/threads.mapper';

interface PeopleDeps {
  db: Db;
  packages: PackagesService;
  balances: BalanceRepo;
}

const STUDENTS = 'id, code, name, status, teacher:teachers(display_name_ar)';

/**
 * GET /threads/:phone `people` (R-SUB-01): the v_threads row's guardian and lead, and every student
 * of the guardian (oldest first) with their newest package. No guardian → no students.
 */
/** A thread's row, or a number with no message yet (KnownNumber). */
export type PeopleOf = Pick<ThreadRow, 'guardian_id' | 'guardian_name' | 'lead_id' | 'lead_status'>;

export async function threadPeople(deps: PeopleDeps, row: PeopleOf | null): Promise<ThreadPeople> {
  const guardian = row?.guardian_id ? { id: row.guardian_id, name: row.guardian_name ?? '' } : null;
  const lead =
    row?.lead_id && row.lead_status ? { id: row.lead_id, status: row.lead_status } : null;
  if (!guardian) return { guardian, lead, students: [] };
  const data = rows(
    await deps.db
      .from('students')
      .select(STUDENTS)
      .eq('guardian_id', guardian.id)
      .order('created_at'),
  );
  const balances = await deps.packages.studentBalances(data);
  const refunded = await refundsOf(deps.db, balances.map(([, balance]) => balance));
  const students = balances.map(([s, balance]) => toThreadStudent(s, balance, refunded));
  return { guardian, lead, students };
}

/** Each newest package's refunds in its own currency, one read for the family (DATA-2). */
async function refundsOf(
  db: Db,
  balances: readonly StudentBalanceView[],
): Promise<Map<string, number>> {
  const subs = balances.flatMap((b) => (b.current ? [b.current] : []));
  if (subs.length === 0) return new Map(); // .in() with no ids is a PostgREST error
  const data = rows(
    await db
      .from('payments')
      .select('subscription_id, amount, currency, kind')
      .eq('kind', 'refund')
      .in('subscription_id', subs.map((s) => s.id)),
  );
  const own = (id: string) => data.filter((p) => p.subscription_id === id);
  return new Map(subs.map((s) => [s.id, refundedIn(own(s.id), s.currency)]));
}

/** H1: the page's guardians' tags (familyTags, ring at `threshold`), one read for the page. */
export async function familyTagsOf(
  deps: PeopleDeps,
  guardianIds: readonly string[],
  threshold: number,
): Promise<Map<string, FamilyTag>> {
  const ids = [...new Set(guardianIds)];
  if (ids.length === 0) return new Map(); // .in() with no ids is a PostgREST error
  const data = rows(
    await deps.db
      .from('students')
      .select('id, guardian_id, subscriptions(id, status)')
      .in('guardian_id', ids),
  );
  const balances = await deps.balances.forStudents(data.map((s) => s.id));
  return familyTags(data, balances, threshold);
}
