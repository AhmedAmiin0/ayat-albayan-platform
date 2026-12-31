import { BOOK_ID, MEETING_ROOM, VERSION } from '@ab/client-core/books/testing';
import { ApiError } from '@ab/client-core';
import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  bookFrom,
  bookSent,
  openBookRoom,
} from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';
import { mushafFrom } from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-room.fixture';

const T = t.bookRoom.toggle;
const toggle = () => screen.queryByTestId('stage-toggle');
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const icon = () => toggle()?.querySelector('svg')?.dataset.icon;

describe('the button beside «الكتب» (docs/82 §4)', () => {
  it('hides the book for everyone and shows it again on its page', async () => {
    const { client } = openBookRoom({ role: 'teacher', target: MEETING_ROOM });
    fireEvent.click(screen.getByTestId('books-button'));
    fireEvent.click(await screen.findByRole('button', { name: /نور البيان/ }));
    await screen.findByTestId('book-page-image');
    fireEvent.click(screen.getByTestId('book-next'));
    expect(icon()).toBe('stop');
    press(T.hideBook);
    expect(screen.queryByTestId('book-stage')).toBeNull();
    expect(bookSent(client).at(-1)).toEqual({ t: 'close' });
    press(T.showBook);
    expect((await screen.findByTestId('book-stage')).dataset.page).toBe('2');
    expect(bookSent(client).at(-1)).toEqual({ t: 'open', b: BOOK_ID, v: VERSION, p: 2 });
  });

  it('before anything was shown it shows the mushaf; its icon is never the book’s', async () => {
    openBookRoom({ role: 'teacher' });
    expect(icon()).toBe('eye');
    press(T.showQuran);
    expect(await screen.findByTestId('mushaf-stage')).toBeTruthy();
    press(T.hideQuran);
    expect(screen.queryByTestId('mushaf-stage')).toBeNull();
  });

  it('another leader’s older phone shares the mushaf over the book: the book closes', async () => {
    const { client } = openBookRoom({ role: 'teacher', target: MEETING_ROOM });
    fireEvent.click(screen.getByTestId('books-button'));
    fireEvent.click(await screen.findByRole('button', { name: /نور البيان/ }));
    await screen.findByTestId('book-stage');
    const phone = { identity: 'admin-2', role: 'admin' } as const;
    act(() => mushafFrom(client, phone)({ t: 'open', on: true, p: 3 }));
    expect(bookSent(client).at(-1)).toEqual({ t: 'close' });
    expect(screen.queryByTestId('book-stage')).toBeNull();
    expect(await screen.findByTestId('mushaf-stage')).toBeTruthy();
  });

  it('a refused book leaves with a line that says so, until it is dismissed', async () => {
    const { api } = openBookRoom({ role: 'teacher', target: MEETING_ROOM });
    fireEvent.click(screen.getByTestId('books-button'));
    fireEvent.click(await screen.findByRole('button', { name: /نور البيان/ }));
    await screen.findByTestId('book-page-image');
    press(T.hideBook);
    api.onWrite(() => {
      throw new ApiError(403, { code: 'book_pages_refused' });
    });
    press(T.showBook);
    expect(await screen.findByText(T.refused)).toBeTruthy();
    expect(screen.getByText(T.refused).closest('[role="status"]')).toBeTruthy();
    expect(screen.queryByTestId('book-stage')).toBeNull();
    expect(screen.getByRole('button', { name: T.showQuran })).toBeTruthy();
  });

  it('«الكتب» always opens the sheet, also while a book is on the stage', async () => {
    openBookRoom({ role: 'teacher' });
    press(T.showQuran);
    fireEvent.click(screen.getByRole('button', { name: t.bookRoom.button.start }));
    expect(await screen.findByRole('dialog', { name: t.bookRoom.sheet.title })).toBeTruthy();
  });

  it('nothing to show and the mushaf switched off: no button', () => {
    openBookRoom({ role: 'teacher', mushaf: { enabled: false } });
    expect(screen.getByTestId('books-button')).toBeTruthy();
    expect(toggle()).toBeNull();
  });

  it('both switches off: neither button', () => {
    openBookRoom({ role: 'teacher', mushaf: { enabled: false }, books: { enabled: false } });
    expect(screen.queryByTestId('books-button')).toBeNull();
    expect(toggle()).toBeNull();
  });

  it('a student gets no button while a book is shown', async () => {
    const { client } = openBookRoom({ role: 'guest' });
    const teacher = { identity: 'teacher-1', role: 'teacher' } as const;
    act(() => bookFrom(client, teacher)({ t: 'open', b: BOOK_ID, v: VERSION, p: 1 }));
    await screen.findByTestId('book-stage');
    expect(toggle()).toBeNull();
  });
});
