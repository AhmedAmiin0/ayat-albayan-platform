import { ScrollView } from 'react-native';
import { t, BackButton, ErrorState, KeyboardFrame, Screen, ScreenHeader } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { LessonReports } from '@/teacher/report/group/LessonReports';
import { EntryForm } from './EntryForm';
import type { ReportFormScreenProps } from './ReportFormScreen.types';
import { useReportFormScreen } from './use-report-form-screen';

/** Same questions, rules and API as the web form (R-REP-01/02, R-MOB-02); offline sends nothing. */
export function ReportFormScreen(props: ReportFormScreenProps) {
  const { data, tz, scroll, student, ...s } = useReportFormScreen(props);
  return (
    <Screen>
      <ScreenHeader
        title={t.reports.formTitle}
        subtitle={s.subtitle}
        leading={<BackButton onPress={s.back} />}
      />
      {data ? (
        <KeyboardFrame style={{ flex: 1 }}>
          <ScrollView
            ref={scroll}
            style={{ flex: 1, marginHorizontal: -16 }}
            contentContainerStyle={{ gap: 32, paddingHorizontal: 16, paddingBottom: 48 }}
            keyboardShouldPersistTaps="handled"
          >
            <LessonReports entries={data.entries} openOn={student} scroll={scroll}>
              {(entry) => (
                // Seeded once per server version: one sent elsewhere reseeds the card.
                <EntryForm
                  key={`${entry.report.id}:${entry.report.version}`}
                  form={data}
                  entry={entry}
                  tz={tz}
                  scroll={scroll}
                />
              )}
            </LessonReports>
          </ScrollView>
        </KeyboardFrame>
      ) : s.failed ? (
        <ErrorState onRetry={s.retry} message={s.problem} />
      ) : (
        <Note>{t.common.loading}</Note>
      )}
    </Screen>
  );
}
