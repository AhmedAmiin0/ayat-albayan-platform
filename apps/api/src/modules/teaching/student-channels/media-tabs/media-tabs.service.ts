import {
  CHANNEL_MESSAGE_KINDS,
  channelMediaTabSchema,
  lessonResourceKindSchema,
  type ChannelMediaPage,
  type ChannelMediaQuery,
} from '@ab/shared';
import { LESSON_WINDOW } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { ChannelActor } from '@/modules/teaching/student-channels/channel-access';
import { ChannelRepo } from '@/modules/teaching/student-channels/channel.repo';
import { ChannelMedia } from '@/modules/teaching/student-channels/media/channel-media.service';
import { masksPhones } from '@/modules/teaching/student-channels/views/viewer';
import { groupItems, lessonFinder } from './media-groups';
import { itemsOf } from './media-items';
import { mergeEntries } from './media-merge';
import { ChannelMediaTabsRepo } from './media-tabs.repo';
import type { LessonRef, MediaEntry, MediaRead } from './media-tabs.types';
import { LessonResourceLinks } from './resource-links';

/** Each tab's messages and resources: photos are chat photos only, a resource file is a file. */
const TABS = z
  .record(
    channelMediaTabSchema,
    z.object({
      kind: z.enum(CHANNEL_MESSAGE_KINDS),
      bodyLike: z.string(),
      resource: lessonResourceKindSchema.nullable(),
    }),
  )
  .readonly()
  .decode({
    photos: { kind: 'photo', bodyLike: '%', resource: null },
    files: { kind: 'pdf', bodyLike: '%', resource: 'file' },
    links: { kind: 'text', bodyLike: '%http%', resource: 'link' },
    voices: { kind: 'voice', bodyLike: '%', resource: 'voice' },
  });

/** A page's messages fall among the student's latest lessons; older ones show under none. */
const LESSONS_READ = 60;
const WINDOW_MS = LESSON_WINDOW.opensBeforeMin * 60_000;

const closedFor = (actor: ChannelActor): boolean => actor.mode === 'participant' && !actor.open;

const pathsOf = (entries: readonly MediaEntry[], source: MediaEntry['source']): string[] =>
  entries.flatMap((e) => {
    const path = e.source === 'message' ? e.row.attachment_path : e.row.storage_path;
    return e.source === source && path !== null ? [path] : [];
  });

const resourceLessons = (entries: readonly MediaEntry[]): LessonRef[] =>
  entries.flatMap((e) =>
    e.source === 'resource' ? [{ id: e.row.lesson_id, starts_at: e.row.lesson.starts_at }] : [],
  );

/**
 * A chat's saved media (docs/72 Part 7 item 6): a paged read over its messages by kind plus the
 * student's lesson resources, nothing copied. Files are signed links, never stored paths; a
 * teacher reads no phone. A participant of a closed chat reads nothing (as the thread).
 */
@Injectable()
export class ChannelMediaTabs {
  constructor(
    @Inject(ChannelMediaTabsRepo) private readonly repo: ChannelMediaTabsRepo,
    @Inject(ChannelRepo) private readonly channels: ChannelRepo,
    @Inject(ChannelMedia) private readonly media: ChannelMedia,
    @Inject(LessonResourceLinks) private readonly resourceLinks: LessonResourceLinks,
  ) {}

  async page(actor: ChannelActor, query: ChannelMediaQuery): Promise<ChannelMediaPage> {
    const server_now = new Date().toISOString();
    if (closedFor(actor)) return { groups: [], next_before: null, server_now };
    const channelId = await this.channels.channelOf(actor.studentId);
    const { studentId } = actor;
    const read = { channelId, studentId, before: query.before, limit: query.limit };
    const { entries, nextBefore } = await this.entries(read, query);
    const [urls, lessons] = await Promise.all([this.urls(entries), this.lessons(read, entries)]);
    const masked = masksPhones(actor);
    const ctx = { tab: query.tab, urls, lessonOf: lessonFinder(lessons), masked };
    const known = new Map([...lessons, ...resourceLessons(entries)].map((l) => [l.id, l]));
    const groups = groupItems(itemsOf(entries, ctx), { ...query, lessons: known });
    return { groups, next_before: nextBefore, server_now };
  }

  private async entries(read: MediaRead, query: ChannelMediaQuery) {
    const tab = TABS[query.tab];
    const resource = tab.resource;
    const [messages, resources] = await Promise.all([
      this.repo.messages(read, tab),
      resource === null ? [] : this.repo.resources(read, resource),
    ]);
    return mergeEntries({ messages, resources, limit: read.limit });
  }

  private async urls(entries: readonly MediaEntry[]): Promise<Map<string, string>> {
    const [chat, resources] = await Promise.all([
      this.media.urls(pathsOf(entries, 'message')),
      this.resourceLinks.urls(pathsOf(entries, 'resource')),
    ]);
    return new Map([...chat, ...resources]);
  }

  /** Read only when the page holds messages: those up to the newest one's window. */
  private async lessons(read: MediaRead, entries: readonly MediaEntry[]): Promise<LessonRef[]> {
    const newest = entries.find((e) => e.source === 'message');
    if (!newest) return [];
    const upTo = new Date(Date.parse(newest.at) + WINDOW_MS).toISOString();
    return this.repo.lessons({ studentId: read.studentId, upTo, limit: LESSONS_READ });
  }
}
