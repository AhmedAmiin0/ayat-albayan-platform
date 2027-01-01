import type { BookMessageOf } from '@ab/shared';
import type { BookBand, BookMark, BookState, BookWord, OpenBook } from '../book.types';

type Marks = BookState['marks'];
type Bands = BookState['bands'];
type Words = BookState['words'];

type Sync = BookMessageOf<'sync'>;
interface OnBook {
  b: string;
}

const sameFields = <T extends object>(a: T, b: T | undefined): boolean =>
  b !== undefined && Object.entries(a).every(([k, v]) => b[k as keyof T] === v);

/** Same records: lets a merge keep the old one and its selectors quiet. */
function sameRecords<T extends object>(next: Record<string, T>, old: Readonly<Record<string, T>>) {
  const entries = Object.entries(next);
  return (
    entries.length === Object.keys(old).length && entries.every(([id, m]) => sameFields(m, old[id]))
  );
}

interface MergeInput<T> {
  msg: Sync;
  book: OpenBook | null;
  added: [string, T][];
}

/** The first chunk replaces the synced book's records; those of other books stay for the report. */
function merged<T extends OnBook>(old: Readonly<Record<string, T>>, input: MergeInput<T>) {
  const { book } = input;
  const replaced = input.msg.first && book !== null;
  const kept = Object.entries(old).filter(([, m]) => !replaced || m.b !== book.id);
  const next: Record<string, T> = Object.fromEntries([...kept, ...(book ? input.added : [])]);
  return sameRecords(next, old) ? old : next;
}

export function mergedMarks(state: BookState, msg: Sync, book: OpenBook | null): Marks {
  const on = { b: book?.id ?? '', v: book?.version ?? '' };
  const added = msg.m.map(([id, p, x, y, k]): [string, BookMark] => [id, { ...on, p, x, y, k }]);
  return merged(state.marks, { msg, book, added });
}

export function mergedBands(state: BookState, msg: Sync, book: OpenBook | null): Bands {
  const on = { b: book?.id ?? '', v: book?.version ?? '' };
  const added = msg.hb.map(([id, p, x, y, w, h, c]): [string, BookBand] => [
    id,
    { ...on, p, x, y, w, h, c },
  ]);
  return merged(state.bands, { msg, book, added });
}

export function mergedWords(state: BookState, msg: Sync, book: OpenBook | null): Words {
  const on = { b: book?.id ?? '', v: book?.version ?? '' };
  const added = (msg.wm ?? []).map(([id, p, n, h, w, l, k]): [string, BookWord] => [
    id,
    { ...on, p, n, h, w, l, k },
  ]);
  return merged(state.words, { msg, book, added });
}
