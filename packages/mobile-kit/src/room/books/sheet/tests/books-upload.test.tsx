import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { BOOK_PREPARING_EVERY_MS, type PickedFile } from '@ab/client-core/books';
import { ApiError } from '../../../../lib/http/api';
import { t } from '../../../../lib/i18n/i18n';
import { palette } from '../../../../theme';
import { bookRoom } from '../../testing/book-room.fixture';
import { own, picked, readyOwn, uploadRoom, V } from './books-upload.fixture';

const U = t.bookRoom.upload;

describe('the phone books sheet: a teacher uploads a PDF in the lesson', () => {
  afterEach(() => jest.useRealTimers());

  it('offers «رفع ملف PDF» at the end of the sheet with books.upload_own', async () => {
    const { sheet } = await uploadRoom({ lists: [{ books: [], own_pending: [] }] });
    expect(within(sheet).getByRole('button', { name: U.pick })).toBeTruthy();
  });

  it('without books.upload_own the sheet has no upload', async () => {
    const { sheet } = await uploadRoom({ lists: [], options: { canUpload: false } });
    expect(within(sheet).queryByRole('button', { name: U.pick })).toBeNull();
  });

  it('a student never gets the books sheet, so never the upload', async () => {
    await bookRoom('guest');
    expect(screen.queryByRole('button', { name: t.bookRoom.button.start })).toBeNull();
  });

  it('sends a picked PDF with its hash, then the book is being prepared', async () => {
    const { file } = picked();
    const lists = [
      { books: [], own_pending: [] },
      { books: [], own_pending: [own()] },
    ];
    const { sheet, upload, api } = await uploadRoom({ lists, file });
    await fireEvent.press(within(sheet).getByRole('button', { name: U.pick }));
    expect(await within(sheet).findByText(U.preparing)).toBeTruthy();
    expect(upload).toHaveBeenCalledTimes(1);
    expect(api.writes()[0]).toMatchObject({ path: '/books/own/upload-url', body: { version: V } });
  });

  it('the book appears in the open sheet by itself once it is ready', async () => {
    jest.useFakeTimers();
    const lists = [
      { books: [], own_pending: [own()] },
      { books: [readyOwn()], own_pending: [] },
    ];
    const { sheet } = await uploadRoom({ lists });
    expect(await within(sheet).findByText(U.preparing)).toBeTruthy();
    await act(async () => jest.advanceTimersByTime(BOOK_PREPARING_EVERY_MS));
    expect(await within(sheet).findByRole('button', { name: 'كتابي' })).toBeTruthy();
    expect(within(sheet).queryByText(U.preparing)).toBeNull();
  });

  it('a failed book says why, and another file can be picked', async () => {
    const failed = own({ status: 'failed', failure: 'locked' });
    const { sheet } = await uploadRoom({ lists: [{ books: [], own_pending: [failed] }] });
    const why = U.bookFailed.replace('{reason}', t.bookApi.failure.locked);
    expect(await within(sheet).findByText(why)).toBeTruthy();
    expect(within(sheet).getByRole('button', { name: U.pick })).not.toBeDisabled();
  });

  it('refuses a file that is not a PDF, in the same words as the web, without reading it', async () => {
    const { file, read } = picked({ name: 'notes.txt', type: 'text/plain' });
    const { sheet, upload } = await uploadRoom({ lists: [], file });
    await fireEvent.press(within(sheet).getByRole('button', { name: U.pick }));
    expect(await within(sheet).findByText(U.not_pdf)).toBeTruthy();
    expect([read.mock.calls.length, upload.mock.calls.length]).toEqual([0, 0]);
  });

  it('refuses a file over books_max_mb before sending it', async () => {
    const { file, read } = picked({ size: 2 * 1024 * 1024 });
    const { sheet } = await uploadRoom({ lists: [], file });
    await fireEvent.press(within(sheet).getByRole('button', { name: U.pick }));
    expect(await within(sheet).findByText(U.too_large.replace('{mb}', '1'))).toBeTruthy();
    expect(read).not.toHaveBeenCalled();
  });

  it('a phone never sends more than 15 MB, even when books_max_mb allows more', async () => {
    const { file } = picked({ size: 16 * 1024 * 1024 });
    const { sheet, upload } = await uploadRoom({ lists: [], file, options: { maxMb: 50 } });
    await fireEvent.press(within(sheet).getByRole('button', { name: U.pick }));
    expect(await within(sheet).findByText(U.too_large.replace('{mb}', '15'))).toBeTruthy();
    expect(upload).not.toHaveBeenCalled();
  });

  it('a login with no teacher record is told so, as a refusal', async () => {
    const { sheet, api } = await uploadRoom({ lists: [], file: picked().file });
    api.onWrite(() => {
      throw new ApiError(403, { code: 'not_a_teacher' });
    });
    await fireEvent.press(within(sheet).getByRole('button', { name: U.pick }));
    const line = await within(sheet).findByText(U.not_teacher);
    expect(line).toHaveStyle({ color: palette.light.bad });
  });

  it('a pick the phone cannot read says so; the next pick clears it', async () => {
    const pick = jest.fn<Promise<null>, []>();
    pick.mockRejectedValueOnce(new Error('unreadable')).mockResolvedValueOnce(null);
    const { sheet, upload } = await uploadRoom({ lists: [], options: { pick } });
    await fireEvent.press(within(sheet).getByRole('button', { name: U.pick }));
    expect(await within(sheet).findByText(U.failed)).toBeTruthy();
    expect(upload).not.toHaveBeenCalled();
    await fireEvent.press(within(sheet).getByRole('button', { name: U.pick }));
    await waitFor(() => expect(within(sheet).queryByText(U.failed)).toBeNull());
  });

  it('a second tap while the picker is open is ignored: the file then sent is never «failed»', async () => {
    const { file } = picked();
    let choose: (file: PickedFile) => void = () => undefined;
    const pick = jest.fn<Promise<PickedFile | null>, []>();
    pick.mockReturnValueOnce(new Promise((resolve) => (choose = resolve)));
    pick.mockRejectedValue(new Error('another pick is already open'));
    const { sheet, upload } = await uploadRoom({ lists: [], options: { pick } });
    await fireEvent.press(within(sheet).getByRole('button', { name: U.pick }));
    await fireEvent.press(within(sheet).getByRole('button', { name: U.pick }));
    await act(async () => choose(file));
    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
    expect(within(sheet).queryByText(U.failed)).toBeNull();
    expect(pick).toHaveBeenCalledTimes(1);
  });

  it('an older refusal does not come back after a pick that failed and one cancelled', async () => {
    const { file } = picked({ size: 2 * 1024 * 1024 });
    const tooLarge = U.too_large.replace('{mb}', '1');
    const pick = jest.fn<Promise<PickedFile | null>, []>();
    pick.mockResolvedValueOnce(file).mockRejectedValueOnce(new Error('unreadable'));
    pick.mockResolvedValueOnce(null);
    const { sheet } = await uploadRoom({ lists: [], options: { pick } });
    const tap = () => fireEvent.press(within(sheet).getByRole('button', { name: U.pick }));
    await tap();
    expect(await within(sheet).findByText(tooLarge)).toBeTruthy();
    await tap();
    expect(await within(sheet).findByText(U.failed)).toBeTruthy();
    await tap();
    await waitFor(() => expect(within(sheet).queryByText(U.failed)).toBeNull());
    expect(within(sheet).queryByText(tooLarge)).toBeNull();
  });

  it('a cancelled pick sends nothing and says nothing', async () => {
    const { sheet, upload } = await uploadRoom({ lists: [], file: null });
    await fireEvent.press(within(sheet).getByRole('button', { name: U.pick }));
    expect(upload).not.toHaveBeenCalled();
    expect(within(sheet).queryByText(U.not_pdf)).toBeNull();
  });
});
