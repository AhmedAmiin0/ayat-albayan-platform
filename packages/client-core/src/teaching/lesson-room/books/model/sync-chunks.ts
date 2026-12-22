import type { BookMessageOf } from '@ab/shared';
import { onOpenBook } from './book-state';
import type { BookState } from './book.types';

type Sync = BookMessageOf<'sync'>;
type SyncMark = Sync['m'][number];
type SyncBand = Sync['hb'][number];
type SyncWord = NonNullable<Sync['wm']>[number];

type Item = { k: 'm'; v: SyncMark } | { k: 'hb'; v: SyncBand } | { k: 'wm'; v: SyncWord };

/** One sync chunk's records. */
export interface SyncChunk {
  m: SyncMark[];
  hb: SyncBand[];
  wm: SyncWord[];
}

// ASCII only, so the JSON length is the byte length; +1 for the comma before an item.
const bytesOf = (item: Item): number => JSON.stringify(item.v).length + 1;

function chunked(items: Item[], room: number): Item[][] {
  const chunks: Item[][] = [[]];
  let used = 0;
  items.forEach((item) => {
    const size = bytesOf(item);
    const full = used + size > room && used > 0;
    if (full) chunks.push([]);
    used = (full ? 0 : used) + size;
    chunks.at(-1)?.push(item);
  });
  return chunks;
}

const byId = <T extends [string, ...unknown[]]>(a: T, b: T): number => a[0].localeCompare(b[0]);

function itemsOf(state: BookState): Item[] {
  const onBook = <T extends { b: string; v: string }>(rec: Readonly<Record<string, T>>) =>
    Object.entries(rec).filter(([, m]) => onOpenBook(state, m));
  const marks = onBook(state.marks).map(([id, m]): SyncMark => [id, m.p, m.x, m.y, m.k]);
  const bands = onBook(state.bands).map(([id, b]): SyncBand => [id, b.p, b.x, b.y, b.w, b.h, b.c]);
  const words = onBook(state.words).map(([id, w]): SyncWord => [id, w.p, w.n, w.h, w.w, w.l, w.k]);
  return [
    ...marks.sort(byId).map((v): Item => ({ k: 'm', v })),
    ...bands.sort(byId).map((v): Item => ({ k: 'hb', v })),
    ...words.sort(byId).map((v): Item => ({ k: 'wm', v })),
  ];
}

const chunkOf = (items: Item[]): SyncChunk => ({
  m: items.flatMap((i) => (i.k === 'm' ? [i.v] : [])),
  hb: items.flatMap((i) => (i.k === 'hb' ? [i.v] : [])),
  wm: items.flatMap((i) => (i.k === 'wm' ? [i.v] : [])),
});

/** The open book's records in chunks of at most `room` bytes of items. */
export const syncChunks = (state: BookState, room: number): SyncChunk[] =>
  chunked(itemsOf(state), room).map(chunkOf);
