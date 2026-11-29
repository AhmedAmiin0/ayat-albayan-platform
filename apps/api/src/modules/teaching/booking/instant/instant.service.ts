import type { BookingResult, InstantLessonRequest, InstantLessonResult } from '@ab/schedule';
import { HttpStatus, Injectable } from '@nestjs/common';
import { ConflictChecker } from '@/modules/teaching/scheduling';
import { meetingLinkFor } from '@/modules/teaching/booking/core/booking.mapper';
import { BookingRepo } from '@/modules/teaching/booking/core/booking.repo';
import { instantPayload, instantPlan } from './instant.plan';
import { InstantRepo } from './instant.repo';
import { httpError } from '@/common/http/errors';

interface InstantInput {
  req: InstantLessonRequest;
  actorId: string;
}

const firstLesson = (r: BookingResult): InstantLessonResult => {
  const [first] = r.lessons;
  if (!first) throw httpError(HttpStatus.INTERNAL_SERVER_ERROR, 'no_lesson');
  return { lessonId: first.id };
};

const requestFields = (req: InstantLessonRequest) => ({
  reason: req.override?.reason ?? null,
  clientRequestId: req.clientRequestId ?? null,
});

/** Via create_booking so it counts like any lesson; never uses a package unit; rule 8. */
@Injectable()
export class InstantLessonService {
  constructor(
    private readonly booking: BookingRepo,
    private readonly writes: InstantRepo,
    private readonly checker: ConflictChecker,
  ) {}

  async create({ req, actorId }: InstantInput, now = new Date()): Promise<InstantLessonResult> {
    const first = await this.replay(req);
    if (first) return firstLesson(first);
    const { teacher, students } = await this.parties(req);
    const plan = instantPlan({ now, tz: teacher.tz, durationMin: req.durationMin });
    const conflicts = await this.checker.check({
      teacherId: teacher.id,
      studentIds: req.studentIds,
      proposed: [plan.occurrence],
      excludeIds: [],
    });
    if (conflicts.length > 0 && !req.override)
      throw httpError(HttpStatus.CONFLICT, 'conflict', { conflicts });
    const meetingLink = meetingLinkFor({
      overrides: students.map((s) => s.meeting_link_override),
      teacherLink: teacher.meeting_link,
    });
    const payload = instantPayload({
      plan,
      teacherId: teacher.id,
      studentIds: req.studentIds,
      conflicts,
      meetingLink,
      ...requestFields(req),
    });
    return firstLesson(await this.writes.create(payload, actorId));
  }

  /** The booking an earlier send of the same request made (rule 8). */
  private async replay(req: InstantLessonRequest): Promise<BookingResult | null> {
    return req.clientRequestId ? this.booking.replay(req.clientRequestId) : null;
  }

  /** 404 teacher_not_found / student_not_found. */
  private async parties(req: InstantLessonRequest) {
    const teacher = await this.booking.teacher(req.teacherId);
    if (!teacher) throw httpError(HttpStatus.NOT_FOUND, 'teacher_not_found');
    const students = await this.booking.students(req.studentIds);
    if (students.length !== req.studentIds.length)
      throw httpError(HttpStatus.NOT_FOUND, 'student_not_found');
    return { teacher, students };
  }
}
