import { BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  bookFrom,
  bookSent,
  openBookRoom,
} from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';

const TEACHER = { identity: 'teacher-1', role: 'teacher' } as const;
const tools = t.bookRoom.tools;

/** The drawn page at 1000 × 1000 CSS pixels, its top-left corner at (0, 0). */
async function drawnLayer(): Promise<Element> {
  const layer = await screen.findByTestId('book-page-layer');
  vi.spyOn(layer, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1000, 1000));
  return layer;
}

async function teacherWithBook() {
  const room = openBookRoom({ role: 'teacher' });
  fireEvent.click(screen.getByTestId('books-button'));
  fireEvent.click(await screen.findByRole('button', { name: /نور البيان/ }));
  return room;
}

// jsdom has no pointer capture; the page asks for it on a highlighter drag.
beforeAll(() => {
  Element.prototype.setPointerCapture = vi.fn();
});

describe('the highlighter on the shared book page (docs/78 artboard 1)', () => {
  it('lists «تظليل · خطأ · تجويد · ملاحظة · ممحاة» and three colours once picked', async () => {
    await teacherWithBook();
    await drawnLayer();
    const row = screen.getByRole('radiogroup', { name: tools.title });
    const names = within(row)
      .getAllByRole('radio')
      .map((b) => b.textContent);
    expect(names.slice(0, 5)).toEqual([
      tools.highlight,
      tools.mistake,
      tools.tajweed,
      tools.note,
      tools.erase,
    ]);
    expect(screen.queryByRole('radiogroup', { name: t.bookRoom.colors.title })).toBeNull();
    fireEvent.click(screen.getByTestId('book-tool-highlight'));
    const colours = screen.getByRole('radiogroup', { name: t.bookRoom.colors.title });
    const dots = within(colours).getAllByRole('radio');
    expect(dots.map((d) => d.textContent)).toEqual([
      t.bookRoom.colors.yellow,
      t.bookRoom.colors.green,
      t.bookRoom.colors.pink,
    ]);
    expect(dots.map((d) => d.getAttribute('aria-label'))).toEqual([
      t.bookRoom.colors.yellow,
      t.bookRoom.colors.green,
      t.bookRoom.colors.pink,
    ]);
    expect(dots.map((d) => d.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false']);
  });

  it('a drag draws one band in the colour picked and sends one hl', async () => {
    const { client } = await teacherWithBook();
    fireEvent.click(screen.getByTestId('book-tool-highlight'));
    fireEvent.click(screen.getByRole('radio', { name: t.bookRoom.colors.green }));
    const layer = await drawnLayer();
    fireEvent.pointerDown(layer, { clientX: 800, clientY: 300 });
    fireEvent.pointerUp(layer, { clientX: 200, clientY: 305 });
    const band = screen.getByTestId('book-band');
    expect(band.dataset.color).toBe('green');
    expect(bookSent(client).filter((m) => m?.t === 'hl')).toEqual([
      { t: 'hl', id: expect.any(String), p: 1, x: 0.2, y: 0.285, w: 0.6, h: 0.03, c: 'green' },
    ]);
  });

  it('the keyboard sets the start with Enter, then draws to the cursor', async () => {
    await teacherWithBook();
    fireEvent.click(screen.getByTestId('book-tool-highlight'));
    const layer = await drawnLayer();
    fireEvent.keyDown(layer, { key: 'Enter' });
    expect(screen.getByText(t.bookRoom.anchor)).toBeTruthy();
    fireEvent.keyDown(layer, { key: 'ArrowRight', shiftKey: true });
    fireEvent.keyDown(layer, { key: 'Enter' });
    expect(screen.getByTestId('book-band').dataset.color).toBe('yellow');
    expect(screen.queryByText(t.bookRoom.anchor)).toBeNull();
  });

  it('a student sees no tool until allowed, and sees the teacher’s bands', async () => {
    const { client } = openBookRoom({ role: 'guest' });
    const fromTeacher = bookFrom(client, TEACHER);
    act(() => fromTeacher({ t: 'open', b: BOOK_ID, v: VERSION, p: 2 }));
    await screen.findByTestId('book-stage');
    expect(screen.queryByTestId('book-tool-highlight')).toBeNull();
    const band = { id: BOOK_ID, p: 2, x: 0.1, y: 0.2, w: 0.5, h: 0.04, c: 'pink' } as const;
    act(() => fromTeacher({ t: 'hl', ...band }));
    expect((await screen.findByTestId('book-band')).dataset.color).toBe('pink');
    act(() => fromTeacher({ t: 'perm', student: true }));
    expect(screen.getByTestId('book-tool-highlight')).toBeTruthy();
  });
});
