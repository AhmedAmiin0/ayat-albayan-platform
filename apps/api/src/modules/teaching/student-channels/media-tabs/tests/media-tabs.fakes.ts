// The saved media tabs' HTTP harness (test-only): the channel's fakes plus a faked media repo.
import { vi } from 'vitest';
import { channelApp } from '@/modules/teaching/student-channels/channel.fakes';
import { ChannelMediaTabsRepo } from '@/modules/teaching/student-channels/media-tabs/media-tabs.repo';
import type {
  LessonRef,
  LessonSpan,
  MediaMessageRow,
  MediaResourceRow,
} from '@/modules/teaching/student-channels/media-tabs/media-tabs.types';

export async function mediaApp() {
  const repo = {
    messages: vi.fn(async (): Promise<MediaMessageRow[]> => []),
    resources: vi.fn(async (): Promise<MediaResourceRow[]> => []),
    resourceLessons: vi.fn(async (): Promise<LessonRef[]> => []),
    lessons: vi.fn(async (): Promise<LessonSpan[]> => []),
  };
  const t = await channelApp({ overrides: [[ChannelMediaTabsRepo, repo]] });
  return { ...t, repo };
}
