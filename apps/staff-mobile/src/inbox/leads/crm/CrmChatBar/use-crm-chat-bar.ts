import { crmInboxStateQuery, type SnoozePreset } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { crmCalls } from '@/inbox/leads/crm/crm-api';
import { useCrmChat } from '@/inbox/leads/crm/use-crm-chat';
import { useCrmPresence } from '@/inbox/leads/crm/use-crm-presence';
import { useCrmWrites } from '@/inbox/leads/crm/use-crm-writes';
import type { CrmChatBarProps, CrmSheet } from './CrmChatBar.types';
import { barOf } from './crm-chat-bar.helpers';

/** The gated side of a chat opened from the gated list: its state, its writes and its sheets. */
export function useCrmChatBar({ thread }: CrmChatBarProps) {
  const chat = useCrmChat(thread);
  const ask = { id: chat.id ?? '', as: chat.as };
  const query = useQuery({ ...crmInboxStateQuery(crmCalls, ask), enabled: chat.id !== null });
  useCrmPresence({ id: chat.id, preview: chat.as !== undefined });
  const writes = useCrmWrites(ask.id);
  const [sheet, setSheet] = useState<CrmSheet | null>(null);
  return {
    view: barOf(chat.id === null ? undefined : query.data, chat),
    id: ask.id,
    as: chat.as,
    writes,
    sheet,
    show: (next: CrmSheet) => setSheet(next),
    hide: () => setSheet(null),
    pickAssignee: (profile: string | null) => {
      setSheet(null);
      writes.assign(profile);
    },
    pickSnooze: (preset: SnoozePreset) => {
      setSheet(null);
      writes.snooze(preset);
    },
  };
}
