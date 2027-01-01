import { isOpenLesson, type RescheduleRequest } from '@ab/schedule';
import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { AuthUser } from '@/common/auth/verify-token';
import type { ScheduleChange } from '@/common/infra/events/lesson-events';
import { ConflictChecker } from '@/modules/teaching/scheduling/conflicts/conflict-checker';
import { conflict } from '@/common/http/errors';
import { TeacherFit, TeachersRepo } from '@/modules/people/teachers';
import { confirmationMessages, forMessages } from '@/modules/teaching/lessons/status/confirmation-messages';
import { studentIdsOf, type LessonRow } from '@/modules/teaching/lessons/store/lesson-row';
import { LessonStore } from '@/modules/teaching/lessons/store/lesson-store';
import { invalidTransition } from '@/modules/teaching/lessons/status/transition';

/** The teacher and the family hear the move (ScheduleNotices). */
function movedNotice(old: LessonRow, lessonId: string, actor: AuthUser): ScheduleChange {
  return { kind: 'lesson_rescheduled', lessonId, fromStartsAt: old.starts_at, actorId: actor.id };
}

/** The audit's `after`: where it went, the clash override and the move reason (docs/47). */
interface MovedTo {
  id: string;
  starts_at: string;
  teacher_id: string;
  override_reason: string | null;
}
const auditAfter = (next: MovedTo, reason: string | undefined) => ({
  lesson_id: next.id,
  starts_at: next.starts_at,
  teacher_id: next.teacher_id,
  override_reason: next.override_reason,
  reason: reason ?? null,
});

type One = Extract<RescheduleRequest, { scope: 'one' }>;

/** The optional reason (docs/47) is kept as cancel_reason; absent when none was given. */
const movedAway = (old: LessonRow, reason: string | undefined) => ({
  id: old.id,
  from_status: old.status,
  to_status: 'rescheduled' as const,
  chargeable: false,
  ...(reason ? { cancel_reason: reason } : {}),
});

/** The lesson's own teacher and start: no move at all, so nobody is told of one. */
const isUnmoved = (old: LessonRow, { teacherId = old.teacher_id, startsAt }: One) =>
  teacherId === old.teacher_id && Date.parse(startsAt) === Date.parse(old.starts_at);

type RescheduleOneInput = { lessonId: string; body: One; actor: AuthUser };

/**
 * Move one occurrence (R-SCH-07, docs/10 route 8 `one`): the old row becomes `rescheduled`
 * (chargeable false) and a new row with the same rule_id + rescheduled_from_id takes the new
 * time; students copied, confirmation queued, one transaction. A clash (including an occurrence
 * its rule will still generate there) blocks unless the admin gives an override reason. The moved
 * row never holds its rule's slot, so moving back to the old time works. Returns the new id, or
 * the same one, with nothing written, when neither the time nor the teacher changes.
 */
@Injectable()
export class RescheduleOneService {
  constructor(
    private readonly store: LessonStore,
    private readonly teachers: TeachersRepo,
    private readonly checker: ConflictChecker,
    private readonly fit: TeacherFit,
  ) {}

  async reschedule({ lessonId, body, actor }: RescheduleOneInput): Promise<string> {
    const old = await this.store.get(lessonId);
    if (!isOpenLesson(old.status)) throw invalidTransition(old.status, 'reschedule');
    if (isUnmoved(old, body)) return old.id;
    const teacherId = body.teacherId ?? old.teacher_id;
    const meetingLink = await this.linkFor(old, teacherId);
    const startsAt = new Date(body.startsAt);
    const duration = Date.parse(old.ends_at) - Date.parse(old.starts_at);
    const proposed = { starts_at: startsAt, ends_at: new Date(startsAt.getTime() + duration) };
    const studentIds = studentIdsOf(old);
    const conflicts = await this.checker.check({
      teacherId,
      studentIds,
      proposed: [proposed],
      excludeIds: [old.id],
    });
    if (conflicts.length > 0 && !body.override) throw conflict('conflict', { conflicts });
    const next = {
      id: randomUUID(),
      rule_id: old.rule_id,
      teacher_id: teacherId,
      starts_at: proposed.starts_at.toISOString(),
      ends_at: proposed.ends_at.toISOString(),
      meeting_link: meetingLink,
      override_reason: conflicts.length > 0 ? (body.override?.reason ?? null) : null,
      rescheduled_from_id: old.id,
      student_ids: studentIds,
    };
    const contacts = await this.store.queries.contacts(studentIds);
    const pkg = old.rule?.package ?? null;
    const auto = await this.store.queries.meetingLinkAuto({ teacherId, pkg });
    await this.store.commit({
      change: {
        actor: actor.id,
        changes: [movedAway(old, body.reason)],
        lessons: [next],
        messages: confirmationMessages(forMessages(next, auto), contacts),
      },
      audit: {
        entity: 'lessons',
        entityId: old.id,
        action: 'reschedule',
        before: { status: old.status, starts_at: old.starts_at, teacher_id: old.teacher_id },
        after: auditAfter(next, body.reason),
      },
      transition: { from: old.status, event: 'reschedule' },
      notice: movedNotice(old, next.id, actor),
    });
    return next.id;
  }

  /**
   * Same link as before: the lesson is the pair, so the rule for girls is not asked while the
   * teacher stays (R-OPEN-01). A substitute who may teach this student (409 gender_rule) brings
   * their own fixed link (R-LES-01, issue B8).
   */
  private async linkFor(old: LessonRow, teacherId: string): Promise<string | null> {
    if (teacherId === old.teacher_id) return old.meeting_link;
    const substitute = await this.teachers.get(teacherId);
    if (!substitute) throw new NotFoundException();
    await this.fit.assertPair({ teacherId, studentIds: studentIdsOf(old) });
    return substitute.meeting_link;
  }
}
