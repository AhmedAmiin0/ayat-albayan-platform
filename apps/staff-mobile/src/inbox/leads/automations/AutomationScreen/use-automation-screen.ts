import { automationQuery, automationRunsQuery } from '@ab/client-core';
import { t, usePagedQuery } from '@ab/mobile-kit';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { backWithin } from '@/core/nav/back-within';
import { automationCalls } from '@/inbox/leads/automations/automations-api';
import { useAutomationsAccess } from '@/inbox/leads/automations/use-automations-access';
import type { AutomationScreenProps } from './AutomationScreen.types';
import { runLine } from './run-line';

const w = t.crm.automations;

export function useAutomationScreen({ id }: AutomationScreenProps) {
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
    allowed: access.manage,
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
