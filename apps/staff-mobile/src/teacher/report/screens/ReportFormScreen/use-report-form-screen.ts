import { useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import type { ScrollView } from 'react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { backWithin } from '@/core/nav/back-within';
import { clockAt } from '@/inbox/shared/format';
import { reportErrorText, useReportForm } from '@/teacher/report/hooks/api';
import { reportFormParams } from './report-form.schemas';
import type { ReportFormScreenProps } from './ReportFormScreen.types';

export function useReportFormScreen({ list = '/teacher/reports' }: ReportFormScreenProps) {
  const cycle = useClockCycle();
  const { lessonId, student } = reportFormParams.parse(useLocalSearchParams());
  const form = useReportForm(lessonId);
  const tz = useViewerTz();
  // A saved form is shown only once this open has asked the API (or could not): each card seeds
  // its fields once, and must not seed them from an older copy than the server's draft.
  const data = form.isFetchedAfterMount || form.isError ? form.data : undefined;
  const stale = form.isError && data !== undefined;
  const updated = clockAt(form.dataUpdatedAt, cycle, tz);
  return {
    data,
    tz,
    student,
    scroll: useRef<ScrollView>(null),
    subtitle: stale ? t.mobile.lastUpdated.replace('{time}', updated) : undefined,
    failed: form.isError,
    problem: form.error instanceof ApiError ? reportErrorText(form.error) : undefined,
    back: () => backWithin(list),
    retry: () => void form.refetch(),
  };
}
