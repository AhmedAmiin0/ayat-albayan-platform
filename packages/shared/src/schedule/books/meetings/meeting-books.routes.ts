import { defineRoute } from '@ab/core';
import { z } from 'zod';
import { bookPagesRequestSchema, bookPagesSchema } from '../book-pages.schemas';
import { bookTextRequestSchema, typedBookTextSchema } from '../typed';
import { meetingRoomBookListSchema } from './meeting-books.schemas';

const byMeeting = z.object({ id: z.uuid() });
const byBook = byMeeting.extend({ bookId: z.uuid() });
/** `typed=1`: the client shows typed books too, as in a lesson. */
const listQuery = z.object({ typed: z.literal('1').optional() });

/** An internal meeting's books (docs/82 §3), beside the lesson's and with their shapes. */
export const meetingBookRoutes = {
  /** The permission of the meeting's join; 403 for a login that would not lead the room. */
  list: defineRoute({
    method: 'GET',
    path: '/meetings/:id/books',
    params: byMeeting,
    query: listQuery,
    response: meetingRoomBookListSchema,
    permissions: ['meetings.write'],
    tags: ['books'],
  }),
  /** To anyone in this meeting's room (its LiveKit token), while it can be joined; else 403. */
  pages: defineRoute({
    method: 'POST',
    path: '/meetings/:id/books/:bookId/pages',
    params: byBook,
    body: bookPagesRequestSchema,
    response: bookPagesSchema,
    isPublic: true,
    tags: ['books'],
  }),
  /** A typed book's text, on the terms of `pages`. */
  text: defineRoute({
    method: 'POST',
    path: '/meetings/:id/books/:bookId/text',
    params: byBook,
    body: bookTextRequestSchema,
    response: typedBookTextSchema,
    isPublic: true,
    tags: ['books'],
  }),
};
