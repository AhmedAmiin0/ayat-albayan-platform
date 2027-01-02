import type { StaffPaper } from '@ab/shared';

/** The dialog that is open over the papers. */
export type PaperTask =
  | { do: 'add'; kindId: string | null }
  | { do: 'accept'; paper: StaffPaper }
  | { do: 'delete'; paper: StaffPaper };
