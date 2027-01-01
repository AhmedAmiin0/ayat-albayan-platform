import {
  BOOK_NOTE_MAX,
  bandColor,
  bandHeight,
  bandWidth,
  bookPageSchema,
  bookVersionSchema,
  markKind,
  pageUnit,
  verseHalf,
  verseNumber,
  wordIndex,
} from '@ab/shared';
import { z } from 'zod';

const ring = z.object({
  b: z.uuid(),
  v: bookVersionSchema,
  p: bookPageSchema,
  x: pageUnit,
  y: pageUnit,
  k: markKind,
});

const word = z.object({
  b: z.uuid(),
  v: bookVersionSchema,
  p: bookPageSchema,
  n: verseNumber,
  h: verseHalf,
  w: wordIndex,
  l: wordIndex.nullable(),
  k: markKind,
});

const band = ring.omit({ k: true }).extend({ w: bandWidth, h: bandHeight, c: bandColor });

const openBook = z.object({
  id: z.uuid(),
  version: bookVersionSchema,
  typed: z.literal(true).optional(),
});

/** What a leader keeps of the room's book across a reload (docs/74): no pointers. */
export const savedBook = z.object({
  book: openBook.nullable(),
  // Saved before a hidden book could be shown again: nothing to show.
  last: z.object({ book: openBook, page: bookPageSchema }).nullable().default(null),
  page: bookPageSchema,
  studentPerm: z.boolean(),
  marks: z.record(z.uuid(), ring),
  // Saved before the highlighter: no bands.
  bands: z.record(z.uuid(), band).default({}),
  // Saved before typed books: no word marks.
  words: z.record(z.uuid(), word).default({}),
  notes: z.record(z.uuid(), z.string().max(BOOK_NOTE_MAX)),
});
export type SavedBook = z.infer<typeof savedBook>;

export const savedBookValue = z.object({ state: savedBook, version: z.number() });
