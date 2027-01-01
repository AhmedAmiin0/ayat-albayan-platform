import { aRoomBook, BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  bookFrom,
  bookSent,
  openBookRoom,
} from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';

const TEACHER = { identity: 'teacher-1', role: 'teacher' } as const;
const TUHFA = aRoomBook({ title: 'تحفة الأطفال', kind: 'text', page_count: 1 });
const typedOpen = { t: 'open', b: BOOK_ID, v: VERSION, p: 1, k: 'text' } as const;

async function teacherWithTyped() {
  const room = openBookRoom({ role: 'teacher', list: [TUHFA] });
  fireEvent.click(screen.getByTestId('books-button'));
  fireEvent.click(await screen.findByRole('button', { name: /تحفة الأطفال/ }));
  await screen.findByTestId('typed-page');
  return room;
}

const wordAt = (at: string): HTMLElement => {
  const word = screen.getAllByTestId('typed-word').find((w) => w.dataset.at === at);
  if (!word) throw new Error(`no word ${at}`);
  return word;
};

describe('a typed book in the web room (docs/74 Phase 2)', () => {
  it('opens as typed and shows the heading, numbered verses and the source line', async () => {
    const { client } = await teacherWithTyped();
    expect(bookSent(client).find((m) => m?.t === 'open')).toMatchObject({ k: 'text' });
    expect(screen.getByRole('heading', { name: 'المقدمة' })).toBeTruthy();
    expect(screen.getAllByTestId('typed-verse').map((v) => v.dataset.n)).toEqual(['1', '2']);
    expect(screen.getByTestId('typed-source').textContent).toContain('https://example.org/tuhfa');
    expect(screen.getByTestId('book-where').textContent).toBe('صفحة ١ من ١');
  });

  it('offers word marks only: no highlighter and no pointer on a typed book', async () => {
    await teacherWithTyped();
    expect(screen.queryByTestId('book-tool-highlight')).toBeNull();
    expect(screen.queryByTestId('book-tool-point')).toBeNull();
    expect(screen.getByTestId('book-tool-erase')).toBeTruthy();
  });

  it('a tap on a word marks it live, lists it and the eraser takes it back', async () => {
    const { client } = await teacherWithTyped();
    fireEvent.click(screen.getByTestId('book-tool-tajweed'));
    fireEvent.click(wordAt('1:1:0'));
    expect(wordAt('1:1:0').dataset.mark).toBe('tajweed');
    expect(bookSent(client).find((m) => m?.t === 'wmark')).toMatchObject({
      n: 1,
      h: 1,
      w: 0,
      k: 'tajweed',
    });
    expect(screen.getByTestId('book-marks').textContent).toContain(t.mushaf.kinds.tajweed);
    fireEvent.click(screen.getByTestId('book-tool-erase'));
    fireEvent.click(wordAt('1:1:0'));
    expect(wordAt('1:1:0').dataset.mark).toBeUndefined();
  });

  it('with letters on, a tap opens the letter choice and the pick marks that letter', async () => {
    const { client } = await teacherWithTyped();
    fireEvent.click(screen.getByTestId('typed-letters-switch'));
    fireEvent.click(wordAt('1:0:1'));
    const dialog = await screen.findByRole('dialog');
    const letters = within(dialog).getAllByTestId('typed-letter');
    expect(letters.map((b) => b.textContent)).toEqual(['رَ', 'ا', 'جِ', 'ي']);
    fireEvent.click(letters[2] ?? dialog);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(wordAt('1:0:1').dataset.letters).toBe('2:mistake');
    expect(bookSent(client).find((m) => m?.t === 'wmark')).toMatchObject({ w: 1, l: 2 });
  });

  it('a student follows a typed open; without permission the words are not buttons to press', async () => {
    const { client } = openBookRoom({ role: 'guest' });
    act(() => bookFrom(client, TEACHER)(typedOpen));
    await screen.findByTestId('typed-page');
    expect(wordAt('2:0:0').hasAttribute('disabled')).toBe(true);
    act(() =>
      bookFrom(client, TEACHER)({ t: 'wmark', id: BOOK_ID, p: 1, n: 2, h: 0, w: 0, k: 'mistake' }),
    );
    expect(wordAt('2:0:0').dataset.mark).toBe('mistake');
  });
});
