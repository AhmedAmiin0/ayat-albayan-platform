import type { BookingRequest } from '@ab/shared';
import type { BookingResult, Conflict } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { BookingCourse } from '@/modules/teaching/booking/plan/booking-course';
import { BookingPlanner, type PrepareOptions } from '@/modules/teaching/booking/plan/booking.planner';
import { BookingRepo } from './booking.repo';
import { BookingWriter } from './booking.writer';

/**
 * POST /booking (R-SCH-06, R-SCH-04, R-LEAD-06, R-SCH-10, R-PAY-03): plan + conflict check, then
 * ONE transaction (create_booking RPC) for guardian/student, rule, lessons, lead status, queued
 * messages, the invoice and the audit row with the override reason and the conflicts it overrode
 * (R-NFR-03). A replay with the same clientRequestId returns the first booking (rule 8), re-running
 * only the idempotent trial status follow-up (BookingWriter.replayed). Every kind
 * but trial stores its invoice (BookingWriter).
 */
@Injectable()
export class BookingService {
  constructor(
    private readonly planner: BookingPlanner,
    private readonly writer: BookingWriter,
    private readonly queries: BookingRepo,
    private readonly course: BookingCourse,
  ) {}

  async check(req: BookingRequest, opts?: PrepareOptions): Promise<Conflict[]> {
    return this.planner.conflicts(req, await this.course.options(req, opts));
  }

  /**
   * `opts` is the server's (PrepareOptions: the assistant's course); the admin controller passes
   * none and its package gets its course here (BookingCourse).
   */
  async book(req: BookingRequest, actorId: string, opts?: PrepareOptions): Promise<BookingResult> {
    // The same request again (a retry, a double click) returns its booking before anything is
    // planned: its own lessons would otherwise show up as clashes.
    const first = req.clientRequestId ? await this.queries.replay(req.clientRequestId) : null;
    if (first) return this.writer.replayed({ req, result: first, actorId });
    const options = await this.course.options(req, opts);
    const prepared = await this.planner.prepare(req, options);
    await this.course.startBack(options, actorId);
    return this.writer.write({ req, prepared, actorId });
  }
}
