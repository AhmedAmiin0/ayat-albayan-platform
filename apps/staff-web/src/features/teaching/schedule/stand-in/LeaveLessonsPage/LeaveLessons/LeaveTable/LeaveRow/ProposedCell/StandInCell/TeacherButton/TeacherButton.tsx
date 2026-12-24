import { Button, Icon, t } from '@ab/web-kit';
import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';

export function TeacherButton({ state, names, actions }: CellProps) {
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
      onClick={() => actions.onPickTeacher(state.row)}
    >
      <Icon name="users" />
      {text}
    </Button>
  );
}
