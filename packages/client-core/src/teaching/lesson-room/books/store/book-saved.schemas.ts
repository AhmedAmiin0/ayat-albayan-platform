import { BOOK_NOTE_MAX, bookPageSchema, bookVersionSchema, markKind, pageUnit } from '@ab/shared';
import { z } from 'zod';

const ring = z.object({
  b: z.uuid(),
  v: bookVersionSchema,
  p: bookPageSchema,
  x: pageUnit,
  y: pageUnit,
  k: markKind,
});

/** What a leader keeps of the room's book across a reload (docs/74): no pointers. */
export const savedBook = z.object({
  book: z.object({ id: z.uuid(), version: bookVersionSchema }).nullable(),
  page: bookPageSchema,
  studentPerm: z.boolean(),
  marks: z.record(z.uuid(), ring),
  notes: z.record(z.uuid(), z.string().max(BOOK_NOTE_MAX)),
});
export type SavedBook = z.infer<typeof savedBook>;

export const savedBookValue = z.object({ state: savedBook, version: z.number() });
