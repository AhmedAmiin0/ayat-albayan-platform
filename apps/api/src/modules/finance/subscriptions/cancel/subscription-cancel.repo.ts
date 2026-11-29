import type { LessonStatus } from '@ab/catalog';
import type { CancelBlock } from '@ab/money';
import { Inject, Injectable } from '@nestjs/common';
import type { PostgrestError } from '@supabase/supabase-js';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { afterCursor } from '@/common/db/page';
import { pgError, raisedAs, type PgErrorMap } from '@/common/db/errors';
import { conflict, notFound } from '@/common/http/errors';

const CANCELLED_LESSONS = '(cancelled_by_teacher,cancelled_by_admin)';
const BOOKABLE: LessonStatus[] = ['scheduled', 'confirmed'];
const GUARD_BLOCKS: readonly CancelBlock[] = ['has_payments', 'has_lessons', 'has_commission'];
/** cancel_unused_package's own raises (P0001): an unknown package is 404, the rest 409. */
const CANCEL_ERRORS: PgErrorMap = {
  raised: {
    ...raisedAs(['subscription_not_found'], notFound),
    ...raisedAs(['course_unattributed'], conflict),
  },
};
const answerSchema = z.object({ cancelled_lessons: z.array(z.string()) });
const cancelledLessons = (data: unknown): string[] => answerSchema.parse(data).cancelled_lessons;

/** A refusal the function or the guard trigger raised, as the 409 code; null for anything else. */
function blockOf(error: PostgrestError): CancelBlock | null {
  const code = error.message.split(':')[0] ?? '';
  const guard = error.code === '23514' ? GUARD_BLOCKS.find((b) => b === code) : undefined;
  return guard ?? (error.message === 'already_cancelled' ? 'already_cancelled' : null);
}

type CancelWrite = { id: string; actorId: string; reason: string | null };
/** The package being cancelled, as ordered by subscription_commission_kind: (created_at, id). */
type LaterOf = { id: string; studentId: string; createdAt: string };
/** The ids of the cancelled lessons; or the block the function or the DB guard raised (934). */
type CancelResult = { block: CancelBlock; cancelled?: never } | { block: null; cancelled: string[] };
export interface LessonCounts {
  booked: number;
  held: number;
}

/** Reads and the one write (service role; the controllers guard). */
@Injectable()
export class SubscriptionCancelRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * The lessons on the rules of the package (schedule_rules.subscription_id, 470): `booked` are the
   * open future ones the cancel takes with it (cancel_unused_package), `held` every other lesson not
   * cancelled (held, or past and not reported), which keeps the package.
   */
  async lessonCounts(subscriptionId: string, now: Date): Promise<LessonCounts> {
    const of = () =>
      this.db
        .from('lessons')
        .select('id, rule:schedule_rules!lessons_rule_id_fkey!inner(subscription_id)', { count: 'exact', head: true })
        .eq('rule.subscription_id', subscriptionId);
    const open = await of().not('status', 'in', CANCELLED_LESSONS);
    if (open.error) throw pgError(open.error);
    const booked = await of().in('status', BOOKABLE).gte('starts_at', now.toISOString());
    if (booked.error) throw pgError(booked.error);
    const all = open.count ?? 0;
    const ahead = booked.count ?? 0;
    return { booked: ahead, held: all - ahead };
  }

  /**
   * A later live priced package of the student, by (created_at, id), already has an assistant commission:
   * it was kinded 'renewal' because of this one, so cancelling would never earn the 'first' (409 has_commission).
   */
  async laterCommission(sub: LaterOf): Promise<boolean> {
    const live = this.db
      .from('subscriptions')
      .select('id')
      .eq('student_id', sub.studentId)
      .gt('price', 0)
      .neq('status', 'cancelled');
    const after = { at: sub.createdAt, id: sub.id };
    const later = await afterCursor(live, { column: 'created_at', ascending: true }, after);
    if (later.error) throw pgError(later.error);
    const ids = later.data.map((r) => r.id);
    if (ids.length === 0) return false;
    const { count, error } = await this.db.from('assistant_commissions').select('id', { count: 'exact', head: true }).in('subscription_id', ids);
    if (error) throw pgError(error);
    return (count ?? 0) > 0;
  }

  /**
   * cancel_unused_package: the package, its active rules and its open future lessons in one
   * transaction; the DB guard re-checks money, held lessons and commission and rolls all back.
   */
  async cancel(w: CancelWrite): Promise<CancelResult> {
    const p = { subscription_id: w.id, actor: w.actorId, reason: w.reason };
    const { data, error } = await this.db.rpc('cancel_unused_package', { p });
    const block = error ? blockOf(error) : null;
    if (block) return { block };
    if (error) throw pgError(error, CANCEL_ERRORS);
    return { block: null, cancelled: cancelledLessons(data) };
  }
}
