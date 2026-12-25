import type { ScheduleOverview } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { TeachersRepo, TimeOffReasons } from '@/modules/people/teachers';
import { LessonViews } from '@/modules/teaching/lessons/store/lesson-views';
import type { LessonWindow } from '@/modules/teaching/lessons/lessons.repo';
import { toOverview } from './overview.mapper';
import { OverviewRepo } from './overview.repo';

/**
 * GET /lessons/overview (R-SCH-09, R-NFR-08): one round trip of six independent reads — teachers,
 * weekly rows, time off, lessons running into the window, loads and the window's lessons (numbers and unpaid flags batched by
 * LessonViews) — instead of a per-teacher availability / time-off call (N+1).
 */
@Injectable()
export class OverviewService {
  constructor(
    private readonly queries: OverviewRepo,
    private readonly teachers: TeachersRepo,
    private readonly views: LessonViews,
    private readonly reasons: TimeOffReasons,
  ) {}

  async overview(window: LessonWindow, viewer: AuthUser): Promise<ScheduleOverview> {
    const [teachers, slots, timeOff, carry, loads, lessons] = await Promise.all([
      this.queries.teachers(window),
      this.queries.slots(window),
      this.queries.timeOff(window),
      this.queries.carryOver(window),
      this.teachers.loads(window.teacherId ? [window.teacherId] : undefined),
      this.views.window(window, 'admin'),
    ]);
    const daysOff = await this.reasons.readBy(viewer, timeOff);
    return toOverview({ window, teachers, slots, timeOff: daysOff, carry, loads, lessons });
  }
}
