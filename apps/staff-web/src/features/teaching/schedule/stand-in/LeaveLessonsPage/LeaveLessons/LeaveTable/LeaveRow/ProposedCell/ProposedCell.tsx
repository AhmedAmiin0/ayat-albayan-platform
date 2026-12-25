import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';
import { CELLS } from './proposed-cell.helpers';

/** What becomes of the lesson with the choice as it stands. */
export function ProposedCell(props: CellProps) {
  const Cell = CELLS[props.state.choice];
  return <Cell {...props} />;
}
