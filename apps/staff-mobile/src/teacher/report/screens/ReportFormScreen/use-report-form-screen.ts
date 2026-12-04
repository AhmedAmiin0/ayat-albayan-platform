import { type Href, useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import type { ScrollView } from 'react-native';
import { t } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { clockAt } from '@/inbox';
import { useReportForm } from '@/teacher/report/hooks/api';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { formErrorText, isTitled, shownForm } from './report-form-screen.helpers';

export function useReportFormScreen(list: Href) {
  const cycle = useClockCycle();
  const { lessonId = '' } = useLocalSearchParams<{ lessonId?: string }>();
  const form = useReportForm(lessonId);
  const tz = useViewerTz();
  const data = shownForm(form);
  const updated = t.mobile.lastUpdated.replace('{time}', clockAt(form.dataUpdatedAt, cycle, tz));
  return {
    form,
    data,
    tz,
    scroll: useRef<ScrollView>(null),
    titled: isTitled(data),
    subtitle: form.isError && data !== undefined ? updated : undefined,
    errorText: formErrorText(form.error),
    back: () => backWithin(list),
    retry: () => void form.refetch(),
  };
}
