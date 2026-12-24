import { aRoomBook } from '@ab/client-core/books/testing';
import { BOOK_PREPARING_EVERY_MS } from '@ab/client-core/books';
import type { OwnPendingBook } from '@ab/shared';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { openBookRoom } from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';

const U = t.bookRoom.upload;
const OWN_ID = 'b0000000-0000-4000-8000-0000000000ff';
const own = (over: Partial<OwnPendingBook> = {}): OwnPendingBook => ({
  id: OWN_ID,
  title: 'كتابي',
  status: 'processing',
  failure: null,
  ...over,
});
const openSheet = () => fireEvent.click(screen.getByTestId('books-button'));

function roomWith(answers: unknown[]) {
  const room = openBookRoom({ role: 'teacher', books: { canUpload: true } });
  room.api.reset('read');
  room.api.onRead(() => answers.shift() ?? { books: [], own_pending: [] });
  openSheet();
  return room;
}

describe("the sheet's own uploads (books.upload_own)", () => {
  afterEach(() => vi.useRealTimers());

  it('a book being prepared says so, then shows in the open sheet once ready', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const ready = aRoomBook({ id: OWN_ID, title: 'كتابي' });
    roomWith([
      { books: [], own_pending: [own()] },
      { books: [ready], own_pending: [] },
    ]);
    const rows = await screen.findByTestId('books-own');
    expect(within(rows).getByText('كتابي')).toBeTruthy();
    expect(rows.textContent).toContain(U.preparing);
    await act(() => vi.advanceTimersByTimeAsync(BOOK_PREPARING_EVERY_MS));
    const list = await screen.findByTestId('books-sheet-list');
    expect(within(list).getByRole('button', { name: /كتابي/ })).toBeTruthy();
    expect(screen.queryByTestId('books-own')).toBeNull();
  });

  it('a failed book says why in plain words, and another file can be picked', async () => {
    roomWith([{ books: [], own_pending: [own({ status: 'failed', failure: 'tooManyPages' })] }]);
    const rows = await screen.findByTestId('books-own');
    const why = U.bookFailed.replace('{reason}', t.bookApi.failure.tooManyPages);
    expect(rows.textContent).toContain(why);
    const pick = within(screen.getByTestId('books-upload')).getByLabelText(U.pick);
    expect(pick.hasAttribute('disabled')).toBe(false);
  });

  it('a reason the app does not know still says the file could not be prepared', async () => {
    roomWith([{ books: [], own_pending: [own({ status: 'failed', failure: 'other' })] }]);
    const rows = await screen.findByTestId('books-own');
    expect(rows.textContent).toContain(U.bookFailed.replace('{reason}', U.otherFailure));
  });

  it('refuses a file that is not a PDF before sending it, in the same words as before', async () => {
    const { upload, api } = roomWith([{ books: [], own_pending: [] }]);
    const input = within(screen.getByTestId('books-upload')).getByLabelText(U.pick);
    const notes = new File(['notes'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [notes] } });
    expect(await screen.findByText(U.not_pdf)).toBeTruthy();
    expect(upload).not.toHaveBeenCalled();
    expect(api.writes()).toEqual([]);
  });
});
