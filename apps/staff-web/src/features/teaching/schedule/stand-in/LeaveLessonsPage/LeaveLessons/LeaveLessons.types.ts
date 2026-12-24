import type { CoverRow, LeaveChoice } from '@ab/shared';
import type { RowNames } from '@/features/teaching/schedule/stand-in/decisions';

export interface LeaveLessonsProps {
  timeOffId: string;
}

/** How a sent decision went; a row that was not sent has none. */
export type RowOutcome =
  | { state: 'saving' }
  | { state: 'saved' }
  | { state: 'failed'; reason: string };
export type RowOutcomes = Readonly<Record<string, RowOutcome>>;

/** What a row asks the page for. */
export interface RowActions {
  onChoose: (row: CoverRow, choice: LeaveChoice) => void;
  onPickTime: (row: CoverRow) => void;
  onPickTeacher: (row: CoverRow) => void;
}

export interface Unsaved extends RowNames {
  lessonId: string;
  reason: string;
}

/** The last save in words; a refused row still on the page says its reason itself. */
export interface SaveSummary {
  saved: number;
  gone: readonly Unsaved[];
}
