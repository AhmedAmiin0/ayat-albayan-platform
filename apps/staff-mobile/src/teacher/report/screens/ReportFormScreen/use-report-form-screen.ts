import { useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import type { ScrollView } from 'react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { backWithin } from '@/core/nav/back-within';
import { clockAt } from '@/inbox';
import { reportErrorText, useReportForm } from '@/teacher/report/hooks/api';
import { reportFormParams } from './report-form.schemas';
import type { ReportFormScreenProps } from './ReportFormScreen.types';

/** Offline the saved form stays on screen with how old it is (R-MOB-03). */
const staleLine = (stale: boolean, time: string) =>
  stale ? t.mobile.lastUpdated.replace('{time}', time) : undefined;

const problemOf = (error: unknown) =>
  error instanceof ApiError ? reportErrorText(error) : undefined;

export function useReportFormScreen({ list = '/teacher/reports' }: ReportFormScreenProps) {
  const cycle = useClockCycle();
  const { lessonId, student } = reportFormParams.parse(useLocalSearchParams());
  const form = useReportForm(lessonId);
  const tz = useViewerTz();
  // A saved form is shown only once this open has asked the API (or could not): each card seeds
  // its fields once, and must not seed them from an older copy than the server's draft.
  const data = form.isFetchedAfterMount || form.isError ? form.data : undefined;
  const updated = clockAt(form.dataUpdatedAt, cycle, tz);
  return {
    data,
    tz,
    student,
    scroll: useRef<ScrollView>(null),
    subtitle: staleLine(form.isError && data !== undefined, updated),
    failed: form.isError,
    problem: problemOf(form.error),
    back: () => backWithin(list),
    retry: () => void form.refetch(),
  };
}
