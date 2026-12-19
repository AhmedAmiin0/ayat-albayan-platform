import type { BookBand, BookMark, OpenBook } from '../model';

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
