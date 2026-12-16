import type { RouteKey } from '@ab/core';
import type { ReportWordMark, SaveWordMarksBody, wordMarksRoutes } from '@ab/shared';
import type { Call } from '../../../../core/http';
import type { RouteQueryOptions } from '../../../../core/query';
import type { MushafFilesPort } from '../pages';

type Routes = typeof wordMarksRoutes;

export type WordMarksKeys = RouteKey<Routes['list']>;
export type LessonWordMarksQuery = RouteQueryOptions<Routes['list']>;

export interface SaveWordMarksInput {
  lessonId: string;
  body: SaveWordMarksBody;
}

export interface ReportMarksInput {
  call: Call;
  files: MushafFilesPort;
  lessonId: string;
  studentId: string;
}

/** The report form's pre-filled marks: undefined while the marks or their pages load. */
export interface ReportMarks {
  marks: ReportWordMark[] | undefined;
  failed: boolean;
}
