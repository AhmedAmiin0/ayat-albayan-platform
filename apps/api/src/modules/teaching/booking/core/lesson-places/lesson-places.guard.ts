import { Injectable } from '@nestjs/common';
import { isSales } from '@/common/auth/roles';
import type { AuthUser } from '@/common/auth/verify-token';
import { conflict, notFound } from '@/common/http/errors';
import { TeacherFit } from '@/modules/people/teachers';
import { BookingRepo } from '@/modules/teaching/booking/core/booking.repo';
import type { BookingStudent } from '@/modules/teaching/booking/core/types';
import { SalesBookingScope } from '@/modules/teaching/booking/sales/booking/sales-booking.ownership';
import { assertOwnStudents } from '@/modules/teaching/booking/sales/booking/sales-booking.scope';
import { ConflictChecker } from '@/modules/teaching/scheduling';
import { LessonPlacesRepo } from './lesson-places.repo';
import type { PlaceLesson, RemoveInput, TargetLesson } from './lesson-places.types';

interface NewPlace {
  lesson: PlaceLesson;
  studentId: string;
  targets: readonly TargetLesson[];
}

@Injectable()
export class LessonPlaceReads {
  constructor(
    readonly booking: BookingRepo,
    readonly places: LessonPlacesRepo,
  ) {}
}

/** The guards of a booking, for one more student on a lesson that is booked already. */
@Injectable()
export class LessonPlaceGuard {
  constructor(
    private readonly reads: LessonPlaceReads,
    private readonly scope: SalesBookingScope,
    private readonly fit: TeacherFit,
    private readonly checker: ConflictChecker,
  ) {}

  /**
   * 404 lesson_not_found, also for an assistant whose own students are all elsewhere while the
   * ownership rule is enforced: another family's lesson is none of theirs to read or change.
   */
  async lesson(lessonId: string, user: AuthUser): Promise<PlaceLesson> {
    const own = isSales(user) ? await this.scope.of(user) : null;
    const lesson = await this.reads.places.lesson(lessonId);
    const isTheirs = own === null || lesson.student_ids.some((id) => own.studentIds.includes(id));
    if (!isTheirs) throw notFound('lesson_not_found');
    return lesson;
  }

  /**
   * The lesson a student leaves, as `lesson`. An assistant's same request sent again passes: it
   * took their last own student off, so the lesson is none of theirs any more; the write answers.
   */
  async leaving(ask: RemoveInput): Promise<void> {
    const isRepeat = isSales(ask.user) && (await this.reads.places.removedBefore(ask));
    if (!isRepeat) await this.lesson(ask.lessonId, ask.user);
  }

  /** 403 not_your_student for an assistant, 404 student_not_found. */
  async student(studentId: string, user: AuthUser): Promise<BookingStudent> {
    assertOwnStudents([studentId], isSales(user) ? await this.scope.of(user) : null);
    const [student] = await this.reads.booking.students([studentId]);
    if (!student) throw notFound('student_not_found');
    return student;
  }

  /**
   * 409 gender_rule, or student_clash with the clashes: also against lessons the student's other
   * weekly rules have not made yet, which the database cannot see. The teacher's hour is taken by
   * this very lesson, so only the student's week is asked.
   */
  async assertFree({ lesson, studentId, targets }: NewPlace): Promise<void> {
    const teacherId = lesson.teacher_id;
    await this.fit.assertPair({ teacherId, studentIds: [studentId] });
    const found = await this.checker.check({
      teacherId,
      studentIds: [studentId],
      proposed: targets.map((t) => ({
        starts_at: new Date(t.starts_at),
        ends_at: new Date(t.ends_at),
      })),
      excludeIds: targets.map((t) => t.lesson_id),
      excludeRuleIds: lesson.rule_id ? [lesson.rule_id] : [],
    });
    const conflicts = found.filter((c) => c.kind === 'student_busy');
    if (conflicts.length > 0) throw conflict('student_clash', { conflicts });
  }
}
