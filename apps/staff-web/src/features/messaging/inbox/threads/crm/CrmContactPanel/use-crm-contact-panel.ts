import { crmInboxStateQuery } from '@ab/client-core';
import { formatPhone } from '@ab/core';
import { useQuery } from '@tanstack/react-query';
import { t, useClock } from '@ab/web-kit';
import { fullTime } from '@/features/messaging/inbox/format';
import { showsPhone, useInboxMode } from '@/features/messaging/inbox/shared/mode';
import { useLogNotes } from '@/features/messaging/inbox/threads/crm/crm-inbox-context';
import { crmCalls } from '@/features/messaging/inbox/threads/crm/crm-inbox-api';
import { useCrmChat } from '@/features/messaging/inbox/threads/crm/use-crm-chat';
import type { CrmContactPanelProps } from './CrmContactPanel.types';

const S = t.crm.inbox.screen;

/** A teacher's chat key is a ref, and the API sends them no lead owner: neither is shown. */
export function useCrmContactPanel({ phone, lessons }: CrmContactPanelProps) {
  const chat = useCrmChat(phone);
  const mode = useInboxMode();
  const clock = useClock();
  const ask = crmInboxStateQuery(crmCalls, { id: chat.id ?? '', as: chat.as });
  const state = useQuery({ ...ask, enabled: chat.id !== null });
  const owner = state.data?.lead_owner ?? null;
  const notes = useLogNotes();
  const phoneShown = showsPhone(mode);
  return {
    shown: chat.id !== null,
    noNotes: notes.length === 0,
    noLessons: lessons.length === 0,
    identity: phoneShown ? formatPhone(phone) : S.hiddenNumber,
    identityDir: phoneShown ? ('ltr' as const) : undefined,
    owner: owner ? S.leadOwner.replace('{name}', owner.name) : null,
    notes: notes.map((n) => ({
      id: n.id,
      head: `${n.author.name} · ${fullTime(n.created_at, clock)}`,
      body: n.body,
    })),
    lessons: lessons.map((l) => ({
      id: l.id,
      line: [fullTime(l.starts_at, clock), l.student_names.join('، ')].filter(Boolean).join(' · '),
    })),
  };
}
