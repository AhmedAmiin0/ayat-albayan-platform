import { defineRoute } from '@ab/core';
import { z } from 'zod';
import { bookPagesRequestSchema, bookPagesSchema } from './book-pages.schemas';
import {
  bookAssignSchema,
  bookPatchSchema,
  bookUploadStartSchema,
  bookUploadTicketSchema,
  lessonBookListSchema,
  lessonBookSchema,
  lessonRoomBookListSchema,
} from './books.schemas';

const byId = z.object({ id: z.uuid() });
const manage = { permissions: ['books.manage'], tags: ['books'] } as const;

/** «مكتبة الحلقات» (docs/74): the admin's library. Nothing is ever deleted. */
export const bookLibraryRoutes = {
  list: defineRoute({ method: 'GET', path: '/books', response: lessonBookListSchema, ...manage }),
  /** A new book (processing) and a signed PUT for <id>/<version>/source.pdf. */
  uploadUrl: defineRoute({
    method: 'POST',
    path: '/books/upload-url',
    body: bookUploadStartSchema,
    response: bookUploadTicketSchema,
    ...manage,
  }),
  /** 400 book_not_pdf unless the stored file starts with %PDF-; 413 book_too_large. */
  uploaded: defineRoute({
    method: 'POST',
    path: '/books/:id/uploaded',
    params: byId,
    response: lessonBookSchema,
    permissions: ['books.manage', 'books.upload_own'],
    tags: ['books'],
  }),
  assign: defineRoute({
    method: 'PUT',
    path: '/books/:id/teachers',
    params: byId,
    body: bookAssignSchema,
    response: lessonBookSchema,
    ...manage,
  }),
  patch: defineRoute({
    method: 'PATCH',
    path: '/books/:id',
    params: byId,
    body: bookPatchSchema,
    response: lessonBookSchema,
    ...manage,
  }),
  /** A failed book back to processing; the same job key runs again. 409 unless failed. */
  retry: defineRoute({
    method: 'POST',
    path: '/books/:id/retry',
    params: byId,
    response: lessonBookSchema,
    ...manage,
  }),
};

/** A teacher's own upload from the room's «الكتب» sheet: only that teacher sees it. */
export const ownBookRoutes = {
  uploadUrl: defineRoute({
    method: 'POST',
    path: '/books/own/upload-url',
    body: bookUploadStartSchema,
    response: bookUploadTicketSchema,
    permissions: ['books.upload_own'],
    tags: ['books'],
  }),
};

/** The live lesson's books (docs/74 «In the room»). */
export const lessonBookRoutes = {
  /** What the lesson's teacher may open now; 403 for anyone else. */
  list: defineRoute({
    method: 'GET',
    path: '/lessons/:id/books',
    params: byId,
    response: lessonRoomBookListSchema,
    permissions: ['classroom.host'],
    tags: ['books'],
  }),
  /**
   * Pages signed for 10 minutes to a participant of this lesson's room (its LiveKit token), for a
   * book the lesson's teacher may open, while the room's join window is open; 403 otherwise.
   */
  pages: defineRoute({
    method: 'POST',
    path: '/lessons/:id/books/:bookId/pages',
    params: z.object({ id: z.uuid(), bookId: z.uuid() }),
    body: bookPagesRequestSchema,
    response: bookPagesSchema,
    isPublic: true,
    tags: ['books'],
  }),
};
