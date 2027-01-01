// Test data only: the teacher's phone room with books.upload_own, a fake picker, storage and API.
import { aLessonBook, aRoomBook } from '@ab/client-core/books/testing';
import type { PickedFile } from '@ab/client-core/books';
import type { JoinRole, RoomTarget } from '@ab/schedule';
import type { LessonBook, LessonRoomBookList, OwnPendingBook } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { liveRoom } from '../../../mushaf/testing/share-room.fixture';
import { LESSON } from '../../../state/room-test-kit';
import type { BookRoomOptions } from '../../room';

const OWN_ID = 'b0000000-0000-4000-8000-0000000000ff';
export const V = 'd'.repeat(64);

export const own = (over: Partial<OwnPendingBook> = {}): OwnPendingBook => ({
  id: OWN_ID,
  title: 'كتابي',
  status: 'processing',
  failure: null,
  ...over,
});

export const readyOwn = () => aRoomBook({ id: OWN_ID, title: 'كتابي' });

/** A picked document whose bytes are read only when asked. */
export const picked = (over: Partial<PickedFile> = {}) => {
  const read = jest.fn(async () => new TextEncoder().encode('%PDF-1.4').slice().buffer);
  return {
    file: { name: 'كتابي.pdf', size: 8, type: 'application/pdf', arrayBuffer: read, ...over },
    read,
  };
};

interface UploadRoomInput {
  lists: LessonRoomBookList[];
  file?: PickedFile | null;
  options?: Partial<BookRoomOptions>;
  role?: JoinRole;
  /** The room it is in: a lesson by default. */
  target?: RoomTarget;
  /** The upload's row as the server answers it: the teacher's own by default. */
  book?: LessonBook;
}

/** The teacher's room (or another leader's) with the books sheet open. */
export async function uploadRoom({ lists, file = null, options, ...who }: UploadRoomInput) {
  const { role = 'teacher', target, book = aLessonBook({ id: OWN_ID }) } = who;
  const api = mockCall();
  api.onRead(() => lists.shift() ?? { books: [], own_pending: [] });
  api.onWrite((req) =>
    req.path.endsWith('/uploaded')
      ? book
      : {
          book,
          upload: {
            bucket: 'b',
            path: `p/${LESSON.id}`,
            token: 't',
            signed_url: 'https://x.test/p',
          },
        },
  );
  const pick = jest.fn(async () => file);
  const upload = jest.fn(async () => ({ error: null }));
  const sha256 = jest.fn(async (_bytes: ArrayBuffer, onProgress?: (done: number) => void) => {
    onProgress?.(1);
    return V;
  });
  const books = {
    enabled: true,
    call: api.call,
    canUpload: true,
    maxMb: 1,
    pick,
    upload,
    sha256,
    ...options,
  };
  await liveRoom({ role, enabled: false, books, target });
  await fireEvent.press(screen.getByRole('button', { name: t.bookRoom.button.start }));
  const sheet = await screen.findByTestId('books-sheet', {}, { timeout: 5000 });
  return { api, pick, upload, sha256, sheet };
}
