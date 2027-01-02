import { spansOverlap, type UtcWindow } from '@ab/schedule';
import type { TouchedLessons as Touched, TouchedLessonsQuery } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { RuleProjectionRepo } from '@/modules/teaching/scheduling';
import { TouchedLessonsRepo } from './touched-lessons.repo';
import type { TouchedAsk } from './touched-lessons.types';

const DAY_MS = 86_400_000;
/** Weekly hours repeat for ever, so they are counted for a year of days off at most. */
const COUNTED_MS = 366 * DAY_MS;

const counted = ({ from, to }: UtcWindow): UtcWindow => ({
  from,
  to: new Date(Math.min(to.getTime(), from.getTime() + COUNTED_MS)),
});

/** GET /teachers/:id/time-off/touched: what days off would touch, read before they are saved. */
@Injectable()
export class TouchedLessons {
  constructor(
    private readonly repo: TouchedLessonsRepo,
    private readonly rules: RuleProjectionRepo,
  ) {}

  async of(teacherId: string, query: TouchedLessonsQuery, now = new Date()): Promise<Touched> {
    const days = { from: new Date(query.from), to: new Date(query.to) };
    const ask = { teacherId, days, now };
    const [booked, stand_ins, later] = await Promise.all([
      this.repo.booked(ask),
      this.repo.givenAway(ask),
      this.later(ask),
    ]);
    const lessons = booked.map((lesson) => ({
      id: lesson.id,
      starts_at: new Date(lesson.starts_at).toISOString(),
      ends_at: new Date(lesson.ends_at).toISOString(),
      students: lesson.lesson_students.map(({ student }) => student),
    }));
    return { server_now: now.toISOString(), lessons, later, stand_ins };
  }

  /** How many hours of the weekly rules fall inside the days and have no lesson yet. */
  private async later({ teacherId, days, now }: TouchedAsk): Promise<number> {
    const span = counted(days);
    const query = { teacherId, studentIds: [], span, excludeRuleIds: [] };
    const { teacher } = await this.rules.busy(query, now);
    const asked = { starts_at: span.from, ends_at: span.to };
    return teacher.filter((hour) => spansOverlap(hour, asked)).length;
  }
}
