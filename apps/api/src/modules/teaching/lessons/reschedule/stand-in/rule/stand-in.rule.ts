import { isOpenLesson, standInRefusal, type StandInPick } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { conflict } from '@/common/http/errors';
import { HrPartGate } from '@/modules/platform/hr-gate';
import {
  type AskedLesson,
  AskedLessonsRepo,
} from '@/modules/teaching/lessons/reschedule/stand-in/asked';
import { StandInTeachersRepo } from '@/modules/teaching/lessons/reschedule/stand-in/teachers';

type Picked = StandInPick['teacher'];

interface StandInAsk {
  lessonId: string;
  /** As the request named it; absent = the lesson keeps its teacher. */
  teacherId: string | undefined;
}

/** By the ids of the two rows: a request may spell the same id in capitals. */
const isHandOver = (lesson: AskedLesson, teacher: Picked): boolean =>
  isOpenLesson(lesson.status) && teacher.id !== lesson.teacher_id;

const pickOf = (lesson: AskedLesson, teacher: Picked): StandInPick => ({
  lesson: { ...lesson, has_open_request: lesson.asked_time !== null },
  teacher,
});

/**
 * The one place that says whether the office may give one lesson to another teacher (docs/81
 * §5.6), whatever screen or request asks. True: a stand-in, let the move mark it. False: none, the
 * move goes its usual way, which also answers for a lesson or teacher that does not exist and
 * for a lesson somebody decided meanwhile. A refusal is a 409 with its reason.
 */
@Injectable()
export class StandInRule {
  constructor(
    private readonly gate: HrPartGate,
    private readonly lessons: AskedLessonsRepo,
    private readonly teachers: StandInTeachersRepo,
  ) {}

  async check(ask: StandInAsk, now = new Date()): Promise<boolean> {
    const pick = await this.handOver(ask);
    const refusal = pick && standInRefusal(pick, now);
    if (refusal) throw conflict(refusal);
    return pick !== null;
  }

  private async handOver({ lessonId, teacherId }: StandInAsk): Promise<StandInPick | null> {
    if (teacherId === undefined || !(await this.gate.on('leave_lessons'))) return null;
    const [lesson, teacher] = await Promise.all([
      this.lessons.one(lessonId),
      this.teachers.picked(teacherId),
    ]);
    return lesson && teacher && isHandOver(lesson, teacher) ? pickOf(lesson, teacher) : null;
  }
}
