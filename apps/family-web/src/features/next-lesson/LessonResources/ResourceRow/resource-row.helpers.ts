import type { LessonResourceView } from '@ab/shared';
import type { RowShown } from './ResourceRow.types';

const MISSING: RowShown = { as: 'missing' };

/** A signed file's url can be null (signing failed): the list still shows it, with why. */
export const shownAs = ({ kind, url }: LessonResourceView): RowShown =>
  url ? { as: kind === 'voice' ? 'play' : 'out', url } : MISSING;
