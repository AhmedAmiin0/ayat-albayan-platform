import {
  bookingTeacherOptionSchema,
  meetingModeOf,
  usesPlatform,
  type BookingTeacherOption,
} from '@ab/schedule';
import { HttpStatus, Injectable } from '@nestjs/common';
import { BookingRepo } from '@/modules/teaching/booking/core/booking.repo';
import type { BookingStudent } from '@/modules/teaching/booking/core/types';
import type { TeacherOptionsQuery } from '@ab/schedule';
import { TeacherOptionsRepo, type TeacherFilter } from './teacher-options.repo';
import { TeacherFit, TeachersRepo } from '@/modules/people/teachers';
import { httpError } from '@/common/http/errors';
import { asResponse } from '@/common/http/returns';

/**
 * GET /booking/teachers (R-SCH-06): active teachers of the program, filtered by gender — the
 * query's, else the student's teacher_gender_pref, else any — with their current load and whether
 * their lessons go out with our classroom (platform_classroom, migration 490). A girl sees only
 * women, her man of today and the one of her paid plan while the academy's rule is on (R-OPEN).
 */
@Injectable()
export class TeacherOptionsService {
  constructor(
    private readonly options: TeacherOptionsRepo,
    private readonly queries: BookingRepo,
    private readonly teachers: TeachersRepo,
    private readonly fit: TeacherFit,
  ) {}

  async list(q: TeacherOptionsQuery): Promise<BookingTeacherOption[]> {
    const active = await this.options.active(await this.filter(q));
    const teachers = await this.fit.choices(active, { ...q, isToBook: true });
    if (teachers.length === 0) return [];
    const ids = teachers.map((t) => t.id);
    const [loads, available, auto] = await Promise.all([
      this.teachers.loads(ids),
      this.options.withAvailability(ids),
      this.options.academyAuto(),
    ]);
    const options = teachers.map(({ meeting_mode, ...t }) => ({
      ...t,
      platform_classroom: usesPlatform(meetingModeOf(meeting_mode), auto),
      students_count: loads.get(t.id) ?? 0,
      has_availability: available.has(t.id),
    }));
    return asResponse(bookingTeacherOptionSchema.array(), options);
  }

  private async filter(q: TeacherOptionsQuery): Promise<TeacherFilter> {
    const student = q.studentId ? await this.student(q.studentId) : null;
    const asked = askedOf(q, student);
    const gender = student ? student.gender : (q.studentGender ?? null);
    return (await this.fit.onlyWomen(gender)) ? { ...asked, gender: undefined } : asked;
  }

  private async student(id: string): Promise<BookingStudent> {
    const [student] = await this.queries.students([id]);
    if (!student) throw httpError(HttpStatus.NOT_FOUND, 'student_not_found');
    return student;
  }
}

/** A wizard that asks for a program sends its own filters; without one the file's stand in. */
function askedOf(q: TeacherOptionsQuery, student: BookingStudent | null): TeacherFilter {
  if (q.program) return { program: q.program, gender: q.gender };
  // The DTO already requires one of the two; never fall back to a program silently.
  if (!student) throw httpError(HttpStatus.BAD_REQUEST, 'student_or_program');
  return {
    program: student.program,
    gender: q.gender ?? student.teacher_gender_pref ?? undefined,
  };
}
