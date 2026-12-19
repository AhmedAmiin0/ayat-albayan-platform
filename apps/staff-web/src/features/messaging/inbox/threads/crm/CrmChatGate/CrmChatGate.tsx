import { CrmLogNotes } from '@/features/messaging/inbox/threads/crm/CrmLogNotes';
import { PreviewBanner } from '@/features/messaging/inbox/threads/crm/PreviewBanner';
import type { CrmChatGateProps } from './CrmChatGate.types';
import { useCrmChatGate } from './use-crm-chat-gate';

/**
 * Today's chat pane with its internal notes. While previewing it is not mounted at all: reading
 * today's thread marks it read on the server, and a preview writes nothing.
 */
export function CrmChatGate(props: CrmChatGateProps) {
  const preview = useCrmChatGate();
  if (preview) return <PreviewBanner as={preview} />;
  return <CrmLogNotes phone={props.phone}>{props.children}</CrmLogNotes>;
}
