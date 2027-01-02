import type { Tone } from '@ab/money';
import type { OwnWord } from '@/calendar/views/calendar-text.types';
import type { rowSubtitle } from '@/today';

/** A lesson as a compact row reads it: the admin's LessonView and the assistant's lesson. */
export type CompactLesson = Parameters<typeof rowSubtitle>[0];

export interface CompactLessonRowProps<L extends CompactLesson> {
  lesson: L;
  /** Opens the lesson details, where every action lives. */
  onOpen?: (lesson: L) => void;
  /** A list over several days: the day and time go in the row's spoken name too. */
  dated?: boolean;
  /** A status filter is picked so every row shares it; only the running state still shows. */
  hideStatus?: boolean;
  word?: OwnWord<L> | undefined;
}

/** One status word at the row's end with its tone. */
export interface RowWord {
  word: string;
  tone: Tone;
}
