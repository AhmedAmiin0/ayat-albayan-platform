import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';
import { CELLS } from './proposed-cell.helpers';
import { StartedCell } from './StartedCell';

/** What becomes of the lesson with the choice as it stands. */
export function ProposedCell(props: CellProps) {
  const { choice } = props.state;
  const Cell = choice === null ? StartedCell : CELLS[choice];
  return <Cell {...props} />;
}
