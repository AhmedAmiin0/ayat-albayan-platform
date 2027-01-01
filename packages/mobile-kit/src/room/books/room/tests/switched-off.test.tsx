import { BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import { screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { bookFromTeacher, bookRoom, bookSent } from '../../testing/book-room.fixture';

const OPEN = { t: 'open', b: BOOK_ID, v: VERSION, p: 1 } as const;

describe('the books switch is off while a book is on the stage (docs/74)', () => {
  it.each(['teacher', 'admin'] as const)('a phone’s %s closes it for everyone', async (role) => {
    const p = await bookRoom(role, false);
    await bookFromTeacher(p, OPEN);
    expect(bookSent(p).at(-1)).toEqual({ t: 'close' });
    expect(screen.queryByLabelText(t.bookRoom.stage)).toBeNull();
  });

  it('a switch still on its default while the settings load closes nothing', async () => {
    const p = await bookRoom('teacher', false, { known: false });
    await bookFromTeacher(p, OPEN);
    expect(bookSent(p)).not.toContainEqual({ t: 'close' });
  });

  it('a guest follows the book and closes nothing', async () => {
    const p = await bookRoom('guest', false);
    await bookFromTeacher(p, OPEN);
    expect(await screen.findByText(t.bookRoom.follow)).toBeTruthy();
    expect(bookSent(p)).not.toContainEqual({ t: 'close' });
  });
});
