import { pageLineOf, pageLineText } from '@ab/client-core';
import type { LessonBookPage } from '@ab/shared';
import { t } from '../../../lib/i18n/i18n';

/** The page's marks in the report's wording: book and page, then the counts. */
export const pageLine = (page: LessonBookPage): string =>
  pageLineText(pageLineOf(page), t.bookReport);

export const pageKey = (page: Pick<LessonBookPage, 'book_id' | 'page'>): string =>
  `${page.book_id}:${page.page}`;
