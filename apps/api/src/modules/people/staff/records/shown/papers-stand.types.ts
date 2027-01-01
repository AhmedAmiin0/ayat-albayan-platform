import type { PapersChip } from '@ab/shared';

/** The one line for all papers of a person, and whether one of them waits for the office. */
export interface PapersStand {
  chip: PapersChip;
  waits: boolean;
}
