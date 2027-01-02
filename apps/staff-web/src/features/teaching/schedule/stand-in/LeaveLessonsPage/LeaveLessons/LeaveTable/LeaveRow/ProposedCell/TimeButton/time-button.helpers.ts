import { t } from '@ab/web-kit';
import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';

const W = t.hr.standIn.web;
const WORDS = {
  pick: { text: W.pickTime, name: W.pickTimeOf },
  answer: { text: W.answerAsked, name: W.answerAskedOf },
} as const;

/** What the button says, and its full name for a reader who does not see the row. */
export function timeButtonWords({ state, names }: Pick<CellProps, 'state' | 'names'>) {
  const { text, name } = WORDS[state.row.asked_time ? 'answer' : 'pick'];
  return { text, name: name.replace('{student}', names.student).replace('{when}', names.when) };
}
