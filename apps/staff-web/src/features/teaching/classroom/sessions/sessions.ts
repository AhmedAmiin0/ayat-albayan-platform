import {
  DEFAULT_JOIN_WINDOW,
  isOpenLesson,
  joinWindow,
  type JoinWindowConfig,
  type LessonView,
} from '@ab/schedule';
import type { SessionGroup } from '@ab/client-core';
import { t, lessonStatusText, type LessonStatusChip } from '@ab/web-kit';

/** Which group a lesson is in at `now`: its room is open, still to open, or closed. */
export function groupOf(
  lesson: LessonView,
  now: Date,
  win: JoinWindowConfig = DEFAULT_JOIN_WINDOW,
): SessionGroup {
  const state = joinWindow(lesson, now, win).state;
  if (state === 'open') return 'now';
  return state === 'early' ? 'upcoming' : 'ended';
}

/** The day's lessons that still take place, by group, each group earliest first. */
export function groupSessions(
  lessons: LessonView[],
  now: Date,
  win: JoinWindowConfig = DEFAULT_JOIN_WINDOW,
): Record<SessionGroup, LessonView[]> {
  const out: Record<SessionGroup, LessonView[]> = { now: [], upcoming: [], ended: [] };
  const open = lessons
    .filter((l) => isOpenLesson(l.status))
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  for (const l of open) out[groupOf(l, now, win)].push(l);
  return out;
}

/** By the room when started or ended, else lesson status; needs-confirmation only if `required`. */
export function sessionChip(
  lesson: LessonView,
  group: SessionGroup,
  required: boolean,
): LessonStatusChip {
  if (group === 'now') return { tone: 'ok', glyph: 'fill', label: t.classroom.admin.live };
  if (group === 'ended')
    return { tone: 'neutral', glyph: 'struck', label: t.classroom.admin.ended };
  return lessonStatusText(required).chip(lesson.status);
}

/** What the day's list shows: a skeleton until loaded, the error, the empty note or the groups. */
export function sessionsView(
  query: { isError: boolean; isSuccess: boolean },
  none: boolean,
): 'loading' | 'error' | 'empty' | 'groups' {
  if (query.isError) return 'error';
  if (!query.isSuccess) return 'loading';
  return none ? 'empty' : 'groups';
}
