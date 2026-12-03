import { useLocalSearchParams } from 'expo-router';
import { backWithin } from '@/core/nav/back-within';
import { useRef, type ComponentProps } from 'react';
import { ScrollView, View } from 'react-native';
import { clockAt } from '@/inbox';
import {
  ApiError,
  t,
  BackButton,
  ErrorState,
  KeyboardFrame,
  Screen,
  ScreenHeader,
} from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { reportErrorText, useReportForm } from '@/teacher/report/hooks/api';
import { ReportEntryCard } from '@/teacher/report/components/ReportEntryCard';
import { ReportEntryCardV2 } from '@/teacher/report/v2';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import type { ReportFormScreenProps } from './ReportFormScreen.types';

/** The report's own form: the new one (form_version 2), else the Google Form's (v1, unchanged). */
function EntryForm(p: ComponentProps<typeof ReportEntryCard>) {
  return p.entry.report.form_version === 2 ? (
    <ReportEntryCardV2 form={p.form} entry={p.entry} tz={p.tz} />
  ) : (
    <ReportEntryCard {...p} />
  );
}

/** Same questions, rules and API as the web form (R-REP-01/02, R-MOB-02); offline sends nothing. */
export function ReportFormScreen({ list = '/teacher/reports' }: ReportFormScreenProps) {
  const back = () => backWithin(list);
  const cycle = useClockCycle();
  const { lessonId = '' } = useLocalSearchParams<{ lessonId?: string }>();
  const form = useReportForm(lessonId);
  const tz = useViewerTz();
  // A saved form is shown only once this open has asked the API (or could not): each card seeds
  // its fields once, and must not seed them from an older copy than the server's draft.
  const data = form.isFetchedAfterMount || form.isError ? form.data : undefined;
  const stale = form.isError && data !== undefined;
  const scroll = useRef<ScrollView>(null);
  const titled = (data?.entries.length ?? 0) > 1;
  const fallback = form.isError ? (
    <ErrorState
      onRetry={() => void form.refetch()}
      message={form.error instanceof ApiError ? reportErrorText(form.error) : undefined}
    />
  ) : (
    <Note>{t.common.loading}</Note>
  );
  return (
    <Screen>
      <ScreenHeader
        title={t.reports.formTitle}
        subtitle={stale ? t.mobile.lastUpdated.replace('{time}', clockAt(form.dataUpdatedAt, cycle, tz)) : undefined}
        leading={<BackButton onPress={back} />}
      />
      {data ? (
        <KeyboardFrame style={{ flex: 1 }}>
          <ScrollView
            ref={scroll}
            style={{ flex: 1, marginHorizontal: -16 }}
            contentContainerStyle={{ gap: 32, paddingHorizontal: 16, paddingBottom: 48 }}
            keyboardShouldPersistTaps="handled"
          >
            {data.entries.map((entry) => (
              // Seeded once per server version: a newer version (sent elsewhere) reseeds the card.
              <View key={`${entry.report.id}:${entry.report.version}`} style={{ gap: 12 }}>
                {titled ? <ScreenHeader title={t.reports.entryFor.replace('{name}', entry.student.name)} trailing={null} /> : null}
                <EntryForm form={data} entry={entry} tz={tz} scroll={scroll} />
              </View>
            ))}
          </ScrollView>
        </KeyboardFrame>
      ) : (
        fallback
      )}
    </Screen>
  );
}
