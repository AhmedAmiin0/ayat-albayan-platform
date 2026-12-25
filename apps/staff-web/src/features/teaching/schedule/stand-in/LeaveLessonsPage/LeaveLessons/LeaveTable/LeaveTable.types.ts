import type { RowState } from '@/features/teaching/schedule/stand-in/decisions';
import type {
  RowActions,
  RowOutcomes,
} from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveLessons.types';
import type { useReaderClock } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/use-reader-clock';

export type ReaderClock = ReturnType<typeof useReaderClock>;

export interface LeaveTableProps {
  states: readonly RowState[];
  outcomes: RowOutcomes;
  clock: ReaderClock;
  actions: RowActions;
  /** Which save this is; 0 while there is none or it runs. */
  round: number;
}
