import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';

export interface AskedLineProps {
  /** The time the family asked for (UTC). */
  at: string;
  clock: CellProps['clock'];
}
