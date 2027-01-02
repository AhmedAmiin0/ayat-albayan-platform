import type { RowNames, RowState } from '@/features/teaching/schedule/stand-in/decisions';
import type {
  RowActions,
  RowOutcome,
} from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveLessons.types';
import type { ReaderClock } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveTable.types';

export interface LeaveRowProps {
  state: RowState;
  outcome: RowOutcome | undefined;
  clock: ReaderClock;
  actions: RowActions;
}

/** What each cell of a row needs; `names` completes the name of every button in it. */
export interface CellProps extends LeaveRowProps {
  names: RowNames;
}
