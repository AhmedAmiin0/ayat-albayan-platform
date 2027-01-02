import { Injectable } from '@nestjs/common';
import { pushDedupKey } from '@/common/push/push.service';
import { SameHourLesson } from '@/modules/teaching/lesson-links';
import { PushedBeforeRepo } from './pushed-before.repo';
import type { DuePush, Heard } from './pushed-before.types';

type Earlier = ReadonlyMap<string, readonly string[]>;

/** The keys this push had for the lessons this one took the place of. */
const keysOf = ({ lessonId, target }: DuePush, profileId: string, before: Earlier): string[] =>
  (before.get(lessonId) ?? []).map((id) => {
    const subject = target.subject.replace(lessonId, id);
    return pushDedupKey({ kind: target.kind, subject }, profileId);
  });

/**
 * A stand-in's lesson is a new row at the hour the family knows, so its pushes have keys of their
 * own. What the family heard for the lesson it took the place of is not said again
 * (docs/83-hr.md §5.7).
 */
@Injectable()
export class PushedBefore {
  constructor(
    private readonly repo: PushedBeforeRepo,
    private readonly sameHour: SameHourLesson,
  ) {}

  async heard(due: readonly DuePush[]): Promise<Heard> {
    const before = await this.sameHour.before([...new Set(due.map((one) => one.lessonId))]);
    const keys = due.flatMap((one) =>
      one.target.profileIds.flatMap((id) => keysOf(one, id, before)),
    );
    const told = await this.repo.told(keys);
    return (one, profileId) => keysOf(one, profileId, before).some((key) => told.has(key));
  }
}
