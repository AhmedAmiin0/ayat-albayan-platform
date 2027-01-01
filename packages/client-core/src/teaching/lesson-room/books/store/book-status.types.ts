import type { BookBand, BookMark, BookWord, OpenBook } from '../model';

/** Everything around the page except its rings: toolbar, chip, tools. */
export interface BookStatus {
  book: OpenBook | null;
  page: number;
  studentPerm: boolean;
  leads: boolean;
  /** This viewer may put and erase rings now. */
  canMark: boolean;
}

/** One ring of the lesson as the save and the marks list read it. */
export interface LessonRing extends BookMark {
  id: string;
  note: string | null;
}

/** One band of the lesson as the save reads it. */
export interface LessonBand extends BookBand {
  id: string;
}

/** A pointer on the page on screen. */
export interface PagePointer {
  who: string;
  x: number;
  y: number;
  lead: boolean;
  mine: boolean;
}

/** A word mark of the typed page on screen. */
export interface PageWord {
  id: string;
  n: number;
  h: 0 | 1;
  w: number;
  l: number | null;
  k: BookWord['k'];
}

/** One word mark of the lesson as the save reads it. */
export interface LessonWord extends BookWord {
  id: string;
  note: string | null;
}
