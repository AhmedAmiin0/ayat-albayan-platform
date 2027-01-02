import {
  cancelBlock,
  type CancelBlock,
  type SubscriptionCancel as CancelBody,
  type SubscriptionView,
} from '@ab/money';
import type { CourseTie } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { LessonEvents } from '@/common/infra/events/lesson-events';
import { conflict } from '@/common/http/errors';
import { MoneyWrites } from '@/modules/finance/subscriptions/money/money-writes';
import { SubscriptionsService } from '@/modules/finance/subscriptions/shared/subscriptions.service';
import { SubscriptionCancelRepo } from './subscription-cancel.repo';

type CancelInput = CancelBody & { actorId: string; now?: Date };

/** Why the package may not be cancelled (null: it may) and the booked lessons that go with it. */
interface CancelCheck {
  block: CancelBlock | null;
  booked: number;
  /** course_unattributed: who shares the course. */
  shared: CourseTie | null;
}

/** The cancelled package and how many booked lessons were cancelled with it. */
interface CancelOutcome {
  subscription: SubscriptionView;
  cancelledLessons: number;
}

/**
 * Never deletes: 409 when payments, held lessons or a commission depend on it; audited. Its booked
 * future lessons and rules end with it in one transaction (cancel_unused_package).
 */
@Injectable()
export class SubscriptionCancel {
  constructor(
    private readonly subs: SubscriptionsService,
    private readonly queries: SubscriptionCancelRepo,
    private readonly writes: MoneyWrites,
    private readonly events: LessonEvents,
  ) {}

  /** 404 subscription_not_found; the sales route checks the package's student before cancelling. */
  view(id: string): Promise<SubscriptionView> {
    return this.subs.get(id);
  }

  /** The cancel's own check: the 409 code it would answer, or null, and the lessons it cancels. */
  async check(before: SubscriptionView, now: Date = new Date()): Promise<CancelCheck> {
    const counts = await this.queries.lessonCounts(before.id, now);
    const block = await this.ownBlock(before, counts.held);
    const shared = block === null ? await this.queries.tie(before.id) : null;
    return { block: shared ? 'course_unattributed' : block, booked: counts.booked, shared };
  }

  /** What of the package itself stands in the way: its money, its lessons, a later commission. */
  private async ownBlock(
    before: SubscriptionView,
    heldLessons: number,
  ): Promise<CancelBlock | null> {
    const held = heldLessons + before.balance.lessons_used;
    const later = { id: before.id, studentId: before.student.id, createdAt: before.created_at };
    const laterCommission = before.price > 0 && (await this.queries.laterCommission(later));
    const base = cancelBlock({ status: before.status, paid: before.paid, held, laterCommission });
    const paused = base === null && (await this.queries.pausedRules(later));
    return paused ? 'has_lessons' : base;
  }

  async cancel(before: SubscriptionView, input: CancelInput): Promise<CancelOutcome> {
    const { block, booked, shared } = await this.check(before, input.now);
    if (block) throw conflict(block, { ...shared });
    if (booked > 0 && input.lessons !== booked) throw conflict('has_lessons');
    const write = { id: before.id, actorId: input.actorId, reason: input.reason ?? null };
    const result = await this.queries.cancel(write);
    if (result.block) throw conflict(result.block);
    const lessons = result.cancelled;
    const was = {
      status: before.status,
      price: before.price,
      paid: before.paid,
      lessons_total: before.lessons_total,
    };
    const audit = {
      actorId: input.actorId,
      entity: 'subscriptions',
      entityId: before.id,
      action: 'cancel',
      before: was,
      after: { status: 'cancelled', cancelled_lessons: lessons },
    };
    await this.events.changed(lessons);
    await Promise.all(lessons.map((lessonId) => this.tell(lessonId, input.actorId)));
    await this.writes.done(audit, before.student.id);
    return { subscription: await this.subs.get(before.id), cancelledLessons: lessons.length };
  }

  /** The teacher hears each slot go; the family of a package made by mistake is not told. */
  private tell(lessonId: string, actorId: string): Promise<void> {
    return this.events.scheduleChanged({
      kind: 'lesson_cancelled',
      lessonId,
      actorId,
      audience: 'teacher',
    });
  }
}
