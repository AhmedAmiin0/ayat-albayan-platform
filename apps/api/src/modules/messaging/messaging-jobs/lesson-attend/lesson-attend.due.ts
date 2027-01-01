import { Injectable } from '@nestjs/common';
import { pushDedupKey, type PushTarget } from '@/common/push/push.service';
import { SameHourLesson } from '@/modules/teaching/lesson-links';
import { attendTargets } from './lesson-attend.plan';
import { LessonAttendRepo } from './lesson-attend.repo';
import type { AttendLesson, AttendTiming } from './lesson-attend.types';

interface Due {
  lesson: AttendLesson;
  target: PushTarget;
}

const isTeachers = ({ lesson, target }: Due): boolean =>
  target.profileIds.some((id) => id === lesson.teacher?.profile_id);

/** The keys the same notice had for the lessons this one took the place of. */
const keysBefore = ({ lesson, target }: Due, earlier: readonly string[]): string[] =>
  earlier.flatMap((id) => {
    const subject = target.subject.replace(lesson.id, id);
    return target.profileIds.map((profile) =>
      pushDedupKey({ kind: target.kind, subject }, profile),
    );
  });

/**
 * Who is asked or rung now. A family that heard it for the lesson a stand-in's one took the place
 * of, at the same hour, does not hear it again (docs/83-hr.md §5.7); the new teacher does.
 */
@Injectable()
export class LessonAttendDue {
  constructor(
    private readonly repo: LessonAttendRepo,
    private readonly sameHour: SameHourLesson,
  ) {}

  upcoming(range: { now: Date; until: Date }): Promise<AttendLesson[]> {
    return this.repo.upcoming(range);
  }

  async targets(lessons: readonly AttendLesson[], timing: AttendTiming): Promise<PushTarget[]> {
    const due = lessons.flatMap((lesson) =>
      attendTargets(lesson, timing).map((target) => ({ lesson, target })),
    );
    const family = due.filter((one) => !isTeachers(one));
    const before = await this.sameHour.before([...new Set(family.map(({ lesson }) => lesson.id))]);
    const keysOf = (one: Due) => keysBefore(one, before.get(one.lesson.id) ?? []);
    const told = await this.repo.told(family.flatMap(keysOf));
    const isTold = (one: Due) => !isTeachers(one) && keysOf(one).some((key) => told.has(key));
    return due.filter((one) => !isTold(one)).map(({ target }) => target);
  }
}
