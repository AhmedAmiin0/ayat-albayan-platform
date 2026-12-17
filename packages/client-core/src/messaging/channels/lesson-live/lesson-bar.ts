import type { RunningLesson, TeacherRunningLesson, TeacherRunningLessons } from '@ab/shared';
import { callButtonState } from './call-button';
import { runningShown, shownRunning } from './running-lesson';
import type { ChannelLessonBarView, LessonBarReads } from './lesson-bar.types';
import type { CallButtonState, LiveReadAt } from './lesson-live.types';

/** The live lesson with its read clock, while it is still offered (runningShown). */
function shownLive(r: LessonBarReads): ChannelLessonBarView['running'] {
  const live = r.running?.running;
  if (!r.running || !live) return null;
  const at = { serverNow: r.running.server_now, elapsedMs: r.runningMs };
  return runningShown(live, at) ? { lesson: live, at } : null;
}

/** What the bar shows from its reads: the live lesson with its clock, and the call's state. */
export function lessonBarView(r: LessonBarReads): ChannelLessonBarView {
  return {
    running: shownLive(r),
    call: callButtonState({ window: r.window, elapsedMs: r.windowMs }),
  };
}

/**
 * Her running lessons still offered, named from the chat list's rows; a student no longer listed
 * is left out. `elapsedMs`: the UI time since the read, added to its server_now.
 */
export function namedRunning(
  read: TeacherRunningLessons | undefined,
  rows: readonly { student_id: string; student_name: string }[],
  elapsedMs: number,
): { lesson: TeacherRunningLesson; name: string }[] {
  const names = new Map(rows.map((r) => [r.student_id, r.student_name]));
  return shownRunning(read, elapsedMs).flatMap((lesson) => {
    const name = names.get(lesson.student_id);
    return name === undefined ? [] : [{ lesson, name }];
  });
}

const SAMPLE_LESSON = 'a1111111-1111-4111-8111-111111111111';

/** A running lesson, its read and every call state, for the web and phone showcases. */
export const LESSON_BAR_SAMPLES: {
  running: RunningLesson;
  at: LiveReadAt;
  calls: readonly CallButtonState[];
} = {
  running: {
    lesson_id: SAMPLE_LESSON,
    started_at: '2026-12-18T14:00:00.000Z',
    ends_at: '2026-12-18T14:45:00.000Z',
    inside: false,
  },
  at: { serverNow: '2026-12-18T14:12:00.000Z', elapsedMs: 0 },
  calls: [
    { kind: 'enabled', lessonId: SAMPLE_LESSON, endsAt: '2026-12-18T14:45:00.000Z' },
    {
      ...{ kind: 'disabled', reason: 'before_window', lessonId: SAMPLE_LESSON },
      ...{ startsAt: '2026-12-18T14:00:00.000Z', opensAt: '2026-12-18T13:45:00.000Z' },
    },
    { kind: 'disabled', reason: 'no_lesson' },
    { kind: 'loading' },
  ],
};
