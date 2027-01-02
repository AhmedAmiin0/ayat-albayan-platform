import { joinWindow, LESSON_WINDOW, type JoinWindowConfig } from '@ab/schedule';
import type { TeacherJoinTarget } from '@ab/shared';
import { classroomPage } from './classroom-page';
import type { PageContext } from './targets.types';

/**
 * A teacher's room opens when both windows of the room's own join allow it (RoomJoinService): the
 * lesson window and the academy's setting, so the one that opens later.
 */
const teacherWindow = (win: JoinWindowConfig): JoinWindowConfig => ({
  ...win,
  opensBeforeMin: Math.min(win.opensBeforeMin, LESSON_WINDOW.opensBeforeMin),
});

/**
 * Before the teacher may enter our classroom the app learns when it opens, beside the classroom's
 * web page: an installed app shows a refused join as a dead link, so it gets an address to open.
 */
export function beforeOpening(target: TeacherJoinTarget, page: PageContext): TeacherJoinTarget {
  const { state, opens_at } = joinWindow(page.times, page.now, teacherWindow(page.win));
  if (state !== 'early') return target;
  const { lesson_id } = target;
  return { where: 'external', lesson_id, url: classroomPage(page.origin, lesson_id), opens_at };
}
