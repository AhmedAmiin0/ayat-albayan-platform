import { useStore } from 'zustand';
import { isLeader } from '../../mushaf';
import { mayApplyBook, type PageRing } from '../model';
import { lessonRings, pagePointers, pageRings } from './book-selectors';
import type { BookStatus, LessonRing, PagePointer } from './book-status.types';
import type { BookStore } from './book-store.types';

export function useBookStatus(store: BookStore): BookStatus {
  const { state, me } = store;
  return {
    book: useStore(state, (s) => s.book),
    page: useStore(state, (s) => s.page),
    studentPerm: useStore(state, (s) => s.studentPerm),
    leads: isLeader(me.role),
    canMark: useStore(state, (s) => mayApplyBook('mark', me.role, s)),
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
