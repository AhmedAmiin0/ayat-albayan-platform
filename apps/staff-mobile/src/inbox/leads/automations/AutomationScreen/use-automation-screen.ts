import { automationQuery, automationRunsQuery } from '@ab/client-core';
import { t, usePagedQuery } from '@ab/mobile-kit';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { z } from 'zod';
import { backWithin } from '@/core/nav/back-within';
import { automationCalls } from '@/inbox/leads/automations/automations-api';
import { useAutomationsAccess } from '@/inbox/leads/automations/use-automations-access';
import { noteOf, runLine } from './run-line';

const w = t.crm.automations;

const paramsSchema = z.object({ id: z.string().catch('') });

/** The automation of the URL; an id that does not parse reads as none (the API answers 404). */
export function useAutomationScreen() {
  const { id } = paramsSchema.parse(useLocalSearchParams());
  const access = useAutomationsAccess();
  const detail = useQuery({ ...automationQuery(automationCalls, id), enabled: access.manage });
  const pages = useInfiniteQuery({
    ...automationRunsQuery(automationCalls, { id, state: null }),
    enabled: access.manage,
  });
  const runs = usePagedQuery(pages, (page) => page.items.map(runLine));
  const [testing, setTesting] = useState(false);
  const data = detail.data;
  return {
    id,
    allowed: access.manage,
    offText: access.offText,
    failed: detail.isError,
    retry: () => void detail.refetch(),
    note: noteOf(data),
    back: () => backWithin('/more/automations'),
    title: data?.name ?? w.title,
    state: data ? w.states[data.state] : '',
    runs,
    testing,
    openTest: () => setTesting(true),
    closeTest: () => setTesting(false),
    testOff: data?.live_no === null || data === undefined,
  };
}
