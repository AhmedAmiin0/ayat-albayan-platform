import { SESSION_WINDOW_MS } from '../../wa';
import type { ReplyWindow } from './reply-window.types';

const MINUTE_MS = 60_000;
const TEMPLATE_ONLY: ReplyWindow = { kind: 'template_only' };

/** No inbound message yet reads as an unreadable time: NaN, so the window is closed. */
const msLeft = (lastInboundAt: string | null, serverNow: string): number =>
  Date.parse(lastInboundAt ?? '') + SESSION_WINDOW_MS - Date.parse(serverNow);

/**
 * WhatsApp's 24 h window from the contact's last inbound message, measured against the server's
 * «now» (rule 22). A part minute counts as a whole one, so an open window never reads 0 h 0 min;
 * an unreadable time closes it.
 */
export function replyWindow(lastInboundAt: string | null, serverNow: string): ReplyWindow {
  const left = msLeft(lastInboundAt, serverNow);
  if (!(left > 0)) return TEMPLATE_ONLY;
  const minutes = Math.ceil(left / MINUTE_MS);
  return { kind: 'open', hoursLeft: Math.floor(minutes / 60), minutesLeft: minutes % 60 };
}
