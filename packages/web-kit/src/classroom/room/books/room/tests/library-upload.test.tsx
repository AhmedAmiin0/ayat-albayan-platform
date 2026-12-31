import { BOOK_PREPARING_EVERY_MS } from '@ab/client-core/books';
import {
  aBookPagesAnswer,
  aLessonBook,
  aPdf,
  aRoomBook,
  MEETING_ROOM,
} from '@ab/client-core/books/testing';
import type { MeetingRoomBookList, OwnPendingBook } from '@ab/shared';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { openBookRoom } from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';

const U = t.bookRoom.upload;
const FILE_ID = 'b0000000-0000-4000-8000-0000000000fe';
const TITLE = 'ملف الاجتماع';
const row = (over: Partial<OwnPendingBook> = {}): OwnPendingBook => ({
  id: FILE_ID,
  title: TITLE,
  status: 'processing',
  failure: null,
  ...over,
});
const listOf = (over: Partial<MeetingRoomBookList> = {}): MeetingRoomBookList => ({
  books: [aRoomBook()],
  own_pending: [],
  can_upload: true,
  uploads_to_library: true,
  ...over,
});
const libraryBook = aLessonBook({
  id: FILE_ID,
  title: TITLE,
  audience: 'chosen',
  owner_teacher_id: null,
});
const signed = { bucket: 'b', path: 'p', token: 't', signed_url: 'https://x.test/p' };

const WRITES: Readonly<Record<string, unknown>> = {
  uploaded: libraryBook,
  pages: aBookPagesAnswer({ page: 1, count: 3 }),
};

/** An admin without a teacher record in a meeting, the sheet open; `lists` answer its reads. */
async function adminSheet(lists: MeetingRoomBookList[]) {
  const room = openBookRoom({
    role: 'admin',
    target: MEETING_ROOM,
    books: { canUpload: true },
  });
  room.api.reset('read');
  room.api.onRead(() => lists.shift() ?? listOf());
  room.api.reset('write');
  const ticket = { book: libraryBook, upload: signed };
  room.api.onWrite((req) => WRITES[req.path.split('/').at(-1) ?? ''] ?? ticket);
  fireEvent.click(screen.getByTestId('books-button'));
  await screen.findByTestId('books-upload');
  return room;
}

const pick = () =>
  fireEvent.change(within(screen.getByTestId('books-upload')).getByLabelText(U.pick), {
    target: { files: [aPdf(`${TITLE}.pdf`)] },
  });

/** The lines on the sheet about where the file goes. */
const lines = () =>
  [U.toLibrary, U.library, U.processing, U.preparing].filter((l) => screen.queryByText(l));

describe('an admin adds a PDF to the library from a meeting (docs/82 §3)', () => {
  afterEach(() => vi.useRealTimers());

  it('the hint, then the row alone, then the book by itself, which opens', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { api, upload } = await adminSheet([
      listOf(),
      listOf({ own_pending: [row()] }),
      listOf({ books: [aRoomBook({ id: FILE_ID, title: TITLE }), aRoomBook()] }),
    ]);
    let stored: (done: { error: null }) => void = () => undefined;
    upload.mockReturnValueOnce(new Promise((resolve) => (stored = resolve)));
    expect(lines()).toEqual([U.toLibrary]);
    pick();
    expect(await screen.findByText(U.busy)).toBeTruthy();
    expect(lines()).toEqual([U.toLibrary]);
    stored({ error: null });
    expect((await screen.findByTestId('books-own')).textContent).toContain(TITLE);
    await waitFor(() => expect(screen.queryByText(U.busy)).toBeNull());
    expect(lines()).toEqual([U.preparing]);
    await act(() => vi.advanceTimersByTimeAsync(BOOK_PREPARING_EVERY_MS));
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(TITLE) }));
    expect(await screen.findByTestId('book-page-image')).toBeTruthy();
    expect(screen.queryByTestId('books-own')).toBeNull();
    const reads = api.reads().length;
    await act(() => vi.advanceTimersByTimeAsync(BOOK_PREPARING_EVERY_MS * 3));
    expect(api.reads()).toHaveLength(reads);
  });

  it('a file that could not be prepared says why, and only the hint says where files go', async () => {
    await adminSheet([listOf({ own_pending: [row({ status: 'failed', failure: 'locked' })] })]);
    const why = U.bookFailed.replace('{reason}', t.bookApi.failure.locked);
    expect((await screen.findByTestId('books-own')).textContent).toContain(why);
    expect(lines()).toEqual([U.toLibrary]);
  });

  it('a list that cannot be read after the upload: the row still shows, and it is read again', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { api } = await adminSheet([listOf()]);
    api.reset('read');
    api.onRead(() => Promise.reject(new Error('down')));
    pick();
    expect((await screen.findByTestId('books-own')).textContent).toContain(U.preparing);
    expect(lines()).toEqual([U.preparing]);
    api.reset('read');
    api.onRead(() => listOf({ books: [aRoomBook({ id: FILE_ID, title: TITLE })] }));
    await act(() => vi.advanceTimersByTimeAsync(BOOK_PREPARING_EVERY_MS));
    expect(await screen.findByRole('button', { name: new RegExp(TITLE) })).toBeTruthy();
  });
});
