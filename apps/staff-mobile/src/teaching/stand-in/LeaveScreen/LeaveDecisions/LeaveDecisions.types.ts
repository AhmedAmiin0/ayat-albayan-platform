import type { CoverRow } from '@ab/shared';

export interface LeaveDecisionsProps {
  timeOffId: string;
  rows: readonly CoverRow[];
  /** When this list was read. */
  listAt: number;
  /** The person went on to another lesson. */
  onStep: () => void;
}

export interface LeaveDecisionsView {
  /** The lesson on screen; null when none is left or it was decided somewhere else. */
  row: CoverRow | null;
  /** «Lesson 2 of 5». */
  place: string;
  /** What just happened, said once. */
  message: string | null;
  /** No open lesson is left in this leave. */
  finished: boolean;
  onSaved: (untold: string | null) => void;
  /** The answer to this lesson's decision never came. */
  onLost: () => void;
  /** Goes on without deciding; null when there is no other lesson. */
  onSkip: (() => void) | null;
}
