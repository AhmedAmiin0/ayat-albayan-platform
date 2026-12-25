import { useAutomationWrite } from '@ab/client-core';
import { crmContactsCalls, crmContactsPageQuery } from '@ab/client-core';
import { call } from '@ab/web-kit';
import { useQuery } from '@tanstack/react-query';
import { useState, type ChangeEvent } from 'react';
import { automationErrorText, automationWrites } from '@/features/crm/automations/api';
import type { TestDialogProps } from './TestDialog.types';

const contacts = crmContactsCalls(call);
const LOOKUP = 8;

/** Find a contact by name or number; the server answers not_team for anyone but staff. */
export function useTestDialog({ id }: TestDialogProps) {
  const [search, setSearch] = useState('');
  const [contact, setContact] = useState('');
  const filter = { view: 'all' as const, q: search.trim(), limit: LOOKUP };
  const found = useQuery({
    ...crmContactsPageQuery(contacts, { filter, cursor: undefined }),
    enabled: filter.q.length > 1,
  });
  const test = useAutomationWrite(automationWrites.test);
  return {
    search,
    setSearch: (e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value),
    contact,
    setContact,
    contacts: (found.data?.items ?? []).map((c) => ({
      value: c.id,
      label: c.name ?? c.phones[0] ?? c.id,
    })),
    start: () => test.mutate({ id, body: { contact_id: contact } }),
    startOff: contact === '' || test.isPending,
    started: test.isSuccess,
    error: automationErrorText(test.error),
  };
}
