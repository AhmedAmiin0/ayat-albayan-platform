import { crmContactsCalls, crmContactsPageQuery, useAutomationWrite } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { automationErrorText } from '@/inbox/leads/automations/automation-words';
import { automationWrites } from '@/inbox/leads/automations/automations-api';
import type { TestSheetProps } from './TestSheet.types';

const contacts = crmContactsCalls(call);
const LOOKUP = 6;

/** Find a contact by name or number; the server answers not_team for anyone but staff. */
export function useTestSheet({ id }: TestSheetProps) {
  const [search, setSearch] = useState('');
  const [picked, pick] = useState('');
  const filter = { view: 'all' as const, q: search.trim(), limit: LOOKUP };
  const found = useQuery({
    ...crmContactsPageQuery(contacts, { filter, cursor: undefined }),
    enabled: filter.q.length > 1,
  });
  const test = useAutomationWrite(automationWrites.test);
  return {
    search,
    setSearch,
    contacts: (found.data?.items ?? []).map((c) => ({
      id: c.id,
      name: c.name ?? c.phones[0] ?? c.id,
    })),
    pick,
    start: () => test.mutate({ id, body: { contact_id: picked } }),
    startOff: picked === '',
    busy: test.isPending,
    started: test.isSuccess,
    error: automationErrorText(test.error),
  };
}
