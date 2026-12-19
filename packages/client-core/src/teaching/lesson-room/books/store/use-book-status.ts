import { useStore } from 'zustand';
import { isLeader, publishesData } from '../../mushaf';
import { mayApplyBook, type PageBand, type PageRing } from '../model';
import { lessonBands, lessonRings, pageBands, pagePointers, pageRings } from './book-selectors';
import type { BookStatus, LessonBand, LessonRing, PagePointer } from './book-status.types';
import type { BookStore } from './book-store.types';

export function useBookStatus(store: BookStore): BookStatus {
  const { state, me } = store;
  return {
    book: useStore(state, (s) => s.book),
    page: useStore(state, (s) => s.page),
    studentPerm: useStore(state, (s) => s.studentPerm),
    leads: isLeader(me.role),
    canMark: useStore(state, (s) => publishesData(me.role) && mayApplyBook('mark', me.role, s)),
  };
}

/** The rings of the page on screen, read from the parts that can change them. */
export function usePageRings(store: BookStore): PageRing[] {
  const book = useStore(store.state, (s) => s.book);
  const page = useStore(store.state, (s) => s.page);
  const marks = useStore(store.state, (s) => s.marks);
  return pageRings({ book, page, marks });
}

/** Every ring of the lesson with its note (the marks list and the save). */
export function useBookMarks(store: BookStore): LessonRing[] {
  const marks = useStore(store.state, (s) => s.marks);
  const notes = useStore(store.state, (s) => s.notes);
  return lessonRings({ marks, notes });
}

/** The pointers on the page on screen. */
export function usePagePointers(store: BookStore): PagePointer[] {
  const book = useStore(store.state, (s) => s.book);
  const page = useStore(store.state, (s) => s.page);
  const pointers = useStore(store.state, (s) => s.pointers);
  return pagePointers({ book, page, pointers }, store.me.identity);
}

/** The bands of the page on screen. */
export function usePageBands(store: BookStore): PageBand[] {
  const book = useStore(store.state, (s) => s.book);
  const page = useStore(store.state, (s) => s.page);
  const bands = useStore(store.state, (s) => s.bands);
  return pageBands({ book, page, bands });
}

/** Every band of the lesson (the save). */
export function useBookBands(store: BookStore): LessonBand[] {
  return lessonBands({ bands: useStore(store.state, (s) => s.bands) });
}
