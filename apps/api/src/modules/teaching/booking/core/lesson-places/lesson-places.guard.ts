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
import type { PlaceLesson, TargetLesson } from './lesson-places.types';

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

  /** 403 not_your_student for an assistant, 404 student_not_found. */
  async student(studentId: string, user: AuthUser): Promise<BookingStudent> {
    assertOwnStudents([studentId], isSales(user) ? await this.scope.of(user) : null);
    const [student] = await this.reads.booking.students([studentId]);
    if (!student) throw notFound('student_not_found');
    return student;
  }

  /**
   * 409 gender_rule, asked of every teacher of the lessons, or student_clash with the clashes: also
   * against lessons the student's other weekly rules have not made yet, which the database cannot
   * see. The teacher's hour is taken by this very lesson, so only the student's week is asked.
   */
  async assertFree({ lesson, studentId, targets }: NewPlace): Promise<void> {
    const teacherId = lesson.teacher_id;
    const teachers = await this.teachersOf(lesson, targets);
    await Promise.all(
      teachers.map((id) => this.fit.assertPair({ teacherId: id, studentIds: [studentId] })),
    );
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

  private async teachersOf(lesson: PlaceLesson, targets: readonly TargetLesson[]) {
    const later = targets.map((t) => t.lesson_id).filter((id) => id !== lesson.id);
    const others = later.length > 0 ? await this.reads.places.teachersOf(later) : [];
    return [...new Set([lesson.teacher_id, ...others])];
  }
}
