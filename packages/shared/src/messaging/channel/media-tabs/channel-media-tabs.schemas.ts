import { id, instant, timeZone } from '@ab/core';
import { z } from 'zod';

// A chat's saved media like WhatsApp (docs/72 Part 7 item 6): a paged read over the chat's own
// messages by kind plus the lesson resources of the student's lessons; nothing is copied. Answers
// carry names and signed links only, never a storage path or a phone. The apps parse leniently.

export const CHANNEL_MEDIA_TABS = ['photos', 'files', 'links', 'voices'] as const;
export const channelMediaTabSchema = z.enum(CHANNEL_MEDIA_TABS);
export type ChannelMediaTab = z.infer<typeof channelMediaTabSchema>;

export const CHANNEL_MEDIA_GROUPINGS = ['by_lesson', 'by_date'] as const;
export const channelMediaGroupingSchema = z.enum(CHANNEL_MEDIA_GROUPINGS);
export type ChannelMediaGrouping = z.infer<typeof channelMediaGroupingSchema>;

/** Where an item lives: a chat message or a lesson resource. */
export const CHANNEL_MEDIA_SOURCES = ['message', 'resource'] as const;
export const channelMediaSourceSchema = z.enum(CHANNEL_MEDIA_SOURCES);
export type ChannelMediaSource = z.infer<typeof channelMediaSourceSchema>;

export const CHANNEL_MEDIA_PAGE_DEFAULT = 30;
export const CHANNEL_MEDIA_PAGE_MAX = 60;

/** Between a page edge's instant and its id in a cursor; neither ever holds it. */
const CURSOR_EDGE = '~';

/**
 * A page edge: the last row's instant and the id that breaks ties at that instant, so rows
 * sharing the edge's instant are not lost between pages. Opaque to the apps.
 */
export const channelMediaCursorSchema = z
  .string()
  .transform((raw) => raw.split(CURSOR_EDGE))
  .pipe(z.tuple([instant, id()]))
  .transform(([at, rowId]) => ({ at, id: rowId }));
export type ChannelMediaCursor = z.output<typeof channelMediaCursorSchema>;

export const channelMediaCursorOf = (edge: ChannelMediaCursor): string =>
  `${edge.at}${CURSOR_EDGE}${edge.id}`;

/**
 * GET …/media: one tab, newest first, `before` the previous page's next_before. `tz` is the
 * viewer's zone, so the server cuts the days of by_date.
 */
export const channelMediaQuerySchema = z.object({
  tab: channelMediaTabSchema,
  group: channelMediaGroupingSchema.default('by_date'),
  tz: timeZone.default('UTC'),
  before: channelMediaCursorSchema.optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(CHANNEL_MEDIA_PAGE_MAX)
    .default(CHANNEL_MEDIA_PAGE_DEFAULT),
});
export type ChannelMediaQuery = z.output<typeof channelMediaQuerySchema>;

export const channelMediaItemSchema = z.object({
  id: z.string(),
  source: channelMediaSourceSchema.catch('message'),
  tab: channelMediaTabSchema,
  /** A file's name, a resource's title or the link itself. */
  title: z.string().catch(''),
  /** A signed GET (1 h) for a file, the address for a link; null once it cannot be signed. */
  url: z.string().nullable().catch(null),
  mime: z.string().nullable().catch(null),
  size_bytes: z.number().nullable().catch(null),
  duration_ms: z.number().nullable().catch(null),
  created_at: z.string(),
  lesson_id: z.string().nullable().catch(null),
});
export type ChannelMediaItem = z.infer<typeof channelMediaItemSchema>;

const lessonRefSchema = z.object({ id: id(), starts_at: z.string() });

/** by_date: one local day (`day`); by_lesson: one lesson (`lesson`, null for none). */
export const channelMediaGroupSchema = z.object({
  key: z.string(),
  day: z.string().nullable().catch(null),
  lesson: lessonRefSchema.nullable().catch(null),
  items: z.array(channelMediaItemSchema),
});
export type ChannelMediaGroup = z.infer<typeof channelMediaGroupSchema>;

/** A page's groups in order; a group cut by the page goes on in the next one (same key). */
export const channelMediaPageSchema = z.object({
  groups: z.array(channelMediaGroupSchema),
  next_before: z.string().nullable().catch(null),
  server_now: z.string(),
});
export type ChannelMediaPage = z.infer<typeof channelMediaPageSchema>;
