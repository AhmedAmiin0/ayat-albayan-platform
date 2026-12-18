import { BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { bookFromTeacher, bookRoom, bookSent } from '../../testing/book-room.fixture';

const tools = t.bookRoom.tools;
const open = { t: 'open', b: BOOK_ID, v: VERSION, p: 2 } as const;
const at = (x: number, y: number) => ({ nativeEvent: { locationX: x, locationY: y } });

/** The page laid out 1000 points wide. */
async function drawn() {
  const canvas = await screen.findByTestId('book-canvas');
  await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 1000, height: 1400 } } });
  return screen.findByTestId('book-page');
}

async function teacherWithBook() {
  const p = await bookRoom('teacher');
  await fireEvent.press(screen.getByRole('button', { name: t.bookRoom.button.start }));
  const sheet = await screen.findByTestId('books-sheet');
  await fireEvent.press(await within(sheet).findByRole('button', { name: 'نور البيان' }));
  return p;
}

beforeEach(() => AsyncStorage.clear());

describe('the shared book page on the phone (docs/74 PR B, docs/78 artboard 1)', () => {
  it('the teacher opens a book from the sheet and it takes the videos’ place', async () => {
    const p = await teacherWithBook();
    expect(await screen.findByTestId('book-stage')).toBeTruthy();
    expect(bookSent(p)).toContainEqual({ t: 'open', b: BOOK_ID, v: VERSION, p: 1 });
    await drawn();
    expect(screen.getByTestId('book-page-image')).toBeTruthy();
  });

  it('lists «تظليل · خطأ · تجويد · ملاحظة · ممحاة» and the colours once the highlighter is picked', async () => {
    await teacherWithBook();
    await drawn();
    const row = screen.getByLabelText(tools.title);
    const names = within(row)
      .getAllByRole('radio')
      .map((r) => [within(r).getByText(/.+/).props.children].flat()[0]);
    const five = [tools.highlight, tools.mistake, tools.tajweed, tools.note, tools.erase];
    expect(names.slice(0, 5)).toEqual(five);
    expect(screen.queryByLabelText(t.bookRoom.colors.title)).toBeNull();
    await fireEvent.press(within(row).getByRole('radio', { name: tools.highlight }));
    expect(screen.getByLabelText(t.bookRoom.colors.title)).toBeTruthy();
  });

  it('a drag with the highlighter sends one band in the picked colour and draws it', async () => {
    const p = await teacherWithBook();
    await drawn();
    await fireEvent.press(screen.getByRole('radio', { name: tools.highlight }));
    await fireEvent.press(screen.getByRole('radio', { name: t.bookRoom.colors.pink }));
    const page = screen.getByTestId('book-page');
    await fireEvent(page, 'responderGrant', at(800, 420));
    await fireEvent(page, 'responderRelease', at(200, 425));
    const bands = bookSent(p).filter((m) => m?.t === 'hl');
    expect(bands).toEqual([
      { t: 'hl', id: expect.any(String), p: 1, x: 0.2, y: 0.282, w: 0.6, h: 0.03, c: 'pink' },
    ]);
    expect(screen.getByTestId('book-band', { includeHiddenElements: true })).toBeTruthy();
  });

  it('a tap with a ring kind puts a ring', async () => {
    const p = await teacherWithBook();
    await drawn();
    await fireEvent.press(screen.getByRole('radio', { name: tools.tajweed }));
    const page = screen.getByTestId('book-page');
    await fireEvent(page, 'responderGrant', at(500, 707.03125));
    await fireEvent(page, 'responderRelease', at(500, 707.03125));
    expect(bookSent(p).find((m) => m?.t === 'mark')).toMatchObject({
      x: 0.5,
      y: 0.5,
      k: 'tajweed',
    });
  });

  it('a student follows and sees no tool until allowed; a guardian only watches', async () => {
    const p = await bookRoom('guest');
    await bookFromTeacher(p, open);
    expect(await screen.findByTestId('book-stage')).toBeTruthy();
    expect(screen.getByText(t.bookRoom.follow)).toBeTruthy();
    expect(screen.queryByRole('radio', { name: tools.highlight })).toBeNull();
    await bookFromTeacher(p, { t: 'perm', student: true });
    expect(screen.getByRole('radio', { name: tools.highlight })).toBeTruthy();
    await act(async () => screen.unmount());
    const g = await bookRoom('guardian');
    await bookFromTeacher(g, open);
    await bookFromTeacher(g, { t: 'perm', student: true });
    expect(await screen.findByText(t.bookRoom.watch)).toBeTruthy();
  });

  it('the books button stays hidden while the switch is off', async () => {
    await bookRoom('teacher', false);
    expect(screen.queryByRole('button', { name: t.bookRoom.button.start })).toBeNull();
  });
});
