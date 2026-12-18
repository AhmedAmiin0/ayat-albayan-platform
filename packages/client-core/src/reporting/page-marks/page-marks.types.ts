import type { RouteKey } from '@ab/core';
import type { pageMarksRoutes, SavePageMarks } from '@ab/shared';
import type { Call } from '../../core/http';
import type { RouteQueryOptions } from '../../core/query';

type Routes = typeof pageMarksRoutes;

export type PageMarksKeys = RouteKey<Routes['list']>;
export type LessonPageMarksQuery = RouteQueryOptions<Routes['list']>;

export interface SavePageMarksInput {
  lessonId: string;
  body: SavePageMarks;
}

export interface ReportPageLinesInput {
  call: Call;
  lessonId: string;
  studentId: string;
}

/** Which book page to drop from what the report sends. */
export interface PageLineRef {
  book_id: string;
  page: number;
}

export type LessonBookPagesQuery = RouteQueryOptions<Routes['bookPages']> & { staleTime: number };

/** The report's words for one book page line (t.bookReport). */
export interface PageLineWords {
  page: string;
  line: string;
  mistake: string;
  tajweed: string;
  highlight: string;
  note: string;
  separator: string;
  noteSeparator: string;
}
