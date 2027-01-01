import { Injectable } from '@nestjs/common';
import type { PushTarget } from '@/common/push/push.service';
import { PushedBefore, type DuePush } from '@/modules/messaging/messaging-jobs/pushed-before';
import { attendTargets } from './lesson-attend.plan';
import { LessonAttendRepo } from './lesson-attend.repo';
import type { AttendLesson, AttendTiming } from './lesson-attend.types';

interface Due extends DuePush {
  lesson: AttendLesson;
}

const isTeachers = ({ lesson, target }: Due): boolean =>
  target.profileIds.some((id) => id === lesson.teacher?.profile_id);

/**
 * Who is asked or rung now. A family that heard it for the lesson a stand-in's one took the place
 * of, at the same hour, does not hear it again (docs/83-hr.md §5.7); the new teacher does.
 */
@Injectable()
export class LessonAttendDue {
  constructor(
    private readonly repo: LessonAttendRepo,
    private readonly before: PushedBefore,
  ) {}

  upcoming(range: { now: Date; until: Date }): Promise<AttendLesson[]> {
    return this.repo.upcoming(range);
  }

  async targets(lessons: readonly AttendLesson[], timing: AttendTiming): Promise<PushTarget[]> {
    const due = lessons.flatMap((lesson) =>
      attendTargets(lesson, timing).map((target) => ({ lesson, lessonId: lesson.id, target })),
    );
    const heard = await this.before.heard(due.filter((one) => !isTeachers(one)));
    const isTold = (one: Due) =>
      !isTeachers(one) && one.target.profileIds.some((id) => heard(one, id));
    return due.filter((one) => !isTold(one)).map(({ target }) => target);
  }
}
