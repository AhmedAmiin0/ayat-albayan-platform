import type { JoinRole } from '@ab/schedule';
import type { MeetingRoomBookList } from '@ab/shared';
import {
  aBookPagesAnswer,
  aRoomBook,
  BOOK_ID,
  MEETING_ID,
  MEETING_ROOM,
  VERSION,
} from '@ab/client-core/books/testing';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { bookFromTeacher } from '../../testing/book-room.fixture';
import { liveRoom } from '../../../mushaf/testing/share-room.fixture';

const R = t.bookRoom;
const base = `/meetings/${MEETING_ID}/books`;

/** The phone in a meeting with the books switch on. */
async function meetingRoom(role: JoinRole, says: Partial<MeetingRoomBookList> = {}) {
  const api = mockCall();
  api.onRead(() => ({ books: [aRoomBook()], can_upload: true, ...says }));
  api.onWrite(() => aBookPagesAnswer({ page: 1, count: 3 }));
  const books = { enabled: true, call: api.call, canUpload: true };
  const p = await liveRoom({ role, enabled: false, books, target: MEETING_ROOM });
  return Object.assign(api, { p });
}

async function openSheet() {
  await fireEvent.press(screen.getByRole('button', { name: R.button.start }));
  const sheet = await screen.findByTestId('books-sheet', {}, { timeout: 5000 });
  await within(sheet).findByRole('button', { name: 'نور البيان' });
  return sheet;
}

describe('books in a meeting on the phone (docs/82 §3)', () => {
  it('a guest follows the shown page: nobody in a meeting is called the teacher', async () => {
    const { p } = await meetingRoom('guest');
    await bookFromTeacher(p, { t: 'open', b: BOOK_ID, v: VERSION, p: 1 });
    expect(await screen.findByText(R.followMeeting)).toBeTruthy();
    await bookFromTeacher(p, { t: 'perm', student: true });
    expect(await screen.findByText(R.studentHint)).toBeTruthy();
    expect(screen.queryByText(/المعلم/)).toBeNull();
  });

  it('whoever leads picks a book from the meeting’s list; its pages come from the meeting', async () => {
    const api = await meetingRoom('teacher');
    const sheet = await openSheet();
    await fireEvent.press(within(sheet).getByRole('button', { name: 'نور البيان' }));
    await waitFor(() => expect(api.writes()[0]?.path).toMatch(`${base}/`));
    expect(api.reads().map((r) => r.path)).toContain(`${base}?typed=1`);
    expect(screen.queryByRole('button', { name: t.mushaf.marks.save })).toBeNull();
  });

  it('a guest, a guardian and an assistant who does not lead have no books button', async () => {
    for (const role of ['guest', 'guardian', 'assistant'] as const) {
      await meetingRoom(role);
      expect(screen.queryByRole('button', { name: R.button.start })).toBeNull();
      await screen.unmount();
    }
  });

  it('the upload hides where the meeting says a PDF would not show', async () => {
    await meetingRoom('teacher', { can_upload: false, own_pending: [] });
    const sheet = await openSheet();
    expect(within(sheet).queryByRole('button', { name: R.upload.pick })).toBeNull();
  });

  it('an admin’s file joins the library, and the sheet says when teachers see it', async () => {
    await meetingRoom('admin', { own_pending: [], uploads_to_library: true });
    const sheet = await openSheet();
    expect(within(sheet).getByRole('button', { name: R.upload.pick })).toBeTruthy();
    expect(within(sheet).getByText(R.upload.toLibrary)).toBeTruthy();
  });
});
