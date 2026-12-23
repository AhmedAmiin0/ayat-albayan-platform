import { crmInboxConversationQuery, gatedChatOf, looksUpChat } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { crmCalls } from './crm-api';
import { useCrmOpened, useCrmPreview } from './crm-scope';
import type { CrmChat } from './crm.types';
import { useCrmOn } from './use-crm-on';
import { useCrmViewer } from './use-crm-viewer';

/** The gated side of the chat on screen, opened from the list, a search, a push or a link. */
export function useCrmChat(thread: string): CrmChat {
  const on = useCrmOn();
  const listed = useCrmOpened(thread);
  const as = useCrmPreview();
  const viewer = useCrmViewer();
  const opened = on ? listed : null;
  const asks = looksUpChat({ on, opened, preview: as, can: viewer.can });
  const found = useQuery({ ...crmInboxConversationQuery(crmCalls, thread), enabled: asks });
  return { ...gatedChatOf(opened, asks ? found.data : undefined), as, viewer };
}
