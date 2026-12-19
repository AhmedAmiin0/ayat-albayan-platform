import { crmInboxNotesQuery } from '@ab/client-core';
import type { CrmInboxNote } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { crmCalls } from '@/features/messaging/inbox/threads/crm/crm-inbox-api';
import { useCrmChat } from '@/features/messaging/inbox/threads/crm/use-crm-chat';
import { useCrmViewer } from '@/features/messaging/inbox/threads/crm/use-crm-viewer';
import type { CrmLogNotesProps } from './CrmLogNotes.types';

const NONE: readonly CrmInboxNote[] = [];

/** The chat's notes (inbox.notes), read with `as` in preview; none while the section is off. */
export function useCrmLogNotes({ phone }: CrmLogNotesProps): readonly CrmInboxNote[] {
  const chat = useCrmChat(phone);
  const viewer = useCrmViewer(chat.on);
  const notes = useQuery({
    ...crmInboxNotesQuery(crmCalls, { id: chat.id ?? '', as: chat.as }),
    enabled: chat.id !== null && viewer.can('inbox.notes'),
  });
  return notes.data?.items ?? NONE;
}
