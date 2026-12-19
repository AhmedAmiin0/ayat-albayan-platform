import { mergeChat, type CallView, type CrmInboxNote, type MessageView } from '@ab/shared';
import { calendarDaysBetween, chatDayKey, dateText } from '@ab/time';
import { viewerZone, t, locale } from '@ab/web-kit';

// Days are the viewer's local days, like every time on the page.

const DAY_DATE = { weekday: 'long', day: 'numeric', month: 'long' } as const;

export type LogItem =
  | { kind: 'day'; key: string; label: string }
  | { kind: 'message'; message: MessageView }
  | { kind: 'call'; call: CallView }
  | { kind: 'note'; note: CrmInboxNote };

/** The chat's calls and internal notes, and the loaded span they are merged into. */
interface LogCalls {
  list?: readonly CallView[];
  from: string | null;
  to?: string | null;
  notes?: readonly CrmInboxNote[];
}

interface Entry {
  at: string;
  item: LogItem;
}

const atTime = (e: Entry): number => Date.parse(e.at);

const timeOr = (iso: string | null | undefined, none: number): number =>
  iso ? Date.parse(iso) : none;

/** Notes inside the loaded span, after any message or call of the same instant (a stable sort). */
function withNotes(entries: Entry[], calls: LogCalls | undefined): Entry[] {
  const from = timeOr(calls?.from, Number.NEGATIVE_INFINITY);
  const to = timeOr(calls?.to, Number.POSITIVE_INFINITY);
  const inside = (at: number) => at >= from && at <= to;
  const notes = (calls?.notes ?? [])
    .filter((note) => inside(Date.parse(note.created_at)))
    .map((note): Entry => ({ at: note.created_at, item: { kind: 'note', note } }));
  return [...entries, ...notes].sort((a, b) => atTime(a) - atTime(b));
}

const chatItem = (e: ReturnType<typeof mergeChat<MessageView, CallView>>[number]): Entry => ({
  at: e.at,
  item: e.kind === 'message' ? { kind: 'message', message: e.message } : { kind: 'call', call: e.call },
});

/** «2026-10-01»: the viewer's local day (the browser's zone). */
const dayKey = (at: Date): string => chatDayKey(at, viewerZone());

export function dayLabel(at: Date, now: Date): string {
  const ago = calendarDaysBetween(dayKey(at), dayKey(now));
  if (ago === 0) return t.inbox.dayToday;
  if (ago === 1) return t.inbox.dayYesterday;
  return dateText(at, { tz: viewerZone(), locale }, DAY_DATE);
}

/**
 * The messages (oldest → newest) and the chat's calls (docs/28), merged by time, with a separator
 * before the first entry of each day. `from`: calls before the oldest loaded page wait for it;
 * `to` (an anchored window, docs/37): calls after its newest message are left out.
 */
export function withDays(messages: readonly MessageView[], now: Date, calls?: LogCalls): LogItem[] {
  const items: LogItem[] = [];
  let last = '';
  const bounds = { from: calls?.from ?? null, to: calls?.to ?? null };
  const chat = mergeChat(messages, calls?.list ?? [], bounds).map(chatItem);
  for (const entry of withNotes(chat, calls)) {
    const at = new Date(entry.at);
    const key = dayKey(at);
    if (key !== last) items.push({ kind: 'day', key, label: dayLabel(at, now) });
    items.push(entry.item);
    last = key;
  }
  return items;
}
