import { BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { bookRoom, bookSent } from '../../testing/book-room.fixture';

const T = t.bookRoom.toggle;
const button = (name: string) => screen.getByRole('button', { name });

describe('the button beside «الكتب» on the phone (docs/82 §4)', () => {
  it('hides the book for everyone and shows it again', async () => {
    const p = await bookRoom('teacher');
    await fireEvent.press(button(t.bookRoom.button.start));
    const sheet = await screen.findByTestId('books-sheet', {}, { timeout: 5000 });
    await fireEvent.press(await within(sheet).findByRole('button', { name: 'نور البيان' }));
    await fireEvent.press(button(T.hideBook));
    expect(bookSent(p).at(-1)).toEqual({ t: 'close' });
    await fireEvent.press(button(T.showBook));
    expect(bookSent(p).at(-1)).toEqual({ t: 'open', b: BOOK_ID, v: VERSION, p: 1 });
  });

  it('its short words are part of its spoken name, so the row fits a 360 pt phone', async () => {
    await bookRoom('teacher');
    await fireEvent.press(button(t.bookRoom.button.start));
    const sheet = await screen.findByTestId('books-sheet', {}, { timeout: 5000 });
    await fireEvent.press(await within(sheet).findByRole('button', { name: 'نور البيان' }));
    expect(within(button(T.hideBook)).getByText(T.hide)).toBeTruthy();
    const spoken = [T.hideBook, T.hideQuran].every((name) => name.startsWith(T.hide));
    expect(spoken && [T.showBook, T.showQuran].every((n) => n.startsWith(T.show))).toBe(true);
  });

  it('nothing to show and the mushaf switched off: no button', async () => {
    await bookRoom('teacher');
    expect(button(t.bookRoom.button.start)).toBeTruthy();
    expect(screen.queryByTestId('stage-toggle')).toBeNull();
  });
});
