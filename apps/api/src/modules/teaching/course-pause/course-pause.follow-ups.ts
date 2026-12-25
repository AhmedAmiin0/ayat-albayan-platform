import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { LessonEvents } from '@/common/infra/events/lesson-events';
import { SubscriptionAlertsService } from '@/modules/finance/subscriptions';
import { CoursePauseLessonsBack } from './course-pause.lessons-back';
import type { RpcOut } from './course-pause.mapper';

/**
 * After a pause RPC commits (docs/11 §7b): the lessons back are booked and clash-checked
 * (CoursePauseLessonsBack), the balance alerts are told which lessons changed, and the student's
 * packages and status are recomputed (SubscriptionAlertsService: subscriptionStatusFor from the
 * neutral 'unpaid' a resume wrote; a paused package raises no alert). The pause and the resume each
 * tell the teacher and the family once; after a resume the balance alerts work as for any package
 * (a renewal reminder when lessons run low and automatic messages are on, owner rules R-SUB-02).
 */
@Injectable()
export class CoursePauseFollowUps {
  constructor(
    private readonly back: CoursePauseLessonsBack,
    private readonly alerts: SubscriptionAlertsService,
    private readonly audit: AuditService,
    private readonly events: LessonEvents,
  ) {}

  /** Returns how many clashes the lessons back have (0 for a start). */
  async after(out: RpcOut, actorId: string | null): Promise<number> {
    const clashes = await this.back.bookBack(out, actorId);
    await this.alerts.evaluateStudents([out.student_id], { actorId });
    return clashes;
  }

  /**
   * The teacher and the family hear it ONCE per pause (ScheduleNotices): a pause names the lessons
   * it took (never one lesson_cancelled each), a resume those it gave back (the first lesson back
   * is read after the lessons are booked again). A replay changes nothing (dedup keys).
   */
  async paused(out: RpcOut, actorId: string | null): Promise<void> {
    const lessonIds = [...out.cancelled, ...out.left];
    const pause = { pauseId: out.id, studentId: out.student_id, actorId };
    await this.events.scheduleChanged({ kind: 'course_paused', ...pause, lessonIds });
  }

  async resumed(out: RpcOut, actorId: string | null): Promise<void> {
    const lessonIds = [...out.reopened, ...out.rejoined];
    const pause = { pauseId: out.id, studentId: out.student_id, actorId };
    await this.events.scheduleChanged({ kind: 'course_resumed', ...pause, lessonIds });
  }

  /**
   * The last day of an open pause moved. The teacher and the family know of the pause; whoever
   * stands in for a lesson it now takes or gives back does not (docs/81 §5.7).
   */
  async endMoved(out: RpcOut, actorId: string | null): Promise<void> {
    const endMovedAt = new Date().toISOString();
    const pause = { pauseId: out.id, studentId: out.student_id, actorId, endMovedAt };
    const taken = [...out.cancelled, ...out.left];
    const back = [...out.reopened, ...out.rejoined];
    if (taken.length > 0)
      await this.events.scheduleChanged({ kind: 'course_paused', ...pause, lessonIds: taken });
    if (back.length > 0)
      await this.events.scheduleChanged({ kind: 'course_resumed', ...pause, lessonIds: back });
  }

  /**
   * Old package-only pauses lifted (CoursePauseService.resume): each audited, then the packages and
   * student recomputed once.
   */
  async liftedLegacy(input: { studentId: string; subscriptionIds: readonly string[]; actorId: string }): Promise<void> {
    const after = { status: 'unpaid', via: 'course_resume_legacy' };
    for (const entityId of input.subscriptionIds)
      await this.audit.record({ actorId: input.actorId, entity: 'subscriptions', entityId, action: 'update', before: { status: 'paused' }, after });
    await this.alerts.evaluateStudents([input.studentId], { actorId: input.actorId });
  }
}
