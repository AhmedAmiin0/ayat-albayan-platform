// Test fixtures and HTTP harness of the room's book routes (test-only, excluded by *.fakes.ts).
import { lessonRoomName } from '@ab/schedule';
import type { LessonRoomBookList, TypedBook } from '@ab/shared';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { featureRoot } from '@/common/infra/test-root';
import { StorageService } from '@/common/storage/storage.service';
import type { AgoraEnv } from '@/config/env/env.agora';
import { TeachersRepo } from '@/modules/people/teachers';
import {
  AGORA_CONFIG,
  AgoraSeats,
  CLASSROOM_CLOUD_CONFIG,
  CLASSROOM_CONFIG,
  ClassroomRepo,
  ModerationRepo,
  type JoinLesson,
} from '@/modules/teaching/classroom';
import { GUEST_TOKEN_TTL_S } from '@/modules/teaching/classroom/join/room-admission';
import { mintToken } from '@/modules/teaching/classroom/livekit/livekit-token';
import {
  BooksRepo,
  BookTextsRepo,
  type BookRow,
  type OwnPendingRow,
} from '@/modules/teaching/student-recordings/lesson-books/store';
import {
  aBook,
  aTypedBook,
  LESSON_TEACHER,
  TEACHER_OF,
  VERSION,
} from '@/modules/teaching/student-recordings/lesson-books/testing';
import { bootBooks } from '@/modules/teaching/student-recordings/lesson-books/testing/book-boot.fakes';
import { RoomBooksModule } from './room-books.module';
import { bookStorageFake } from '@/modules/teaching/student-recordings/lesson-books/testing/book-storage.fakes';

export const LESSON_ID = 'e1000000-0000-4000-8000-000000000001';
export const OTHER_LESSON = 'e1000000-0000-4000-8000-000000000002';
export const CFG = { url: 'wss://lk.test', apiKey: 'APIkey', apiSecret: 'a-long-livekit-secret' };
/** LiveKit Cloud (docs/80): a room there gets join tokens signed with its own secret. */
export const CLOUD_CFG = {
  url: 'wss://academy.livekit.cloud',
  apiKey: 'APIcloud',
  apiSecret: 'a-long-cloud-secret-cloud',
};
const start = new Date(Date.now() - 10 * 60_000);
export const LESSON: JoinLesson = {
  id: LESSON_ID,
  teacher_id: LESSON_TEACHER,
  starts_at: start.toISOString(),
  ends_at: new Date(start.getTime() + 30 * 60_000).toISOString(),
  status: 'scheduled',
  room_opened_at: null,
  room_ended_at: null,
};

/** A family's join token for a lesson's room, as the classroom mints it: 15 minutes. */
export const roomToken = (
  lessonId = LESSON_ID,
  role: 'guest' | 'guardian' = 'guest',
  minted = new Date(),
) =>
  mintToken(
    CFG,
    {
      room: lessonRoomName(lessonId),
      role,
      name: 'x',
      identity: `${role}-1`,
      ttlSeconds: GUEST_TOKEN_TTL_S,
    },
    minted,
  );

/** A guest's join token for the lesson's room on LiveKit Cloud, signed with its secret. */
export const cloudRoomToken = (lessonId = LESSON_ID) =>
  mintToken(
    CLOUD_CFG,
    { room: lessonRoomName(lessonId), role: 'guest', name: 'x', identity: 'guest-1' },
    new Date(),
  );

export const LINK_ID = 'f1000000-0000-4000-8000-000000000001';

interface Participant {
  identity: string;
  user_id: string | null;
  join_link_id: string | null;
}

const manifest = {
  v: 1,
  version: VERSION,
  pages: [1, 2, 3, 4].map((n) => ({ w: 1280, h: 1800 + n })),
};

function fakes() {
  const books = {
    roomBooks: vi.fn(async (): Promise<LessonRoomBookList> => ({ books: [] })),
    ownPending: vi.fn(async (_teacher: string, _since: Date): Promise<OwnPendingRow[]> => []),
    mayOpen: vi.fn(async (_book: string, _teacher: string) => true),
    byId: vi.fn(async (): Promise<BookRow | null> => aBook().ready(4).build()),
  };
  const texts = { text: vi.fn(async (): Promise<TypedBook | null> => aTypedBook()) };
  const classroom = {
    lesson: vi.fn(async (): Promise<JoinLesson | null> => LESSON),
    joinWindow: vi.fn(async () => ({ opensBeforeMin: 15, closesAfterMin: 120 })),
  };
  const storage = bookStorageFake(manifest);
  const teachers = { idByProfile: vi.fn(async (id: string) => TEACHER_OF[id] ?? null) };
  const moderation = {
    participant: vi.fn(async (_lesson: string, identity: string): Promise<Participant | null> => ({
      identity,
      user_id: null,
      join_link_id: LINK_ID,
    })),
    isBlocked: vi.fn(async () => false),
  };
  const seats = { byUid: vi.fn<AgoraSeats['byUid']>(async () => null) };
  return { books, texts, classroom, storage, teachers, moderation, seats };
}

type LivekitKeys = typeof CFG | null;

/** Booted with these servers' keys; null = that server is not set up. */
export async function roomApp(
  config: LivekitKeys = CFG,
  cloud: LivekitKeys = null,
  agora: AgoraEnv | null = null,
) {
  const f = fakes();
  const doubles = [
    [BooksRepo, f.books],
    [BookTextsRepo, f.texts],
    [ClassroomRepo, f.classroom],
    [StorageService, f.storage],
    [TeachersRepo, f.teachers],
    [ModerationRepo, f.moderation],
    [AgoraSeats, f.seats],
    [CLASSROOM_CONFIG, config],
    [CLASSROOM_CLOUD_CONFIG, cloud],
    [AGORA_CONFIG, agora],
  ] as const;
  const builder = Test.createTestingModule({ imports: [featureRoot(RoomBooksModule)] });
  for (const [provided, double] of doubles) builder.overrideProvider(provided).useValue(double);
  return { ...(await bootBooks(builder)), ...f };
}
