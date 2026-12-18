import { id, instant } from '@ab/core';
import { z } from 'zod';
import { BOOK_PAGES_PER_CALL, bookPageSchema, bookVersionSchema } from './books.schemas';

// A book's pages in the room (docs/74 «PDF to pages»): manifest.json written by the render job,
// and the short-lived signed URLs a room participant reads pages through.

/** A rendered page image's size in pixels (1280 wide; the height follows the page). */
export const bookPageSizeSchema = z.object({ w: z.int().min(1), h: z.int().min(1) });
export type BookPageSize = z.infer<typeof bookPageSizeSchema>;

/** <id>/<version>/manifest.json: page n is pages[n - 1]. */
export const bookManifestSchema = z.object({
  v: z.literal(1),
  version: bookVersionSchema,
  pages: z.array(bookPageSizeSchema).min(1),
});
export type BookManifest = z.infer<typeof bookManifestSchema>;

/**
 * POST /lessons/:id/books/:bookId/pages: the caller proves it is in that lesson's room with its
 * LiveKit room token (teacher, student and guardian alike), sent in the body so it never lands in
 * a URL or an access log. At most BOOK_PAGES_PER_CALL pages.
 */
export const bookPagesRequestSchema = z
  .object({ room_token: z.string().min(1).max(4096), from: bookPageSchema, to: bookPageSchema })
  .refine((r) => r.to >= r.from && r.to - r.from < BOOK_PAGES_PER_CALL, {
    message: 'book_pages_range',
    path: ['to'],
  });
export type BookPagesRequest = z.infer<typeof bookPagesRequestSchema>;

export const signedBookPageSchema = z.object({
  page: bookPageSchema,
  url: z.url(),
  thumb_url: z.url(),
  w: z.int().min(1),
  h: z.int().min(1),
});
export type SignedBookPage = z.infer<typeof signedBookPageSchema>;

export const bookPagesSchema = z.object({
  book_id: id(),
  version: bookVersionSchema,
  page_count: z.int().min(1),
  pages: z.array(signedBookPageSchema),
  expires_at: instant,
});
export type BookPages = z.infer<typeof bookPagesSchema>;
