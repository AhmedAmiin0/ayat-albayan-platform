import type { CoverRow, LeaveChoice } from '@ab/shared';
import type { RowAnswer, RowNames } from '@/features/teaching/schedule/stand-in/decisions';

export interface LeaveLessonsProps {
  timeOffId: string;
}

/** Saved over the list as it was read at `listAt`; in a later one the lesson is open again. */
export interface SavedRow {
  state: 'saved';
  listAt: number;
  /** Nobody was told, in words; null when the news went out. */
  untold: string | null;
}

/** How a sent decision went; a row that was not sent has none. */
export type RowOutcome = { state: 'saving' } | SavedRow | RowAnswer;
export type RowOutcomes = Readonly<Record<string, RowOutcome>>;

/** What a row asks the page for. */
export interface RowActions {
  onChoose: (row: CoverRow, choice: LeaveChoice) => void;
  onPickTime: (row: CoverRow) => void;
  onPickTeacher: (row: CoverRow) => void;
}

/** A lesson with what is to be said of it. */
export interface Said extends RowNames {
  lessonId: string;
  reason: string;
}

export interface Unsaved extends RowNames, RowAnswer {
  lessonId: string;
}

/** The last save in words; a row still on the page says its reason itself and is counted here. */
export interface SaveSummary {
  saved: number;
  /** The saved ones nobody was told of, for the office to phone. */
  untold: readonly Said[];
  gone: readonly Unsaved[];
  refused: number;
  unsure: number;
}
