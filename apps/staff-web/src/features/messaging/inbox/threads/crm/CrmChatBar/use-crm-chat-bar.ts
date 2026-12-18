import { crmInboxStateQuery, crmInboxTeamQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useClock } from '@ab/web-kit';
import { crmCalls } from '@/features/messaging/inbox/threads/crm/crm-inbox-api';
import type { SnoozePreset } from '@/features/messaging/inbox/threads/crm/crm.schemas';
import { useCrmChat } from '@/features/messaging/inbox/threads/crm/use-crm-chat';
import { useCrmPresence } from '@/features/messaging/inbox/threads/crm/use-crm-presence';
import { useCrmViewer } from '@/features/messaging/inbox/threads/crm/use-crm-viewer';
import type { CrmChatBarProps } from './CrmChatBar.types';
import { barError, barView, isWritable, peopleOf, snoozeChange } from './crm-chat-bar.helpers';
import { useBarWrites } from './use-bar-writes';

/** The open chat's owner and status; in preview it reads with `as` and offers no write. */
export function useCrmChatBar({ phone }: CrmChatBarProps) {
  const chat = useCrmChat(phone);
  const viewer = useCrmViewer(chat.on);
  const clock = useClock();
  const id = chat.id ?? '';
  const writable = isWritable(chat);
  const ask = crmInboxStateQuery(crmCalls, { id, as: chat.as });
  const state = useQuery({ ...ask, enabled: chat.id !== null });
  const team = useQuery({
    ...crmInboxTeamQuery(crmCalls),
    enabled: writable && viewer.can('inbox.assign'),
  });
  useCrmPresence({ id: chat.id, preview: chat.as !== undefined });
  const w = useBarWrites({ stateKey: ask.queryKey, refetch: () => void state.refetch() });
  const input = { state: state.data, writable, viewer, clock, serverNow: chat.serverNow };
  return {
    ...barView(input),
    people: peopleOf(team.data),
    busy: w.busy,
    error: barError(w.failure, state.data),
    claim: () => w.claim.mutate({ id }),
    assign: (profile_id: string | null) => w.assign.mutate({ id, profile_id }),
    change: (action: 'close' | 'reopen') => w.status.mutate({ id, change: { action } }),
    snooze: (preset: SnoozePreset) =>
      w.status.mutate({ id, change: snoozeChange(chat.serverNow, preset) }),
  };
}
