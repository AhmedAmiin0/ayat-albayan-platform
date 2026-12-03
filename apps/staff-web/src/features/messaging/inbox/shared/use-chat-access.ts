import { useQuery } from '@tanstack/react-query';
import { canDo, meQuery } from '@ab/web-kit';
import type { StaffTree as InboxMode } from '@ab/client-core';

export interface ChatAccess {
  /** The reply box (inbox.send); false shows the read-only line instead. */
  send: boolean;
  /** GET /messaging/templates (messages.read). */
  templates: boolean;
  /** The paperclip (D2): staff who may send; never teachers (API: 403 files_forbidden). */
  files: boolean;
  /** Admin and assistants who may send; never teachers. */
  replies: boolean;
  /** Needs pricing.read for GET /pricing/quote; never teachers. */
  quote: boolean;
}

/**
 * What the chat may offer under an editable sales / teacher role (W12): a known user without the
 * permission gets no reply box and no template read, instead of a generic error. Admin mode is
 * unchanged, and until /auth/me answers (the shells load it first) nothing is hidden: the API
 * checks too.
 */
export function useChatAccess(mode: InboxMode): ChatAccess {
  const me = useQuery(meQuery).data;
  const lacks = (p: 'inbox.send' | 'messages.read' | 'pricing.read') =>
    mode !== 'admin' && !!me && !canDo(me, p);
  const send = !lacks('inbox.send');
  const staff = send && mode !== 'teacher';
  return {
    send,
    templates: !lacks('messages.read'),
    files: staff,
    replies: staff,
    quote: staff && !lacks('pricing.read'),
  };
}
