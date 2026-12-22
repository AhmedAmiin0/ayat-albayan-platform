import { describe, expect, it } from 'vitest';
import { lessonRoomBookListSchema } from '../books.schemas';
import { BOOK_FAILURES, ownPendingBookSchema } from '../own-books.schemas';

const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const pending = { id: ID, title: 'كتابي', status: 'processing', failure: null };

describe("the room list's own uploads still on their way (additive)", () => {
  it('an older answer without own_pending still parses, as the installed apps read it', () => {
    expect(lessonRoomBookListSchema.parse({ books: [] })).toEqual({ books: [] });
  });

  it('a newer answer keeps the own books being prepared or failed', () => {
    const failed = { ...pending, status: 'failed', failure: 'locked' };
    const list = lessonRoomBookListSchema.parse({ books: [], own_pending: [pending, failed] });
    expect(list.own_pending).toEqual([pending, failed]);
  });

  it('names every reason the render job ends a book failed, and «other» for the rest', () => {
    expect(BOOK_FAILURES).toEqual([
      'locked',
      'tooManyPages',
      'mismatch',
      'missing',
      'unreadable',
      'notPdf',
      'tooLarge',
      'other',
    ]);
  });

  it('a ready book is never pending', () => {
    expect(ownPendingBookSchema.safeParse({ ...pending, status: 'ready' }).success).toBe(false);
  });
});
