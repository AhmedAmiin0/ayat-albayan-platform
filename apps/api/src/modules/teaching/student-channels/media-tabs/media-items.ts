import { channelLinksOf, type ChannelMediaItem } from '@ab/shared';
import { linkHoldsPhone } from '@/modules/teaching/student-channels/views/phone-link';
import { maskPhones } from '@/modules/teaching/student-channels/views/phone-mask';
import type {
  ItemContext,
  MediaEntry,
  MediaMessageRow,
  MediaResourceRow,
} from './media-tabs.types';

type Item = ChannelMediaItem;

const say = (ctx: ItemContext, text: string): string => (ctx.masked ? maskPhones(text) : text);
const signed = (ctx: ItemContext, path: string | null): string | null =>
  path === null ? null : (ctx.urls.get(path) ?? null);

function fileOf(row: MediaMessageRow, ctx: ItemContext): Item[] {
  return [
    {
      ...{ id: row.id, source: 'message', tab: ctx.tab },
      title: say(ctx, row.attachment_name ?? ''),
      url: signed(ctx, row.attachment_path),
      mime: row.attachment_mime,
      size_bytes: row.attachment_size,
      duration_ms: row.attachment_duration_ms,
      created_at: row.created_at,
      lesson_id: ctx.lessonOf(row.created_at)?.id ?? null,
    },
  ];
}

/**
 * A chat link that holds a phone (linkHoldsPhone) is never shown to a teacher: masking it would
 * break it anyway. A meeting link with a long id is no phone and stays.
 */
const shownLink = (ctx: ItemContext) => (url: string) => !(ctx.masked && linkHoldsPhone(url));

function linksOf(row: MediaMessageRow, ctx: ItemContext): Item[] {
  const lessonId = ctx.lessonOf(row.created_at)?.id ?? null;
  return channelLinksOf(row.body)
    .map((url, i) => ({ url, id: `${row.id}:${i}` }))
    .filter(({ url }) => shownLink(ctx)(url))
    .map(({ url, id }) => ({
      ...{ id, source: 'message' as const, tab: ctx.tab, title: url, url },
      ...{ mime: null, size_bytes: null, duration_ms: null },
      ...{ created_at: row.created_at, lesson_id: lessonId },
    }));
}

const messageItems = (row: MediaMessageRow, ctx: ItemContext): Item[] =>
  ctx.tab === 'links' ? linksOf(row, ctx) : fileOf(row, ctx);

/**
 * A link resource is its address; a file or a voice note is signed from its stored path. The
 * lesson's teacher wrote the address (a teacher reads only her own lessons' resources), so it is
 * never masked or left out; only its title loses phone-like runs, as every title does.
 */
function resourceItems(row: MediaResourceRow, ctx: ItemContext): Item[] {
  const url = row.kind === 'link' ? row.url : signed(ctx, row.storage_path);
  const item: Item = {
    ...{ id: row.id, source: 'resource', tab: ctx.tab, title: say(ctx, row.title), url },
    ...{ mime: row.mime, size_bytes: row.size_bytes, duration_ms: row.duration_ms },
    ...{ created_at: row.created_at, lesson_id: row.lesson_id },
  };
  return [item];
}

/** The page's items in its order; never a storage path, a profile id or (for a teacher) a phone. */
export const itemsOf = (entries: readonly MediaEntry[], ctx: ItemContext): Item[] =>
  entries.flatMap((e) =>
    e.source === 'message' ? messageItems(e.row, ctx) : resourceItems(e.row, ctx),
  );
