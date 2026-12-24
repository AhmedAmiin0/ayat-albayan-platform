import { BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { bookFromTeacher, bookRoom, bookSent, TYPED_ID } from '../../testing/book-room.fixture';
import { teacherWithTyped } from '../../testing/typed-room.fixture';

const T = t.bookRoom.typed;
const open = { t: 'open', b: TYPED_ID, v: VERSION, p: 1, k: 'text' } as const;
const word = (at: string) => screen.findByTestId(`typed-word-${at}`);

beforeEach(() => AsyncStorage.clear());

describe('a typed book on the phone (docs/74 Phase 2, PR D)', () => {
  it('a typed row of the sheet opens a typed book: the open names its kind', async () => {
    const p = await teacherWithTyped();
    expect(bookSent(p)).toContainEqual(open);
    expect(bookSent(p)).not.toContainEqual(expect.objectContaining({ b: BOOK_ID }));
  });

  it('shows the chapter heading, each verse number and both halves, and no page image', async () => {
    await teacherWithTyped();
    expect(await screen.findByText('المقدمة')).toBeTruthy();
    expect(screen.getByText(T.verse.replace('{n}', '١'))).toBeTruthy();
    expect(screen.getByText(T.verse.replace('{n}', '٢'))).toBeTruthy();
    expect(screen.getByTestId('typed-half-1-0')).toBeTruthy();
    expect(screen.getByTestId('typed-half-1-1')).toBeTruthy();
    expect((await word('1-1-0')).props.children).toBe('دَوْمًا');
    expect(screen.queryByTestId('book-canvas')).toBeNull();
  });

  it('a tap on a word with a kind sends a word mark and shows its sign', async () => {
    const p = await teacherWithTyped();
    await fireEvent.press(screen.getByRole('radio', { name: t.bookRoom.tools.tajweed }));
    await fireEvent.press(await word('1-0-1'));
    expect(bookSent(p).filter((m) => m?.t === 'wmark')).toEqual([
      { t: 'wmark', id: expect.any(String), p: 1, n: 1, h: 0, w: 1, k: 'tajweed' },
    ]);
    expect(screen.getByTestId('typed-sign-1-0-1-tajweed')).toBeTruthy();
    expect((await word('1-0-1')).props.accessibilityLabel).toContain(t.mushaf.kinds.tajweed);
  });

  it('typed tools: no highlighter nor pointer', async () => {
    await teacherWithTyped();
    const row = await screen.findByLabelText(t.bookRoom.tools.title);
    expect(within(row).queryByRole('radio', { name: t.bookRoom.tools.highlight })).toBeNull();
    expect(within(row).getByRole('radio', { name: t.bookRoom.tools.erase })).toBeTruthy();
  });

  it('letters on: a tap opens the word large, a pick marks the letter and colours it', async () => {
    const p = await teacherWithTyped();
    await fireEvent(screen.getByRole('switch', { name: T.letters }), 'valueChange', true);
    await fireEvent.press(await word('1-0-0'));
    const sheet = await screen.findByTestId('typed-letters');
    expect(within(sheet).getByText('يَقُولُ')).toBeTruthy();
    const second = T.letter.replace('{n}', '٢').replace('{letter}', 'قُ');
    await fireEvent.press(within(sheet).getByRole('button', { name: second }));
    expect(bookSent(p).find((m) => m?.t === 'wmark')).toMatchObject({ w: 0, l: 1, k: 'mistake' });
    const run = await screen.findByTestId('typed-letter-1-0-0-1');
    expect(run.props.children).toBe('قُ');
    expect(StyleSheet.flatten(run.props.style).textDecorationLine).toBe('underline');
  });

  it('cancel closes the letter choice and marks nothing', async () => {
    const p = await teacherWithTyped();
    await fireEvent(screen.getByRole('switch', { name: T.letters }), 'valueChange', true);
    await fireEvent.press(await word('1-0-0'));
    const sheet = await screen.findByTestId('typed-letters');
    await fireEvent.press(within(sheet).getByRole('button', { name: T.cancel }));
    expect(bookSent(p).filter((m) => m?.t === 'wmark')).toEqual([]);
  });

  it('the eraser takes the word mark away', async () => {
    const p = await teacherWithTyped();
    await fireEvent.press(await word('2-1-0'));
    expect(screen.getByTestId('typed-sign-2-1-0-mistake')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: t.bookRoom.tools.erase }));
    await fireEvent.press(await word('2-1-0'));
    expect(bookSent(p).some((m) => m?.t === 'unmark')).toBe(true);
    expect(screen.queryByTestId('typed-sign-2-1-0-mistake')).toBeNull();
  });

  it('a guardian follows the typed book and a tap on a word does nothing', async () => {
    const g = await bookRoom('guardian');
    await bookFromTeacher(g, open);
    await fireEvent.press(await word('1-0-0'));
    expect(bookSent(g).filter((m) => m?.t === 'wmark')).toEqual([]);
    expect(screen.getByText(t.bookRoom.watch)).toBeTruthy();
    await act(async () => screen.unmount());
  });
});
