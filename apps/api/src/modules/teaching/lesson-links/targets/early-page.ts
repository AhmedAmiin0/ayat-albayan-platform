import { lessonWindow } from '@ab/schedule';
import type { TeacherJoinTarget } from '@ab/shared';
import type { PageContext } from './targets.types';

/**
 * Before the teacher may enter our classroom (the room join's own window) the app is sent to the
 * classroom's web page, which names the hour: an installed app shows a refused join as a dead link.
 * A target elsewhere has no times and stays as it is.
 */
export function beforeOpening(target: TeacherJoinTarget, page: PageContext): TeacherJoinTarget {
  const { times, origin, now } = page;
  const early = times !== null && lessonWindow(times, now).state === 'early';
  const { lesson_id } = target;
  return early ? { where: 'external', lesson_id, url: `${origin}/classroom/${lesson_id}` } : target;
}
