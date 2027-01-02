import { Button, Icon } from '@ab/web-kit';
import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';
import { isSent } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/row-outcome';
import { timeButtonWords } from './time-button.helpers';

/** A request without an answer is answered in the same sheet, before any other time. */
export function TimeButton({ state, outcome, names, actions }: CellProps) {
  const { text, name } = timeButtonWords({ state, names });
  return (
    <Button
      variant="ghost"
      size="sm"
      className="sm:-ms-3"
      aria-label={name}
      disabled={isSent(outcome)}
      onClick={() => actions.onPickTime(state.row)}
    >
      <Icon name="calendar" />
      {text}
    </Button>
  );
}
