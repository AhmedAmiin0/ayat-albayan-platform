import type { LessonStatus } from '@ab/catalog';
import { Injectable } from '@nestjs/common';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { SameHourRepo } from './same-hour.repo';

interface LinkedLesson {
  id: string;
  status: LessonStatus;
}

/**
 * Where a link sent for a lesson leads after the lesson moved (docs/83 §5.7): to the one that took
 * its place at the same hour, while the leave lessons part is on. Whoever opens the link is
 * checked against that lesson, so the first teacher's link does not enter the stand-in's room.
 */
@Injectable()
export class SameHourLesson {
  constructor(
    private readonly gate: HrPartGate,
    private readonly lessons: SameHourRepo,
  ) {}

  /** Null: the lesson did not move, or its hour changed; the link answers for the lesson itself. */
  async after(lesson: LinkedLesson): Promise<string | null> {
    if (lesson.status !== 'rescheduled' || !(await this.gate.on('leave_lessons'))) return null;
    return this.lessons.next(lesson.id);
  }

  /** Whether an answer follows a lesson that moved; no while the part is off. */
  follows(): Promise<boolean> {
    return this.gate.on('leave_lessons');
  }

  /**
   * The other way round: what each of these lessons took the place of, as far as a message of then
   * still names its hour; empty while it is off.
   */
  async before(lessonIds: readonly string[]): Promise<ReadonlyMap<string, readonly string[]>> {
    const earlier = new Map<string, string[]>();
    for (const { lesson_id, earlier_id, hour_kept } of await this.rowsBefore(lessonIds))
      if (hour_kept) earlier.set(lesson_id, [...(earlier.get(lesson_id) ?? []), earlier_id]);
    return earlier;
  }

  /** The lessons whose links open this one, as after() leads them; none while it is off. */
  async linkedBefore(lessonId: string): Promise<string[]> {
    return (await this.rowsBefore([lessonId])).map((row) => row.earlier_id);
  }

  private async rowsBefore(lessonIds: readonly string[]): ReturnType<SameHourRepo['before']> {
    if (lessonIds.length === 0 || !(await this.gate.on('leave_lessons'))) return [];
    return this.lessons.before(lessonIds);
  }
}
