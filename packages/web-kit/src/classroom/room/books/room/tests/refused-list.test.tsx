import { ApiError } from '@ab/client-core';
import { BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  bookFrom,
  bookSent,
  openBookRoom,
} from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';

const S = t.bookRoom.sheet;
const TEACHER = { identity: 'teacher-9', role: 'teacher' as const };
const openSheet = () => fireEvent.click(screen.getByTestId('books-button'));

/** An admin in a lesson, whose read of its books fails with `error`. */
function visit(error: Error) {
  const room = openBookRoom({ role: 'admin' });
  room.api.reset('read');
  room.api.onRead(() => Promise.reject(error));
  return room;
}

describe('an admin opens «الكتب» in a lesson of another teacher (docs/82 §3)', () => {
  it('one plain line, no retry, no alert; the Quran and the stop button stay', async () => {
    const { client, api } = visit(new ApiError(403, { code: 'not_lesson_teacher' }));
    bookFrom(client, TEACHER)({ t: 'open', b: BOOK_ID, v: VERSION, p: 2 });
    await screen.findByTestId('book-page-image');
    openSheet();
    expect(await screen.findByText(S.teacherOnly)).toBeTruthy();
    const sheet = within(screen.getByRole('dialog'));
    expect(sheet.queryByText(S.failed)).toBeNull();
    expect(sheet.queryByRole('alert')).toBeNull();
    expect(sheet.queryByRole('button', { name: S.retry })).toBeNull();
    expect(sheet.getByRole('button', { name: new RegExp(S.quran) })).toBeTruthy();
    fireEvent.click(sheet.getByRole('button', { name: S.stop }));
    expect(bookSent(client).at(-1)).toEqual({ t: 'close' });
    openSheet();
    expect(await screen.findByText(S.teacherOnly)).toBeTruthy();
    expect(api.reads()).toHaveLength(1);
  });

  it('a connection that fails keeps its alert and its retry', async () => {
    const { api } = visit(new TypeError('Network request failed'));
    openSheet();
    expect((await screen.findByRole('alert')).textContent).toBe(S.failed);
    expect(screen.queryByText(S.teacherOnly)).toBeNull();
    const before = api.reads().length;
    fireEvent.click(screen.getByRole('button', { name: S.retry }));
    await waitFor(() => expect(api.reads().length).toBeGreaterThan(before));
  });
});
