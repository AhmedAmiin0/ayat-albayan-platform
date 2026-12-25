import { automationRunsQuery } from '@ab/client-core';
import { RUN_STATES, runStateSchema, type RunState } from '@ab/shared';
import { dateClockText, deviceTimeZone, resolveViewerTz } from '@ab/time';
import { t, useClock } from '@ab/web-kit';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { automationCalls } from '@/features/crm/automations/api';
import type { RunLogProps } from './RunLog.types';
import { runRowOf } from './run-row';

const w = t.crm.automations;
const states = [
  { value: '', label: w.filterAll },
  ...RUN_STATES.map((s) => ({ value: s, label: w.runStates[s] })),
];

export function useRunLog({ id }: RunLogProps) {
  const [state, setState] = useState<RunState | null>(null);
  const query = useInfiniteQuery(automationRunsQuery(automationCalls, { id, state }));
  const clock = useClock();
  const tz = resolveViewerTz({ device: deviceTimeZone() });
  const when = (at: string) =>
    dateClockText(new Date(at), { tz, ...clock }, { day: 'numeric', month: 'short' });
  const rows = (query.data?.pages ?? []).flatMap((p) => p.items).map((r) => runRowOf(r, when));
  return {
    query,
    rows,
    isEmpty: () => rows.length === 0,
    state: state ?? '',
    states,
    setState: (s: string) => setState(runStateSchema.safeParse(s).data ?? null),
    more: query.hasNextPage,
    loadMore: () => void query.fetchNextPage(),
    loading: query.isFetchingNextPage,
  };
}
