// Test fixtures and HTTP harness of a meeting's book routes (test-only, excluded by *.fakes.ts).
import { DEFAULT_JOIN_WINDOW, meetingRoomName } from '@ab/schedule';
import type { LessonRoomBook, LessonRoomBookList, TypedBook } from '@ab/shared';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { featureRoot } from '@/common/infra/test-root';
import { StorageService } from '@/common/storage/storage.service';
import { TeachersRepo } from '@/modules/people/teachers';
import {
  CLASSROOM_CLOUD_CONFIG,
  CLASSROOM_CONFIG,
  InternalMeetingsRepo,
  type MeetingRow,
} from '@/modules/teaching/classroom';
import { GUEST_TOKEN_TTL_S } from '@/modules/teaching/classroom/join/room-admission';
import { mintToken } from '@/modules/teaching/classroom/livekit/livekit-token';
import {
  BooksRepo,
  BookTextsRepo,
  type BookRow,
  type LibraryBook,
  type OwnPendingRow,
} from '@/modules/teaching/student-recordings/lesson-books/store';
import {
  aBook,
  aTypedBook,
  TEACHER_OF,
  VERSION,
} from '@/modules/teaching/student-recordings/lesson-books/testing';
import { bootBooks } from '@/modules/teaching/student-recordings/lesson-books/testing/book-boot.fakes';
import { bookStorageFake } from '@/modules/teaching/student-recordings/lesson-books/testing/book-storage.fakes';
import { MeetingBooksModule } from './meeting-books.module';

export const MEETING_ID = 'c1000000-0000-4000-8000-000000000001';
export const OTHER_MEETING = 'c1000000-0000-4000-8000-000000000002';
export const CFG = { url: 'wss://lk.test', apiKey: 'APIkey', apiSecret: 'a-long-livekit-secret' };
export const CLOUD_CFG = {
  url: 'wss://academy.livekit.cloud',
  apiKey: 'APIcloud',
  apiSecret: 'the-livekit-cloud-secret',
};

/** An open instant meeting created by the login `createdBy` (a plain teacher by default). */
export const aMeeting = (over: Partial<MeetingRow> = {}): MeetingRow => ({
  id: MEETING_ID,
  title: 'اجتماع',
  created_by: 'te-1',
  created_at: new Date(Date.now() - 60_000).toISOString(),
  ends_at: null,
  revoked: false,
  starts_at: null,
  planned_end_at: null,
  cancelled_at: null,
  ...over,
});

/** A guest's join token for a LiveKit room, as the classroom mints it. */
export const tokenFor = (room: string, config = CFG): string => {
  const who = { role: 'guest', name: 'x', identity: 'guest-1' } as const;
  return mintToken(config, { room, ...who, ttlSeconds: GUEST_TOKEN_TTL_S }, new Date());
};
export const meetingToken = (id = MEETING_ID): string => tokenFor(meetingRoomName(id));

/** A row of the sheet, one id per number. */
export const aRow = (n: number, over: Partial<LessonRoomBook> = {}): LessonRoomBook => ({
  id: `b0000000-0000-4000-8000-00000000000${n}`,
  title: `كتاب ${n}`,
  kind: 'pdf',
  version: VERSION,
  page_count: 3,
  created_at: `2026-12-0${n}T08:00:00+00:00`,
  ...over,
});

/** The same row as the library read gives it, with whom it is open to. */
export const aLibraryRow = (n: number, audience: LibraryBook['audience']): LibraryBook => ({
  ...aRow(n),
  audience,
});

const manifest = { v: 1, version: VERSION, pages: [1, 2, 3, 4].map(() => ({ w: 1280, h: 1800 })) };

function fakes() {
  const books = {
    library: vi.fn(async (): Promise<LibraryBook[]> => []),
    roomBooks: vi.fn(async (): Promise<LessonRoomBookList> => ({ books: [] })),
    ownPending: vi.fn(async (): Promise<OwnPendingRow[]> => []),
    libraryPending: vi.fn(async (_by: string, _since: Date): Promise<OwnPendingRow[]> => []),
    byId: vi.fn(async (): Promise<BookRow | null> => aBook().ready(4).build()),
  };
  const texts = { text: vi.fn(async (): Promise<TypedBook | null> => aTypedBook()) };
  const meetings = {
    byId: vi.fn(async (): Promise<MeetingRow | null> => aMeeting()),
    joinWindow: vi.fn(async () => DEFAULT_JOIN_WINDOW),
  };
  const teachers = {
    idByProfile: vi.fn(async (id: string): Promise<string | null> => TEACHER_OF[id] ?? null),
  };
  return { books, texts, meetings, teachers, storage: bookStorageFake(manifest) };
}

export async function meetingApp(config: typeof CFG | null = CFG, cloud: typeof CFG | null = null) {
  const f = fakes();
  const builder = Test.createTestingModule({ imports: [featureRoot(MeetingBooksModule)] })
    .overrideProvider(BooksRepo)
    .useValue(f.books)
    .overrideProvider(BookTextsRepo)
    .useValue(f.texts)
    .overrideProvider(InternalMeetingsRepo)
    .useValue(f.meetings)
    .overrideProvider(StorageService)
    .useValue(f.storage)
    .overrideProvider(TeachersRepo)
    .useValue(f.teachers)
    .overrideProvider(CLASSROOM_CONFIG)
    .useValue(config)
    .overrideProvider(CLASSROOM_CLOUD_CONFIG)
    .useValue(cloud);
  return { ...(await bootBooks(builder)), ...f };
}
