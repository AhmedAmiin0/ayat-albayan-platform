import { BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  bookFrom,
  bookSent,
  openBookRoom,
} from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';

const TEACHER = { identity: 'teacher-1', role: 'teacher' } as const;

async function teacherPage() {
  const room = openBookRoom({ role: 'teacher' });
  fireEvent.click(screen.getByTestId('books-button'));
  fireEvent.click(await screen.findByRole('button', { name: /نور البيان/ }));
  return { ...room, layer: await screen.findByTestId('book-page-layer') };
}

describe('the book page by keyboard', () => {
  it('the arrows move a cursor and Enter puts the picked ring there', async () => {
    const { client, layer } = await teacherPage();
    fireEvent.click(screen.getByTestId('book-tool-tajweed'));
    expect(layer.getAttribute('tabindex')).toBe('0');
    fireEvent.keyDown(layer, { key: 'ArrowRight' });
    fireEvent.keyDown(layer, { key: 'ArrowDown', shiftKey: true });
    expect(screen.getByTestId('book-cursor')).toBeTruthy();
    fireEvent.keyDown(layer, { key: 'Enter' });
    const mark = bookSent(client).find((m) => m?.t === 'mark');
    expect(mark).toMatchObject({ p: 1, k: 'tajweed' });
    expect(mark?.t === 'mark' && mark.x).toBeCloseTo(0.55);
    expect(mark?.t === 'mark' && mark.y).toBeCloseTo(0.7);
  });

  it('keeps the cursor on the page', async () => {
    const { client, layer } = await teacherPage();
    fireEvent.click(screen.getByTestId('book-tool-mistake'));
    for (let i = 0; i < 12; i += 1) fireEvent.keyDown(layer, { key: 'ArrowUp', shiftKey: true });
    fireEvent.keyDown(layer, { key: ' ' });
    const mark = bookSent(client).find((m) => m?.t === 'mark');
    expect(mark).toMatchObject({ y: 0 });
  });

  it('other keys pass through, and a viewer who may not mark gets no stop', async () => {
    const { client, layer, view } = await teacherPage();
    fireEvent.keyDown(layer, { key: 'a' });
    expect(bookSent(client).some((m) => m?.t === 'mark')).toBe(false);
    view.unmount();
    const guardian = openBookRoom({ role: 'guardian' });
    act(() => bookFrom(guardian.client, TEACHER)({ t: 'open', b: BOOK_ID, v: VERSION, p: 1 }));
    const watched = await screen.findByTestId('book-page-layer');
    expect(watched.hasAttribute('tabindex')).toBe(false);
  });

  it('draws the page and its rings in the light theme the page image always has', async () => {
    const { layer } = await teacherPage();
    expect(layer.closest('[data-theme="light"]')).toBeTruthy();
  });

  it('announces the place in the book when it changes', async () => {
    await teacherPage();
    expect(screen.getByTestId('book-where').getAttribute('aria-live')).toBe('polite');
  });
});
