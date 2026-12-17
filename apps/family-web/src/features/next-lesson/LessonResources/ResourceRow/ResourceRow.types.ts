import type { LessonResourceView } from '@ab/shared';

export interface Props {
  item: LessonResourceView;
}

/** How a resource shows: a link out, a voice note to play here, or a file not signed. */
export type RowShown = { as: 'out'; url: string } | { as: 'play'; url: string } | { as: 'missing' };
