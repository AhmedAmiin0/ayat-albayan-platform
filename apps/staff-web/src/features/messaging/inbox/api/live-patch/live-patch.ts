import { applyLiveRows, type LiveRow, patchChat, patchList } from '@ab/client-core';
import type { ThreadView } from '@ab/shared';
import type { MessageStatus } from '@ab/catalog';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { writeTicks } from '@/features/messaging/inbox/api/list-ticks';
import { threadQuery } from '@/features/messaging/inbox/api/thread-query';
import { threadKeys } from '@/features/messaging/inbox/api/keys';

// docs/44 K1 on the web: a realtime event's rows move the ticks of the chat and of every cached
// chats list at once, with no request: an instant visual patch only, never folded into a read.
// No read is cancelled here (a burst of events would starve the chat and the list, rounds 4-5): the
// event's throttled re-read (live.ts, cancelRefetch: true) supersedes a stale read in flight, so a
// stale tick shows for one throttle window at most.

/** A cached GET /threads page (the other fields ride along untouched). */
interface ListPage {
  items: ThreadView[];
}

type Incoming = ReadonlyMap<string, MessageStatus>;
type ChatData = Parameters<typeof patchChat>[0];

/** A cache to write: only when the patch moved a tick (a new object). */
const movedWrite = (key: QueryKey, before: object | undefined, next: object | undefined) =>
  next !== undefined && next !== before ? [{ key, next }] : [];

/** The chat cache with the event's ticks, as a write list (empty when nothing moved). */
function chatWrites(client: QueryClient, phone: string, incoming: Incoming) {
  const key = threadQuery(phone).queryKey;
  const chat = client.getQueryData<ChatData>(key);
  return movedWrite(key, chat, chat && patchChat(chat, incoming));
}

/**
 * Patches the chat of `phone` and every cached list with the event's rows (laterStatus: the
 * event's own ordering); their read times stay.
 */
export function patchLiveCaches(client: QueryClient, phone: string, rows: readonly LiveRow[]) {
  const incoming: Incoming = applyLiveRows(rows);
  const chat = chatWrites(client, phone, incoming);
  const lists = client.getQueriesData<ListPage>({ queryKey: threadKeys.lists });
  [
    ...chat,
    ...lists.flatMap(([key, page]) => movedWrite(key, page, page && patchList(page, incoming))),
  ].forEach((w) => writeTicks(client, w.key, w.next));
}

/**
 * Every cached chats list that shows `phone` has each of `rows` as its last message: a quiet tick
 * of it was just patched in, so the lists need no re-read (createInboxLive's `holds`). A list not
 * holding it, none showing the chat, or a list read in flight (its answer may predate the tick
 * and would overwrite the patch) re-reads as before.
 */
export function listHolds(client: QueryClient, phone: string, rows: readonly LiveRow[]): boolean {
  const shown = client
    .getQueriesData<ListPage>({ queryKey: threadKeys.lists })
    .flatMap(([, page]) => page?.items.filter((t) => t.phone_e164 === phone) ?? []);
  const idle = client.isFetching({ queryKey: threadKeys.lists }) === 0;
  const last = (r: LiveRow) => shown.every((t) => t.last_message_id === r.id);
  return idle && shown.length > 0 && rows.every(last);
}
