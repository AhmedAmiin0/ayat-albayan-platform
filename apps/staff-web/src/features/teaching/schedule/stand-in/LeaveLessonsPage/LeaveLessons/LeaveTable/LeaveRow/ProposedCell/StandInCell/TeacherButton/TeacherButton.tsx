import { Button, Icon, t } from '@ab/web-kit';
import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';
import { isSent } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/row-outcome';

export function TeacherButton({ state, outcome, names, actions }: CellProps) {
  const W = t.hr.standIn.web;
  const text = state.person ? W.changeTeacher : W.pickTeacher;
  const name = W.pickTeacherOf
    .replace('{action}', text)
    .replace('{student}', names.student)
    .replace('{when}', names.when);
  return (
    <Button
      variant="ghost"
      size="sm"
      className="sm:-ms-3"
      aria-label={name}
      disabled={isSent(outcome)}
      onClick={() => actions.onPickTeacher(state.row)}
    >
      <Icon name="users" />
      {text}
    </Button>
  );
}
