import { pageMarkKind } from '@ab/shared';
import { z } from 'zod';

/** A stored mark with its book as the later view reads it (migrations 20261220000110, ..0100). */
export const markedPageRow = z.object({
  id: z.uuid(),
  book_id: z.uuid(),
  book_version: z.string(),
  page: z.int().min(1),
  kind: pageMarkKind,
  x: z.number(),
  y: z.number(),
  w: z.number().nullable(),
  h: z.number().nullable(),
  color: z.string().nullable(),
  note: z.string().nullable(),
  lesson_books: z.object({
    title: z.string(),
    version: z.string().nullable(),
    status: z.string(),
    page_count: z.int().nullable(),
    files_path: z.string().nullable(),
  }),
});
export type MarkedPageRow = z.infer<typeof markedPageRow>;
export const markedPageRows = z.array(markedPageRow);
