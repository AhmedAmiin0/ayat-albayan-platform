import type { CrmOpenedChat } from '@ab/client-core';
import { useCrmScope } from './crm-inbox-context';
import type { CrmChat, CrmScope } from './crm-inbox.types';

const openedFor = (scope: CrmScope, thread: string): CrmOpenedChat | null =>
  scope.on ? (scope.opened[thread] ?? null) : null;

/** The gated side of the chat on screen; a chat not opened from the gated list has none. */
export function useCrmChat(thread: string): CrmChat {
  const scope = useCrmScope();
  const opened = openedFor(scope, thread);
  const base = { on: scope.on, as: scope.preview };
  return opened
    ? { ...base, id: opened.id, serverNow: opened.serverNow }
    : { ...base, id: null, serverNow: null };
}
