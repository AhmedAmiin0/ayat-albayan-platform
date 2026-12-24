import { lessonWhenAt } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';
import { TimeButton } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/ProposedCell/TimeButton';

/** Why another time, when there is a reason to give, then the way to the move sheet. */
export function MoveCell(props: CellProps) {
  const { asked_time: asked, proposed } = props.state.row;
  const W = t.hr.standIn.web;
  return (
    <div className="grid justify-items-start gap-1">
      {asked && (
        <p className="text-ink-2">
          {W.asked.replace('{when}', lessonWhenAt(new Date(asked), props.clock))}
        </p>
      )}
      {!asked && !proposed && <p className="font-semibold text-danger">{W.nobody}</p>}
      <TimeButton {...props} />
    </div>
  );
}
