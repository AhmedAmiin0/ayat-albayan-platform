import type { LeaveChoice } from '@ab/shared';
import type { ComponentType } from 'react';
import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';
import { CancelCell } from './CancelCell';
import { KeepCell } from './KeepCell';
import { MoveCell } from './MoveCell';
import { StandInCell } from './StandInCell';

const CELLS: Readonly<Record<LeaveChoice, ComponentType<CellProps>>> = {
  stand_in: StandInCell,
  move: MoveCell,
  cancel: CancelCell,
  keep: KeepCell,
};

/** What becomes of the lesson with the choice as it stands. */
export function ProposedCell(props: CellProps) {
  const Cell = CELLS[props.state.choice];
  return <Cell {...props} />;
}
