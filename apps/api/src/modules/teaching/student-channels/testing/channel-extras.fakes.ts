// The chat upgrade's fakes (test-only): read marks, bell rows and storage for channel files.
import { vi } from 'vitest';
import { StorageService } from '@/common/storage/storage.service';
import { ChannelLessonRepo } from '@/modules/teaching/student-channels/lesson-live';
import type {
  RoomLessonRow,
  WindowLessonRow,
} from '@/modules/teaching/student-channels/lesson-live/channel-lesson.types';
import { ChannelBellRepo } from '@/modules/teaching/student-channels/notify/channel-bell.repo';
import {
  ChannelReadsRepo,
  type ReadMark,
} from '@/modules/teaching/student-channels/reads/channel-reads.repo';

/** The uploaded file of the fakes: in the fixture channel's folder (channel.fakes CH). */
export const UPLOADED = 'c3000000-0000-4000-8000-000000000001/f.jpg';

export function channelExtras() {
  const reads = { marks: vi.fn(async (_channelId: string): Promise<ReadMark[]> => []) };
  const bell = {
    rewrite: vi.fn(async (_input: { messageId: string; body: string }) => undefined),
  };
  const storage = {
    signedUpload: vi.fn(async (slot: { bucket: string; path: string }) => ({
      bucket: slot.bucket,
      path: slot.path,
      token: 'tok',
      signed_url: `https://storage.test/${slot.path}`,
    })),
    info: vi.fn(async (ref: { path: string }) =>
      ref.path === UPLOADED ? { size: 2048, contentType: 'image/jpeg' } : null,
    ),
    signedDownloads: vi.fn(
      async (input: { paths: readonly string[] }) =>
        new Map(input.paths.map((p) => [p, `https://storage.test/get/${p}`])),
    ),
  };
  const lessons = {
    windowLessons: vi.fn(async (): Promise<WindowLessonRow[]> => []),
    liveOfStudent: vi.fn(async (): Promise<RoomLessonRow[]> => []),
    liveOfTeacher: vi.fn(async (): Promise<RoomLessonRow[]> => []),
  };
  return { reads, bell, storage, lessons };
}

/** The extras in place of their providers (Test.overrideProvider pairs). */
export const extraOverrides = (x: ReturnType<typeof channelExtras>): [unknown, unknown][] => [
  [ChannelReadsRepo, x.reads],
  [ChannelBellRepo, x.bell],
  [StorageService, x.storage],
  [ChannelLessonRepo, x.lessons],
];
