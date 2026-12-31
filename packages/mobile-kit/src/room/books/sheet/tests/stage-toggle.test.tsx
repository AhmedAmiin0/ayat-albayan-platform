import { BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitForElementToBeRemoved, within } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { ApiError } from '@ab/client-core';
import { t } from '../../../../lib/i18n/i18n';
import { fromTeacher } from '../../../mushaf/testing/share-room.fixture';
import { bookRoom, bookSent, booksApi } from '../../testing/book-room.fixture';

const T = t.bookRoom.toggle;
const button = (name: string) => screen.getByRole('button', { name });

// A leader's shared page is kept per room on the phone.
afterEach(() => AsyncStorage.clear());
const announced = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');

async function pickBook(): Promise<void> {
  await fireEvent.press(button(t.bookRoom.button.start));
  const sheet = await screen.findByTestId('books-sheet', {}, { timeout: 5000 });
  await fireEvent.press(await within(sheet).findByRole('button', { name: 'نور البيان' }));
}

describe('the button beside «الكتب» on the phone (docs/82 §4)', () => {
  it('hides the book for everyone and shows it again', async () => {
    const p = await bookRoom('teacher');
    await pickBook();
    await fireEvent.press(button(T.hideBook));
    expect(bookSent(p).at(-1)).toEqual({ t: 'close' });
    await fireEvent.press(button(T.showBook));
    expect(bookSent(p).at(-1)).toEqual({ t: 'open', b: BOOK_ID, v: VERSION, p: 1 });
  });

  it('its short words are part of its spoken name, so the row fits a 360 pt phone', async () => {
    await bookRoom('teacher');
    await pickBook();
    expect(within(button(T.hideBook)).getByText(T.hide)).toBeTruthy();
    const spoken = [T.hideBook, T.hideQuran].every((name) => name.startsWith(T.hide));
    expect(spoken && [T.showBook, T.showQuran].every((n) => n.startsWith(T.show))).toBe(true);
  });

  it('another leader’s older phone shares the mushaf over the book: the book closes', async () => {
    const p = await bookRoom('teacher');
    await pickBook();
    await fromTeacher(p, { t: 'open', on: true, p: 3 });
    expect(bookSent(p).at(-1)).toEqual({ t: 'close' });
    expect(button(T.hideQuran)).toBeTruthy();
  });

  it('a refused book leaves with a line that says so, which goes by itself', async () => {
    const api = booksApi();
    const p = await bookRoom('teacher', true, { call: api.call });
    await pickBook();
    await fireEvent.press(button(T.hideBook));
    api.onWrite(() => {
      throw new ApiError(403, { code: 'book_pages_refused' });
    });
    await fireEvent.press(button(T.showBook));
    expect((await screen.findByText(T.refused)).props.accessibilityLiveRegion).toBe('polite');
    expect(announced).toHaveBeenCalledWith(T.refused);
    expect(bookSent(p).at(-1)).toEqual({ t: 'close' });
    await waitForElementToBeRemoved(() => screen.queryByText(T.refused), { timeout: 8000 });
  }, 15_000);

  it('nothing to show and the mushaf switched off: no button', async () => {
    await bookRoom('teacher');
    expect(button(t.bookRoom.button.start)).toBeTruthy();
    expect(screen.queryByTestId('stage-toggle')).toBeNull();
  });
});
