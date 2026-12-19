import { mergeChat, type CallView, type CrmInboxNote, type MessageView } from '@ab/shared';

/** One row of the chat's list: a message, or a call merged in by its time (docs/28 §5). */
export interface LogRow {
  id: string;
  direction: MessageView['direction'];
  /** When it happened (a call's start), for the day chips. */
  created_at: string;
  message?: MessageView;
  call?: CallView;
  /** An internal note (the gated inbox): shown in place, never selected, copied or sent. */
  note?: CrmInboxNote;
}

interface LogInput {
  calls: readonly CallView[];
  hasMore: boolean;
  /** The window around an old search hit (docs/37): its newest message; later calls stay out. */
  to?: string | null;
  /** The chat's internal notes; none while the inbox section is off. */
  notes?: readonly CrmInboxNote[];
}

interface Window {
  from: string | null;
  to: string | null;
}

const ms = (iso: string): number => Date.parse(iso);

const inWindow = (at: string, { from, to }: Window): boolean =>
  (from === null || ms(at) >= ms(from)) && (to === null || ms(at) <= ms(to));

const noteRow = (note: CrmInboxNote): LogRow => ({
  id: note.id,
  direction: 'outbound',
  created_at: note.created_at,
  note,
});

/** Both newest first: each note goes before the first older row; the rows keep their order. */
function merged(rows: readonly LogRow[], notes: readonly LogRow[]): LogRow[] {
  const out: LogRow[] = [];
  let next = 0;
  for (const row of rows) {
    const newer = notes.slice(next).filter((n) => ms(n.created_at) >= ms(row.created_at));
    out.push(...newer, row);
    next += newer.length;
  }
  return [...out, ...notes.slice(next)];
}

/** The notes in the loaded window, merged by time into the rows (newest first). */
function withNotes(rows: LogRow[], notes: readonly CrmInboxNote[], window: Window): LogRow[] {
  const shown = notes
    .filter((n) => inWindow(n.created_at, window))
    .map(noteRow)
    .sort((a, b) => ms(b.created_at) - ms(a.created_at));
  return shown.length === 0 ? rows : merged(rows, shown);
}

/**
 * The inverted list's rows, newest first: the loaded messages (oldest → newest) with the chat's calls
 * merged in by time. While older pages are not loaded, a call before the oldest message waits for them.
 */
export function logRows(messages: readonly MessageView[], input: LogInput): LogRow[] {
  const from = input.hasMore ? (messages[0]?.created_at ?? null) : null;
  const window = { from, to: input.to ?? null };
  const rows = mergeChat(messages, input.calls, window)
    .map((e): LogRow => (e.kind === 'message' ? { id: e.message.id, direction: e.message.direction, created_at: e.at, message: e.message } : { id: e.call.id, direction: e.call.direction, created_at: e.at, call: e.call }))
    .reverse();
  return withNotes(rows, input.notes ?? [], window);
}
