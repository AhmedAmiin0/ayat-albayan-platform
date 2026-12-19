import { id, instant } from '@ab/core';
import { z } from 'zod';
import { markKind } from '../../reports';
import { bandColor, bandHeight, bandWidth, pageUnit } from './band.schemas';
import { bookPageSchema, bookVersionSchema } from './books.schemas';

const storedRing = z.strictObject({
  id: id(),
  kind: markKind,
  x: pageUnit,
  y: pageUnit,
  note: z.string().nullable(),
});

const storedBand = z.strictObject({
  id: id(),
  kind: z.literal('highlight'),
  x: pageUnit,
  y: pageUnit,
  w: bandWidth,
  h: bandHeight,
  color: bandColor,
});

/** A saved mark as the later view draws it: a ring's centre, or a band's corner and size. */
export const storedPageMarkSchema = z.discriminatedUnion('kind', [storedRing, storedBand]);
export type StoredPageMark = z.infer<typeof storedPageMarkSchema>;

/** One page that carries a mark of the lesson, its image signed for a short while. */
export const lessonBookPageSchema = z.strictObject({
  book_id: id(),
  title: z.string(),
  page: bookPageSchema,
  version: bookVersionSchema,
  url: z.url(),
  w: z.int().min(1),
  h: z.int().min(1),
  marks: z.array(storedPageMarkSchema),
});
export type LessonBookPage = z.infer<typeof lessonBookPageSchema>;

/**
 * GET /lessons/:id/book-pages: the lesson's marked pages any time after the lesson, only pages
 * that carry a mark of that lesson (docs/78 Part 1 «Later view»).
 */
export const lessonBookPagesSchema = z.strictObject({
  pages: z.array(lessonBookPageSchema),
  expires_at: instant,
});
export type LessonBookPages = z.infer<typeof lessonBookPagesSchema>;
