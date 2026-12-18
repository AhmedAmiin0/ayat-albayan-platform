import { counted } from '@ab/core';
import { aRoomBook } from '@ab/client-core/books/testing';
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { booksApi, openBookRoom } from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';

const S = t.bookRoom.sheet;
const openSheet = () => fireEvent.click(screen.getByTestId('books-button'));

describe("the «الكتب» sheet's states", () => {
  it('says which row is on the stage in words, not only by its frame', async () => {
    openBookRoom({ role: 'teacher' });
    openSheet();
    fireEvent.click(await screen.findByRole('button', { name: /نور البيان/ }));
    fireEvent.click(await screen.findByTestId('book-chip'));
    const list = await screen.findByTestId('books-sheet-list');
    const shown = within(list).getByRole('button', { pressed: true });
    expect(shown.textContent).toContain(S.shown);
  });

  it('counts pages with the Arabic number forms', async () => {
    openBookRoom({ role: 'teacher', list: [aRoomBook({ page_count: 3 })] });
    openSheet();
    const list = await screen.findByTestId('books-sheet-list');
    expect(list.textContent).toContain(counted(S.pages, 3));
  });

  it('a list that could not be read offers a 44 px retry that reads it again', async () => {
    const { api } = openBookRoom({ role: 'teacher' });
    api.reset('read');
    api.onRead(() => Promise.reject(new Error('down')));
    openSheet();
    expect(await screen.findByText(S.failed)).toBeTruthy();
    const retry = screen.getByRole('button', { name: S.retry });
    expect(retry.className).toContain('min-h-11');
    api.reset('read');
    api.onRead((req) => booksApi().call(req));
    fireEvent.click(retry);
    expect(await screen.findByTestId('books-sheet-list')).toBeTruthy();
  });
});
