import {
  BOOK_NOTE_MAX,
  bandColor,
  bandHeight,
  bandWidth,
  bookPageSchema,
  bookVersionSchema,
  markKind,
  pageUnit,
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

const band = ring.omit({ k: true }).extend({ w: bandWidth, h: bandHeight, c: bandColor });

/** What a leader keeps of the room's book across a reload (docs/74): no pointers. */
export const savedBook = z.object({
  book: z.object({ id: z.uuid(), version: bookVersionSchema }).nullable(),
  page: bookPageSchema,
  studentPerm: z.boolean(),
  marks: z.record(z.uuid(), ring),
  // Saved before the highlighter: no bands.
  bands: z.record(z.uuid(), band).default({}),
  notes: z.record(z.uuid(), z.string().max(BOOK_NOTE_MAX)),
});
export type SavedBook = z.infer<typeof savedBook>;

export const savedBookValue = z.object({ state: savedBook, version: z.number() });
