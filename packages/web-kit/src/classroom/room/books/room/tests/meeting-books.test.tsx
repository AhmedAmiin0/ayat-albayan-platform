import { BOOK_ID, MEETING_ID, MEETING_ROOM } from '@ab/client-core/books/testing';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  openBookRoom,
  type BookRoomInput,
} from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';

const base = `/meetings/${MEETING_ID}/books`;
const openMeeting = (input: Omit<BookRoomInput, 'target'>) =>
  openBookRoom({ target: MEETING_ROOM, says: { can_upload: true }, ...input });
async function openSheet() {
  fireEvent.click(screen.getByTestId('books-button'));
  await screen.findByTestId('books-sheet-list');
}

describe('books in an internal meeting (docs/82 §3)', () => {
  it('whoever leads picks from the meeting’s own list and reads its pages with the token', async () => {
    const { api } = openMeeting({ role: 'teacher' });
    await openSheet();
    fireEvent.click(screen.getByRole('button', { name: /نور البيان/ }));
    expect(await screen.findByTestId('book-page-image')).toBeTruthy();
    const paths = new Set([...api.reads(), ...api.writes()].map((r) => r.path));
    expect([...paths]).toEqual([`${base}?typed=1`, `${base}/${BOOK_ID}/pages`]);
    expect(api.writes()[0]?.body).toMatchObject({ room_token: 'tok' });
  });

  it('nothing marked in a meeting is saved: no save control', async () => {
    openMeeting({ role: 'teacher' });
    await openSheet();
    fireEvent.click(screen.getByRole('button', { name: /نور البيان/ }));
    await screen.findByTestId('book-page-image');
    expect(screen.queryByTestId('book-save-marks')).toBeNull();
  });

  it('a guest, a guardian, an invited family and an assistant who does not lead: no button', () => {
    for (const role of ['guest', 'guardian', 'assistant', 'sales'] as const) {
      const { view } = openMeeting({ role });
      expect(screen.queryByTestId('books-button')).toBeNull();
      view.unmount();
    }
  });

  it('the upload hides where the meeting says a PDF would not show', async () => {
    const books = { canUpload: true };
    openMeeting({ role: 'teacher', books, says: { can_upload: false, own_pending: [] } });
    await openSheet();
    expect(screen.queryByTestId('books-upload')).toBeNull();
  });

  it('an admin’s file joins the library, and the sheet says when teachers see it', async () => {
    const library = { can_upload: true, own_pending: [], uploads_to_library: true };
    const { view } = openMeeting({ role: 'admin', books: { canUpload: true }, says: library });
    await openSheet();
    expect(screen.getByText(t.bookRoom.upload.toLibrary)).toBeTruthy();
    view.unmount();
    const says = { ...library, uploads_to_library: false };
    openMeeting({ role: 'teacher', books: { canUpload: true }, says });
    await openSheet();
    expect(screen.getByTestId('books-upload')).toBeTruthy();
    expect(screen.queryByText(t.bookRoom.upload.toLibrary)).toBeNull();
  });
});
