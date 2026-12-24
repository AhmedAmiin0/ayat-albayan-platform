import { Button, Icon, t } from '@ab/web-kit';
import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';

const W = t.hr.standIn.web;
const WORDS = {
  pick: { text: W.pickTime, name: W.pickTimeOf },
  answer: { text: W.answerAsked, name: W.answerAskedOf },
} as const;

/** A request without an answer is answered in the same sheet, before any other time. */
export function TimeButton({ state, names, actions }: CellProps) {
  const { text, name } = WORDS[state.row.asked_time ? 'answer' : 'pick'];
  return (
    <Button
      variant="ghost"
      size="sm"
      className="sm:-ms-3"
      aria-label={name.replace('{student}', names.student).replace('{when}', names.when)}
      onClick={() => actions.onPickTime(state.row)}
    >
      <Icon name="calendar" />
      {text}
    </Button>
  );
}
