import { onOpenBook } from '../model/book-state';
import type { BookState, PageBand, PageRing } from '../model';
import type {
  LessonBand,
  LessonRing,
  LessonWord,
  PagePointer,
  PageWord,
} from './book-status.types';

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
    .sort(byPlace);

/** Who points on the page on screen: this viewer's own pointer is `mine`. */
export const pagePointers = (
  state: Pick<BookState, 'book' | 'page' | 'pointers'>,
  me: string,
): PagePointer[] =>
  state.book === null
    ? []
    : Object.entries(state.pointers)
        .filter(([, p]) => p.p === state.page)
        .map(([who, p]) => ({ who, x: p.x, y: p.y, lead: p.lead, mine: who === me }));

/** The bands of the page on screen, in the order drawn. */
export const pageBands = (state: Pick<BookState, 'book' | 'page' | 'bands'>): PageBand[] =>
  Object.entries(state.bands)
    .filter(([, b]) => b.p === state.page && onOpenBook(state, b))
    .map(([id, b]) => ({ id, x: b.x, y: b.y, w: b.w, h: b.h, c: b.c }));

/** Every band of the lesson (the save). */
export const lessonBands = (state: Pick<BookState, 'bands'>): LessonBand[] =>
  Object.entries(state.bands).map(([id, b]) => ({ id, ...b }));

/** The word marks of the typed page on screen, oldest first (docs/74 Phase 2). */
export const pageWords = (state: Pick<BookState, 'book' | 'page' | 'words'>): PageWord[] =>
  Object.entries(state.words)
    .filter(([, m]) => m.p === state.page && onOpenBook(state, m))
    .map(([id, m]) => ({ id, n: m.n, h: m.h, w: m.w, l: m.l, k: m.k }));

/** Every word mark of the lesson with its note (the save). */
export const lessonWords = (state: Pick<BookState, 'words' | 'notes'>): LessonWord[] =>
  Object.entries(state.words).map(([id, m]) => ({ id, ...m, note: state.notes[id] ?? null }));
