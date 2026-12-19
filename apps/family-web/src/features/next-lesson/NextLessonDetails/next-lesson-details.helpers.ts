import type { CardRoom } from '@ab/client-core';
import type { Shown } from './NextLessonDetails.types';
import { t } from '@ab/web-kit';

export const joinLabel = (kind: CardRoom['kind']): string | undefined =>
  kind === 'live' ? t.portal.app.live.join : undefined;

/** Rings go to our classroom's teacher, from a family on the lesson, while its window is open. */
export const mayRing = ({ lesson, open }: Pick<Shown, 'lesson' | 'open'>): boolean =>
  open && lesson.family !== undefined && lesson.way_in === 'classroom';
