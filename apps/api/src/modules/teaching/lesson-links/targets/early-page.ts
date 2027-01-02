import { lessonWindow } from '@ab/schedule';
import type { TeacherJoinTarget } from '@ab/shared';
import type { PageContext } from './targets.types';

/**
 * Before the teacher may enter our classroom (the room join's own window) the app learns when it
 * opens, beside the classroom's web page: an installed app shows a refused join as a dead link, so
 * it gets an address it can open. A target elsewhere has no times and stays as it is.
 */
export function beforeOpening(target: TeacherJoinTarget, page: PageContext): TeacherJoinTarget {
  const { times, origin, now } = page;
  const window = times && lessonWindow(times, now);
  if (window?.state !== 'early') return target;
  const { lesson_id } = target;
  const url = `${origin}/classroom/${lesson_id}`;
  return { where: 'external', lesson_id, url, opens_at: window.opens_at };
}
