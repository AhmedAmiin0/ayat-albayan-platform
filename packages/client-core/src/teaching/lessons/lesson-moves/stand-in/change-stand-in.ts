import type { Call } from '../../../../core/http';
import { lessonMoveCalls } from '../../move-calls';
import { lessonDecisionKeys } from './stand-in-live';
import type { ChangeStandIn, ChangedLineAsk, CoverLesson, StandInRow } from './stand-in.types';
import { unheardLine } from './unheard-line';

/**
 * Another teacher for a lesson a stand-in holds, its own one included: this lesson only, at the
 * hour it has. It names no leave, so a decision of the office may still be changed (docs/83 §5.3).
 */
export function changeStandInMutation(call: Call): ChangeStandIn {
  const { reschedule } = lessonMoveCalls(call);
  return {
    mutationFn: ({ lesson, teacherId }) =>
      reschedule(
        { id: lesson.id },
        {
          scope: 'one',
          startsAt: lesson.starts_at,
          teacherId,
          expectedStartsAt: lesson.starts_at,
        },
      ),
    staleKeys: lessonDecisionKeys,
  };
}

/** A stand-in may be changed or taken back as long as the lesson is to come (docs/83 §5.3). */
export const isStandInChangeable = (
  { allowed_events, starts_at }: Pick<CoverLesson, 'allowed_events' | 'starts_at'>,
  now: Date,
): boolean => allowed_events.includes('reschedule') && Date.parse(starts_at) > now.getTime();

/** The lesson as the picker of a stand-in reads it, outside the page of any leave. */
export const standInRowOf = (
  lesson: CoverLesson,
  { students, teacher_has_login = true }: Partial<Omit<StandInRow, 'lesson'>> = {},
): StandInRow => ({
  lesson,
  students:
    students ??
    lesson.students.map(({ id, name }) => ({ id, name, gender: null, guardian_id: null })),
  teacher_has_login,
});

/** Who is told of the change: the one who held the lesson until now is a stand-in too. */
export function changedLine({ words, ...ask }: ChangedLineAsk): string {
  const line = ask.teacher.is_regular ? words.toldGivenBack : words.toldChanged;
  const unheard = { ...ask, words: { ...words.noAccount, on_leave: words.noAccount.before } };
  return unheardLine({ ...unheard, choice: 'stand_in' }) ?? line;
}
