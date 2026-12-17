import { onOpenBook } from '../model/book-state';
import type { BookState, PageRing } from '../model';
import type { LessonRing } from './book-status.types';

/** The rings of the page on screen. */
export const pageRings = (state: Pick<BookState, 'book' | 'page' | 'marks'>): PageRing[] =>
  Object.entries(state.marks)
    .filter(([, m]) => m.p === state.page && onOpenBook(state, m))
    .map(([id, m]) => ({ id, x: m.x, y: m.y, k: m.k }));

const byPlace = (a: LessonRing, b: LessonRing): number =>
  a.b.localeCompare(b.b) || a.p - b.p || a.y - b.y || a.x - b.x;

/** Every ring of the lesson with its note, by book, page and place on the page. */
export const lessonRings = (state: Pick<BookState, 'marks' | 'notes'>): LessonRing[] =>
  Object.entries(state.marks)
    .map(([id, m]) => ({ id, ...m, note: state.notes[id] ?? null }))
    .toSorted(byPlace);
