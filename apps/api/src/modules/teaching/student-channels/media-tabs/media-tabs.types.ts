import type { ChannelMediaGrouping, ChannelMediaTab } from '@ab/shared';

/** The columns a media tab reads of channel_messages (never a profile id). */
export interface MediaMessageRow {
  id: string;
  body: string;
  kind: string;
  created_at: string;
  attachment_path: string | null;
  attachment_mime: string | null;
  attachment_size: number | null;
  attachment_name: string | null;
  attachment_duration_ms: number | null;
}

/** A lesson_resources row of one of the student's lessons, with the lesson's start. */
export interface MediaResourceRow {
  id: string;
  lesson_id: string;
  kind: string;
  title: string;
  url: string | null;
  storage_path: string | null;
  mime: string | null;
  size_bytes: number | null;
  duration_ms: number | null;
  created_at: string;
  lesson: { starts_at: string };
}

export interface LessonRef {
  id: string;
  starts_at: string;
}

/** One row of either source, newest first in a page. */
export type MediaEntry =
  | { source: 'message'; at: string; row: MediaMessageRow }
  | { source: 'resource'; at: string; row: MediaResourceRow };

/** What turns a page's entries into items: signed links, the lessons, who reads. */
export interface ItemContext {
  tab: ChannelMediaTab;
  /** Signed GETs by stored path: the chat's files and the resources' files. */
  urls: ReadonlyMap<string, string>;
  /** A message's lesson: the latest lesson whose window had opened when it was sent. */
  lessonOf: (at: string) => LessonRef | null;
  /** A teacher reads: no phone-like run in a title, no link that holds one. */
  masked: boolean;
}

export interface GroupContext {
  group: ChannelMediaGrouping;
  tz: string;
  lessons: ReadonlyMap<string, LessonRef>;
}

/** One page's read: the tab, its cursor and size, for one channel and student. */
export interface MediaRead {
  channelId: string;
  studentId: string;
  before: string | undefined;
  limit: number;
}
