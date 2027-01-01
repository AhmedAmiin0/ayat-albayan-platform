import type { ScheduleMonth } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import type { LessonWindow } from '@/modules/teaching/lessons/lessons.repo';
import { toMonth } from './month.mapper';
import { MonthRepo } from './month.repo';

/** GET /lessons/month: the teachers and the lessons of the grid, two reads in parallel. */
@Injectable()
export class MonthService {
  constructor(private readonly repo: MonthRepo) {}

  async month(window: LessonWindow): Promise<ScheduleMonth> {
    const [teachers, lessons] = await Promise.all([
      this.repo.teachers(window),
      this.repo.lessons(window),
    ]);
    return toMonth({ window, teachers, lessons });
  }
}
