import type { MeetingRoomBookList } from '@ab/shared';
import { BOOK_PREPARING_EVERY_MS } from '@ab/client-core/books';
import { aLessonBook, aRoomBook, MEETING_ROOM } from '@ab/client-core/books/testing';
import { act, fireEvent, waitFor, within } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { own, picked, readyOwn, uploadRoom } from './books-upload.fixture';

const U = t.bookRoom.upload;
const listOf = (over: Partial<MeetingRoomBookList> = {}): MeetingRoomBookList => ({
  books: [aRoomBook()],
  own_pending: [],
  can_upload: true,
  uploads_to_library: true,
  ...over,
});
const libraryBook = aLessonBook({ audience: 'chosen', owner_teacher_id: null });

/** The phone of an admin without a teacher record in a meeting, the books sheet open. */
const adminSheet = (
  lists: MeetingRoomBookList[],
  upload = jest.fn(async () => ({ error: null })),
) =>
  uploadRoom({
    lists,
    file: picked().file,
    options: { upload },
    role: 'admin',
    target: MEETING_ROOM,
    book: libraryBook,
  });

/** The lines on the sheet about where the file goes. */
const linesOf = (sheet: Parameters<typeof within>[0]) =>
  [U.toLibrary, U.library, U.processing, U.preparing].filter((l) => within(sheet).queryByText(l));

describe('an admin adds a PDF to the library from a meeting on the phone (docs/82 §3)', () => {
  afterEach(() => jest.useRealTimers());

  it('the hint, then the row alone, then the book by itself, which opens', async () => {
    jest.useFakeTimers();
    let stored: (done: { error: null }) => void = () => undefined;
    const upload = jest.fn(() => new Promise<{ error: null }>((resolve) => (stored = resolve)));
    const lists = [
      listOf(),
      listOf({ own_pending: [own()] }),
      listOf({ books: [readyOwn(), aRoomBook()] }),
    ];
    const { api, sheet } = await adminSheet(lists, upload);
    const button = await within(sheet).findByRole('button', { name: U.pick });
    expect(linesOf(sheet)).toEqual([U.toLibrary]);
    await fireEvent.press(button);
    expect(await within(sheet).findByText(U.busy)).toBeTruthy();
    expect(linesOf(sheet)).toEqual([U.toLibrary]);
    await act(async () => stored({ error: null }));
    expect(await within(sheet).findByTestId('books-own')).toBeTruthy();
    await waitFor(() => expect(within(sheet).queryByText(U.busy)).toBeNull());
    expect(linesOf(sheet)).toEqual([U.preparing]);
    await act(async () => jest.advanceTimersByTime(BOOK_PREPARING_EVERY_MS));
    const book = await within(sheet).findByRole('button', { name: 'كتابي' });
    expect(within(sheet).queryByTestId('books-own')).toBeNull();
    expect(linesOf(sheet)).toEqual([U.toLibrary]);
    await act(async () => jest.advanceTimersByTime(BOOK_PREPARING_EVERY_MS * 3));
    expect(api.reads()).toHaveLength(3);
    await fireEvent.press(book);
    await waitFor(() => expect(api.writes().at(-1)?.path).toContain(`/${readyOwn().id}/pages`));
  });

  it('a file that could not be prepared says why, and only the hint says where files go', async () => {
    const failed = own({ status: 'failed', failure: 'locked' });
    const { sheet } = await adminSheet([listOf({ own_pending: [failed] })]);
    const why = U.bookFailed.replace('{reason}', t.bookApi.failure.locked);
    expect(await within(sheet).findByText(why)).toBeTruthy();
    expect(linesOf(sheet)).toEqual([U.toLibrary]);
  });

  it('a list that cannot be read after the upload: the row still says it is being prepared', async () => {
    const { api, sheet } = await adminSheet([listOf()]);
    const button = await within(sheet).findByRole('button', { name: U.pick });
    api.reset('read');
    api.onRead(() => Promise.reject(new Error('down')));
    await fireEvent.press(button);
    expect(await within(sheet).findByText(U.preparing)).toBeTruthy();
    expect(linesOf(sheet)).toEqual([U.preparing]);
  });
});
