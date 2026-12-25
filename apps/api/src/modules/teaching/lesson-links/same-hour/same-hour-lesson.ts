import type { LessonStatus } from '@ab/catalog';
import { Injectable } from '@nestjs/common';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { SameHourRepo } from './same-hour.repo';

interface LinkedLesson {
  id: string;
  status: LessonStatus;
}

/**
 * Where a link sent for a lesson leads after the lesson moved (docs/81 §5.7): to the one that took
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
}
