import { ApiError } from '@ab/client-core';
import { BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { liveRoom } from '../../../mushaf/testing/share-room.fixture';
import { bookFromTeacher, bookSent, booksApi } from '../../testing/book-room.fixture';

const S = t.bookRoom.sheet;

/** An admin in a lesson with both switches on, whose read of its books fails with `error`. */
async function visit(error: Error) {
  const api = booksApi();
  api.reset('read');
  api.onRead(() => Promise.reject(error));
  const p = await liveRoom({ role: 'admin', books: { enabled: true, call: api.call } });
  return { api, p };
}

async function openSheet() {
  await fireEvent.press(screen.getByRole('button', { name: t.bookRoom.button.start }));
  return within(await screen.findByTestId('books-sheet', {}, { timeout: 5000 }));
}

describe('an admin opens «الكتب» in a lesson of another teacher, on the phone (docs/82 §3)', () => {
  it('one plain line and no retry; the Quran and the stop button stay', async () => {
    const { api, p } = await visit(new ApiError(403, { code: 'not_lesson_teacher' }));
    await bookFromTeacher(p, { t: 'open', b: BOOK_ID, v: VERSION, p: 2 });
    const sheet = await openSheet();
    expect(await sheet.findByText(S.teacherOnly)).toBeTruthy();
    expect(sheet.queryByText(S.failed)).toBeNull();
    expect(sheet.queryByRole('button', { name: S.retry })).toBeNull();
    expect(sheet.getByRole('button', { name: S.quran })).toBeTruthy();
    await fireEvent.press(sheet.getByRole('button', { name: S.stop }));
    expect(bookSent(p).at(-1)).toEqual({ t: 'close' });
    expect(await (await openSheet()).findByText(S.teacherOnly)).toBeTruthy();
    expect(api.reads()).toHaveLength(1);
  });

  it('a connection that fails keeps its line and its retry', async () => {
    const { api } = await visit(new TypeError('Network request failed'));
    const sheet = await openSheet();
    expect(await sheet.findByText(S.failed)).toBeTruthy();
    expect(sheet.queryByText(S.teacherOnly)).toBeNull();
    const before = api.reads().length;
    await fireEvent.press(sheet.getByRole('button', { name: S.retry }));
    await waitFor(() => expect(api.reads().length).toBeGreaterThan(before));
  });
});
