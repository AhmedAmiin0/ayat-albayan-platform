import { useState } from 'react';
import type { TabOption } from '@ab/web-kit';
import { t } from '@ab/web-kit';
import type { ReplyMode } from '@/features/messaging/inbox/threads/crm/crm.schemas';
import { useCrmChat } from '@/features/messaging/inbox/threads/crm/use-crm-chat';
import { useCrmViewer } from '@/features/messaging/inbox/threads/crm/use-crm-viewer';
import type { CrmReplyProps } from './CrmReply.types';

const TABS: TabOption<ReplyMode>[] = [
  { value: 'reply', label: t.crm.inbox.composer.label },
  { value: 'note', label: t.crm.inbox.notes.label },
];

/** The note tab shows only in a gated chat, outside preview, for people holding inbox.notes. */
export function useCrmReply({ phone }: CrmReplyProps) {
  const chat = useCrmChat(phone);
  const viewer = useCrmViewer(chat.on);
  const [mode, setMode] = useState<ReplyMode>('reply');
  return {
    preview: chat.as,
    notes: chat.id !== null && chat.as === undefined && viewer.can('inbox.notes'),
    id: chat.id ?? '',
    tabs: TABS,
    mode,
    setMode,
  };
}
