import type { BookMessageOf } from '@ab/shared';
import { isLeader, without } from '../../mushaf';
import { isImageBook, lastAfter, onOpenBook } from './book-state';
import type { BookPointer, BookSender, BookState, OpenBook } from './book.types';

/** The book an open or sync names; `k: 'text'` marks a typed one (docs/74 Phase 2). */
export const openedBook = (msg: { b: string; v: string; k?: 'text' | undefined }): OpenBook => ({
  id: msg.b,
  version: msg.v,
  ...(msg.k === 'text' && { typed: true as const }),
});

export function open(state: BookState, msg: BookMessageOf<'open'>): BookState {
  if (onOpenBook(state, msg) && state.page === msg.p) return state;
  const book = openedBook(msg);
  return { ...state, book, page: msg.p, pointers: {}, last: lastAfter(state, book) };
}

export function close(state: BookState): BookState {
  if (state.book === null) return state;
  return { ...state, book: null, pointers: {}, last: lastAfter(state, null) };
}

export function goto(state: BookState, msg: BookMessageOf<'goto'>): BookState {
  return state.book === null || state.page === msg.p ? state : { ...state, page: msg.p };
}

const isLeadPointer = ([, p]: [string, BookPointer]): boolean => p.lead;

/** Without permission no student points, so their pointers go; their rings stay. */
export function studentPointersOff(state: BookState): BookState {
  const kept = Object.entries(state.pointers).filter(isLeadPointer);
  const same = kept.length === Object.keys(state.pointers).length;
  return same ? state : { ...state, pointers: Object.fromEntries(kept) };
}

export function perm(state: BookState, msg: BookMessageOf<'perm'>): BookState {
  if (state.studentPerm === msg.student) return state;
  const next = { ...state, studentPerm: msg.student };
  return msg.student ? next : studentPointersOff(next);
}

const sameMark = (state: BookState, msg: BookMessageOf<'mark'>): boolean => {
  const had = state.marks[msg.id];
  return had?.p === msg.p && had.x === msg.x && had.y === msg.y && had.k === msg.k;
};

/** A ring goes on the open book; none is open, nothing to put it on. */
export function mark(state: BookState, msg: BookMessageOf<'mark'>): BookState {
  const { book } = state;
  if (!isImageBook(book) || sameMark(state, msg)) return state;
  const ring = { b: book.id, v: book.version, p: msg.p, x: msg.x, y: msg.y, k: msg.k };
  return { ...state, marks: { ...state.marks, [msg.id]: ring } };
}

/** Takes away a ring or a typed book word mark, with its note. */
export function unmark(state: BookState, msg: BookMessageOf<'unmark'>): BookState {
  const marks = without(state.marks, msg.id);
  const words = without(state.words, msg.id);
  const same = marks === state.marks && words === state.words;
  return same ? state : { ...state, marks, words, notes: without(state.notes, msg.id) };
}

/** Someone's pointer gone (they left the room); the same state when they had none. */
export function dropPointer(state: BookState, identity: string): BookState {
  const pointers = without(state.pointers, identity);
  return pointers === state.pointers ? state : { ...state, pointers };
}

const samePointer = (had: BookPointer | undefined, msg: BookMessageOf<'point'>): boolean =>
  had?.p === msg.p && had.x === msg.x && had.y === msg.y;

/** Each sender has one pointer on the open book. */
export function point(state: BookState, msg: BookMessageOf<'point'>, from: BookSender): BookState {
  const had = state.pointers[from.identity];
  if (state.book === null || samePointer(had, msg)) return state;
  const at = { p: msg.p, x: msg.x, y: msg.y, lead: isLeader(from.role) };
  return { ...state, pointers: { ...state.pointers, [from.identity]: at } };
}
