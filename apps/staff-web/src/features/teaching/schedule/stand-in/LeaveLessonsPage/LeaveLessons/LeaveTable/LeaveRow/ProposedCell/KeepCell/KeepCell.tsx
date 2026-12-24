import { t, teacherLabel } from '@ab/web-kit';
import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';
import { PersonLine } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/ProposedCell/PersonLine';

export function KeepCell({ state }: CellProps) {
  const { teacher } = state.row.lesson;
  return (
    <PersonLine
      id={teacher.id}
      name={teacherLabel(teacher)}
      photo={teacher.avatar_url}
      note={t.hr.standIn.web.staysWith}
    />
  );
}
