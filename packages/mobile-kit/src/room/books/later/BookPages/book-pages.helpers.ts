import type { LessonBookPage } from '@ab/shared';
import { pageKey, pageLine } from '../page-line';

/** Each page keyed by book and number, and its line for the list of what the teacher marked. */
export const bookPagesView = (pages: readonly LessonBookPage[]) =>
  pages.map((page) => ({ key: pageKey(page), page, line: pageLine(page) }));
