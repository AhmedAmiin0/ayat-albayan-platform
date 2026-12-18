import { crmInboxNotesQuery } from '@ab/client-core';
import type { CrmInboxNote } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { crmCalls } from './crm-api';
import { useCrmChat } from './use-crm-chat';

const NONE: readonly CrmInboxNote[] = [];

/** The chat's internal notes for its timeline; none (and no request) while off or not allowed. */
export function useCrmLogNotes(thread: string): readonly CrmInboxNote[] {
  const chat = useCrmChat(thread);
  const enabled = chat.id !== null && chat.viewer.can('inbox.notes');
  const ask = { id: chat.id ?? '', as: chat.as };
  const query = useQuery({ ...crmInboxNotesQuery(crmCalls, ask), enabled });
  return enabled ? (query.data?.items ?? NONE) : NONE;
}
