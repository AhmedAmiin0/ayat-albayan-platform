import type { RouteKey } from '@ab/core';
import type { ReportWordMark } from '@ab/shared';
import type { SaveWordMarksBody, wordMarksRoutes } from '@ab/shared/mushaf';
import type { MarkedWord } from '../model';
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

export interface BatchKeyInput {
  student: string;
  marks: readonly MarkedWord[];
  /** A new idempotency key (a uuid). */
  make: () => string;
}

/** What the save needs of the report form: its students. */
export interface FormStudents {
  entries: readonly { student: { id: string; name: string } }[];
}

/** A student of the lesson, as the save picks whose report gets the marks. */
export interface MarksStudent {
  id: string;
  name: string;
}

export interface SaveMarksInput {
  marks: MarkedWord[];
  studentId: string;
}

/** The lesson teacher's save of the room's marks to one student's lesson report. */
export type SaveMarks = (input: SaveMarksInput) => Promise<unknown>;

export interface RoomMarksSaveInput {
  call: Call;
  lessonId: string;
  /** A new idempotency key (a uuid). */
  make: () => string;
}
