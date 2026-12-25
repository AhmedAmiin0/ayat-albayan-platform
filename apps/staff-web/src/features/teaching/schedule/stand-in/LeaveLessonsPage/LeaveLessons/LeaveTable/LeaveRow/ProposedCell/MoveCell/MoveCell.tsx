import { t } from '@ab/web-kit';
import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';
import { AskedLine } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/ProposedCell/AskedLine';
import { TimeButton } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/ProposedCell/TimeButton';

/** Why another time, when there is a reason to give, then the way to the move sheet. */
export function MoveCell(props: CellProps) {
  const { asked_time: asked, proposed } = props.state.row;
  return (
    <div className="grid justify-items-start gap-1">
      {asked && <AskedLine at={asked} clock={props.clock} />}
      {!asked && !proposed && (
        <p className="font-semibold text-danger">{t.hr.standIn.web.nobody}</p>
      )}
      <TimeButton {...props} />
    </div>
  );
}
