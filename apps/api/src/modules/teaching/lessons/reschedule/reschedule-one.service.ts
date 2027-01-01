import { isOpenLesson } from '@ab/schedule';
import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ConflictChecker } from '@/modules/teaching/scheduling/conflicts/conflict-checker';
import { conflict } from '@/common/http/errors';
import { TeacherFit, TeachersRepo } from '@/modules/people/teachers';
import { confirmationMessages, forMessages } from '@/modules/teaching/lessons/status/confirmation-messages';
import { studentIdsOf, type LessonRow } from '@/modules/teaching/lessons/store/lesson-row';
import { LessonStore } from '@/modules/teaching/lessons/store/lesson-store';
import { invalidTransition } from '@/modules/teaching/lessons/status/transition';
import {
  assertSeenTime,
  isSameStart,
  linkWith,
  movedNotice,
  movedTo,
  namedIn,
  standInMarks,
  type Holder,
  type MoveOne,
  type RescheduleOneInput,
} from './one';

interface MovedTo {
  id: string;
  starts_at: string;
  teacher_id: string;
  override_reason: string | null;
}
/** `after`: where it went, the clash override and the move reason (docs/47). */
const auditOf = (old: LessonRow, next: MovedTo, reason: string | undefined) => ({
  entity: 'lessons',
  entityId: old.id,
  action: 'reschedule',
  before: { status: old.status, starts_at: old.starts_at, teacher_id: old.teacher_id },
  after: {
    lesson_id: next.id,
    starts_at: next.starts_at,
    teacher_id: next.teacher_id,
    override_reason: next.override_reason,
    reason: reason ?? null,
  },
});

/** The optional reason (docs/47) is kept as cancel_reason; absent when none was given. */
const movedAway = (old: LessonRow, reason: string | undefined) => ({
  id: old.id,
  from_status: old.status,
  to_status: 'rescheduled' as const,
  chargeable: false,
  ...(reason ? { cancel_reason: reason } : {}),
});

/** The lesson's own teacher and start: no move at all, so nobody is told of one. */
const isUnmoved = (old: LessonRow, { teacherId = old.teacher_id, startsAt }: MoveOne) =>
  teacherId === old.teacher_id && isSameStart(old, startsAt);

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

  async reschedule(input: RescheduleOneInput): Promise<string> {
    const { body, actor } = input;
    const old = await this.store.get(input.lessonId);
    if (!isOpenLesson(old.status)) throw invalidTransition(old.status, 'reschedule');
    assertSeenTime(old, body);
    if (isUnmoved(old, body)) return old.id;
    const teacherId = body.teacherId ?? old.teacher_id;
    const holder = await this.holderOf(old, teacherId);
    const proposed = movedTo(old, body.startsAt);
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
      meeting_link: holder.meeting_link,
      override_reason: conflicts.length > 0 ? (body.override?.reason ?? null) : null,
      rescheduled_from_id: old.id,
      student_ids: studentIds,
      ...standInMarks(old, input),
    };
    const told = { ...next, ...namedIn(input, holder) };
    const contacts = await this.store.queries.contacts(studentIds);
    const auto = await this.store.queries.meetingLinkAuto({ teacherId });
    await this.store.commit({
      change: {
        actor: actor.id,
        changes: [movedAway(old, body.reason)],
        lessons: [next],
        messages: confirmationMessages(forMessages(told, auto), contacts),
        ...input.waiting,
      },
      audit: auditOf(old, next, body.reason),
      transition: { from: old.status, event: 'reschedule' },
      notice: movedNotice(old, next.id, input),
    });
    return next.id;
  }

  /**
   * Same link as before unless the lesson changes hands (linkWith); 404 for an unknown teacher. The
   * rule for girls is asked only then (409 gender_rule, R-OPEN-01), and not when the lesson goes
   * back to the teacher it is kept for: that pair is as old as the lesson.
   */
  private async holderOf(old: LessonRow, teacherId: string): Promise<Holder> {
    if (teacherId === old.teacher_id) return { meeting_link: old.meeting_link };
    const teacher = await this.teachers.get(teacherId);
    if (!teacher) throw new NotFoundException();
    if (teacher.id !== old.stand_in_for)
      await this.fit.assertPair({ teacherId, studentIds: studentIdsOf(old) });
    return { display_name_ar: teacher.display_name_ar, meeting_link: linkWith(teacher, old) };
  }
}
