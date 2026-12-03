import { CURRENT_LIST_KINDS } from '@ab/shared';
import { t } from '@ab/web-kit';

// Board segments (docs/46 D4, docs/48): her current students only, so no «stopped» segment.

export type BoardSegment = (typeof CURRENT_LIST_KINDS)[number];

/** Reading order; all is the default. */
export const BOARD_SEGMENTS: readonly BoardSegment[] = CURRENT_LIST_KINDS;
export const DEFAULT_SEGMENT: BoardSegment = 'all';

const L = t.studentLists;

export const SEGMENT_LABEL: Record<BoardSegment, string> = {
  active: L.active,
  trial: L.trial,
  renewal: L.renewal,
  all: L.all,
};

/** The title of an empty segment; the hint under it is one sentence for every segment. */
export const EMPTY_TITLE: Record<BoardSegment, string> = {
  active: L.emptyActive,
  trial: L.emptyTrial,
  renewal: L.emptyRenewal,
  all: t.teacherBoard.noStudents,
};
