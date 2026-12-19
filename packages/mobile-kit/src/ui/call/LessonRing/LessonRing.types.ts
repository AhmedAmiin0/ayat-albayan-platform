import type { LessonCallQuery, RingButtonView } from '@ab/client-core';
import type { LessonCallDirection } from '@ab/schedule';
import type { RingSide } from './lesson-ring.schemas';

export interface LessonRingProps {
  side: RingSide;
  lessonId: string;
  studentId: string;
  /** Whom it rings: the student (staff) or the teacher (family), for the declined line. */
  name: string;
}

export interface RingIds {
  lessonId: string;
  studentId: string;
}

/** One side's reads and press: its state query, its ring route, its direction and key. */
export interface RingWay {
  query: (ids: RingIds) => LessonCallQuery;
  ring: (ids: RingIds) => Promise<unknown>;
  direction: LessonCallDirection;
  key: readonly string[];
}

export interface LessonRingView {
  view: RingButtonView;
  /** The refusal of the last press in words, or null. */
  error: string | null;
  pending: boolean;
  press: () => void;
}
