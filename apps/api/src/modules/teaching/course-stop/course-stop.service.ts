import type { CourseStopPreview, CourseStopRequest, CourseStopResult } from '@ab/shared';
import { Injectable, Logger } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { LessonEvents } from '@/common/infra/events/lesson-events';
import { conflict, errorCode } from '@/common/http/errors';
import { throwShared } from '@/common/rules/course-tie';
import { MoneyWrites } from '@/modules/finance/subscriptions';
import { endedStandInNotices } from '@/modules/teaching/schedule-notices';
import { CourseStopRepo } from './course-stop.repo';
import { storedOwed, toResult, toStopped, type StopPlan } from './course-stop.mapper';
import { StopRefundGate, type OwedDecision, type RefundSub } from './refund';

interface PreviewInput {
  studentId: string;
  /** Absent: the student's current package (a sales file of a student not hers). */
  subscriptionId?: string | undefined;
  user: AuthUser;
}

interface StopInput {
  studentId: string;
  body: CourseStopRequest;
  actor: AuthUser;
}

/**
 * Stops the course but keeps the money, in one transaction (migration 991); silent on purpose, but
 * for whoever stands in for one of its lessons (docs/83-hr.md §5.7).
 */
@Injectable()
export class CourseStop {
  private readonly log = new Logger(CourseStop.name);

  constructor(
    private readonly repo: CourseStopRepo,
    private readonly writes: MoneyWrites,
    private readonly events: LessonEvents,
    private readonly refunds: StopRefundGate,
  ) {}

  /** The sheet's lines; `refund` only for a holder of subscriptions.refund. */
  async preview(input: PreviewInput): Promise<CourseStopPreview> {
    const { studentId, subscriptionId } = input;
    const sub = subscriptionId
      ? await this.repo.subscription(subscriptionId, studentId)
      : await this.repo.current(studentId);
    const stopped = toStopped(sub);
    const [plan, paid] = await Promise.all([
      this.repo.plan(sub.id, new Date()),
      this.repo.paid(sub),
    ]);
    if (stopped === null) await this.assertOwn(plan);
    const live = stopped === null;
    const subRef = { id: sub.id, studentId, currency: sub.currency };
    const [refund, owe, starts] = await Promise.all([
      this.refunds.preview(input.user, subRef),
      this.refunds.owe(subRef),
      this.repo.starts(plan.lessons.map((l) => l.id)),
    ]);
    return {
      subscriptionId: sub.id,
      futureLessons: live ? plan.lessons.length : 0,
      futureStarts: starts,
      activeRules: live ? plan.rule_ids.length : 0,
      paid,
      currency: sub.currency,
      refund: refund.refund,
      refundUnavailable: refund.unavailable,
      owe,
      stopped,
    };
  }

  /** 409 course_unattributed, with who shares the course when a student does (R-SCH-14). */
  private async assertOwn(plan: StopPlan): Promise<void> {
    throwShared(await this.repo.tie(plan));
    if (plan.unattributed) throw conflict('course_unattributed');
  }

  /** Shared since the sheet opened: the refusal names the student as the sheet would. */
  private async refused(error: unknown, subscriptionId: string): Promise<never> {
    if (errorCode(error) === 'course_unattributed')
      await this.assertOwn(await this.repo.plan(subscriptionId, new Date()));
    throw error;
  }

  async stop({ studentId, body, actor }: StopInput): Promise<CourseStopResult> {
    const sub = await this.repo.subscription(body.subscriptionId, studentId);
    const ref = { id: sub.id, studentId, currency: sub.currency };
    const stored = storedOwed(sub, body.clientRequestId);
    const plan = body.refund ? await this.refundPlan({ ref, body, actor, stored }) : null;
    const owe = { sub: ref, ask: body.owe, stored };
    const owed = plan?.owed ?? (await this.refunds.decide(actor, owe));
    const call = { subscriptionId: body.subscriptionId, studentId, actorId: actor.id, owed };
    const row = await this.repo
      .stop({ ...call, requestId: body.clientRequestId, reason: body.reason })
      .catch((error: unknown) => this.refused(error, sub.id));
    // Again on a replay (all idempotent): a crash after the commit never loses the follow-ups.
    await this.events.changed(row.cancelled_lessons);
    await this.tellStandIns(row.cancelled_lessons, actor.id);
    const entry = { actorId: actor.id, entity: 'subscriptions', entityId: body.subscriptionId };
    await this.writes.recorded({ ...entry, action: 'cancel' }, studentId);
    const reason = body.reason;
    const refund = plan
      ? await this.refunds.execute({ plan, actor: { id: actor.id, reason } })
      : null;
    return toResult(body.subscriptionId, row, refund);
  }

  /**
   * All the lessons that went, whatever the hour is by now: a replay then names the same one, and
   * the keys of its notice let nothing ring twice. A failure never holds up the money.
   */
  private async tellStandIns(lessonIds: readonly string[], actorId: string): Promise<void> {
    try {
      const lost = await this.repo.standIns(lessonIds);
      const notices = endedStandInNotices({ lost, actorId });
      await Promise.all(notices.map((notice) => this.events.scheduleChanged(notice)));
    } catch (e) {
      this.log.warn(`stand-in notice failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  /** Refund checks; the chosen amount is at most the net paid. */
  private refundPlan(input: {
    ref: RefundSub;
    body: CourseStopRequest;
    actor: AuthUser;
    stored: OwedDecision | null;
  }) {
    const { ref, body, actor, stored } = input;
    const ask = body.refund ?? { choice: 'unattended' as const };
    return this.refunds.plan(actor, { sub: ref, requestId: body.clientRequestId, ask, stored });
  }
}
