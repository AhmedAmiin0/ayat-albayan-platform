import { useState } from 'react';
import type { WorkTab } from '@ab/money';
import { t, useNow } from '@ab/mobile-kit';
import { weekLabel } from '@/calendar';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { useLessonStatusText } from '@/core/ui/feedback/lesson-status';
import { clockAt } from '@/inbox';
import { useSummary, useWork, weekRange } from '@/ops/dashboard/dashboard-queries';
import { kpisOf } from '@/ops/dashboard/kpis';
import type { DashboardScreenState } from './DashboardScreen.types';

interface Loaded {
  isError: boolean;
  data?: unknown;
}

const isStale = (summary: Loaded, work: Loaded) =>
  (summary.isError || work.isError) && summary.data !== undefined;
const onlyWorkFailed = (summary: Loaded, work: Loaded) =>
  !work.data && !summary.isError && work.isError;

export function useDashboardScreen(): DashboardScreenState {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const range = weekRange(useNow());
  const summary = useSummary(range);
  const work = useWork();
  const [tab, setTab] = useState<WorkTab>('reports');
  const { required } = useLessonStatusText();
  const updated = t.mobile.lastUpdated.replace('{time}', clockAt(summary.dataUpdatedAt, cycle, tz));
  return {
    subtitle: isStale(summary, work)
      ? `${weekLabel(range.from)} · ${updated}`
      : weekLabel(range.from),
    kpis: summary.data ? kpisOf(summary.data, required) : undefined,
    work: work.data,
    tab,
    setTab,
    summaryFailed: !summary.data && summary.isError,
    workFailed: onlyWorkFailed(summary, work),
    refresh: () => void Promise.all([summary.refetch(), work.refetch()]),
  };
}
