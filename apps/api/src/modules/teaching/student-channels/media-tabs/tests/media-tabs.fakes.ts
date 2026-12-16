// The saved media tabs' HTTP harness (test-only): the channel's fakes plus a faked media repo.
import { vi } from 'vitest';
import { channelApp } from '@/modules/teaching/student-channels/channel.fakes';
import { ChannelMediaTabsModule } from '@/modules/teaching/student-channels/media-tabs/media-tabs.module';
import { ChannelMediaTabsRepo } from '@/modules/teaching/student-channels/media-tabs/media-tabs.repo';
import type {
  LessonRef,
  MediaMessageRow,
  MediaResourceRow,
} from '@/modules/teaching/student-channels/media-tabs/media-tabs.types';

export async function mediaApp() {
  const repo = {
    messages: vi.fn(async (): Promise<MediaMessageRow[]> => []),
    resources: vi.fn(async (): Promise<MediaResourceRow[]> => []),
    lessons: vi.fn(async (): Promise<LessonRef[]> => []),
  };
  const t = await channelApp({
    feature: ChannelMediaTabsModule,
    overrides: [[ChannelMediaTabsRepo, repo]],
  });
  return { ...t, repo };
}
