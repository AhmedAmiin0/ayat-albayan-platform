import type { LessonStatus } from '@ab/catalog';
import { isOpenLesson } from '../state-machine/state-machine';
import type { TeacherChangeRefusal } from './teacher-move.schemas';

interface ChangedLesson {
  status: LessonStatus;
  starts_at: string;
}

const isStarted = (l: ChangedLesson, now: Date): boolean =>
  Date.parse(l.starts_at) <= now.getTime();

/**
 * A teacher moves or cancels only an OPEN lesson BEFORE its start, by the server's clock
 * (docs/46 D3, docs/72 Part 7 item 1). null: allowed. A closed lesson is refused first.
 */
export function teacherChangeRefusal(l: ChangedLesson, now: Date): TeacherChangeRefusal | null {
  if (!isOpenLesson(l.status)) return 'closed';
  return isStarted(l, now) ? 'started' : null;
}
