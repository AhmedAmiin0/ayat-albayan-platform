import { BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { bookFromTeacher, bookRoom, bookSent } from '../../testing/book-room.fixture';

const B = t.bookRoom;
const open = { t: 'open', b: BOOK_ID, v: VERSION, p: 2 } as const;

async function teacherWithBook() {
  const p = await bookRoom('teacher');
  await fireEvent.press(screen.getByRole('button', { name: B.button.start }));
  const sheet = await screen.findByTestId('books-sheet');
  await fireEvent.press(await within(sheet).findByRole('button', { name: 'نور البيان' }));
  await screen.findByTestId('book-stage');
  return p;
}

beforeEach(() => AsyncStorage.clear());

describe('the shared book page keeps the phone screen (one compact row above, one below)', () => {
  it('turns pages with two icon buttons named for screen readers around the place', async () => {
    const p = await teacherWithBook();
    expect(screen.queryByText(B.next)).toBeNull();
    expect(screen.queryByText(B.prev)).toBeNull();
    expect(screen.getByTestId('book-where')).toBeTruthy();
    // The count arrives with the first page; until then there is no next page.
    await waitFor(() => expect(screen.getByRole('button', { name: B.next })).not.toBeDisabled());
    await fireEvent.press(screen.getByRole('button', { name: B.next }));
    expect(bookSent(p)).toContainEqual({ t: 'goto', p: 2 });
    expect(screen.getByRole('button', { name: B.prev })).not.toBeDisabled();
  });

  it('pins only the tool row; the hint and the student switch scroll under the page', async () => {
    await teacherWithBook();
    const pinned = screen.getByTestId('book-tools');
    expect(within(pinned).getByLabelText(B.tools.title)).toBeTruthy();
    expect(within(pinned).queryByText(B.hint)).toBeNull();
    expect(within(pinned).queryByTestId('book-perm-student')).toBeNull();
    const scroll = screen.getByTestId('book-scroll');
    expect(within(scroll).getByText(B.hint)).toBeTruthy();
    expect(within(scroll).getByTestId('book-perm-student')).toBeTruthy();
  });

  it('a student’s hint and a guardian’s watching line scroll with the page too', async () => {
    const p = await bookRoom('guest');
    await bookFromTeacher(p, open);
    await bookFromTeacher(p, { t: 'perm', student: true });
    const scroll = await screen.findByTestId('book-scroll');
    expect(within(scroll).getByText(B.studentHint)).toBeTruthy();
    await act(async () => screen.unmount());
    const g = await bookRoom('guardian');
    await bookFromTeacher(g, open);
    expect(within(await screen.findByTestId('book-scroll')).getByText(B.watch)).toBeTruthy();
    expect(screen.queryByTestId('book-tools')).toBeNull();
  });
});
