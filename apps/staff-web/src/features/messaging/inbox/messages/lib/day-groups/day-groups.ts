import { mergeChat, type CallView, type ChatEntry, type MessageView } from '@ab/shared';
import { calendarDaysBetween, chatDayKey, dateText } from '@ab/time';
import { viewerZone, t, locale } from '@ab/web-kit';

// Days are the viewer's local days, like every time on the page.

const DAY_DATE = { weekday: 'long', day: 'numeric', month: 'long' } as const;

export type LogItem =
  | { kind: 'day'; key: string; label: string }
  | { kind: 'message'; message: MessageView }
  | { kind: 'call'; call: CallView };

/** The chat's calls and the loaded span they are merged into. */
interface LogCalls {
  list: readonly CallView[];
  from: string | null;
  to?: string | null;
}

/** «2026-10-01»: the viewer's local day (the browser's zone). */
const dayKey = (at: Date): string => chatDayKey(at, viewerZone());

export function dayLabel(at: Date, now: Date): string {
  const ago = calendarDaysBetween(dayKey(at), dayKey(now));
  if (ago === 0) return t.inbox.dayToday;
  if (ago === 1) return t.inbox.dayYesterday;
  return dateText(at, { tz: viewerZone(), locale }, DAY_DATE);
}

const logItem = (entry: ChatEntry<MessageView, CallView>): LogItem =>
  entry.kind === 'message'
    ? { kind: 'message', message: entry.message }
    : { kind: 'call', call: entry.call };

const spanOf = (calls?: LogCalls) => ({ from: calls?.from ?? null, to: calls?.to ?? null });

/**
 * The messages (oldest → newest) and the chat's calls (docs/28), merged by time, with a separator
 * before the first entry of each day. `from`: calls before the oldest loaded page wait for it;
 * `to` (an anchored window, docs/37): calls after its newest message are left out.
 */
export function withDays(messages: readonly MessageView[], now: Date, calls?: LogCalls): LogItem[] {
  const items: LogItem[] = [];
  let last = '';
  for (const entry of mergeChat(messages, calls?.list ?? [], spanOf(calls))) {
    const at = new Date(entry.at);
    const key = dayKey(at);
    if (key !== last) items.push({ kind: 'day', key, label: dayLabel(at, now) });
    items.push(logItem(entry));
    last = key;
  }
  return items;
}
