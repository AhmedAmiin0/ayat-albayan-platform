import {
  CHANNEL_MESSAGE_KINDS,
  channelMediaCursorOf,
  channelMediaTabSchema,
  lessonResourceKindSchema,
  type ChannelMediaPage,
  type ChannelMediaQuery,
  type LessonResourceKind,
} from '@ab/shared';
import { LESSON_WINDOW } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { ChannelActor } from '@/modules/teaching/student-channels/channel-access';
import { ChannelRepo } from '@/modules/teaching/student-channels/channel.repo';
import { ChannelMedia } from '@/modules/teaching/student-channels/media/channel-media.service';
import { masksPhones } from '@/modules/teaching/student-channels/views/viewer';
import { LessonResourceSigner } from '@/modules/teaching/student-recordings';
import { groupItems, lessonFinder } from './media-groups';
import { itemsOf } from './media-items';
import { mergeEntries } from './media-merge';
import { ChannelMediaTabsRepo } from './media-tabs.repo';
import type {
  LessonRef,
  LessonSpan,
  MediaEntry,
  MediaRead,
  MediaResourceRow,
} from './media-tabs.types';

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

const teacherIdOf = (actor: ChannelActor): string | undefined =>
  actor.mode === 'participant' ? actor.teacherId : undefined;

interface ResourceRead {
  rows: MediaResourceRow[];
  lessons: LessonRef[];
}
const NO_RESOURCES: ResourceRead = { rows: [], lessons: [] };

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
    @Inject(LessonResourceSigner) private readonly resourceLinks: LessonResourceSigner,
  ) {}

  async page(actor: ChannelActor, query: ChannelMediaQuery): Promise<ChannelMediaPage> {
    const server_now = new Date().toISOString();
    if (closedFor(actor)) return { groups: [], next_before: null, server_now };
    const channelId = await this.channels.channelOf(actor.studentId);
    const { studentId } = actor;
    const scope = { channelId, studentId, teacherId: teacherIdOf(actor) };
    const read = { ...scope, before: query.before, limit: query.limit };
    const { entries, nextBefore, resourceLessons } = await this.entries(read, query);
    const [urls, lessons] = await Promise.all([this.urls(entries), this.lessons(read, entries)]);
    const masked = masksPhones(actor);
    const ctx = { tab: query.tab, urls, lessonOf: lessonFinder(lessons), masked };
    const refs = [...resourceLessons, ...lessons.map(({ id, starts_at }) => ({ id, starts_at }))];
    const known = new Map(refs.map((l) => [l.id, l]));
    const groups = groupItems(itemsOf(entries, ctx), { ...query, lessons: known });
    const next_before = nextBefore === null ? null : channelMediaCursorOf(nextBefore);
    return { groups, next_before, server_now };
  }

  private async entries(read: MediaRead, query: ChannelMediaQuery) {
    const tab = TABS[query.tab];
    const [messages, resources] = await Promise.all([
      this.repo.messages(read, tab),
      tab.resource === null ? NO_RESOURCES : this.resources(read, tab.resource),
    ]);
    const merged = mergeEntries({ messages, resources: resources.rows, limit: read.limit });
    return { ...merged, resourceLessons: resources.lessons };
  }

  /** The student's lessons first (bounded), then their resources by lesson id. */
  private async resources(read: MediaRead, kind: LessonResourceKind): Promise<ResourceRead> {
    const lessons = await this.repo.resourceLessons(read);
    const lessonIds = lessons.map((l) => l.id);
    return { rows: await this.repo.resources(read, { kind, lessonIds }), lessons };
  }

  private async urls(entries: readonly MediaEntry[]): Promise<Map<string, string>> {
    const [chat, resources] = await Promise.all([
      this.media.urls(pathsOf(entries, 'message')),
      this.resourceLinks.urls(pathsOf(entries, 'resource')),
    ]);
    return new Map([...chat, ...resources]);
  }

  /** Read only when the page holds messages: those up to the newest one's window. */
  private async lessons(read: MediaRead, entries: readonly MediaEntry[]): Promise<LessonSpan[]> {
    const newest = entries.find((e) => e.source === 'message');
    if (!newest) return [];
    const upTo = new Date(Date.parse(newest.at) + WINDOW_MS).toISOString();
    const { studentId, teacherId } = read;
    return this.repo.lessons({ studentId, teacherId, upTo, limit: LESSONS_READ });
  }
}
