import type { PageMarkInput, SavePageMarks } from '@ab/shared';
import type { Call } from '../../../../core/http';
import type { MarksStudent, SaveStatus } from '../../mushaf';
import type { LessonBand, LessonRing, LessonWord } from '../store';

export interface SaveBookMarksInput {
  lessonId: string;
  body: SavePageMarks;
}

export interface BookBatchKeyInput {
  student: string;
  marks: readonly PageMarkInput[];
  /** A new idempotency key (a uuid). */
  make: () => string;
}

/** What the room saves: the lesson's rings, bands and typed words to one student's report. */
export interface BookMarksInput {
  rings: LessonRing[];
  bands: LessonBand[];
  /** Typed book word marks (docs/74 Phase 2); none from a room that has no typed book. */
  words?: LessonWord[];
  studentId: string;
}

export type SaveBookMarks = (input: BookMarksInput) => Promise<unknown>;

export interface RoomBookMarksSaveInput {
  call: Call;
  lessonId: string;
  make: () => string;
}

/** The parts of a room's shared book the marks save reads. */
export interface BookSaveRoom {
  rings: LessonRing[];
  bands: LessonBand[];
  words?: LessonWord[];
  onSaveMarks: SaveBookMarks | null;
  students: readonly MarksStudent[];
}

export interface BookMarksSave {
  /** The report the rings go to; null until a group lesson's teacher picks. */
  studentId: string | null;
  setStudent: (id: string) => void;
  choices: { value: string; label: string }[];
  canSave: boolean;
  busy: boolean;
  /** No rings nor bands, or no student picked yet. */
  empty: boolean;
  status: SaveStatus;
  save: () => void;
}
