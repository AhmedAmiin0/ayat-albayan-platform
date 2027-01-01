import { isOpenLesson } from '@ab/schedule';
import type { StandInTeachers } from '@ab/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import {
  type AskedLesson,
  AskedLessonsRepo,
  coverStudents,
  standInRow,
} from '@/modules/teaching/lessons/reschedule/stand-in/asked';
import { invalidTransition } from '@/modules/teaching/lessons/status/transition';
import { StandInCandidates } from './stand-in-candidates';

/** GET /lessons/:id/stand-ins: everybody the rules allow for one lesson, best first. */
@Injectable()
export class StandInOptions {
  constructor(
    private readonly lessons: AskedLessonsRepo,
    private readonly candidates: StandInCandidates,
  ) {}

  async of(lessonId: string, now = new Date()): Promise<StandInTeachers> {
    const lesson = await this.open(lessonId);
    const { items, isRegularAway } = await this.candidates.rank(standInRow(lesson));
    return {
      server_now: now.toISOString(),
      students: coverStudents(lesson),
      teacher_has_login: lesson.teacher_has_login,
      regular_on_leave: isRegularAway,
      items,
    };
  }

  private async open(lessonId: string): Promise<AskedLesson> {
    const lesson = await this.lessons.one(lessonId);
    if (!lesson) throw new NotFoundException();
    if (!isOpenLesson(lesson.status)) throw invalidTransition(lesson.status, 'reschedule');
    return lesson;
  }
}
