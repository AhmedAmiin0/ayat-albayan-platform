import { t } from '@ab/web-kit';
import { reasonText } from '@/features/teaching/schedule/stand-in/decisions';
import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';
import { AskedLine } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/ProposedCell/AskedLine';
import { PersonLine } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/ProposedCell/PersonLine';
import { TimeButton } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/ProposedCell/TimeButton';
import { TeacherButton } from './TeacherButton';

/** Who stands in, and why; while the family waits for an answer, that comes first. */
export function StandInCell(props: CellProps) {
  const { row, person } = props.state;
  if (row.asked_time !== null) {
    return (
      <div className="grid justify-items-start gap-1">
        <AskedLine at={row.asked_time} clock={props.clock} />
        <TimeButton {...props} />
      </div>
    );
  }
  return (
    <div className="grid justify-items-start gap-1">
      {person ? (
        <PersonLine
          id={person.id}
          name={person.name}
          photo={person.avatar_url}
          note={reasonText(person, row)}
        />
      ) : (
        <p className="font-semibold text-danger">{t.hr.standIn.web.nobody}</p>
      )}
      <TeacherButton {...props} />
    </div>
  );
}
