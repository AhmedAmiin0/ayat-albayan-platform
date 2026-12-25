import type { WaLine } from '@ab/catalog';
import type { LineInbounds } from './last-line.types';

/**
 * A staff reply leaves from the number the family last wrote to (docs/23c decision 6): the chat
 * line written to earlier answers nothing, even while its window is open. The same instant: chat.
 */
export const onLastLine = <T extends LineInbounds>(row: T): T =>
  Date.parse(row.last_notifications_inbound_at ?? '') > Date.parse(row.last_chat_inbound_at ?? '')
    ? { ...row, last_chat_inbound_at: null }
    : row;

const onNotifications = (row: LineInbounds): boolean =>
  row.last_chat_inbound_at === null && row.last_notifications_inbound_at !== null;

/** The number a chat is on (onLastLine): nothing known is chat. */
export const lastLine = (row: LineInbounds): WaLine =>
  onNotifications(onLastLine(row)) ? 'notifications' : 'chat';

const after = (at: string | null, since: number): string | null =>
  Date.parse(at ?? '') > since ? at : null;

const heard = (row: LineInbounds): boolean =>
  row.last_chat_inbound_at !== null || row.last_notifications_inbound_at !== null;

/** The number answered on after `since` (both: the newer, lastLine); null = no answer since. */
export function answeredLine(row: LineInbounds, since: number): WaLine | null {
  const fresh = {
    last_chat_inbound_at: after(row.last_chat_inbound_at, since),
    last_notifications_inbound_at: after(row.last_notifications_inbound_at, since),
  };
  return heard(fresh) ? lastLine(fresh) : null;
}

/** The thread_summaries column of each line's newest inbound: a window is per number. */
export const LINE_INBOUND = {
  chat: 'last_chat_inbound_at',
  notifications: 'last_notifications_inbound_at',
} as const satisfies Record<WaLine, keyof LineInbounds>;
