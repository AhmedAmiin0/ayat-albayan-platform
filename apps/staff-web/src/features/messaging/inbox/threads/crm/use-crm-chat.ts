import { crmInboxConversationQuery, gatedChatOf, looksUpChat } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useCrmScope } from './crm-inbox-context';
import { crmCalls } from './crm-inbox-api';
import type { CrmChat } from './crm-inbox.types';
import { useCrmViewer } from './use-crm-viewer';

/** The gated side of the chat on screen, opened from the list, a search or a link. */
export function useCrmChat(thread: string): CrmChat {
  const scope = useCrmScope();
  const { on, preview } = scope;
  const { can } = useCrmViewer(on);
  const opened = on ? (scope.opened[thread] ?? null) : null;
  const asks = looksUpChat({ on, opened, preview, can });
  const found = useQuery({ ...crmInboxConversationQuery(crmCalls, thread), enabled: asks });
  return { on, as: preview, ...gatedChatOf(opened, asks ? found.data : undefined) };
}
