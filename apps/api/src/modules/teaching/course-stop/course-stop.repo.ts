import type { SubscriptionStatus } from '@ab/catalog';
import { currentPackage, netPaidIn } from '@ab/money';
import type { CourseTie } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import type { PostgrestError } from '@supabase/supabase-js';
import { DB, type Db } from '@/common/db/db.module';
import { conflict, notFound } from '@/common/http/errors';
import { maybe, pgError, raisedAs, rows, type PgErrorMap } from '@/common/db/errors';
import { readChunked } from '@/common/db/read-all';
import { namedTie } from '@/common/rules/course-tie';
import type { LostLesson } from '@/modules/teaching/schedule-notices';
import { stopPlan, stopRow, type StopPlan, type StopRow } from './course-stop.mapper';

/** The package a stop reads (subscriptions row). */
export interface StopSub {
  id: string;
  student_id: string;
  status: SubscriptionStatus;
  currency: string;
  cancelled_at: string | null;
  cancelled_by: string | null;
  cancel_reason: string | null;
  /** The stop's clientRequestId and its stored money decision (a replay plans from them). */
  stop_request_id: string | null;
  stop_owed_amount: number | null;
  stop_owed_choice: string | null;
}

/** stop_course's input (migration 991, the owed amount 20261106000100). */
interface StopCall {
  subscriptionId: string;
  studentId: string;
  requestId: string;
  actorId: string;
  reason: string;
  /** What the stopped course is owed for, as chosen (stored with the stamp). */
  owed: { amount: number; choice: string };
}

const STAMP = 'cancelled_at, cancelled_by, cancel_reason';
const STORED = 'stop_request_id, stop_owed_amount, stop_owed_choice';
const SUB = `id, student_id, status, currency, ${STAMP}, ${STORED}` as const;
/** stop_course's raised codes (P0001): an unknown package is 404, the others 409. */
const STOP_ERRORS: PgErrorMap = {
  raised: {
    ...raisedAs(['subscription_not_found'], notFound),
    ...raisedAs(['already_cancelled', 'course_unattributed', 'stop_mismatch'], conflict),
  },
};

/** stop_course / the guard's errors → HTTP. */
function stopError(error: PostgrestError): Error {
  if (error.code === '23514' && error.message.startsWith('has_future_lessons'))
    return conflict('has_future_lessons');
  return pgError(error, STOP_ERRORS);
}

/** The course stop's reads and one-transaction write; the route checks subscriptions.stop. */
@Injectable()
export class CourseStopRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** 404 subscription_not_found (also for another student's package). */
  async subscription(id: string, studentId: string): Promise<StopSub> {
    const data = maybe(await this.db.from('subscriptions').select(SUB).eq('id', id).maybeSingle());
    if (data?.student_id !== studentId) throw notFound('subscription_not_found');
    return data;
  }

  /** The student's current package (currentPackage: newest active, else newest live); 404 none. */
  async current(studentId: string): Promise<StopSub> {
    const data = rows(await this.db
      .from('subscriptions')
      .select(SUB)
      .eq('student_id', studentId)
      .order('starts_on', { ascending: false })
      .order('created_at', { ascending: false }));
    const sub = currentPackage(data);
    if (!sub) throw notFound('subscription_not_found');
    return sub;
  }

  /**
   * course_stop_plan: the rules a stop at `now` ends and the open lessons it cancels, found through
   * course_rules_of (a rule without subscription_id counts when it runs in the package's period).
   */
  async plan(subscriptionId: string, now: Date): Promise<StopPlan> {
    const args = { p_subscription: subscriptionId, p_at: now.toISOString() };
    const { data, error } = await this.db.rpc('course_stop_plan', args);
    if (error) throw pgError(error);
    return stopPlan(data);
  }

  /** The student who shares the course, from the plan; null while nobody does. */
  tie(plan: Pick<StopPlan, 'tie'>): Promise<CourseTie | null> {
    return namedTie(this.db, plan.tie);
  }

  /** The instants of these lessons, earliest first (the sheet lists what a stop cancels). */
  async starts(ids: readonly string[]): Promise<string[]> {
    if (ids.length === 0) return [];
    const data = rows(await this.db.from('lessons').select('starts_at').in('id', [...ids]));
    return data.map((l) => l.starts_at).sort();
  }

  /** Those of these lessons that somebody stands in for. */
  async standIns(ids: readonly string[]): Promise<LostLesson[]> {
    return readChunked(ids, (chunk) =>
      this.db
        .from('lessons')
        .select('id, starts_at, teacher_id, stand_in_for')
        .in('id', chunk)
        .not('stand_in_for', 'is', null),
    );
  }

  /** Net paid in the package currency: shown, never changed. */
  async paid(sub: Pick<StopSub, 'id' | 'currency'>): Promise<number> {
    const data = rows(await this.db
      .from('payments')
      .select('amount, kind, currency')
      .eq('subscription_id', sub.id));
    return netPaidIn(data, sub.currency);
  }

  /**
   * stop_course: the whole stop in one transaction (its stamp carries requestId, so a retry or a
   * double tap answers the first stop). 404 subscription_not_found, 409 already_cancelled /
   * course_unattributed / has_future_lessons.
   */
  async stop(c: StopCall): Promise<StopRow> {
    const p = {
      subscription_id: c.subscriptionId,
      student_id: c.studentId,
      client_request_id: c.requestId,
      actor: c.actorId,
      reason: c.reason,
      owed_amount: c.owed.amount,
      owed_choice: c.owed.choice,
    };
    const { data, error } = await this.db.rpc('stop_course', { p });
    if (error) throw stopError(error);
    return stopRow(data);
  }
}
