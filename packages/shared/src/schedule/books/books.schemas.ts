import { id, instant } from '@ab/core';
import { z } from 'zod';
import { signedUploadSchema } from '../../reports';
import { bookKindSchema } from './word.schemas';
import { ownPendingBookSchema } from './own-books.schemas';

// The lesson book library (docs/74 «Library»): a PDF's row, the admin's and the teacher's views.

export const BOOK_STATUSES = ['processing', 'ready', 'failed'] as const;
export const bookStatusSchema = z.enum(BOOK_STATUSES);
export type BookStatus = z.infer<typeof bookStatusSchema>;

/** all_teachers: every teacher; chosen: lesson_book_teachers; owner: the uploading teacher only. */
export const BOOK_AUDIENCES = ['all_teachers', 'chosen', 'owner'] as const;
export const bookAudienceSchema = z.enum(BOOK_AUDIENCES);
export type BookAudience = z.infer<typeof bookAudienceSchema>;

/** The audiences an admin assigns; «owner» comes only from a teacher's own upload. */
export const assignedAudienceSchema = bookAudienceSchema.exclude(['owner']);
export type AssignedAudience = z.infer<typeof assignedAudienceSchema>;

export const BOOK_TITLE_MAX = 120;
/**
 * The hard ceiling of books_max_mb and books_max_pages. ayat-pdf writes a book to its /tmp once as
 * it arrives and renders every page from that file (docs/74, measured in book-render-bench.yml).
 */
export const BOOK_MAX_MB_CEILING = 50;
export const BOOK_MAX_PAGES_CEILING = 2000;
/** One pages call signs at most this many pages. */
export const BOOK_PAGES_PER_CALL = 5;

const MiB = 1024 * 1024;
export const BOOK_MAX_BYTES_CEILING = BOOK_MAX_MB_CEILING * MiB;

/** sha256 of the PDF, lower-case hex: a page key holds it, so a page never changes. */
export const bookVersionSchema = z.string().regex(/^[0-9a-f]{64}$/);
export type BookVersion = z.infer<typeof bookVersionSchema>;

export const bookTitleSchema = z.string().trim().min(1).max(BOOK_TITLE_MAX);
export const bookPageSchema = z.int().min(1).max(BOOK_MAX_PAGES_CEILING);

/** A library row as the admin sees it. */
export const lessonBookSchema = z.object({
  id: id(),
  title: z.string(),
  kind: bookKindSchema,
  status: bookStatusSchema,
  failure_reason: z.string().nullable(),
  page_count: z.int().nullable(),
  version: bookVersionSchema.nullable(),
  audience: bookAudienceSchema,
  owner_teacher_id: id().nullable(),
  teacher_ids: z.array(id()),
  enabled: z.boolean(),
  created_at: instant,
  updated_at: instant,
});
export type LessonBook = z.infer<typeof lessonBookSchema>;

export const lessonBookListSchema = z.object({ books: z.array(lessonBookSchema) });
export type LessonBookList = z.infer<typeof lessonBookListSchema>;

/**
 * POST /books/upload-url and /books/own/upload-url: a new book row and where to PUT its PDF
 * (<id>/<version>/source.pdf). The client hashes the file; the render job checks the hash.
 */
export const bookUploadStartSchema = z.object({
  title: bookTitleSchema,
  version: bookVersionSchema,
  size: z.int().min(1).max(BOOK_MAX_BYTES_CEILING, { message: 'book_too_large' }),
});
export type BookUploadStart = z.infer<typeof bookUploadStartSchema>;

export const bookUploadTicketSchema = z.object({
  book: lessonBookSchema,
  upload: signedUploadSchema,
});
export type BookUploadTicket = z.infer<typeof bookUploadTicketSchema>;

/** PUT /books/:id/teachers: «chosen» needs at least one teacher; all_teachers clears the list. */
export const bookAssignSchema = z
  .object({ audience: assignedAudienceSchema, teacher_ids: z.array(id()).max(500) })
  .refine((b) => b.audience === 'all_teachers' || b.teacher_ids.length > 0, {
    message: 'book_no_teachers',
    path: ['teacher_ids'],
  });
export type BookAssign = z.infer<typeof bookAssignSchema>;

/** PATCH /books/:id: rename or switch on and off; at least one field. */
export const bookPatchSchema = z
  .object({ title: bookTitleSchema.optional(), enabled: z.boolean().optional() })
  .refine((b) => b.title !== undefined || b.enabled !== undefined, { message: 'empty_patch' });
export type BookPatch = z.infer<typeof bookPatchSchema>;

/** A book the lesson's teacher may open now: ready, enabled and open to them. */
export const lessonRoomBookSchema = z.object({
  id: id(),
  title: z.string(),
  /** Only a client that asks for typed books gets one (lessonBookRoutes.list `typed`). */
  kind: bookKindSchema.default('pdf'),
  version: bookVersionSchema,
  page_count: z.int().min(1),
  created_at: instant,
});
export type LessonRoomBook = z.infer<typeof lessonRoomBookSchema>;

/** own_pending: the caller's own uploads being prepared or just failed; absent from older APIs. */
export const lessonRoomBookListSchema = z.object({
  books: z.array(lessonRoomBookSchema),
  own_pending: z.array(ownPendingBookSchema).optional(),
});
export type LessonRoomBookList = z.infer<typeof lessonRoomBookListSchema>;
