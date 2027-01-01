import { meetingBookRoutes } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../../core/http/testing/answering-call';
import { BOOK_ID, VERSION } from '../../testing/book-state.builder';
import {
  aBookPagesAnswer,
  aRoomBook,
  aTypedText,
  MEETING_ID,
  MEETING_ROOM,
} from '../../testing/lesson-book.builder';
import {
  bookKeys,
  bookPageQuery,
  roomBooksQuery,
  saysToLibrary,
  typedTextQuery,
  uploadsHere,
  uploadsToLibrary,
} from '..';

const at = { target: MEETING_ROOM, token: 'room-token', bookId: BOOK_ID, version: VERSION };
const base = `/meetings/${MEETING_ID}/books`;

describe('a meeting reads its books on its own routes (docs/82 §3)', () => {
  it('the list, typed books included, keeps what the meeting says about uploads', async () => {
    const answer = { books: [aRoomBook()], can_upload: false, uploads_to_library: false };
    const api = answeringCall(answer);
    const query = roomBooksQuery(api.call, MEETING_ROOM);
    expect(bookKeys.meeting).toBe(meetingBookRoutes.list.key);
    expect(query.queryKey).toEqual(bookKeys.meeting.of({ id: MEETING_ID, typed: '1' }));
    expect(await query.queryFn()).toMatchObject({ can_upload: false, books: [{ id: BOOK_ID }] });
    expect(api.reads().map((r) => r.path)).toEqual([`${base}?typed=1`]);
  });

  it('a page and a text send the token in the body, never in a URL or a key', async () => {
    const pages = answeringCall(aBookPagesAnswer({ page: 2, count: 3 }));
    const page = bookPageQuery(pages.call, { ...at, page: 2 });
    await page.queryFn();
    const texts = answeringCall(aTypedText());
    const text = typedTextQuery(texts.call, at);
    await text.queryFn();
    const sent = [...pages.writes(), ...texts.writes()];
    expect(sent.map((w) => w.path)).toEqual([
      `${base}/${BOOK_ID}/pages`,
      `${base}/${BOOK_ID}/text`,
    ]);
    expect(sent.map((w) => w.body)).toEqual([
      { room_token: 'room-token', from: 2, to: 2 },
      { room_token: 'room-token' },
    ]);
    const urlsAndKeys = [sent.map((w) => w.path), page.queryKey, text.queryKey];
    expect(JSON.stringify(urlsAndKeys)).not.toContain('room-token');
  });

  it('the upload shows in a meeting only once its list allows it; a lesson as before', () => {
    const meeting = { target: MEETING_ROOM, canUpload: true };
    expect(uploadsHere({ ...meeting, list: undefined })).toBe(false);
    expect(uploadsHere({ ...meeting, list: { books: [], can_upload: false } })).toBe(false);
    expect(uploadsHere({ ...meeting, list: { books: [], can_upload: true } })).toBe(true);
    const lesson = { target: { kind: 'lesson', id: 'x' } as const, list: undefined };
    expect(uploadsHere({ ...lesson, canUpload: true })).toBe(true);
    expect(uploadsHere({ ...lesson, canUpload: false })).toBe(false);
  });

  it('only the meeting’s own answer says that a file joins the library', () => {
    expect(uploadsToLibrary({ books: [], uploads_to_library: true })).toBe(true);
    expect(uploadsToLibrary({ books: [], uploads_to_library: false })).toBe(false);
    expect(uploadsToLibrary({ books: [], can_upload: true })).toBe(false);
    expect(uploadsToLibrary(undefined)).toBe(false);
  });

  it('the hint about the library gives way to the row of a file being prepared', () => {
    const list = { books: [], uploads_to_library: true };
    const row = { id: BOOK_ID, title: 'ملفي', failure: null };
    const processing = { ...list, own_pending: [{ ...row, status: 'processing' as const }] };
    const failed = { ...list, own_pending: [{ ...row, status: 'failed' as const }] };
    expect([list, processing, failed].map(saysToLibrary)).toEqual([true, false, true]);
    expect(saysToLibrary({ ...list, uploads_to_library: false })).toBe(false);
  });
});
