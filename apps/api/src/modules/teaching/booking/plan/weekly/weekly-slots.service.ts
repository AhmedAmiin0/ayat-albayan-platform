import { findConflicts } from '@ab/schedule';
import { weeklySlotsResponseSchema } from '@ab/shared';
import type { WeeklySlotsQuery, WeeklySlotsResponse } from '@ab/shared';
import { addCalendarDays, localDateIn, MINUTE_MS, wallToUtc } from '@ab/time';
import { HttpStatus, Injectable } from '@nestjs/common';
import { httpError } from '@/common/http/errors';
import { asResponse } from '@/common/http/returns';
import { BookingRepo } from '@/modules/teaching/booking/core/booking.repo';
import { ConflictContext } from '@/modules/teaching/booking/plan/conflict-context';
import { ALWAYS_STEP_MIN } from '@/modules/teaching/booking/plan/slots.service';
import { inHours, weekStarts, weeklyDays } from './weekly-grid';

const laterDay = (a: string, b: string): string => (a > b ? a : b);

/**
 * GET /booking/weekly-slots (docs/75, R-SCH-04, R-SCH-06): each weekday's times over `weeks`
 * weeks from the first lesson's day, with every date a time clashes on. Today and «now» are the
 * server's; the step runs from midnight on the course zone's clock (30 min unless asked, never
 * less: 9,408 starts at most), and a time outside the teacher's hours every week is left out
 * before the conflict check (none while she is always available).
 */
@Injectable()
export class WeeklySlotsService {
  constructor(
    private readonly queries: BookingRepo,
    private readonly context: ConflictContext,
  ) {}

  async weekly(q: WeeklySlotsQuery): Promise<WeeklySlotsResponse> {
    const now = new Date();
    const teacher = await this.queries.teacher(q.teacherId);
    if (!teacher) throw httpError(HttpStatus.NOT_FOUND, 'teacher_not_found');
    const { tz, weeks, durationMin } = q;
    const from = laterDay(q.from, localDateIn(now, tz));
    const to = addCalendarDays(from, weeks * 7);
    const stepMin = q.stepMin ?? ALWAYS_STEP_MIN;
    const starts = weekStarts({ from, weeks, tz, stepMin, durationMin, now });
    const span = {
      from: wallToUtc(from, 0, tz),
      to: new Date(wallToUtc(to, 0, tz).getTime() + durationMin * MINUTE_MS),
    };
    const who = { teacherId: teacher.id, studentIds: q.studentIds ?? [] };
    const rows = await this.context.load({ ...who, ...span, excludeCourse: q.excludeCourse });
    const offered = inHours(starts, rows.availability);
    const days = weeklyDays(offered, findConflicts({ proposed: offered, ...rows }));
    const server_now = now.toISOString();
    const body = { server_now, from, to, teacher_tz: teacher.tz, step_min: stepMin, days };
    return asResponse(weeklySlotsResponseSchema, body);
  }
}
