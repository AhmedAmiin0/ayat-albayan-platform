import { aRoomBook, BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  bookFrom,
  bookSent,
  openBookRoom,
} from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { slideOver } from '@ab/web-kit/classroom/room/slide/testing/slide-over';

const TEACHER = { identity: 'teacher-1', role: 'teacher' } as const;
const TUHFA = aRoomBook({ title: 'تحفة الأطفال', kind: 'text', page_count: 1 });
const LINE = ['1:0:0', '1:0:1', '1:0:2'];

const wordAt = (at: string): HTMLElement => {
  const word = screen.getAllByTestId('typed-word').find((w) => w.dataset.at === at);
  if (!word) throw new Error(`no word ${at}`);
  return word;
};
const slide = () => slideOver(LINE.map(wordAt));
const chosen = () =>
  screen.queryAllByRole('radio', { checked: true }).map((tool) => tool.dataset.testid);
const marked = () => LINE.map((at) => wordAt(at).dataset.mark);

describe('sliding over a typed book (docs/82 §5)', () => {
  it('the teacher marks each crossed word once, sent as it is crossed', async () => {
    const { client } = openBookRoom({ role: 'teacher', list: [TUHFA] });
    fireEvent.click(screen.getByTestId('books-button'));
    fireEvent.click(await screen.findByRole('button', { name: /تحفة الأطفال/ }));
    await screen.findByTestId('typed-page');
    expect(screen.getByText(t.bookRoom.slideHint)).toBeTruthy();
    slide();
    slide();
    expect(marked()).toEqual(['mistake', 'mistake', 'mistake']);
    expect(bookSent(client).filter((m) => m?.t === 'wmark')).toHaveLength(3);
    fireEvent.click(screen.getByTestId('book-tool-note'));
    slide();
    expect(await screen.findByTestId('book-note')).toBeTruthy();
  });

  it('the teacher’s hint shows only while a slide marks: letters off, or the eraser', async () => {
    openBookRoom({ role: 'teacher', list: [TUHFA] });
    fireEvent.click(screen.getByTestId('books-button'));
    fireEvent.click(await screen.findByRole('button', { name: /تحفة الأطفال/ }));
    await screen.findByTestId('typed-page');
    expect(chosen()).toEqual(['book-tool-mistake']);
    fireEvent.click(screen.getByRole('switch', { name: t.bookRoom.typed.letters }));
    expect(screen.queryByText(t.bookRoom.slideHint)).toBeNull();
    fireEvent.click(screen.getByTestId('book-tool-erase'));
    expect(screen.getByText(t.bookRoom.slideHint)).toBeTruthy();
  });

  it('an allowed student marks by sliding only after picking a tool, and never erases', async () => {
    const { client } = openBookRoom({ role: 'guest' });
    const say = bookFrom(client, TEACHER);
    act(() => {
      say({ t: 'open', b: BOOK_ID, v: VERSION, p: 1, k: 'text' });
      say({ t: 'perm', student: true });
    });
    await screen.findByTestId('typed-page');
    slide();
    expect(marked()).toEqual([undefined, undefined, undefined]);
    expect(chosen()).toEqual([]);
    fireEvent.click(wordAt('1:0:0'));
    expect(bookSent(client).filter((m) => m?.t === 'wmark')).toEqual([]);
    expect(screen.getByText(t.bookRoom.typed.studentHint)).toBeTruthy();
    fireEvent.click(screen.getByTestId('book-tool-mistake'));
    expect(chosen()).toEqual(['book-tool-mistake']);
    slide();
    expect(marked()).toEqual(['mistake', 'mistake', 'mistake']);
    fireEvent.click(screen.getByTestId('book-tool-erase'));
    slide();
    expect(marked()).toEqual(['mistake', 'mistake', 'mistake']);
  });
});
