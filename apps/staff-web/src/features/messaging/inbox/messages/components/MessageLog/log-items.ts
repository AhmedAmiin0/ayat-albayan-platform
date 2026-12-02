import type { CallView, MessageView } from '@ab/shared';
import { windowEnd } from '@ab/client-core';
import { withDays, type LogItem } from '@/features/messaging/inbox/messages/lib/day-groups';
import type { LogItemsInput } from './MessageLog.types';

/** The newest message's and every call's time: the log's clock never reads older than these. */
export const logStamps = (
  messages: readonly MessageView[],
  calls: readonly CallView[] | undefined,
): (string | undefined)[] => [
  messages.at(-1)?.created_at,
  ...(calls ?? []).map((c) => c.started_at),
];

/** The messages with day marks, and the calls inside the loaded span. */
export function logItems({ messages, now, calls, hasMore, anchor }: LogItemsInput): LogItem[] {
  const from = hasMore ? (messages[0]?.created_at ?? null) : null;
  // A window's later calls belong to later days.
  const to = anchor ? windowEnd(messages) : null;
  return withDays(messages, now, calls && { list: calls, from, to });
}

/** How many messages came after the newest one seen before scrolling up. */
export function unseenCount(messages: readonly MessageView[], awayAt: string | null): number {
  const seen = awayAt === null ? -1 : messages.findIndex((m) => m.id === awayAt);
  return seen < 0 ? 0 : messages.length - 1 - seen;
}

/** A queued template row waits while its template is not approved on Meta. */
export const waitsForTemplate = (m: MessageView, waitingKeys: ReadonlySet<string>): boolean =>
  m.status === 'queued' && !!m.template_key && waitingKeys.has(m.template_key);

/** The React key of a log row: the day's key, the call's or the message's id. */
export function itemKey(item: LogItem): string {
  if (item.kind === 'day') return item.key;
  return item.kind === 'call' ? item.call.id : item.message.id;
}
